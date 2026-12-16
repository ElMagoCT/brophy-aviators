/* The admin console (2026-12-16): whose ID unlocks the simulator, who leads, who
 * is an admin. Opened by signin.js for an admin, on top of the page, inside a
 * shadow root so the page's styles and this one's stay apart. It decides nothing
 * itself: every click is one request to the private server, which checks again
 * that this person is an admin. The kiosk fetches the rules about every 30 s.
 * Text from the server is put on the page with textContent, never as HTML.
 */
(function () {
  'use strict';
  var R = null, X = null, d = null, last = '', busy = false, timer = null, toastT = null, edit = null;
  var $ = function (id) { return R.getElementById(id); };
  var WHAT = [['allow', 'May fly'], ['leader', 'Leader'], ['admin', 'Admin'], ['block', 'Blocked']];
  var HTML =
    '<div class="top"><span class="brand">Brophy Aviators</span><span class="where">Admin console</span><button class="btn small" id="out">Account</button><button class="btn small" id="x">Close</button></div>' +
    '<main><p class="muted" id="load" role="status">Loading...</p><div id="app" hidden>' +
    '<section class="card status" aria-live="polite"><div><span class="dot" id="dot"></span><strong id="sync"></strong></div><div id="facts" class="muted"></div></section>' +
    '<section class="card"><p class="kick magenta">Waiting for approval <span id="waitN"></span></p><p class="muted" id="waitNone">Nobody. When somebody who is not approved scans their ID, they show up here.</p><ul class="list" id="wait"></ul></section>' +
    '<section class="card"><p class="kick">Who may unlock the simulator</p><div class="seg" role="group" aria-label="Who may unlock the simulator"><button type="button" id="mRoster">Everyone on the student list</button><button type="button" id="mApproved">Approved people only</button></div><p class="muted" id="modeHelp"></p><label class="check" id="facL"><input type="checkbox" id="faculty"> Faculty cards (six digits starting with 100) unlock it too</label></section>' +
    '<section class="card"><p class="kick">Add a person</p><form id="addForm" autocomplete="off"></form></section>' +
    '<section class="card"><p class="kick">People <span id="peopleN"></span></p><input id="find" type="search" placeholder="Find a name, ID or email" aria-label="Find a name, ID or email"><ul class="list" id="people"></ul><p class="muted" id="peopleNone"></p>' +
    '<dl class="what"><dt>Admin</dt><dd>Signs in here, changes everything on this page, makes other admins. A leader at the kiosk too.</dd><dt>Leader</dt><dd>Flies. Their ID and the admin password together exit the kiosk.</dd><dt>May fly</dt><dd>Their ID unlocks the simulator.</dd><dt>Blocked</dt><dd>Their ID does not.</dd></dl></section>' +
    '<section class="card"><p class="kick">Last changes</p><ul class="log" id="log"></ul></section></div></main><div id="toast" role="status"></div>';

  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(text, cls, fn) { var b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function choice(v) { var s = make('select'); WHAT.forEach(function (o) { var e = make('option', '', o[1]); e.value = o[0]; s.appendChild(e); }); s.value = v; return s; }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 4500); }
  function valueOf(p) { return p.access === 'block' ? 'block' : p.role === 'admin' || p.role === 'leader' ? p.role : 'allow'; }
  function card(p) { return !!(p.id || p.key); }
  function leads(p) { var v = valueOf(p); return (v === 'admin' || v === 'leader') && card(p); }
  function info(p) { return ((d.kiosk && d.kiosk.people) || []).filter(function (x) { return x.uid === p.uid; })[0] || null; }
  function label(p) { var i = info(p); return p.name || (i && i.name) || (p.id ? 'ID ' + p.id : p.email || 'Somebody'); }
  function grade(g) { return !g ? '' : /grade/i.test(g) ? g : /^\d+$/.test(g) ? g + 'th grade' : g + ' grade'; }
  function when(t) { return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }

  /* ---- the server ---- */
  function out(e) { return e.code === 'login' || e.code === 'not-admin'; }
  function take(j) { d = j; var s = JSON.stringify(j); if (s !== last) { last = s; render(); } }
  function refresh() {
    if (busy || edit) return;
    X.call('console').then(function (j) { if (!busy && !edit) take(j); }, function (e) {
      if (out(e)) X.lost();
      else if (!d) $('load').textContent = e.message + ' Trying again...';
      else { last = ''; $('dot').className = 'dot wait'; $('sync').textContent = 'No connection - this may be out of date'; }
    });
  }
  /* an edit form open for somebody else: never throw away what was typed there */
  function openElse(uid) { if (!edit || edit === uid) return false; toast('Save or cancel the open edit first.'); return true; }
  function send(b) {
    if (busy) return Promise.resolve(false);
    if (openElse(b.uid)) return Promise.resolve(false);
    busy = true; R.host.classList.add('busy'); $('app').inert = true;      /* one change at a time: nothing is dropped unseen */
    return X.call('console', b).then(function (j) {
      busy = false; edit = null; last = '';
      if (j.lost) { X.lost(); return true; }
      var what = j.saved; delete j.saved; take(j); toast('Saved: ' + named(what) + '. The kiosk picks it up within a minute.'); return true;
    }, function (e) {
      busy = false;
      if (out(e)) { X.lost(); return false; }
      toast('Not saved. ' + e.message); if (!edit) render(); return false;
    }).then(function (ok) { R.host.classList.remove('busy'); $('app').inert = false; return ok; });
  }

  /* ---- one person's fields; p = null for a new one ---- */
  function fields(form, p, start, done) {
    var g = make('div', 'add'), inp = {}, s = choice(start), w = make('label', 'f', 'What they may do');
    function field(k, text, attrs, val) {
      var l = make('label', 'f', text), i = make('input');
      Object.keys(attrs).forEach(function (a) { i.setAttribute(a, attrs[a]); });
      i.value = val || ''; l.appendChild(i); g.appendChild(l); inp[k] = i; return l;
    }
    w.appendChild(s); g.appendChild(w);
    var idL = field('id', 'ID', { inputmode: 'numeric', maxlength: 20 }, p && p.id);
    field('name', 'Name', { maxlength: 40 }, p && p.name);
    var mailL = field('email', 'Google email', { type: 'email', maxlength: 120 }, p && p.email);
    var note = make('p', 'muted small'), acts = make('div', 'acts'), ok = make('button', 'btn solid', p ? 'Save' : 'Add');
    ok.type = 'submit'; acts.appendChild(ok);
    if (p) acts.appendChild(button('Cancel', 'btn', function () { edit = null; render(); }));
    function follow() {
      var a = s.value === 'admin';
      mailL.hidden = !a && !(p && p.email); inp.email.disabled = mailL.hidden; inp.email.required = a; inp.id.required = !a && !(p && card(p));
      idL.firstChild.textContent = 'Student or faculty ID' + (inp.id.required ? '' : ' (optional)');
      note.textContent = a ? 'They sign in with that Google account. With an ID as well, their card can exit the kiosk.' : p ? '' : 'A student\'s name fills itself in. Give a name for anybody else.';
    }
    s.addEventListener('change', follow); follow();
    form.textContent = ''; if (p) form.appendChild(make('b', 'ed', label(p)));
    form.appendChild(g); form.appendChild(note); form.appendChild(acts);
    form.onsubmit = function (e) {
      e.preventDefault();
      if (p && ((p.id && !inp.id.value.trim()) || (p.name && !inp.name.value.trim()) || (p.email && !inp.email.value.trim()))) { toast('Not saved. A field cannot be emptied here: type the new value, or remove the person and add them again.'); return; }
      var b = { op: 'set', what: s.value, name: inp.name.value };
      if (p) b.uid = p.uid;
      if (inp.id.value && !(p && inp.id.value === p.id)) b.id = inp.id.value;
      if (!mailL.hidden && inp.email.value) b.email = inp.email.value.trim();
      done(b);
    };
  }
  /* the questions before a change that would surprise somebody */
  function sure(p, what, name) {
    var n = d.rules.people.filter(leads);
    if (p && n.length === 1 && n[0].uid === p.uid && what !== 'leader' && what !== 'admin' &&
      !window.confirm('This is the only person whose card can exit the kiosk. Without one, the admin password alone exits it. Go on?')) return false;
    if (what === 'admin' && !(p && valueOf(p) === 'admin')) return window.confirm('Make ' + (name || (p && label(p)) || 'this person') + ' an admin? They can then change everything here, the other admins included.');
    if (p && what !== 'admin' && valueOf(p) === 'admin' && p.email === d.me.email) return window.confirm('That is you. You will not be able to open this console any more. Go on?');
    return true;
  }
  function addForm() {
    fields($('addForm'), null, 'allow', function (b) { if (d && sure(null, b.what, b.name || b.email)) send(b).then(function (ok) { if (ok) addForm(); }); });
  }
  function openEdit(li, p, v) {
    if (openElse(p.uid)) return false;
    edit = p.uid; li.textContent = ''; li.className = 'editing';
    var f = make('form', 'editf'); f.setAttribute('autocomplete', 'off'); li.appendChild(f);
    fields(f, p, v, function (b) { if (sure(p, b.what)) send(b); });
    (f.querySelector('input[required]') || f.querySelector('select')).focus();
  }

  /* ---- drawing ---- */
  function render() {
    if (edit || !d) return;
    var r = d.rules, k = d.kiosk, ap = r.mode === 'approved', ul;
    $('load').hidden = true; $('app').hidden = false;
    $('mRoster').setAttribute('aria-pressed', String(!ap)); $('mApproved').setAttribute('aria-pressed', String(ap));
    $('modeHelp').textContent = ap
      ? 'Only the people below can unlock the simulator, teachers included. Anybody else who scans is refused and shows up under "Waiting for approval".'
      : 'Every student on the school list can unlock the simulator, except the people blocked below.';
    $('facL').hidden = ap; $('faculty').checked = r.faculty !== false;
    var got = k && d.head && k.applied === d.head, seen = k && k.seen ? Date.parse(k.seen) : 0, quiet = k && Date.now() - seen > 2.2 * 3600000;
    $('dot').className = 'dot ' + (got && !quiet ? 'ok' : 'wait');
    $('sync').textContent = !k ? 'The kiosk has not reported yet' : quiet ? 'The kiosk is off or offline' + (seen ? ' since about ' + when(seen) : '') + (got ? '' : '. It gets the last change when it is back') : got ? 'The kiosk is using these rules' : 'The kiosk has not picked up the last change yet';
    $('facts').textContent = k ? k.roster + ' students on the list' : '';

    var reqs = ((k && k.requests) || []).filter(function (q) { return !r.people.some(function (p) { return p.key === q.key; }); });
    ul = $('wait'); ul.textContent = '';
    reqs.forEach(function (q) {
      var li = make('li'), w = make('div', 'who');
      w.appendChild(make('b', '', q.name));
      w.appendChild(make('span', '', [grade(q.grade), 'scanned ' + when(q.at), q.count > 1 ? q.count + ' times' : ''].filter(Boolean).join(', ')));
      li.appendChild(w);
      [['Allow', 'btn solid', 'allow'], ['Block', 'btn red', 'block']].forEach(function (b) {
        li.appendChild(button(b[0], b[1], function () {
          var name = q.name;
          if (/^f_/.test(q.key)) { name = window.prompt('Whose faculty card is this? (their name)', ''); if (name === null) return; name = name.trim() || q.name; }
          send({ op: 'set', key: q.key, name: name, what: b[2] });
        }));
      });
      ul.appendChild(li);
    });
    $('waitN').textContent = reqs.length ? '(' + reqs.length + ')' : ''; $('waitNone').hidden = reqs.length > 0;
    people();
    ul = $('log'); ul.textContent = '';
    d.log.forEach(function (c) { var li = make('li'); li.appendChild(make('time', '', when(c.at))); li.appendChild(document.createTextNode(named(c.text))); ul.appendChild(li); });
  }
  /* the log keeps IDs where no name was typed; show the name when the kiosk knows it */
  function named(t) { return t.replace(/\bID ([0-9A-Z]{4,20})\b/g, function (m, id) { var p = d.rules.people.filter(function (x) { return x.id === id; })[0]; return p ? label(p) : m; }); }
  function people() {
    var f = $('find').value.trim().toLowerCase(), order = { admin: 0, leader: 1, allow: 2, block: 3 }, all = d.rules.people, ul = $('people');
    var list = all.slice().sort(function (a, b) { return order[valueOf(a)] - order[valueOf(b)] || label(a).localeCompare(label(b)); })
      .filter(function (p) { return !f || [label(p), p.id, p.email].join(' ').toLowerCase().indexOf(f) >= 0; });
    ul.textContent = '';
    list.forEach(function (p) {
      var i = info(p), li = make('li'), w = make('div', 'who'), name = label(p), v = valueOf(p), s = choice(v);
      w.appendChild(make('b', '', name));
      w.appendChild(make('span', '', [p.email, p.id ? 'ID ' + p.id : p.key ? 'card known' : '', i && grade(i.grade)].filter(Boolean).join(', ')));
      if (!card(p)) w.appendChild(make('span', 'note', 'No ID yet: their card does nothing at the kiosk. Edit to add it.'));
      if (i && i.dup) w.appendChild(make('span', 'warn', 'Listed twice: a newer line for the same card counts, not this one. Remove it.'));
      if (i && !i.known && p.id) w.appendChild(make('span', p.name && !leads(p) ? 'note' : 'warn', 'Not on the student list. Fine for a teacher or visitor' + (p.name ? '' : ' (give a name)') + ', otherwise check the ID.' + (leads(p) ? ' Their card has to be scanned at the kiosk once before it counts for the exit.' : '')));
      if (i && !i.known && p.key) w.appendChild(make('span', 'warn', 'The kiosk does not know this card any more. Edit and type the ID.'));
      li.appendChild(w);
      s.setAttribute('aria-label', 'What ' + name + ' may do');
      s.addEventListener('change', function () {
        if (edit) { openElse(p.uid); s.value = v; return; }
        if (s.value === 'admin' && !p.email) { openEdit(li, p, 'admin'); return; }
        if (!sure(p, s.value)) { s.value = v; return; }
        send({ op: 'set', uid: p.uid, what: s.value });
      });
      li.appendChild(s);
      li.appendChild(button('Edit', 'btn small', function () { openEdit(li, p, v); }));
      li.appendChild(button('Remove', 'btn red small', function () {
        if (openElse(p.uid) || !sure(p, '') || !window.confirm('Remove ' + name + ' from this list? ' + (d.rules.mode === 'approved' ? 'They will not be able to fly.' : 'A student can then fly like any other.'))) return;
        send({ op: 'remove', uid: p.uid });
      }));
      ul.appendChild(li);
    });
    $('peopleN').textContent = '(' + all.length + ')';
    $('peopleNone').textContent = list.length ? '' : all.length ? 'Nobody matches.' : 'Nobody yet.';
  }

  window.BAConsole = {
    start: function (host, opts) {
      X = opts; d = null; last = ''; edit = null; busy = false; host.textContent = '';
      var h = make('div'), l = make('link'); host.appendChild(h); R = h.attachShadow({ mode: 'open' });
      R.innerHTML = HTML; l.rel = 'stylesheet'; l.href = X.css; R.insertBefore(l, R.firstChild);
      $('x').addEventListener('click', X.close); $('out').addEventListener('click', function () { X.lost('account'); });
      $('mRoster').addEventListener('click', function () { if (d.rules.mode !== 'roster') send({ op: 'mode', mode: 'roster' }); });
      $('mApproved').addEventListener('click', function () {
        if (d.rules.mode === 'approved') return;
        var n = d.rules.people.filter(function (p) { return p.access !== 'block' && card(p); }).length;
        if (window.confirm('From now on only approved people can unlock the simulator. So far that is ' + n + '. Go on?')) send({ op: 'mode', mode: 'approved' });
      });
      $('faculty').addEventListener('change', function () { if (openElse('')) { $('faculty').checked = d.rules.faculty !== false; return; } send({ op: 'faculty', on: $('faculty').checked }); });
      $('find').addEventListener('input', function () { if (d && !edit) people(); });
      addForm(); refresh(); clearInterval(timer);
      timer = setInterval(function () { if (!document.hidden && !(R.activeElement && R.activeElement.closest('#people select'))) refresh(); }, 20000);
    },
    stop: function () { clearInterval(timer); }
  };
})();
