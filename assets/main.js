/* Brophy Aviators - motion. anime.js 4.5.0 (assets/vendor, pinned, local).
 *
 *   intro      the tower draws itself in line by line (svg.createDrawable +
 *              stagger), fills fade up, the title lands letter by letter
 *   hero       one timeline scrubbed by scroll position flies a whole day
 *              past the tower: day -> dusk -> night, sun down, moon up, the
 *              drawing turns into a lit night chart, then the view dives
 *              through an iris into the simulator section
 *   aircraft   two crossing flights on motion paths with contrails drawn
 *              behind them, one aircraft circling the tower (behind it on the
 *              far side, in front on the near side)
 *   sim        a yoke you can drag: the attitude indicator and the horizon
 *              behind the section follow it and spring back (spring)
 *   sections   letter-by-letter headings, staggered reveals, leaderboard bars,
 *              a marquee that leans with scroll speed, a column wipe between
 *              sections when a nav link is used
 *
 * Only transform and opacity (and a few colours) are animated. With
 * prefers-reduced-motion, or if anime.js is missing, html.static shows one
 * still frame with all the content and none of this runs.
 */
(function () {
  'use strict';
  var A = window.anime, S = window.BAScene, root = document.documentElement;
  /* reduced motion, or index.html?still to see the still version on any device */
  var RM = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]still\b/.test(location.search);
  function $(id) { return document.getElementById(id); }
  function all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function f(n) { return Math.round(n * 100) / 100; }

  var stage = $('stage'), sceneEl = $('scene'), ringwrap = $('ringwrap');
  var OVER = 14;   /* the scene overscans the stage so pointer parallax never shows an edge */

  /* ------------------------------------------------------------ static drawing (always) */
  S.build();
  if (window.drawChart) {
    window.drawChart($('chart-day'), { alpha: .8, tall: window.innerHeight > window.innerWidth });
    window.drawChart($('chart-paper'), { alpha: .8, tall: window.innerHeight > window.innerWidth });
  }
  (function rings() {
    var a = [], b = [], d, r;
    [170, 290, 420].forEach(function (rad) { a.push('<circle r="' + rad + '" fill="none" stroke="currentColor" stroke-width="2.6" opacity=".42"/>'); });
    a.push('<circle r="560" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".5"/>');
    for (d = 0; d < 360; d += 5) {
      var len = d % 30 === 0 ? 22 : (d % 10 === 0 ? 13 : 7);
      a.push('<line x1="0" y1="-560" x2="0" y2="' + (-560 + len) + '" stroke="currentColor" stroke-width="' + (d % 10 === 0 ? 1.6 : 1) + '" opacity=".55" transform="rotate(' + d + ')"/>');
      if (d % 30 === 0) a.push('<text y="-518" text-anchor="middle" font-family="Share Tech Mono, monospace" font-size="20" fill="currentColor" opacity=".6" transform="rotate(' + d + ')">' + (d / 10) + '</text>');
    }
    b.push('<circle r="230" fill="none" stroke="#b9348a" stroke-width="2.4" stroke-dasharray="4 10" opacity=".55"/>');
    b.push('<circle r="350" fill="none" stroke="#2f7f8a" stroke-width="2" stroke-dasharray="14 8" opacity=".55"/>');
    b.push('<circle r="600" fill="none" stroke="#b9348a" stroke-width="10" stroke-dasharray="1.6 7" opacity=".42"/>');
    b.push('<circle r="606" fill="none" stroke="#b9348a" stroke-width="1.4" opacity=".55"/>');
    $('rings-a').innerHTML = a.join(''); $('rings-b').innerHTML = b.join('');
    var bank = [];
    [0, 10, 20, 30, 45, 60].forEach(function (deg) {
      [-1, 1].forEach(function (sg) {
        if (!deg && sg > 0) return;
        bank.push('<line x1="0" y1="-126" x2="0" y2="' + (deg % 30 === 0 ? -146 : -138) + '" transform="rotate(' + (deg * sg) + ')"/>');
      });
    });
    $('att-bank').innerHTML = bank.join('');
  })();

  function layout() {
    var w = stage.clientWidth, h = stage.clientHeight;
    sceneEl.style.left = sceneEl.style.top = -OVER + 'px';
    sceneEl.style.width = (w + 2 * OVER) + 'px'; sceneEl.style.height = (h + 2 * OVER) + 'px';
    var st = S.layout(w + 2 * OVER, h + 2 * OVER);
    var size = 1240 * st.px, cx = st.towerX * (w + 2 * OVER) - OVER, cy = st.belfryY * (h + 2 * OVER) - OVER;
    ringwrap.style.width = ringwrap.style.height = f(size) + 'px';
    ringwrap.style.left = f(cx - size / 2) + 'px'; ringwrap.style.top = f(cy - size / 2) + 'px';
    stage.style.transformOrigin = f(cx / w * 100) + '% ' + f(cy / h * 100) + '%';
    var iris = $('iris'); if (iris) { iris.style.left = f(cx) + 'px'; iris.style.top = f(cy) + 'px'; }
    return st;
  }
  var st = layout();
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { st = layout(); }, 120); });

  /* ------------------------------------------------------------ attitude indicator (works in both modes) */
  var attIn = $('att-in'), attRead = $('att-read'), simbg = $('simbg');
  function pad3(n) { n = Math.abs(Math.round(n)); return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }
  function attitude(roll, pitch) {
    attIn.setAttribute('transform', 'rotate(' + f(-roll) + ') translate(0 ' + f(pitch * 3) + ')');
    var r = Math.round(roll), p = Math.round(pitch);
    attRead.textContent = 'ROLL ' + (r < 0 ? 'L' : r > 0 ? 'R' : ' ') + pad3(r).slice(1) + '° · PITCH ' + (p < 0 ? '-' : '+') + pad3(p).slice(1) + '°';
    simbg.style.transform = 'rotate(' + f(-roll * .6) + 'deg) translateY(' + f(pitch * 4) + 'px)';
  }
  attitude(0, 0);

  if (!A || RM) { root.classList.add('static'); return; }
  root.classList.add('motion');

  var busy = false;
  var animate = A.animate, createTimeline = A.createTimeline, stagger = A.stagger, onScroll = A.onScroll, svg = A.svg;

  /* ------------------------------------------------------------ split headings into letters */
  all('[data-split]').forEach(function (h) {
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    all('*', h).forEach(function (n) { n.setAttribute('aria-hidden', 'true'); });
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (word) {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
            word.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); });
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(h);
  });

  /* ------------------------------------------------------------ intro: the tower draws itself */
  var towerLines = svg.createDrawable('.tw-line path');
  createTimeline({ defaults: { ease: 'out(3)' } })
    .add(towerLines, { draw: ['0 0', '0 1'], duration: 1200, ease: 'inOut(3)', delay: stagger(16) }, 0)
    .add('#cap1 .ch', { opacity: [0, 1], y: ['105%', '0%'], rotate: [14, 0], duration: 900, delay: stagger(30) }, 350)
    .add('#fore-day', { opacity: [0, 1], y: [70, 0], duration: 1000 }, 700)
    .add('.lyr.far', { opacity: [0, 1], duration: 1000 }, 1000)
    .add('.tw-fill', { opacity: [0, 1], duration: 800 }, 1500)
    .add('.nav', { opacity: [0, 1], y: [-18, 0], duration: 600 }, 1300)
    .add('#cap1 .kick, #cap1 .scrollcue', { opacity: [0, 1], duration: 600 }, 1500)
    .add('.flyer', { opacity: [0, 1], duration: 500 }, 1700);

  /* ------------------------------------------------------------ aircraft */
  function flight(planeSel, trailSel, dur, delay) {
    var mp = svg.createMotionPath(trailSel), dr = svg.createDrawable(trailSel);
    A.utils.set(dr, { draw: '0 0' });
    return createTimeline({ loop: true, loopDelay: 2600, delay: delay, defaults: { ease: 'linear' } })
      .add(planeSel, { translateX: mp.translateX, translateY: mp.translateY, rotate: mp.rotate, duration: dur }, 0)
      .add(dr, { draw: ['0 0', '0 1'], duration: dur }, 0)
      .add(dr, { draw: ['0 1', '1 1'], duration: dur * .45 }, dur);
  }
  flight('#fly-a', '#trail-a', 15000, 600);
  flight('#fly-b', '#trail-b', 19000, 6500);

  /* one aircraft circles the tower: far side behind it (smaller, flying left),
     near side in front (larger, flying right) */
  var orbBack = $('orb-back'), orbFront = $('orb-front'), orbit = { t: 0 };
  animate(orbit, {
    t: [0, 1], duration: 18000, loop: true, ease: 'linear',
    onUpdate: function () {
      var a = orbit.t * Math.PI * 2, z = Math.cos(a), x = Math.sin(a) * st.orbitR;
      var y = -590 + 46 * Math.sin(a * 2 + .6) - 30 * z;
      var sc = .62 + .3 * (z + 1), turn = clamp(z * 5, -1, 1);
      var t = 'translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(-7 * Math.cos(a * 2 + .6) * (z > 0 ? 1 : -1)) + ') scale(' + f(sc * turn) + ' ' + f(sc) + ')';
      var front = z > 0;
      (front ? orbFront : orbBack).setAttribute('transform', t);
      orbFront.style.opacity = front ? 1 : 0; orbBack.style.opacity = front ? 0 : 1;
    }
  });

  /* ------------------------------------------------------------ hero: a day flies past, synced to scroll */
  var sunMove = $('sun-move'), moonMove = $('moon-move'), caps = [$('cap1'), $('cap2'), $('cap3')];
  var hero = createTimeline({
    defaults: { ease: 'linear' },
    autoplay: false,
    onUpdate: function (self) {
      var c = self.currentTime;
      var sp = clamp((c - 60) / 500, 0, 1), mp = clamp((c - 500) / 330, 0, 1);
      sunMove.setAttribute('transform', 'translate(0 ' + f(Math.pow(sp, 1.5) * st.H * .78) + ') scale(' + f(1 + sp * .5) + ')');
      moonMove.setAttribute('transform', 'translate(0 ' + f((1 - (1 - Math.pow(1 - mp, 3))) * st.H * .85) + ')');
      caps[0].style.visibility = c < 240 ? 'visible' : 'hidden';
      caps[1].style.visibility = (c > 290 && c < 640) ? 'visible' : 'hidden';
      caps[2].style.visibility = (c > 640 && c < 950) ? 'visible' : 'hidden';
      sceneEl.classList.toggle('is-night', c > 560);
    }
  });
  window.BADebug = { hero: hero };
  hero
    .add('#ringwrap', { scale: [1, 1.55], duration: 1000 }, 0)
    .add('.sky.dusk', { opacity: [0, 1], duration: 210 }, 110)
    .add('#cap1', { opacity: [1, 0], y: [0, -70], duration: 90 }, 140)
    .add('#cap2', { opacity: [0, 1], y: [70, 0], duration: 90 }, 300)
    .add('#land-night, #fore-night', { opacity: [0, 1], duration: 300 }, 360)
    .add('.flyer, .orb, #contrails', { color: ['#1c1c1c', '#eef2ff'], duration: 200 }, 400)
    .add('#ringwrap', { color: ['#2b4d9c', '#6fd3e0'], duration: 250 }, 420)
    .add('.sky.night', { opacity: [0, 1], duration: 240 }, 470)
    .add('#stars', { opacity: [0, 1], duration: 240 }, 500)
    .add('#moon-move', { opacity: [0, 1], duration: 100 }, 510)
    .add('#cap2', { opacity: [1, 0], y: [0, -70], duration: 70 }, 560)
    .add('#cap3', { opacity: [0, 1], y: [70, 0], duration: 90 }, 650)
    .add('#stage', { scale: [1, 1.9], duration: 130, ease: 'in(2)' }, 870)
    .add('#cap3', { opacity: [1, 0], duration: 60 }, 880)
    .add('#iris', { scale: [0, 1], duration: 120, ease: 'in(2)' }, 880);

  /* Scroll position drives the timeline. The hero's travel (its height minus
     one screen) maps to 0..1; a time-corrected lerp eases toward it and always
     lands exactly on the scroll position, at any frame rate. */
  var heroEl = $('hero'), hp = { cur: -1, target: 0, on: false, last: 0 };
  function heroTarget() {
    var travel = heroEl.offsetHeight - window.innerHeight;
    hp.target = travel > 0 ? clamp(-heroEl.getBoundingClientRect().top / travel, 0, 1) : 0;
    if (hp.cur < 0) { hp.cur = hp.target; hero.seek(hp.cur * hero.duration); }
    if (!hp.on && hp.cur !== hp.target) { hp.on = true; hp.last = 0; requestAnimationFrame(heroTick); }
  }
  function heroTick(now) {
    var dt = hp.last ? Math.min(200, now - hp.last) : 16; hp.last = now;
    hp.cur += (hp.target - hp.cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(hp.target - hp.cur) < .0004) hp.cur = hp.target;
    hero.seek(hp.cur * hero.duration);
    if (hp.cur !== hp.target) requestAnimationFrame(heroTick); else hp.on = false;
  }
  window.addEventListener('scroll', heroTarget, { passive: true });
  window.addEventListener('resize', heroTarget);
  heroTarget();

  /* pointer parallax on the hero: two layers, one transform each, one rAF */
  var chartDay = $('chart-day'), par = { x: 0, y: 0, tx: 0, ty: 0, on: false };
  if (window.matchMedia('(pointer:fine)').matches) {
    $('hero').addEventListener('pointermove', function (e) {
      par.tx = e.clientX / window.innerWidth - .5; par.ty = e.clientY / window.innerHeight - .5;
      if (!par.on) { par.on = true; requestAnimationFrame(parTick); }
    });
  }
  function parTick() {
    par.x += (par.tx - par.x) * .08; par.y += (par.ty - par.y) * .08;
    sceneEl.style.transform = 'translate3d(' + f(-par.x * 2 * OVER) + 'px,' + f(-par.y * 2 * OVER) + 'px,0)';
    chartDay.style.transform = 'translate3d(' + f(par.x * 30) + 'px,' + f(par.y * 30) + 'px,0)';
    if (Math.abs(par.tx - par.x) + Math.abs(par.ty - par.y) > .001) requestAnimationFrame(parTick); else par.on = false;
  }

  /* the nav steps aside while you read down a section and returns on the way up */
  var navEl = $('nav'), navY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY, pastHero = y > heroEl.offsetHeight - 40;
    if (Math.abs(y - navY) < 6) return;
    navEl.classList.toggle('away', pastHero && y > navY && !busy);
    navY = y;
  }, { passive: true });

  /* ------------------------------------------------------------ reveals */
  var seen = new IntersectionObserver(function (entries) {
    var batch = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
    if (!batch.length) return;
    batch.forEach(function (el) { seen.unobserve(el); });
    var plain = batch.filter(function (el) { return el.hasAttribute('data-reveal'); });
    if (plain.length) animate(plain, { opacity: [0, 1], y: [44, 0], duration: 850, ease: 'out(4)', delay: stagger(80) });
    batch.filter(function (el) { return el.hasAttribute('data-reveal-split'); }).forEach(function (h) {
      animate(all('.ch', h), { opacity: [0, 1], y: ['100%', '0%'], rotate: [stagger([-18, 18]), 0], duration: 800, ease: 'out(4)', delay: stagger(26) });
    });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  all('[data-reveal], [data-reveal-split]').forEach(function (el) { seen.observe(el); });

  /* ------------------------------------------------------------ the yoke */
  var pad = $('yokepad'), yoke = $('yoke'), pos = { x: 0, y: 0 }, grab = null, touched = false, back = null;
  function lim() { return { x: Math.max(40, pad.clientWidth / 2 - 62), y: Math.max(20, pad.clientHeight / 2 - 40) }; }
  function applyYoke() {
    var l = lim();
    yoke.style.transform = 'translate3d(' + f(pos.x) + 'px,' + f(pos.y) + 'px,0) rotate(' + f(pos.x / l.x * 22) + 'deg)';
    attitude(pos.x / l.x * 45, pos.y / l.y * 20);
  }
  function release() {
    back = animate(pos, { x: 0, y: 0, ease: A.spring({ stiffness: 170, damping: 9 }), onUpdate: applyYoke });
  }
  yoke.addEventListener('pointerdown', function (e) {
    if (back) back.pause();
    touched = true; $('padhint').style.opacity = 0;
    grab = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
    yoke.setPointerCapture(e.pointerId); e.preventDefault();
  });
  yoke.addEventListener('pointermove', function (e) {
    if (!grab) return;
    var l = lim();
    pos.x = clamp(grab.x + e.clientX - grab.px, -l.x, l.x); pos.y = clamp(grab.y + e.clientY - grab.py, -l.y, l.y);
    applyYoke();
  });
  function drop() { if (grab) { grab = null; release(); } }
  yoke.addEventListener('pointerup', drop); yoke.addEventListener('pointercancel', drop);
  yoke.tabIndex = 0; yoke.setAttribute('aria-label', 'Yoke. Arrow keys roll and pitch.');
  yoke.addEventListener('keydown', function (e) {
    var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!k) return;
    e.preventDefault(); if (back) back.pause(); touched = true;
    var l = lim(); pos.x = k[0] * l.x; pos.y = k[1] * l.y; applyYoke();
  });
  yoke.addEventListener('keyup', release);
  /* until someone takes the yoke, the horizon breathes on its own */
  var idle = { t: 0 };
  animate(idle, { t: [0, 1], duration: 11000, loop: true, ease: 'linear', onUpdate: function () {
    if (!touched) attitude(7 * Math.sin(idle.t * 6.283), 3 * Math.sin(idle.t * 12.566 + 1));
  } });

  /* ------------------------------------------------------------ marquee leans with scroll speed */
  var mq = $('marquee'), mrow = mq.firstElementChild, mx = 0, lastY = window.scrollY, vel = 0, lastT = 0, mqOn = false;
  new IntersectionObserver(function (e) { mqOn = e[0].isIntersecting; if (mqOn) { lastT = 0; requestAnimationFrame(mqTick); } }).observe(mq);
  function mqTick(now) {
    if (!mqOn) return;
    var dt = lastT ? Math.min(50, now - lastT) : 16; lastT = now;
    var y = window.scrollY; vel += ((y - lastY) / dt - vel) * .12; lastY = y;
    var half = mrow.scrollWidth / 2;
    mx -= (.06 + Math.abs(vel) * .35) * dt * (vel < -.05 ? -1 : 1);
    if (mx <= -half) mx += half; if (mx > 0) mx -= half;
    mrow.style.transform = 'translate3d(' + f(mx) + 'px,0,0)';
    mq.style.transform = 'skewX(' + f(clamp(vel * -9, -14, 14)) + 'deg)';
    requestAnimationFrame(mqTick);
  }

  /* the horizon between night and paper levels out as it passes */
  animate('#rollplane', { rotate: [-8, 0], ease: 'linear', autoplay: onScroll({ target: '.roll', sync: true }) });

  /* ------------------------------------------------------------ live data */
  var boardSeen = false, dataIn = false, statsDone = false, statsSeen = false;
  function rowsIn() {
    var rows = all('#rows .row');
    if (!rows.length) return;
    animate(rows, { opacity: [0, 1], x: [-28, 0], duration: 520, ease: 'out(3)', delay: stagger(34) });
    animate(all('#rows .bar'), { scaleX: [0, function (el) { return parseFloat(el.style.getPropertyValue('--v')) || 0; }], duration: 900, ease: 'out(4)', delay: stagger(34, { start: 120 }) });
  }
  document.addEventListener('ba:board', function () {
    if (boardSeen && document.activeElement !== $('find')) rowsIn();
  });
  new IntersectionObserver(function (e, io) {
    if (!e[0].isIntersecting) return;
    io.disconnect(); boardSeen = true; rowsIn();
    animate('#flights .strip', { opacity: [0, 1], x: [36, 0], duration: 520, ease: 'out(3)', delay: stagger(40, { start: 150 }) });
  }, { threshold: .05 }).observe($('rows'));
  function countUp() {
    if (statsDone || !statsSeen || !dataIn || !window.BAData) return;
    statsDone = true;
    var s = window.BAData.stats(), o = { week: 0, all: 0, pilots: 0, active: 0 };
    animate(o, { week: s.week, all: s.all, pilots: s.pilots, active: s.active, duration: 1600, ease: 'out(4)', onUpdate: function () {
      $('s-week').textContent = window.BAData.hours(o.week); $('s-all').textContent = window.BAData.hours(o.all);
      $('s-pilots').textContent = Math.round(o.pilots); $('s-active').textContent = Math.round(o.active);
    } });
  }
  document.addEventListener('ba:data', function () { dataIn = true; countUp(); });
  new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); statsSeen = true; countUp(); } }, { threshold: .3 }).observe($('stats'));
  new IntersectionObserver(function (e, io) {
    if (!e[0].isIntersecting) return;
    io.disconnect();
    animate('#week .win', { scaleX: [0, 1], duration: 700, ease: 'out(4)', delay: stagger(28) });
  }, { threshold: .15 }).observe($('week'));

  /* ------------------------------------------------------------ section change: a column wipe */
  var wipe = $('wipe'), cols = all('i', wipe);
  all('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1), target = id === 'top' ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      if (busy) return;
      busy = true; wipe.style.visibility = 'visible';
      cols.forEach(function (c) { c.style.transformOrigin = '50% 100%'; });
      createTimeline({ onComplete: function () { wipe.style.visibility = 'hidden'; busy = false; } })
        .add(cols, { scaleY: [0, 1], duration: 420, ease: 'inOut(3)', delay: stagger(38, { from: 'center' }) }, 0)
        .call(function () {
          var y = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - (id === 'sim' ? 0 : 20);
          window.scrollTo(0, y);
          cols.forEach(function (c) { c.style.transformOrigin = '50% 0%'; });
          if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
        }, 640)
        .add(cols, { scaleY: [1, 0], duration: 460, ease: 'inOut(3)', delay: stagger(38, { from: 'center' }) }, 700);
    });
  });
})();
