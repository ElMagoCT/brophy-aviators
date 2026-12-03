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
 * sim3d.js. Added here: the room around the rig (cabinet, desk, ledge with the
 * glider, shelving, cable cover - groups "cab", "desk", "room"), the kiosk
 * screen moved onto the cabinet, the PC moved under the desk, a wider floor
 * grid and a camera target re-centred on the whole room. Nothing else differs.
 */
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
  kiosk:  { line: "#c8a765", fill: "#ffffff", name: "The kiosk screen" },
  vr:     { line: "#2f7f8a", fill: "#ffffff", name: "VR headset (Pimax Crystal Light)" },
  pc:     { line: "#1c1c1c", fill: "#ffffff", name: "The computer: RTX 4090" },
  cab:    { line: "#1c1c1c", fill: "#ffffff", name: "Cabinet: kiosk screen and keyboard on top" },
  desk:   { line: "#c8a765", fill: "#ffffff", name: "Desk: monitor and keyboard, PC underneath" },
  room:   { line: "#8a8a84", fill: "#f4f2ea", name: "The room: ledge with the ASW 28 glider, shelves" }
};

/* ---- the model: boxes [group, cx, cy, cz, sx, sy, sz, optional fill, optional rotX degrees] ---- */
var B = [];
function box(g, cx, cy, cz, sx, sy, sz, fill, tilt){ B.push({ g: g, c: [cx, cy, cz], s: [sx, sy, sz], fill: fill || null, tilt: tilt || 0 }); }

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
/* VR headset, parked on the yoke housing */
box("vr", -0.08, 1.14, 0.76, 0.20, 0.10, 0.12);
box("vr", -0.08, 1.14, 0.69, 0.16, 0.07, 0.02, "#1c1c1c");
/* the TV on its rolling stand */
box("tv", 0.00, 1.45, 2.10, 1.45, 0.83, 0.05, "#cfe3f5");
box("tv", 0.00, 0.60, 2.14, 0.06, 1.00, 0.06);
box("tv", 0.00, 0.05, 2.14, 0.80, 0.05, 0.50);
/* ---- the space around the rig (website copy, 2026-12-03: Micah asked for "the
 * space ... the desk and keyboard shelf and stuff"). Laid out from the same
 * walk-round video (the frames at 194-218 s): a white cabinet to the right of
 * the rig with the kiosk screen, the wireless keyboard and a black box on top;
 * beyond it the wooden desk with a monitor and keyboard, the PC and a stool
 * underneath; a long white ledge down the left side with the ASW 28 glider
 * lying on it; black shelving in the far left corner; a yellow cable cover on
 * the floor. Positions are judged by eye from a hand-held video. Long pieces
 * are cut into segments so the back-to-front painting sorts them properly. */
