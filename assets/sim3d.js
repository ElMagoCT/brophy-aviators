/* Brophy Aviators Club - the simulator, in 3D (2026-12-03, Micah: "make a 3d
 * model of the sim and show it on the kiosk and website").
 *
 * One file, no library, no network, ES5 - the kiosk's rules. It draws on a
 * plain 2D canvas: every part is a box (or a short cylinder made of boxes),
 * projected in perspective and painted back to front, in the sectional-chart
 * look - paper-white faces, ink outlines, one colour per group. The website
 * loads the same file.
 *
 *     var view = Sim3D.mount(canvasElement, { spin: true, labels: true });
 *     view.focus("yoke");      // turn to a part and name it
 *     view.stop();             // remove timers and listeners
 *
 * The model was laid out from Micah's walk-round video of the rig (2026-12-03):
 * the seat on the DOF Reality P3 motion frame; the VelocityOne yoke and its
 * throttle quadrant on the front mast; the TPR pedals on the floor plate; the
 * WINWING throttle by the left hip and the WINWING stick by the right; the
 * 4K TV on its stand ahead; the kiosk monitor to the right; the PC under the
 * desk. Sizes are in metres and are close, not surveyed.
 *
 * WEBSITE COPY, CHANGED 2026-12-03 - no longer identical to the kiosk's
 * sim3d.js. Differences, all marked "website copy" below:
 *   - the room around the rig (groups "cab", "desk", "room", "glider"), with
 *     walls that are left out while they are on the camera's side
 *   - the monitor ("kiosk" group) and the VR headset moved onto the desk, the
 *     PC moved under it
 *   - camera tilt sign fixed: the original looks UP from under the floor
 *   - a wider floor grid, a camera target on the whole room, view.zoom(step),
 *     labels reordered and capped at 7 (4 under 520 px wide) */
