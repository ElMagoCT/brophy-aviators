/* Brophy Aviators - the hero scene, drawn in code.
 *
 * The bell tower of the Brophy chapel (1928, Spanish Colonial Revival), drawn
 * as an original front elevation from reference photographs: plain stucco
 * shaft, two belfry stages with paired round arches, urn finials on each
 * cornice, a ribbed dome, lantern and cross. In front of it the cloister
 * arcade with its tile cap and ball finials; behind it the chapel's scalloped
 * parapet, palms and a far ridge.
 *
 * World units: x = 0 is the tower's centre line, y = 0 is the ground, up is
 * negative y in SVG (helpers below take y UP). The tower is 772 units tall.
 * Everything is generated twice, in a day palette and a night palette, so the
 * scroll can crossfade them with opacity alone.
 *
 * window.BAScene.build()  - writes the SVG into #scene
 * window.BAScene.layout() - fits the viewBox to the window (portrait: tower
 *                           centred; landscape: tower at 68% of the width)
 */
(function () {
  'use strict';

  var X0 = -1750, X1 = 950;          /* world extent that is ever visible */
  var TOWER_H = 772, BELFRY_Y = 500; /* ring centre / zoom origin */

  function f(n) { return Math.round(n * 10) / 10; }
  function P(x, y) { return f(x) + ' ' + f(-y); }
  function R(x1, y1, x2, y2) { return 'M' + P(x1, y1) + 'L' + P(x2, y1) + 'L' + P(x2, y2) + 'L' + P(x1, y2) + 'Z'; }
  function arch(xc, yb, w, h) {
    var r = w / 2;
    return 'M' + P(xc - r, yb) + 'L' + P(xc - r, yb + h - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + P(xc + r, yb + h - r) + 'L' + P(xc + r, yb) + 'Z';
  }
  function ball(xc, yc, r) { return 'M' + P(xc - r, yc) + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0Z'; }
  function urn(x, y0, s) {
    return 'M' + P(x - 5 * s, y0) + 'C' + P(x - 10 * s, y0 + 9 * s) + ' ' + P(x - 3 * s, y0 + 16 * s) + ' ' + P(x, y0 + 28 * s) +
      'C' + P(x + 3 * s, y0 + 16 * s) + ' ' + P(x + 10 * s, y0 + 9 * s) + ' ' + P(x + 5 * s, y0) + 'Z';
  }
  function bell(xc, yb) {
    return 'M' + P(xc - 11, yb) + 'Q' + P(xc - 7, yb + 4) + ' ' + P(xc - 6, yb + 15) + 'Q' + P(xc - 5, yb + 25) + ' ' + P(xc, yb + 25) +
      'Q' + P(xc + 5, yb + 25) + ' ' + P(xc + 6, yb + 15) + 'Q' + P(xc + 7, yb + 4) + ' ' + P(xc + 11, yb) + 'Z';
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* shape = { d, f: fill key or null, sk: stroke key, w: stroke width, ns: no stroke } */
  function S(list, d, fill, o) { o = o || {}; o.d = d; o.f = fill; list.push(o); }

  /* ------------------------------------------------------------ tower */
  function tower() {
    var s = [], i, x;
    /* shaft */
    S(s, R(-80, 400, 80, 0), 'wall');
    S(s, R(44, 400, 80, 0), 'shade', { ns: 1 });
    S(s, arch(0, 196, 13, 36), 'dark');
    S(s, arch(0, 330, 13, 36), 'dark');
    S(s, 'M' + P(-80, 388) + 'L' + P(80, 388), null, { w: 1.1 });
    S(s, R(-90, 412, 90, 400), 'wall');
    /* lower belfry */
    S(s, R(-76, 540, 76, 412), 'wall');
    S(s, R(42, 540, 76, 412), 'shade', { ns: 1 });
    for (x = -68; x <= 68; x += 8) S(s, 'M' + P(x, 414) + 'L' + P(x, 430), null, { w: 1 });
    S(s, R(-78, 436, 78, 430), 'wall');
    S(s, arch(-34.5, 440, 40, 84), 'dark');
    S(s, arch(34.5, 440, 40, 84), 'dark');
    S(s, 'M' + P(-34.5, 524) + 'L' + P(-34.5, 494), null, { w: 1.2 });
    S(s, 'M' + P(34.5, 524) + 'L' + P(34.5, 494), null, { w: 1.2 });
    S(s, bell(-34.5, 469), 'bell');
    S(s, bell(34.5, 469), 'bell');
    S(s, R(-76, 540, -62, 436), 'wall');
    S(s, R(-7, 540, 7, 436), 'wall');
    S(s, R(62, 540, 76, 436), 'wall');
    S(s, R(-86, 552, 86, 540), 'wall');
    S(s, R(-80, 558, 80, 552), 'wall');
    S(s, urn(-70, 558, 1), 'wall');
    S(s, urn(70, 558, 1), 'wall');
    /* upper belfry */
    S(s, R(-56, 636, 56, 558), 'wall');
    S(s, R(30, 636, 56, 558), 'shade', { ns: 1 });
    S(s, arch(-25.5, 570, 30, 54), 'dark');
    S(s, arch(25.5, 570, 30, 54), 'dark');
    S(s, R(-56, 636, -46, 558), 'wall');
    S(s, R(-5, 636, 5, 558), 'wall');
    S(s, R(46, 636, 56, 558), 'wall');
    S(s, R(-64, 646, 64, 636), 'wall');
    S(s, urn(-54, 646, .8), 'wall');
    S(s, urn(54, 646, .8), 'wall');
    /* drum, dome, lantern, cross */
    S(s, R(-42, 662, 42, 646), 'wall');
    S(s, 'M' + P(-21, 662) + 'L' + P(-21, 646) + 'M' + P(21, 662) + 'L' + P(21, 646), null, { w: 1 });
    S(s, 'M' + P(-40, 662) + 'C' + P(-40, 700) + ' ' + P(-22, 716) + ' ' + P(0, 716) + 'C' + P(22, 716) + ' ' + P(40, 700) + ' ' + P(40, 662) + 'Z', 'dome');
    S(s, 'M' + P(0, 716) + 'L' + P(0, 662), null, { w: 1 });
    S(s, 'M' + P(-21, 662) + 'C' + P(-21, 694) + ' ' + P(-10, 711) + ' ' + P(0, 716), null, { w: 1 });
    S(s, 'M' + P(21, 662) + 'C' + P(21, 694) + ' ' + P(10, 711) + ' ' + P(0, 716), null, { w: 1 });
    S(s, R(-6, 730, 6, 716), 'wall');
    S(s, ball(0, 735, 5), 'wall');
    S(s, 'M' + P(0, 740) + 'L' + P(0, 772) + 'M' + P(-9, 761) + 'L' + P(9, 761), null, { w: 3 });
    return s;
  }

  /* ------------------------------------------------------------ chapel wall behind the tower */
  function chapel() {
    var s = [], x, d;
    d = 'M' + P(80, 0) + 'L' + P(80, 252);
    for (x = 80; x < 620; x += 90) {
      d += 'L' + P(x + 10, 252) + 'Q' + P(x + 45, 228) + ' ' + P(x + 80, 252) + 'L' + P(x + 90, 252);
    }
    d += 'L' + P(620, 0) + 'Z';
    S(s, d, 'far');
    for (x = 80; x <= 620; x += 90) {
      S(s, R(x - 8, 262, x + 8, 252), 'far');
      S(s, urn(x, 262, .7), 'far');
      if (x < 620) S(s, 'M' + P(x + 33, 208) + 'a12 8 0 1 0 24 0a12 8 0 1 0 -24 0Z', 'dark');
      if (x > 80) S(s, 'M' + P(x, 252) + 'L' + P(x, 160), null, { w: 1 });
    }
    return s;
  }

  /* ------------------------------------------------------------ cloister arcade in front */
  function arcade() {
    var s = [], xc;
    S(s, R(X0, 150, X1, 0), 'wall');
    for (xc = -1705; xc < X1; xc += 110) S(s, arch(xc + 55, 0, 78, 101), 'arc');
    for (xc = -1705; xc <= X1; xc += 110) {
      S(s, R(xc - 19, 66, xc + 19, 60), 'wall');
      S(s, R(xc - 19, 9, xc + 19, 0), 'wall');
    }
    S(s, R(X0, 161, X1, 150), 'tile');
    for (xc = -1705; xc <= X1; xc += 110) {
      S(s, R(xc - 14, 181, xc + 14, 161), 'wall');
      S(s, R(xc - 9, 189, xc + 9, 181), 'wall');
      S(s, ball(xc, 196, 7), 'wall');
    }
    return s;
  }

  function palm(s, x, h, lean) {
    var i, n = 11, tx = x + lean, L = h * .34;
    S(s, 'M' + P(x, 0) + 'Q' + P(x + lean * 1.6, h * .5) + ' ' + P(tx, h), null, { sk: 'trunk', w: 7 });
    for (i = 0; i < n; i++) {
      var a = (-35 + i * 25) * Math.PI / 180;
      var ex = tx + Math.cos(a) * L, ey = h + Math.sin(a) * L * .8 - 26;
      var cx = tx + Math.cos(a) * L * .55, cy = h + Math.sin(a) * L * .75 + 20;
      S(s, 'M' + P(tx, h) + 'Q' + P(cx, cy) + ' ' + P(ex, ey), null, { sk: 'palm', w: 4 });
    }
  }
  function palms() { var s = []; palm(s, -250, 330, 10); palm(s, -335, 262, -8); palm(s, 690, 310, 6); palm(s, 800, 250, -6); palm(s, -1010, 290, 8); return s; }

  /* a far ridge with one camel-backed mountain to the north-east */
  function ridge() {
    var s = [], x, d = 'M' + P(X0, 0);
    for (x = X0; x <= X1; x += 30) d += 'L' + P(x, 176 + 26 * Math.sin(x / 131) + 17 * Math.sin(x / 57 + 1));
    d += 'L' + P(X1, 0) + 'Z';
    S(s, 'M' + P(-1560, 0) + 'L' + P(-1560, 170) + 'L' + P(-1470, 232) + 'L' + P(-1405, 300) + 'L' + P(-1362, 310) + 'L' + P(-1318, 262) + 'L' + P(-1262, 250) +
      'L' + P(-1180, 318) + 'L' + P(-1065, 408) + 'L' + P(-985, 430) + 'L' + P(-905, 404) + 'L' + P(-790, 322) + 'L' + P(-650, 250) + 'L' + P(-520, 190) + 'L' + P(-520, 0) + 'Z', 'mtn', { sk: 'mline', w: 1.4 });
    S(s, 'M' + P(-1180, 250) + 'L' + P(-1062, 348) + 'L' + P(-985, 368) + 'L' + P(-905, 344) + 'L' + P(-800, 262), null, { sk: 'mline', w: 1 });
    S(s, 'M' + P(-1120, 232) + 'L' + P(-1050, 290) + 'L' + P(-985, 306) + 'L' + P(-915, 286) + 'L' + P(-850, 236), null, { sk: 'mline', w: 1 });
    S(s, d, 'mtn2', { sk: 'mline', w: 1.2 });
    return s;
  }

  var DAY = { line: '#1c1c1c', wall: '#f3ead4', shade: '#e4d8bc', dark: '#3d3757', dome: '#f8f1de', bell: '#c8a765', tile: '#b9583f', arc: '#cfc3a4', far: '#eadfc6',
    trunk: '#8d7654', palm: '#3f6f52', mtn: '#e6d6b0', mtn2: '#efe4c8', mline: '#c8a765', ground: '#d9d0b6' };
  var NIGHT = { line: '#6fd3e0', wall: '#121a3d', shade: '#0e1533', dark: '#ffc56e', dome: '#17214b', bell: '#8a6420', tile: '#1d2757', arc: '#080c22', far: '#0f1736',
    trunk: '#27356e', palm: '#2f7f8a', mtn: '#0f1738', mtn2: '#0c132f', mline: '#2b4d9c', ground: '#090d24' };

  function draw(shapes, pal, mode) {
    var out = [], i, s, fill, stroke;
    for (i = 0; i < shapes.length; i++) {
      s = shapes[i];
      if (mode === 'fill' && (!s.f || s.sk)) continue;
      if (mode === 'line' && s.ns) continue;
      fill = (mode === 'line' || !s.f) ? 'none' : pal[s.f];
      stroke = (mode === 'fill' || s.ns) ? 'none' : pal[s.sk || 'line'];
      out.push('<path d="' + s.d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (s.w || 1.6) + '"/>');
    }
    return out.join('');
  }

  function stars() {
    var r = rng(1928), out = [], i;   /* the year the chapel was built */
    for (i = 0; i < 150; i++) {
      var x = X0 + r() * (X1 - X0), y = -190 - r() * 1150, rad = .7 + r() * 1.7;
      out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rad) + '"' + (i % 6 === 0 ? ' class="tw" style="animation-delay:-' + f(r() * 4) + 's"' : '') + '/>');
    }
    return out.join('');
  }

  var PLANE = '<g id="plane">' +
    '<path d="M-34 0C-34-2-20-5-6-7L10-8C20-8 30-5 34 0C32 4 24 6 14 6L-10 4C-22 3-34 2-34 0Z"/>' +
    '<path d="M-34 0L-43-17L-33-17L-21-4Z"/>' +
    '<path d="M-6-11L18-11L16-8L-4-8Z"/>' +
    '<path d="M5-8L9 4" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M6 5L4 12M24 5L25 12" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
    '<circle cx="4" cy="13" r="3"/><circle cx="25" cy="13" r="2.6"/>' +
    '<ellipse class="prop" cx="35.5" cy="0" rx="1.4" ry="10" opacity=".55"/>' +
    '<path d="M9-6.5L18-6.5L23-2.5L9-2.5Z" fill="#ffffff" opacity=".75"/>' +
    '</g>';

  function build() {
    var el = document.getElementById('scene');
    if (!el) return;
    var tw = tower(), ch = chapel(), ar = arcade(), pm = palms(), rd = ridge();
    var ground = '<path d="' + R(X0, 0, X1, -260) + '" fill="__G__"/>';
    el.innerHTML =
      '<defs>' + PLANE +
        '<linearGradient id="sung" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c267"/><stop offset=".55" stop-color="#ef7d3c"/><stop offset="1" stop-color="#b9348a"/></linearGradient>' +
        '<mask id="sunm"><circle r="92" fill="#fff"/><g fill="#000"><rect x="-100" y="6" width="200" height="5"/><rect x="-100" y="24" width="200" height="8"/><rect x="-100" y="44" width="200" height="11"/><rect x="-100" y="66" width="200" height="14"/></g></mask>' +
      '</defs>' +
      '<g id="stars" fill="#fff6dc">' + stars() + '</g>' +
      '<g id="sun-pos"><g id="sun-move"><circle r="92" fill="url(#sung)" mask="url(#sunm)"/></g></g>' +
      '<g id="moon-pos"><g id="moon-move"><path d="M0-40A40 40 0 1 1 0 40A30 40 0 1 0 0-40Z" fill="#fff3c9"/></g></g>' +
      '<g id="contrails" fill="none" stroke-linecap="round">' +
        '<path id="trail-a" class="trail" d="M-1750-850C-1000-930-300-790 950-900"/>' +
        '<path id="trail-b" class="trail" d="M950-790C300-720-500-820-1750-740"/>' +
      '</g>' +
      '<g id="fly-a" class="flyer"><use href="#plane"/></g>' +
      '<g id="fly-b" class="flyer"><g transform="scale(1 -1)"><use href="#plane"/></g></g>' +
      '<g id="orb-back" class="orb"><use href="#plane"/><circle class="nav red" cx="-40" cy="-16" r="2.6"/><circle class="nav grn" cx="6" cy="-12" r="2.6"/></g>' +
      '<g id="land" stroke-linejoin="round" stroke-linecap="round">' +
        '<g id="land-day">' +
          '<g class="lyr far">' + draw(rd, DAY) + draw(pm, DAY) + draw(ch, DAY) + '</g>' +
          '<g class="tw-fill">' + draw(tw, DAY, 'fill') + '</g>' +
          '<g class="tw-line">' + draw(tw, DAY, 'line') + '</g>' +
        '</g>' +
        '<g id="land-night">' + draw(rd, NIGHT) + draw(pm, NIGHT) + draw(ch, NIGHT) + draw(tw, NIGHT) + '</g>' +
      '</g>' +
      '<g id="orb-front" class="orb"><use href="#plane"/><circle class="nav red" cx="-40" cy="-16" r="2.6"/><circle class="nav grn" cx="6" cy="-12" r="2.6"/></g>' +
      '<g id="fore" stroke-linejoin="round">' +
        '<g id="fore-day">' + draw(ar, DAY) + ground.replace('__G__', DAY.ground) + '</g>' +
        '<g id="fore-night">' + draw(ar, NIGHT) + ground.replace('__G__', NIGHT.ground) + '</g>' +
      '</g>';
  }

  var state = { W: 1600, H: 900, x0: -1088, y0: -830, portrait: false, orbitR: 380 };

  function layout(w, h) {
    var el = document.getElementById('scene');
    if (!el) return state;
    w = w || window.innerWidth; h = h || window.innerHeight;
    var portrait = h > w * 1.05;
    var H = TOWER_H / (portrait ? .60 : .74);
    var W = H * w / h;
    var x0 = portrait ? -W / 2 : -W * .68;
    var y0 = -(H * (portrait ? .945 : .93));
    el.setAttribute('viewBox', f(x0) + ' ' + f(y0) + ' ' + f(W) + ' ' + f(H));
    state.W = W; state.H = H; state.x0 = x0; state.y0 = y0; state.portrait = portrait;
    state.orbitR = Math.min(portrait ? W * .42 : W * .27, 430);
    state.px = h / H;                                  /* screen px per world unit */
    state.towerX = (0 - x0) / W;                        /* 0..1 across the stage */
    state.belfryY = (-BELFRY_Y - y0) / H;               /* 0..1 down the stage */
    state.sunX = portrait ? -W * .27 : -W * .2;
    state.moonX = portrait ? W * .28 : W * .2;
    var sp = document.getElementById('sun-pos'), mp = document.getElementById('moon-pos');
    if (sp) sp.setAttribute('transform', 'translate(' + f(state.sunX) + ' ' + f(y0 + H * .2) + ')');
    if (mp) mp.setAttribute('transform', 'translate(' + f(state.moonX) + ' ' + f(y0 + H * .17) + ')');
    return state;
  }

  window.BAScene = { build: build, layout: layout, state: state };
})();