/* the white cabinet, right of the rig */
box("cab", 1.25, 0.46, 0.28, 0.50, 0.92, 0.56);
box("cab", 1.25, 0.46, 0.84, 0.50, 0.92, 0.56);
box("cab", 1.22, 0.935, 0.22, 0.36, 0.02, 0.14, "#1c1c1c");     /* the wireless keyboard */
box("cab", 1.26, 0.99, 0.56, 0.26, 0.14, 0.20, "#1c1c1c");      /* the black box */
/* the kiosk monitor, standing on the cabinet */
box("kiosk", 1.25, 1.24, 0.98, 0.56, 0.34, 0.03, "#fbf6e3", 0);
box("kiosk", 1.25, 1.00, 1.00, 0.04, 0.16, 0.04);
box("kiosk", 1.25, 0.93, 1.00, 0.22, 0.02, 0.16);
/* the wooden desk beyond it: top in three boards, white legs, monitor, keyboard, stool */
box("desk", 2.30, 0.74, 0.20, 0.70, 0.04, 0.50, "#e9cf9a");
box("desk", 2.30, 0.74, 0.70, 0.70, 0.04, 0.50, "#e9cf9a");
box("desk", 2.30, 0.74, 1.20, 0.70, 0.04, 0.50, "#e9cf9a");
box("desk", 2.00, 0.36, 0.00, 0.05, 0.72, 0.05);
box("desk", 2.60, 0.36, 0.00, 0.05, 0.72, 0.05);
box("desk", 2.00, 0.36, 1.40, 0.05, 0.72, 0.05);
box("desk", 2.60, 0.36, 1.40, 0.05, 0.72, 0.05);
box("desk", 2.50, 1.04, 0.55, 0.03, 0.34, 0.56, "#ffffff");      /* desk monitor */
box("desk", 2.50, 0.81, 0.55, 0.04, 0.12, 0.04);
box("desk", 2.22, 0.77, 0.55, 0.14, 0.02, 0.40, "#1c1c1c");      /* desk keyboard */
box("desk", 1.78, 0.60, 1.05, 0.32, 0.04, 0.32, "#1c1c1c");      /* stool */
box("desk", 1.78, 0.29, 1.05, 0.04, 0.58, 0.04, "#1c1c1c");
/* the PC, under the desk */
box("pc", 2.30, 0.26, 1.10, 0.24, 0.50, 0.50);
box("pc", 2.176, 0.40, 1.10, 0.004, 0.09, 0.09, "#b9348a");
box("pc", 2.176, 0.26, 1.10, 0.004, 0.09, 0.09, "#2f7f8a");
box("pc", 2.176, 0.12, 1.10, 0.004, 0.09, 0.09, "#2b4d9c");
/* the ledge down the left side, with the glider lying on it */
box("room", -1.40, 0.50, -0.40, 0.30, 1.00, 0.90, "#f4f2ea");
box("room", -1.40, 0.50,  0.50, 0.30, 1.00, 0.90, "#f4f2ea");
box("room", -1.40, 0.50,  1.40, 0.30, 1.00, 0.90, "#f4f2ea");
box("room", -1.40, 0.50,  2.30, 0.30, 1.00, 0.90, "#f4f2ea");
box("room", -1.40, 1.03, 0.45, 0.16, 0.02, 1.00, "#ffffff");     /* wing */
box("room", -1.40, 1.03, 1.45, 0.16, 0.02, 1.00, "#ffffff");
box("room", -1.34, 1.08, 1.30, 0.08, 0.09, 0.90, "#ffffff");     /* fuselage */
box("room", -1.34, 1.16, 0.90, 0.02, 0.12, 0.10, "#c0392b");     /* fin */
/* black shelving in the far left corner */
box("room", -0.85, 0.25, 3.10, 0.95, 0.03, 0.40, "#3a3a3a");
box("room", -0.85, 0.80, 3.10, 0.95, 0.03, 0.40, "#3a3a3a");
box("room", -0.85, 1.35, 3.10, 0.95, 0.03, 0.40, "#3a3a3a");
box("room", -0.85, 1.85, 3.10, 0.95, 0.03, 0.40, "#3a3a3a");
box("room", -1.31, 0.93, 2.92, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -0.39, 0.93, 2.92, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -1.31, 0.93, 3.28, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -0.39, 0.93, 3.28, 0.03, 1.86, 0.03, "#3a3a3a");
box("room", -1.05, 0.95, 3.10, 0.24, 0.26, 0.24, "#ffffff");     /* buckets on the shelves */
box("room", -0.70, 0.95, 3.10, 0.24, 0.26, 0.24, "#ffffff");
/* the yellow cable cover on the floor */
box("room", 1.75, 0.02, -0.35, 0.12, 0.03, 0.90, "#f2d21b");

/* website copy: ordered so the first seven (four on a phone) give the layout of
   the room; the part buttons under the model name everything else */
var LABELS = [
  { g: "tv",     at: [0.00, 1.90, 2.10] },
  { g: "frame",  at: [-0.30, 0.12, -0.70] },
  { g: "desk",   at: [2.30, 0.78, 0.10] },
  { g: "cab",    at: [1.25, 0.94, 0.10] },
  { g: "yoke",   at: [-0.08, 1.12, 0.40] },
  { g: "pedals", at: [0.20, 0.34, 1.00] },
  { g: "room",   at: [-1.40, 1.10, 1.90] },
  { g: "kiosk",  at: [1.25, 1.42, 0.98] },
  { g: "pc",     at: [2.30, 0.52, 1.10] },
  { g: "quad",   at: [0.36, 1.26, 0.70] },
  { g: "thr",    at: [-0.50, 0.74, 0.18] },
  { g: "stick",  at: [0.46, 0.84, 0.03] },
  { g: "vr",     at: [-0.08, 1.22, 0.76] }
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
  var dist = opt.distance || 5.2, target = [0.45, 0.70, 0.80];   /* website copy: re-centred on the whole room */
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
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    var d = z2 + dist, f = Math.min(W, H) * 1.25;
    if(d < 0.2) d = 0.2;
    return [W / 2 + x1 * f / d, H * 0.56 - y2 * f / d, d];
  }
  function viewDir(n){            /* the normal, turned into camera space: z < 0 faces us */
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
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
    for(i = -3; i <= 5; i++){
      a = project([i * 0.6, 0, -1.4]); b2 = project([i * 0.6, 0, 3.5]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    for(i = -2; i <= 5; i++){
      a = project([-1.8, 0, i * 0.7]); b2 = project([3.0, 0, i * 0.7]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }

    /* every visible face of every box, far to near */
    var faces = [], k, f;
    for(k = 0; k < B.length; k++){
      var bx = B[k], cs = corners(bx), ps = [];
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
    pitch = Math.max(0.05, Math.min(1.2, pitch));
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
    view: function(y, p){ yaw = y; if(p !== undefined) pitch = p; },
    paint: paint,                 /* draw one frame now (a still picture, or a page that is not being shown) */
    stop: function(){ dead = true; window.cancelAnimationFrame(raf); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); canvas.removeEventListener("wheel", wheel); },
    groups: function(){ var o = [], k2; for(k2 in GROUP) if(GROUP.hasOwnProperty(k2)) o.push({ id: k2, name: GROUP[k2].name, color: GROUP[k2].line }); return o; }
  };
}

window.Sim3D = { mount: mount };
})();
