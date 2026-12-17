/* The admin console (2026-12-16): whose ID unlocks the simulator, who leads, who
 * is an admin. Opened by signin.js for an admin, on top of the page, inside a
 * shadow root so the page's styles and this one's stay apart. It decides nothing
 * itself: every click is one request to the private server, which checks again
 * that this person is an admin. The kiosk fetches the rules about every 30 s.
 * The search asks the server too: the student list never comes to this page whole.
 * Text from the server is put on the page with textContent, never as HTML.
 */
(function () {
  'use strict';
  var R = null, X = null, d = null, last = '', busy = false, timer = null, toastT = null, edit = null, only = '';
  var S = { seq: 0, t: null, max: 25, asked: '', hits: [], total: 0, err: '', on: false };      /* the search */
  var $ = function (id) { return R.getElementById(id); };
  var WHAT = [['allow', 'May fly'], ['leader', 'Leader'], ['admin', 'Admin'], ['block', 'Blocked']];
  var HTML =
    '<div class="top"><span class="brand">Brophy Aviators</span><span class="where">Admin console</span><button class="btn small" id="out">Account</button><button class="btn small" id="x">Close</button></div>' +
    '<main><p class="muted" id="load" role="status">Loading...</p><div id="app" hidden>' +
    '<section class="card status" aria-live="polite"><div><span class="dot" id="dot"></span><strong id="sync"></strong></div><div id="facts" class="muted"></div></section>' +
    '<section class="card"><p class="kick magenta">Waiting for approval <span id="waitN"></span></p><p class="muted" id="waitNone">Nobody. When somebody who is not approved scans their ID, they show up here.</p><ul class="list" id="wait"></ul></section>' +
    '<section class="card"><p class="kick">Find or add a person</p><form id="seek" role="search" autocomplete="off"><input id="q" type="search" placeholder="Type a name" aria-label="Type a name" maxlength="60" spellcheck="false" autocapitalize="off"></form>' +
    '<p class="muted small" id="qn" role="status"></p><ul class="list" id="hits"></ul><button type="button" class="btn small" id="more" hidden>Show more</button>' +
    '<details id="manual"><summary>Add a teacher, a visitor or a card by its number</summary><form id="addForm" autocomplete="off"></form></details></section>' +
    '<section class="card"><p class="kick">Who may unlock the simulator</p><div class="seg" role="group" aria-label="Who may unlock the simulator"><button type="button" id="mRoster">Everyone on the student list</button><button type="button" id="mApproved">Approved people only</button></div><p class="muted" id="modeHelp"></p><label class="check" id="facL"><input type="checkbox" id="faculty"> Faculty cards (six digits starting with 100) unlock it too</label></section>' +
    '<section class="card"><p class="kick">People on the list <span id="peopleN"></span></p><div class="chips" id="chips" role="group" aria-label="Show only"></div><input id="find" type="search" placeholder="Find a name or email" aria-label="Find a name or email"><ul class="list" id="people"></ul><p class="muted" id="peopleNone"></p>' +
    '<dl class="what"><dt>Admin</dt><dd>Signs in here, changes everything on this page, makes other admins. A leader at the kiosk too.</dd><dt>Leader</dt><dd>Flies. Their ID and the admin password together exit the kiosk.</dd><dt>May fly</dt><dd>Their ID unlocks the simulator.</dd><dt>Blocked</dt><dd>Their ID does not.</dd></dl></section>' +
    '<section class="card"><p class="kick">Last changes</p><ul class="log" id="log"></ul></section></div></main><div id="toast" role="status"></div>';

  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(text, cls, fn) { var b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function choice(v) { var s = make('select'); WHAT.forEach(function (o) { var e = make('option', '', o[1]); e.value = o[0]; s.appendChild(e); }); s.value = v; return s; }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 4500); }
  function valueOf(p) { return p.access === 'block' ? 'block' : p.role === 'admin' || p.role === 'leader' ? p.role : 'allow'; }
  function card(p) { return !!p.card; }      /* the server never sends the number itself */
  function leads(p) { var v = valueOf(p); return (v === 'admin' || v === 'leader') && card(p); }
  function info(p) { return ((d.kiosk && d.kiosk.people) || []).filter(function (x) { return x.uid === p.uid; })[0] || null; }
  function who(p) { return (d.who && d.who[p.uid]) || null; }
  function label(p) { var i = info(p), f = who(p); return (f && f.name) || p.name || (i && i.name) || p.email || 'Somebody without a name'; }
  function plain(s) { s = String(s || ''); return (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).toLowerCase().replace(/['\u2019\u2018`]/g, '').replace(/,/g, ' ').trim(); }
  function fits(p, words) { var t = plain([label(p), p.name, p.email].join(' ')); return words.every(function (x) { return t.indexOf(x) >= 0; }); }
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
    if (openElse(b.uid || (b.key ? 'key:' + b.key : ''))) return Promise.resolve(false);
    busy = true; R.host.classList.add('busy'); $('app').inert = true;      /* one change at a time: nothing is dropped unseen */
    return X.call('console', b).then(function (j) {
      busy = false; edit = null; last = '';
      if (j.lost) { X.lost(); return true; }
      var what = j.saved; delete j.saved; take(j); toast('Saved: ' + what + '. The kiosk picks it up within a minute.'); return true;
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
    var idL = field('id', 'ID', { inputmode: 'numeric', maxlength: 20 }, '');
    field('name', 'Name', { maxlength: 40 }, p && p.name); if (!p) inp.name.required = true;
    var mailL = field('email', 'Google email', { type: 'email', maxlength: 120 }, p && p.email);
    var note = make('p', 'muted small'), acts = make('div', 'acts'), ok = make('button', 'btn solid', p ? 'Save' : 'Add');
    ok.type = 'submit'; acts.appendChild(ok);
    if (p) acts.appendChild(button('Cancel', 'btn', function () { edit = null; render(); }));
    function follow() {
      var a = s.value === 'admin';
      mailL.hidden = !a && !(p && p.email); inp.email.disabled = mailL.hidden; inp.email.required = a; inp.id.required = !a && !(p && card(p));
      idL.firstChild.textContent = p && card(p) ? 'New ID number (empty = keep the card they have)' : 'Student or faculty ID' + (inp.id.required ? '' : ' (optional)');
      note.textContent = a ? 'They sign in with that Google account. With an ID as well, their card can exit the kiosk.' : p ? '' : 'For students, the search above is easier. The number is not shown again after you add it.';
    }
    s.addEventListener('change', follow); follow();
    form.textContent = ''; if (p) form.appendChild(make('b', 'ed', label(p)));
    form.appendChild(g); form.appendChild(note); form.appendChild(acts);
    form.onsubmit = function (e) {
      e.preventDefault();
      if (p && ((p.name && !inp.name.value.trim()) || (p.email && !inp.email.value.trim()))) { toast('Not saved. A field cannot be emptied here: type the new value, or remove the person and add them again.'); return; }
      var b = { op: 'set', what: s.value, name: inp.name.value };
      if (p) b.uid = p.uid;
      if (inp.id.value.trim()) b.id = inp.id.value;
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
  /* a student from the search becomes an admin: only the email is missing */
  function openMail(li, h) {
    var id = 'key:' + h.key; if (openElse(id)) return;
    edit = id; li.textContent = ''; li.className = 'editing';
    var f = make('form', 'editf'), l = make('label', 'f', 'Their school Google email'), i = make('input'), acts = make('div', 'acts'), ok = make('button', 'btn solid', 'Make admin');
    f.setAttribute('autocomplete', 'off'); i.type = 'email'; i.required = true; i.maxLength = 120; l.appendChild(i); ok.type = 'submit';
    acts.appendChild(ok); acts.appendChild(button('Cancel', 'btn', function () { edit = null; render(); }));
    f.appendChild(make('b', 'ed', h.name)); f.appendChild(l); f.appendChild(make('p', 'muted small', 'They sign in to this page with that account, and their card counts as a leader\'s at the kiosk.')); f.appendChild(acts);
    f.onsubmit = function (e) { e.preventDefault(); if (sure(null, 'admin', h.name)) send({ op: 'set', key: h.key, what: 'admin', email: i.value.trim() }).then(again); };
    li.appendChild(f); i.focus();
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
      ? 'Only the people on the list below can unlock the simulator, teachers included. Anybody else who scans is refused and shows up under "Waiting for approval".'
      : 'Every student on the school list can unlock the simulator, except the people you block.';
    $('facL').hidden = ap; $('faculty').checked = r.faculty !== false;
    var got = k && d.head && k.applied === d.head, seen = k && k.seen ? Date.parse(k.seen) : 0, quiet = k && Date.now() - seen > 2.2 * 3600000;
    $('dot').className = 'dot ' + (got && !quiet ? 'ok' : 'wait');
    $('sync').textContent = !k ? 'The kiosk has not reported yet' : quiet ? 'The kiosk is off or offline' + (seen ? ' since about ' + when(seen) : '') + (got ? '' : '. It gets the last change when it is back') : got ? 'The kiosk is using these rules' : 'The kiosk has not picked up the last change yet';
    $('facts').textContent = k ? k.roster + ' students on the list' : '';

    var reqs = ((k && k.requests) || []).filter(function (q) { return !r.people.some(function (p) { return p.key === q.key; }); });
    ul = $('wait'); ul.textContent = '';
    reqs.forEach(function (q) {
      var li = make('li'), w = make('div', 'who');
      w.appendChild(make('b', '', q.full || q.name));
      w.appendChild(make('span', '', ['scanned ' + when(q.at), q.count > 1 ? q.count + ' times' : ''].filter(Boolean).join(', ')));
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
    people(); drawHits();
    ul = $('log'); ul.textContent = '';
    d.log.forEach(function (c) { var li = make('li'); li.appendChild(make('time', '', when(c.at))); li.appendChild(document.createTextNode(c.text)); ul.appendChild(li); });
  }
  function people() {
    var f = plain($('find').value).split(/\s+/), order = { admin: 0, leader: 1, allow: 2, block: 3 }, all = d.rules.people, ul = $('people');
    var list = all.slice().sort(function (a, b) { return order[valueOf(a)] - order[valueOf(b)] || label(a).localeCompare(label(b)); })
      .filter(function (p) { return (!only || valueOf(p) === only) && fits(p, f); });
    ul.textContent = ''; list.forEach(function (p) { ul.appendChild(personRow(p)); });
    $('peopleN').textContent = '(' + all.length + ')';
    $('peopleNone').textContent = list.length ? '' : all.length ? 'Nobody matches.' : 'Nobody yet.';
    var c = $('chips'); c.textContent = '';
    [['', 'All'], ['admin', 'Admins'], ['leader', 'Leaders'], ['allow', 'May fly'], ['block', 'Blocked']].forEach(function (o) {
      var n = all.filter(function (p) { return !o[0] || valueOf(p) === o[0]; }).length, b = button(o[1] + ' ' + n, 'chip', function () { if (edit) { openElse(''); return; } only = o[0]; people(); $('chips').querySelector('[aria-pressed=true]').focus(); });
      b.setAttribute('aria-pressed', String(only === o[0])); c.appendChild(b);
    });
  }
  function personRow(p) {
    var i = info(p), li = make('li'), w = make('div', 'who'), name = label(p), v = valueOf(p), s = choice(v);
    w.appendChild(make('b', '', name));
    if (p.email && p.email !== name) w.appendChild(make('span', '', p.email));
    if (!card(p)) w.appendChild(make('span', 'note', 'No ID yet: their card does nothing at the kiosk. Edit to add it.'));
    if (i && i.dup) w.appendChild(make('span', 'warn', 'Listed twice: a newer line for the same card counts, not this one. Remove it.'));
    if (i && !i.known && p.card === 'id') w.appendChild(make('span', p.name && !leads(p) ? 'note' : 'warn', 'Not on the student list. Fine for a teacher or visitor' + (p.name ? '' : ' (give a name)') + ', otherwise check the ID.' + (leads(p) ? ' Their card has to be scanned at the kiosk once before it counts for the exit.' : '')));
    if (i && !i.known && p.card === 'key') w.appendChild(make('span', 'warn', 'The kiosk does not know this card any more. Edit and type the ID.'));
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
    return li;
  }

  /* ---- the search: students by name, and whoever is on the list already ---- */
  function ruleOf(key) {
    var ks = ((d.kiosk && d.kiosk.people) || []).filter(function (x) { return x.key === key; });      /* can be two lines for one card */
    return d.rules.people.filter(function (p) { return p.key === key || ks.some(function (k) { return p.uid === k.uid; }); })[0] || null;
  }
  /* ready for the next name; not on a phone, where the keyboard would jump up */
  function again(ok) { if (ok && R && window.matchMedia('(hover:hover)').matches) { $('q').focus(); $('q').select(); } }
  function seek(wait) {
    var q = $('q').value.trim(), n = ++S.seq;
    clearTimeout(S.t); openElse('');      /* the results wait behind an open edit: say so */
    if (q !== S.asked) { S.max = 25; S.asked = q; S.hits = []; S.total = 0; S.err = ''; }      /* never old names under a new search */
    S.on = q.length > 1;
    if (!S.on || /^\d{4,}$/.test(q)) { S.hits = []; S.total = 0; S.err = ''; S.busy = false; drawHits(); return; }
    S.busy = true; drawHits();
    S.t = setTimeout(function () {
      X.call('people', { q: q, max: S.max }).then(function (j) {
        if (n !== S.seq) return;
        S.busy = false; S.err = ''; S.hits = j.hits; S.total = j.total; if (d) d.list = j.list; drawHits();
      }, function (e) {
        if (n !== S.seq) return;
        S.busy = false; if (out(e)) { X.lost(); return; }
        S.err = e.message; S.hits = []; S.total = 0; drawHits();
      });
    }, wait);
  }
  function drawHits() {
    if (edit || !d) return;
    var ul = $('hits'), q = plain($('q').value), num = /^\d{4,}$/.test(q), words = q.split(/\s+/), ap = d.rules.mode === 'approved', shown = {}, say = '';
    ul.textContent = '';
    if (S.on) {
      S.hits.forEach(function (h) {
        var p = ruleOf(h.key), li = p ? personRow(p) : studentRow(h, ap), w = li.firstChild;
        if (p) shown[p.uid] = true;
        if (h.twin) w.appendChild(make('span', 'warn', 'More than one student has this name, and only their cards tell them apart. Add the right one by card number below.'));
        if (h.close) w.appendChild(make('span', 'note', 'Similar name'));
        ul.appendChild(li);
      });
      /* teachers, visitors, emails: only the list knows them */
      var more = !q || num ? [] : d.rules.people.filter(function (p) { return !shown[p.uid] && fits(p, words); });
      more.forEach(function (p) { ul.appendChild(personRow(p)); });
      var st = d.list ? d.list.state : 'none', n = S.hits.length + more.length;
      if (S.busy && !n) say = 'Searching...';
      else if (num) say = 'Search by name. ID numbers are not shown here; to add a card by its number, use the form below.';
      else if (S.err) say = S.err;
      else if (st === 'none') say = 'The kiosk has not sent the student names yet. Until then, add people by ID below.';
      else if (st === 'old') say = 'The server has a new key, so the kiosk has to send the student names again. It does that within an hour of being on.';
      else if (st === 'bad') say = 'The student names could not be read just now. Try again in a minute.';
      else if (!n) say = 'Nobody by that name. Check the spelling, or add them below.';
      else say = S.total > S.hits.length ? 'Showing ' + S.hits.length + ' of ' + S.total + ' students. Type more of the name to narrow it down.' : n === 1 ? '1 person' : n + ' people';
      var un = d.rules.people.filter(function (p) { return p.card === 'id' && !info(p); }).length;
      if (un && S.hits.some(function (h) { return !ruleOf(h.key); })) say += (/\.$/.test(say) ? ' ' : '. ') + (un === 1 ? '1 card on the list is' : un + ' cards on the list are') + ' not matched to a name yet (the kiosk does that). Check the list below before you change a student.';
    } else say = 'First name, last name or part of it. Nicknames and small typos are fine.';
    $('qn').textContent = say; $('more').hidden = !(S.on && S.total > S.hits.length && S.hits.length < 400);
  }
  function studentRow(h, ap) {
    var li = make('li'), w = make('div', 'who'), wait = ((d.kiosk && d.kiosk.requests) || []).some(function (q) { return q.key === h.key; });
    w.appendChild(make('b', '', h.name));
    w.appendChild(make('span', '', ap ? (wait ? 'Waiting for approval' : 'Not approved') : 'May fly, like every student'));
    li.appendChild(w); if (h.twin) return li;      /* no buttons: it could be the wrong one of the two */
    [[ap ? 'Allow' : 'Add', ap ? 'btn solid small' : 'btn small', 'allow'], ['Leader', 'btn small', 'leader'], ['Admin', 'btn small', 'admin'], ['Block', 'btn red small', 'block']].forEach(function (b) {
      var x = button(b[0], b[1], function () { if (b[2] === 'admin') openMail(li, h); else send({ op: 'set', key: h.key, what: b[2] }).then(again); });
      x.setAttribute('aria-label', b[0] + ': ' + h.name);
      if (b[0] === 'Add') x.title = 'Put them on the list, so they can still fly if you switch to approved people only';
      li.appendChild(x);
    });
    return li;
  }

  window.BAConsole = {
    start: function (host, opts) {
      X = opts; d = null; last = ''; edit = null; busy = false; only = ''; S.seq++; S.hits = []; S.total = 0; S.on = false; S.err = ''; S.asked = ''; host.textContent = '';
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
      $('seek').addEventListener('submit', function (e) { e.preventDefault(); seek(0); });
      $('q').addEventListener('input', function () { seek(220); });
      $('more').addEventListener('click', function () { S.max = Math.min(S.max + 75, 400); seek(0); });
      $('find').addEventListener('input', function () { if (d && !edit) people(); });
      addForm(); refresh(); clearInterval(timer);
      timer = setInterval(function () { if (!document.hidden && !(R.activeElement && R.activeElement.closest('#people select, #hits select'))) refresh(); }, 20000);
    },
    stop: function () { clearInterval(timer); clearTimeout(S.t); S.seq++; if (R) R.host.remove(); }      /* no names stay behind in the page */
  };
})();
