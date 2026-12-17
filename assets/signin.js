/* Sign in with Google (2026-12-16). Same pattern as the FPV Club's site: the page
 * is public and holds no secret; the private server (repo brophy-aviators-api, on
 * Netlify) checks Google's answer and says who it is. An admin gets the console
 * (assets/admin.js) on top of the page; everybody else just stays on the page,
 * signed in. No server = no button, nothing else changes.
 *
 * The session is kept in this tab, or on the device with "Stay signed in" (30
 * days). What somebody may do is decided on the server on every call, never here.
 */
(function () {
  'use strict';
  var C = window.BA_CONFIG || {}, KEY = 'ba.auth.v1', GSI = 'https://accounts.google.com/gsi/client', V = '20261216d';
  var API = C.API_URL || '', btn = document.getElementById('signin'), me = null, cfg = null, dlg = null, conDlg = null, loading = false;
  if (!btn) return;
  /* a test server, only for a page served from this computer */
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { try { API = localStorage.getItem('ba.dev.api') || API; } catch (e) {} }
  if (!API) return;

  function stores() { var l = []; try { l.push(sessionStorage); } catch (e) {} try { l.push(localStorage); } catch (e) {} return l; }
  function read() {
    var j = null;
    stores().some(function (s) { try { j = JSON.parse(s.getItem(KEY)); } catch (e) { j = null; } return !!j; });
    return j && j.exp > Date.now() ? j : null;
  }
  function forget() { stores().forEach(function (s) { try { s.removeItem(KEY); } catch (e) {} }); me = null; }
  function keep(j, long) { forget(); try { (long ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(j)); } catch (e) {} }

  /* one call to the server; an error carries the server's words and code */
  function call(path, body) {
    var s = read(), h = {};
    if (s) h['X-Token'] = s.token;
    if (body) h['Content-Type'] = 'application/json';
    return fetch(API + '/api/' + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', credentials: 'omit' })
      .catch(function () { var e = new Error('Could not reach the server. Check the connection.'); e.code = 'net'; throw e; })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j.ok) return j;
          var e = new Error(j.error || 'The server had a problem (' + r.status + ').'); e.code = j.code || '';
          if (e.code === 'login') { forget(); paint(); }
          throw e;
        });
      });
  }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(text, cls, fn) { var b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function paint() { btn.hidden = false; btn.textContent = me ? (me.admin ? 'Admin' : me.name.split(' ')[0]) : 'Sign in'; }

  function google() {
    return new Promise(function (ok, no) {
      function id() { var G = window.google; return G && G.accounts && G.accounts.id; }
      if (id()) { ok(id()); return; }
      var s = make('script'), t = setTimeout(function () { no(new Error('blocked')); }, 12000);
      s.src = GSI; s.async = true;
      s.onload = function () { clearTimeout(t); if (id()) ok(id()); else no(new Error('blocked')); };
      s.onerror = function () { clearTimeout(t); s.remove(); no(new Error('blocked')); };
      document.head.appendChild(s);
    });
  }

  /* the small sheet: sign in, or who you are */
  function sheet() {
    if (!dlg) {
      dlg = make('dialog', 'sign'); dlg.setAttribute('aria-labelledby', 'signT'); document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    dlg.textContent = '';
    var box = make('div', 'in'), h = make('h2', '', me ? me.name : 'Sign in'), msg = make('p', 'msg');
    h.id = 'signT'; msg.setAttribute('role', 'status'); box.appendChild(h);
    if (me) {
      box.appendChild(make('p', '', 'Signed in as ' + me.email));
      if (me.admin) box.appendChild(button('Open the admin console', 'btn solid', function () { dlg.close(); openConsole(); }));
      box.appendChild(button('Sign out', 'btn', function () { forget(); if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect(); paint(); dlg.close(); }));
    } else {
      box.appendChild(make('p', '', 'Use your school Google account.'));
      var g = make('div', 'g'), l = make('label', 'stay'), c = make('input');
      c.type = 'checkbox'; l.appendChild(c); l.appendChild(make('span', '', 'Stay signed in on this device. Not on a shared computer.'));
      box.appendChild(g); box.appendChild(l); msg.textContent = 'Loading Google...';
      google().then(function (id) {
        msg.textContent = '';
        id.initialize({
          client_id: cfg.clientId, auto_select: false, callback: function (r) {
            var long = c.checked; msg.textContent = 'Signing in...';
            call('signin', { credential: r.credential, keep: long }).then(function (j) {
              keep({ token: j.token, exp: j.exp }, long); me = j.user; paint();
              if (me.admin) { dlg.close(); openConsole(); } else sheet();
            })['catch'](function (e) { msg.textContent = e.message; });
          }
        });
        id.renderButton(g, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 280 });
      })['catch'](function () { msg.textContent = 'Google sign-in is blocked on this network or browser.'; });
    }
    box.appendChild(msg); box.appendChild(button('Close', 'close', function () { dlg.close(); }));
    dlg.appendChild(box); if (!dlg.open) dlg.showModal();
  }

  function ended() { document.documentElement.style.overflow = ''; window.BAConsole.stop(); }
  function shut() { conDlg.close(); ended(); }
  function openConsole() {
    function go() {
      if (!conDlg) {
        conDlg = make('dialog', 'console'); conDlg.setAttribute('aria-label', 'Admin console'); document.body.appendChild(conDlg);
        conDlg.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });      /* Escape */
        /* can come late, when the console is open again: then it is not about this one */
        conDlg.addEventListener('close', function () { if (!conDlg.open) ended(); });
      }
      if (conDlg.open) return;
      document.documentElement.style.overflow = 'hidden'; conDlg.showModal();
      window.BAConsole.start(conDlg, {
        call: call, css: 'assets/admin.css?v=' + V,
        close: shut,
        /* why: 'account' = asked for the sheet; otherwise the server said no */
        lost: function (why) { shut(); if (me && why !== 'account') me.admin = false; paint(); sheet(); }
      });
    }
    if (window.BAConsole) { go(); return; }
    if (loading) return;
    loading = true;
    var s = make('script'); s.src = 'assets/admin.js?v=' + V;
    s.onload = function () { loading = false; go(); };
    s.onerror = function () { loading = false; s.remove(); window.alert('The console could not be loaded. Check the connection and try again.'); };
    document.head.appendChild(s);
  }

  btn.addEventListener('click', function () { if (me && me.admin) openConsole(); else sheet(); });
  call('config').then(function (c) {
    if (!c.ready) return;
    cfg = c;
    if (!read()) { paint(); return; }
    return call('me').then(function (j) { me = j.user; paint(); }, function () { paint(); });
  })['catch'](function () { /* no server: the page is what it was */ });
})();