(function(){
"use strict";

var INK = "#1c1c1c", PAPER = "#ffffff";
var GROUP = {
  frame:  { line: "#1c1c1c", fill: "#ecebe6", name: "Motion rig (DOF Reality P3)" },
  seat:   { line: "#1c1c1c", fill: "#dcdad2", name: "Seat" },
  yoke:   { line: "#2b4d9c", fill: "#ffffff", name: "Yoke (VelocityOne Flight)" },
  quad:   { line: "#2b4d9c", fill: "#ffffff", name: "Throttle quadrant: throttle, prop, mixture, trim" },
  pedals: { line: "#2f7f8a", fill: "#ffffff", name: "Rudder pedals (Thrustmaster TPR)" },
  thr:    { line: "#b9348a", fill: "#ffffff", name: "Jet throttle and switch panel (WINWING)" },
  stick:  { line: "#b9348a", fill: "#ffffff", name: "Side stick (WINWING)" },
  tv:     { line: "#1c1c1c", fill: "#ffffff", name: "Outside view: 4K TV" },
  kiosk:  { line: "#c8a765", fill: "#ffffff", name: "Monitor on the desk" },
  vr:     { line: "#2f7f8a", fill: "#ffffff", name: "VR headset (Pimax Crystal Light)" },
  pc:     { line: "#1c1c1c", fill: "#ffffff", name: "The computer: RTX 4090" },
  cab:    { line: "#1c1c1c", fill: "#ffffff", name: "Cabinet: keyboard and control box on top" },
  desk:   { line: "#c8a765", fill: "#ffffff", name: "Desk: PC underneath, stool in front" },
  room:   { line: "#8a8a84", fill: "#f4f2ea", name: "The room: arch and ledge, window wall, shelving, poster board" },
  glider: { line: "#c0392b", fill: "#ffffff", name: "RC glider (ASW 28) in the arch" }
};

/* ---- the model: boxes [group, cx, cy, cz, sx, sy, sz, optional fill, optional rotX degrees] ---- */
var B = [];
function box(g, cx, cy, cz, sx, sy, sz, fill, tilt){ var b = { g: g, c: [cx, cy, cz], s: [sx, sy, sz], fill: fill || null, tilt: tilt || 0 }; B.push(b); return b; }
/* website copy: a wall is left out of the picture while it stands between the camera and the room */
function wall(cx, cy, cz, sx, sy, sz, fill){ box("room", cx, cy, cz, sx, sy, sz, fill || "#f4f2ea").wall = true; }

/* motion frame: two rails, cross members, the actuator towers */
box("frame", -0.30, 0.06, 0.20, 0.06, 0.06, 1.90);
box("frame",  0.30, 0.06, 0.20, 0.06, 0.06, 1.90);
box("frame",  0.00, 0.06, -0.70, 0.66, 0.06, 0.06);
box("frame",  0.00, 0.06,  0.20, 0.66, 0.06, 0.06);
box("frame",  0.00, 0.06,  1.12, 0.66, 0.06, 0.06);
box("frame", -0.30, 0.24, -0.62, 0.08, 0.30, 0.08);
box("frame",  0.30, 0.24, -0.62, 0.08, 0.30, 0.08);
box("frame",  0.00, 0.30, -0.10, 0.60, 0.04, 0.70);          /* moving platform */
/* seat */
box("seat", 0.00, 0.42, -0.10, 0.50, 0.14, 0.52);
box("seat", 0.00, 0.86, -0.40, 0.50, 0.76, 0.12, null, -12);
box("seat", 0.00, 1.30, -0.50, 0.30, 0.20, 0.10, null, -12);  /* headrest */
/* front mast and the yoke */
box("frame", 0.00, 0.50, 0.72, 0.08, 0.84, 0.08);
box("frame", 0.00, 0.88, 0.72, 0.90, 0.05, 0.30);             /* shelf */
box("yoke", -0.08, 1.00, 0.74, 0.44, 0.18, 0.26);             /* housing */
box("yoke", -0.08, 0.99, 0.52, 0.05, 0.05, 0.20);             /* shaft */
box("yoke", -0.08, 0.99, 0.40, 0.16, 0.12, 0.08);             /* centre pod with the screen */
box("yoke", -0.08, 0.93, 0.38, 0.42, 0.04, 0.04);             /* cross bar */
box("yoke", -0.29, 1.02, 0.38, 0.05, 0.22, 0.05);             /* left handle */
box("yoke",  0.13, 1.02, 0.38, 0.05, 0.22, 0.05);             /* right handle */
/* throttle quadrant, right of the yoke: body, four levers, three vernier knobs */
box("quad", 0.30, 0.99, 0.72, 0.26, 0.16, 0.22);
box("quad", 0.215, 1.15, 0.70, 0.022, 0.16, 0.022, "#ffffff");
box("quad", 0.27,  1.15, 0.70, 0.022, 0.16, 0.022, "#ffffff");
box("quad", 0.325, 1.15, 0.70, 0.022, 0.16, 0.022, "#ffffff");
box("quad", 0.38,  1.15, 0.70, 0.022, 0.16, 0.022, "#ffffff");
box("quad", 0.23, 0.95, 0.55, 0.05, 0.05, 0.10, "#1c1c1c");   /* throttle (black) */
box("quad", 0.30, 0.95, 0.55, 0.05, 0.05, 0.10, "#5b8fd6");   /* prop (blue) */
box("quad", 0.37, 0.95, 0.55, 0.05, 0.05, 0.10, "#c0392b");   /* mixture (red) */
box("quad", 0.15, 1.00, 0.72, 0.03, 0.14, 0.14, "#1c1c1c");   /* trim wheel */
/* pedals */
box("pedals", 0.00, 0.16, 1.02, 0.14, 0.22, 0.22, "#1c1c1c");
box("pedals", -0.17, 0.20, 0.96, 0.13, 0.22, 0.05, "#dfe3e6", -25);
box("pedals",  0.17, 0.20, 0.96, 0.13, 0.22, 0.05, "#dfe3e6", -25);
box("pedals", 0.00, 0.09, 1.00, 0.56, 0.02, 0.40);
/* WINWING throttle, by the left hip */
box("thr", -0.46, 0.50, 0.12, 0.22, 0.10, 0.50);
box("thr", -0.50, 0.62, 0.18, 0.05, 0.16, 0.07, "#1c1c1c");
box("thr", -0.43, 0.62, 0.18, 0.05, 0.16, 0.07, "#1c1c1c");
box("thr", -0.46, 0.56, 0.33, 0.20, 0.02, 0.07, "#3fbf6f");   /* the green-lit switch strip */
box("thr", -0.46, 0.56, -0.06, 0.20, 0.02, 0.10, "#3fbf6f");
box("frame", -0.46, 0.25, 0.12, 0.05, 0.42, 0.05);
/* WINWING stick, by the right hip */
box("stick", 0.46, 0.46, 0.05, 0.20, 0.06, 0.20, "#1c1c1c");
box("stick", 0.46, 0.60, 0.05, 0.05, 0.24, 0.05, "#1c1c1c", 8);
box("stick", 0.46, 0.76, 0.03, 0.08, 0.10, 0.07);
box("frame", 0.46, 0.23, 0.05, 0.05, 0.40, 0.05);
/* the TV on its rolling stand */
box("tv", 0.00, 1.45, 2.10, 1.45, 0.83, 0.05, "#cfe3f5");
box("tv", 0.00, 0.60, 2.14, 0.06, 1.00, 0.06);
box("tv", 0.00, 0.05, 2.14, 0.80, 0.05, 0.50);
/* ---- the room around the rig (website copy, 2026-12-03; Micah: "add the room
 * and the rc glider in the arch", "the layout is a bit wrong"). Re-laid from 74
 * frames of the walk-round video between 188 s and 232 s:
 *   - LEFT of the rig a waist-high white ledge runs alongside it; it is the sill
 *     of a wide arched opening into the next (carpeted) room. The RC glider
 *     (ASW 28) lies on it: wing along the ledge, nose over the rig side. A black
 *     panel leans on the ledge's back end. Nothing is drawn beyond the arch
 *     (Micah's call): the shelving stands in the corner by the window wall.
 *   - AHEAD, the TV on its rolling stand in front of the window wall.
 *   - RIGHT-AHEAD, beside the TV stand, the wooden desk: monitor, keyboard, the
 *     VR headset parked on it, the PC under its left end, a stool in front.
 *   - RIGHT of the seat, the white two-door cabinet (doors to the rig), with the
 *     wireless keyboard and the black control box on top; the yellow cable
 *     cover on the floor between rig and desk.
 *   - BEHIND on the right, the oak-framed poster board.
 * Positions and sizes are judged by eye from a hand-held video. Long pieces
 * are cut into segments so the back-to-front painting sorts them properly. */
/* the white cabinet, right of the seat */
box("cab", 1.20, 0.50, -0.12, 0.45, 1.00, 0.45);
box("cab", 1.20, 0.50,  0.33, 0.45, 1.00, 0.45);
box("cab", 1.20, 1.012, -0.14, 0.14, 0.02, 0.36, "#1c1c1c");    /* the wireless keyboard */
box("cab", 1.20, 1.07, 0.32, 0.24, 0.14, 0.26, "#1c1c1c");       /* the black control box */
box("cab", 1.075, 1.07, 0.27, 0.01, 0.04, 0.04, "#2b4d9c");
box("cab", 1.075, 1.07, 0.36, 0.01, 0.04, 0.04, "#c0392b");
/* the wooden desk, right of the TV stand under the windows: top in three boards */
box("desk", 1.20, 0.74, 2.08, 0.50, 0.04, 0.70, "#e9cf9a");
box("desk", 1.70, 0.74, 2.08, 0.50, 0.04, 0.70, "#e9cf9a");
box("desk", 2.20, 0.74, 2.08, 0.50, 0.04, 0.70, "#e9cf9a");
box("desk", 1.00, 0.36, 1.78, 0.05, 0.72, 0.05);
box("desk", 2.40, 0.36, 1.78, 0.05, 0.72, 0.05);
box("desk", 1.00, 0.36, 2.38, 0.05, 0.72, 0.05);
box("desk", 2.40, 0.36, 2.38, 0.05, 0.72, 0.05);
box("desk", 1.95, 0.77, 1.96, 0.40, 0.02, 0.14, "#1c1c1c");      /* desk keyboard */
box("desk", 1.62, 0.60, 1.30, 0.32, 0.04, 0.32, "#1c1c1c");      /* stool */
box("desk", 1.62, 0.29, 1.30, 0.04, 0.58, 0.04, "#1c1c1c");
/* the monitor on the desk */
box("kiosk", 1.95, 1.06, 2.24, 0.56, 0.34, 0.03, "#fbf6e3", 0);
box("kiosk", 1.95, 0.83, 2.26, 0.04, 0.14, 0.04);
box("kiosk", 1.95, 0.77, 2.26, 0.22, 0.02, 0.16);
/* the VR headset, parked on the desk */
box("vr", 1.32, 0.82, 2.02, 0.20, 0.10, 0.12);
box("vr", 1.32, 0.82, 1.95, 0.16, 0.07, 0.02, "#1c1c1c");
/* the PC, under the left end of the desk */
box("pc", 1.22, 0.26, 2.10, 0.24, 0.50, 0.50);
box("pc", 1.22, 0.40, 1.846, 0.09, 0.09, 0.004, "#b9348a");
box("pc", 1.22, 0.26, 1.846, 0.09, 0.09, 0.004, "#2f7f8a");
box("pc", 1.22, 0.12, 1.846, 0.09, 0.09, 0.004, "#2b4d9c");
/* the yellow cable cover */
box("room", 0.85, 0.02, 1.05, 0.12, 0.03, 1.10, "#f2d21b");
/* the ledge on the left: the sill of the arch */
box("room", -1.25, 0.43, -0.55, 0.50, 0.86, 0.70, "#f4f2ea");
box("room", -1.25, 0.43,  0.15, 0.50, 0.86, 0.70, "#f4f2ea");
box("room", -1.25, 0.43,  0.85, 0.50, 0.86, 0.70, "#f4f2ea");
box("room", -1.25, 0.43,  1.55, 0.50, 0.86, 0.70, "#f4f2ea");
box("room", -0.96, 0.30, -0.98, 0.45, 0.60, 0.04, "#1c1c1c", 14); /* the black panel leaning on its end */
/* the arch over the ledge: two piers and a stepped soffit */
wall(-1.38, 1.25, -1.20, 0.24, 2.50, 0.60);
wall(-1.38, 1.25,  2.25, 0.24, 2.50, 0.70);
wall(-1.38, 2.18, -0.66, 0.24, 0.64, 0.48);
wall(-1.38, 2.28, -0.18, 0.24, 0.44, 0.48);
wall(-1.38, 2.33,  0.30, 0.24, 0.34, 0.48);
wall(-1.38, 2.33,  0.78, 0.24, 0.34, 0.48);
wall(-1.38, 2.28,  1.26, 0.24, 0.44, 0.48);
wall(-1.38, 2.18,  1.70, 0.24, 0.64, 0.40);
/* the RC glider on the ledge: wing along it, fuselage across, T-tail on the far side */
box("glider", -1.22, 0.92, 0.55, 0.18, 0.025, 2.10, "#ffffff");      /* the wing, one piece */
box("glider", -1.22, 0.925, -0.57, 0.11, 0.02, 0.14, "#c0392b");  /* red wing tips */
box("glider", -1.22, 0.925,  1.67, 0.11, 0.02, 0.14, "#c0392b");
box("glider", -0.98, 0.91, 0.55, 0.56, 0.11, 0.11, "#ffffff");    /* fuselage pod, nose over the rig side */
box("glider", -0.98, 0.975, 0.55, 0.24, 0.04, 0.08, "#8fa9bd");   /* canopy */
box("glider", -1.36, 0.91, 0.55, 0.22, 0.05, 0.05, "#ffffff");    /* tail boom, kept inside the arch */
box("glider", -1.44, 1.00, 0.55, 0.08, 0.20, 0.02, "#ffffff");    /* fin */
box("glider", -1.44, 1.10, 0.55, 0.10, 0.015, 0.36, "#ffffff");   /* T-tail */
/* black shelving with white buckets, in the corner by the window wall (Micah:
   nothing is drawn beyond the arch) */
box("room", -0.90, 0.25, 2.52, 0.80, 0.03, 0.40, "#3a3a3a");
box("room", -0.90, 0.80, 2.52, 0.80, 0.03, 0.40, "#3a3a3a");
box("room", -0.90, 1.35, 2.52, 0.80, 0.03, 0.40, "#3a3a3a");
box("room", -0.90, 1.85, 2.52, 0.80, 0.03, 0.40, "#3a3a3a");
box("room", -1.29, 0.93, 2.34, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -0.51, 0.93, 2.34, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -1.29, 0.93, 2.70, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -0.51, 0.93, 2.70, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -1.06, 0.95, 2.52, 0.24, 0.26, 0.24, "#ffffff");
box("room", -0.74, 0.95, 2.52, 0.24, 0.26, 0.24, "#ffffff");
box("room", -0.90, 1.50, 2.52, 0.24, 0.26, 0.24, "#ffffff");
/* the window wall behind the TV and the desk, with two windows */
wall(-0.85, 1.25, 2.86, 1.30, 2.50, 0.12);
wall( 0.45, 1.25, 2.86, 1.30, 2.50, 0.12);
wall( 1.75, 1.25, 2.86, 1.30, 2.50, 0.12);
wall( 0.20, 1.35, 2.79, 1.10, 1.60, 0.02, "#d6e6f2");
wall( 1.75, 1.35, 2.79, 1.10, 1.60, 0.02, "#d6e6f2");
/* the oak-framed poster board, behind on the right */
box("room", 1.05, 1.00, -1.55, 1.00, 1.60, 0.04, "#f4f2ea");
box("room", 0.53, 0.95, -1.55, 0.05, 1.90, 0.06, "#d9a55a");
box("room", 1.57, 0.95, -1.55, 0.05, 1.90, 0.06, "#d9a55a");
box("room", 0.53, 0.05, -1.55, 0.08, 0.10, 0.50, "#d9a55a");
box("room", 1.57, 0.05, -1.55, 0.08, 0.10, 0.50, "#d9a55a");
box("room", 0.85, 1.40, -1.575, 0.26, 0.36, 0.004, "#d9662b");
box("room", 1.25, 1.25, -1.575, 0.26, 0.36, 0.004, "#2b4d9c");
/* website copy: ordered so the first seven (four on a phone) give the layout of
   the room; the part buttons under the model name everything else */
var LABELS = [
  { g: "tv",     at: [0.00, 1.90, 2.10] },
  { g: "frame",  at: [-0.30, 0.12, -0.70] },
  { g: "glider", at: [-1.22, 0.96, 1.30] },
  { g: "desk",   at: [2.30, 0.78, 1.90] },
  { g: "cab",    at: [1.20, 1.02, -0.30] },
  { g: "yoke",   at: [-0.08, 1.12, 0.40] },
  { g: "room",   at: [-1.38, 2.40, 0.55] },
  { g: "pedals", at: [0.20, 0.34, 1.00] },
  { g: "kiosk",  at: [1.95, 1.24, 2.24] },
  { g: "pc",     at: [1.22, 0.52, 1.86] },
  { g: "vr",     at: [1.32, 0.88, 2.02] },
  { g: "quad",   at: [0.36, 1.26, 0.70] },
  { g: "thr",    at: [-0.50, 0.74, 0.18] },
  { g: "stick",  at: [0.46, 0.84, 0.03] }
];

/* ---- geometry ---- */
var FACES = [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
var NORMALS = [[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]];
function corners(b){
  var hx = b.s[0] / 2, hy = b.s[1] / 2, hz = b.s[2] / 2, out = [], i;
  var raw = [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]];
  var t = b.tilt * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
  for(i = 0; i < 8; i++){
    var y = raw[i][1] * ct - raw[i][2] * st, z = raw[i][1] * st + raw[i][2] * ct;
    out.push([b.c[0] + raw[i][0], b.c[1] + y, b.c[2] + z]);
  }
  return out;
}
function shade(hex, k){
  var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, bl = n & 255;
  r = Math.round(r * k); g = Math.round(g * k); bl = Math.round(bl * k);
  return "rgb(" + Math.min(255, r) + "," + Math.min(255, g) + "," + Math.min(255, bl) + ")";
}

function mount(canvas, opt){
  opt = opt || {};
  var ctx = canvas.getContext("2d");
  var yaw = (opt.yaw === undefined ? 2.55 : opt.yaw), pitch = (opt.pitch === undefined ? 0.30 : opt.pitch);
  var dist = opt.distance || 5.2, target = [0.10, 0.85, 0.65];   /* website copy: re-centred on the whole room */
  var spin = opt.spin !== false, labels = opt.labels !== false, focus = null, focusUntil = 0;
  var dragging = false, lastX = 0, lastY = 0, lastTouch = 0, raf = 0, dead = false, W = 0, H = 0, dpr = 1, lastT = 0;
  var font = opt.font || "'Share Tech Mono', Consolas, monospace";

  function size(){
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(50, Math.round(r.width)); H = Math.max(50, Math.round(r.height));
    if(canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)){ canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  }
  function project(p){
    var x = p[0] - target[0], y = p[1] - target[1], z = p[2] - target[2];
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = -Math.sin(pitch);   /* website copy: minus = seen from ABOVE (it looked up from under the floor) */
    var x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    var d = z2 + dist, f = Math.min(W, H) * 1.25;
    if(d < 0.2) d = 0.2;
    return [W / 2 + x1 * f / d, H * 0.56 - y2 * f / d, d];
  }
  function viewDir(n){            /* the normal, turned into camera space: z < 0 faces us */
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = -Math.sin(pitch);
    var x1 = n[0] * cy - n[2] * sy, z1 = n[0] * sy + n[2] * cy;
    return [x1, n[1] * cp - z1 * sp, n[1] * sp + z1 * cp];
  }

  function draw(now){
    if(dead) return;
    raf = window.requestAnimationFrame(draw);
    var dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
    if(document.hidden) return;
    if(spin && !dragging && now - lastTouch > 4000 && now > focusUntil) yaw += dt * 0.22;
    paint();
  }
  function paint(){
    size();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    /* the floor: a chart grid */
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(28,28,28,.10)";
    var i, a, b2;
    for(i = -4; i <= 4; i++){
      if(i * 0.6 < -1.5) continue;
      a = project([i * 0.6, 0, -2.1]); b2 = project([i * 0.6, 0, 2.8]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    for(i = -3; i <= 4; i++){
      a = project([-1.5, 0, i * 0.7]); b2 = project([2.4, 0, i * 0.7]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }

    /* every visible face of every box, far to near */
    var faces = [], k, f;
    for(k = 0; k < B.length; k++){
      var bx = B[k];
      if(bx.wall && project(bx.c)[2] < dist - 0.35) continue;      /* a wall on the camera's side of the room */
      var cs = corners(bx), ps = [];
      for(i = 0; i < 8; i++) ps.push(project(cs[i]));
      var t = bx.tilt * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
      for(f = 0; f < 6; f++){
        var n = NORMALS[f], nt = [n[0], n[1] * ct - n[2] * st, n[1] * st + n[2] * ct];
        /* back-face test from the face centre towards the eye */
        var q = FACES[f], cx = 0, cyy = 0, cz = 0, j;
        for(j = 0; j < 4; j++){ cx += cs[q[j]][0]; cyy += cs[q[j]][1]; cz += cs[q[j]][2]; }
        cx /= 4; cyy /= 4; cz /= 4;
        var pc = project([cx, cyy, cz]), pn = project([cx + nt[0] * 0.05, cyy + nt[1] * 0.05, cz + nt[2] * 0.05]);
        if(pn[2] >= pc[2]) continue;
        var vd = viewDir(nt), light = 0.80 + 0.20 * Math.max(0, nt[1]) + 0.10 * Math.max(0, -vd[0]);
        faces.push({ d: pc[2], pts: [ps[q[0]], ps[q[1]], ps[q[2]], ps[q[3]]], bx: bx, light: Math.min(1, light) });
      }
    }
    faces.sort(function(m, n2){ return n2.d - m.d; });
    for(k = 0; k < faces.length; k++){
      var fc = faces[k], g = GROUP[fc.bx.g], on = (!focus || focus === fc.bx.g);
      ctx.beginPath();
      ctx.moveTo(fc.pts[0][0], fc.pts[0][1]);
      for(i = 1; i < 4; i++) ctx.lineTo(fc.pts[i][0], fc.pts[i][1]);
      ctx.closePath();
      ctx.globalAlpha = on ? 1 : 0.35;
      ctx.fillStyle = shade(fc.bx.fill || g.fill, fc.light);
      ctx.fill();
      ctx.lineWidth = (focus === fc.bx.g) ? 2.4 : 1.4;
      ctx.strokeStyle = g.line;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* names, with a leader line; the nearest side of the model gets them */
    if(labels){
      var fs = Math.max(14, Math.round(Math.min(W, H) / 34));
      ctx.font = fs + "px " + font; ctx.textBaseline = "middle";
      var placed = [];
      for(k = 0; k < LABELS.length; k++){
        var L = LABELS[k];
        if(focus && focus !== L.g) continue;
        if(!focus && k >= (W < 520 ? 4 : 7)) continue;                 /* a small canvas: the main six only */
        var p = project(L.at), txt = GROUP[L.g].name, short = txt.split(":")[0].split(" (")[0];
        var show = (focus === L.g) ? txt : short;
        var tw = ctx.measureText(show).width, right = p[0] >= W / 2;
        var tx = right ? Math.min(W - tw - 8, p[0] + 34) : Math.max(8, p[0] - 34 - tw), ty = Math.max(fs, p[1] - 26);
        for(i = 0; i < placed.length; i++){ if(Math.abs(placed[i][1] - ty) < fs + 4 && Math.abs(placed[i][0] - tx) < tw + 20) ty = placed[i][1] - fs - 6; }
        placed.push([tx, ty]);
        ctx.strokeStyle = GROUP[L.g].line; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(right ? tx - 4 : tx + tw + 4, ty); ctx.stroke();
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = GROUP[L.g].line; ctx.fill();
        ctx.fillStyle = "rgba(247,245,238,.92)"; ctx.fillRect(tx - 4, ty - fs / 2 - 3, tw + 8, fs + 6);
        ctx.fillStyle = INK; ctx.fillText(show, tx, ty);
      }
    }
  }

  function down(e){ dragging = true; lastX = e.clientX; lastY = e.clientY; lastTouch = performance.now(); focus = null; if(canvas.setPointerCapture && e.pointerId !== undefined){ try{ canvas.setPointerCapture(e.pointerId); }catch(err){} } }
  function move(e){
    if(!dragging) return;
    yaw -= (e.clientX - lastX) * 0.008; pitch += (e.clientY - lastY) * 0.005;
    pitch = Math.max(0.05, Math.min(1.45, pitch));
    lastX = e.clientX; lastY = e.clientY; lastTouch = performance.now();
  }
  function up(){ dragging = false; lastTouch = performance.now(); }
  function wheel(e){ dist = Math.max(3.2, Math.min(8, dist + (e.deltaY > 0 ? 0.3 : -0.3))); lastTouch = performance.now(); e.preventDefault(); }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.style.touchAction = "none"; canvas.style.cursor = "grab";
  try{ paint(); }catch(e){}       /* one frame at once, so there is a picture even where animation frames do not run */
  raf = window.requestAnimationFrame(draw);

  return {
    focus: function(g, ms){ focus = GROUP[g] ? g : null; focusUntil = performance.now() + (ms || 6000); },
    spin: function(v){ spin = !!v; },
    zoom: function(step){ dist = Math.max(3.2, Math.min(9, dist + step)); lastTouch = performance.now(); },   /* website copy */
    view: function(y, p){ yaw = y; if(p !== undefined) pitch = p; },
    paint: paint,                 /* draw one frame now (a still picture, or a page that is not being shown) */
    stop: function(){ dead = true; window.cancelAnimationFrame(raf); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); canvas.removeEventListener("wheel", wheel); },
    groups: function(){ var o = [], k2; for(k2 in GROUP) if(GROUP.hasOwnProperty(k2)) o.push({ id: k2, name: GROUP[k2].name, color: GROUP[k2].line }); return o; }
  };
}

window.Sim3D = { mount: mount };
})();
