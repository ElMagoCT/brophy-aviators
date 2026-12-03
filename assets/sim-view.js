/* Brophy Aviators - the 3D block model of the rig in the simulator section.
 *
 * assets/sim3d.js is the kiosk's viewer, copied unchanged from the kiosk repo
 * (one dependency-free file, 2D canvas, no network). This file only places it:
 *   - mounts it when the panel is near the screen and stops it when it is far
 *     away, so it costs nothing while the hero is animating
 *   - builds the part buttons from view.groups()
 *   - keeps the page scrollable: the viewer zooms on the wheel and takes every
 *     touch, which on a long page would trap the scroll, so here the wheel is
 *     left to the page and a vertical swipe scrolls (a sideways drag turns it)
 *   - no auto-spin with reduced motion or ?still
 */
(function () {
  'use strict';
  var canvas = document.getElementById('rig3d'), box = document.getElementById('rigparts');
  if (!canvas || !box || !window.Sim3D) return;
  var still = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]still\b/.test(location.search);
  var view = null, cur = null, buttons = {};
  var LONG = 36e5;   /* a picked part stays picked */

  function label(g) { return g.name.split(':')[0].split(' (')[0]; }
  function pick(id) {
    cur = (cur === id) ? null : id;
    Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-pressed', String(k === cur)); });
    if (view) { if (cur) view.focus(cur, LONG); else view.focus(null); }
  }
  function mount() {
    if (view) return;
    view = window.Sim3D.mount(canvas, { spin: !still, labels: true, yaw: 6.1, pitch: 0.5, distance: canvas.clientWidth < 520 ? 5.8 : 6, font: "'Share Tech Mono', Consolas, monospace" });
    canvas.style.touchAction = 'pan-y';
    if (cur) view.focus(cur, LONG);
    if (!box.children.length) {
      view.groups().forEach(function (g) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = label(g); b.title = g.name; b.style.borderColor = g.color;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { pick(g.id); });
        buttons[g.id] = b; box.appendChild(b);
      });
    }
  }
  /* zoom buttons: the page keeps the wheel, so zooming is two buttons */
  Array.prototype.forEach.call(document.querySelectorAll('[data-rigzoom]'), function (b) {
    b.addEventListener('click', function () { if (view && view.zoom) view.zoom(parseFloat(b.getAttribute('data-rigzoom'))); });
  });
  function unmount() { if (view) { view.stop(); view = null; } }

  /* the page keeps the wheel; a touch the browser turns into a scroll ends the drag */
  canvas.parentNode.addEventListener('wheel', function (e) { if (e.target === canvas) e.stopPropagation(); }, true);
  canvas.addEventListener('pointercancel', function () { window.dispatchEvent(new Event('pointerup')); });
  canvas.addEventListener('pointerdown', function () {
    if (!cur) return;                      /* turning it by hand lets go of the picked part, as the viewer does */
    cur = null; Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-pressed', 'false'); });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) mount(); else unmount(); }, { rootMargin: '300px 0px' }).observe(canvas);
  } else mount();
})();