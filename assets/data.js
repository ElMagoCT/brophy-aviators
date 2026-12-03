/* Brophy Aviators - the live numbers. Reads BA_CONFIG.DATA_URL (the kiosk's
   data.json, rewritten every 15 minutes by Publish-Site.ps1) and draws the
   status, the stats, the leaderboard, recent flights and lab hours.

   No animation in here: this file only writes DOM, then fires
     document 'ba:data'   after every successful (or failed) load
     document 'ba:board'  after every leaderboard redraw
   so main.js can animate what just changed, and the page still works with
   main.js or anime.js missing.

   Times: the kiosk resolves opening hours to absolute instants (startIso /
   endIso carry the Arizona offset), so "is the lab open" is a comparison with
   Date.now() and is right in any visitor's timezone. Times are DISPLAYED in
   the lab's zone (America/Phoenix). Same rules as the first site's site.js. */
(function () {
  'use strict';
  var CFG = window.BA_CONFIG || {};
  var TZ = 'America/Phoenix', WEEK = 7 * 864e5, TOP = 10;
  var data = null, sortBy = 'week', query = '', showAll = false;

  function $(id) { return document.getElementById(id); }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hours(ms) { var h = (ms || 0) / 36e5; return h >= 100 ? Math.round(h) + 'h' : h.toFixed(1) + 'h'; }
  function hm(ms) { var m = Math.round((ms || 0) / 6e4), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; }
  function fmt(d, opts) { opts.timeZone = TZ; return new Intl.DateTimeFormat('en-US', opts).format(d); }
  function clock(d) { return fmt(d, { hour: 'numeric', minute: '2-digit' }); }
  function short(d) { return clock(d).replace(/\s?[AP]M$/, ''); }
  var KEY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  function dayKey(d) { return KEY.format(d); }
  function ago(ms) {
    var m = Math.round((Date.now() - ms) / 6e4);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    var d = Math.round(h / 24);
    return d + (d === 1 ? ' day ago' : ' days ago');
  }
  function when(ms) {
    var d = new Date(ms), k = dayKey(d), t = clock(d);
    if (k === dayKey(new Date())) return 'Today, ' + t;
    if (k === dayKey(new Date(Date.now() - 864e5))) return 'Yesterday, ' + t;
    return fmt(d, { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + t;
  }
  function mins(hhmm) { var p = String(hhmm).split(':'); return (+p[0]) * 60 + (+p[1]); }

  /* A week's numbers are this week's only until the next Sunday. If the kiosk
     has been quiet since then, show them as zero, as the kiosk does. */
  function weekValid() { return data && data.weekStart && Date.now() < data.weekStart + WEEK; }
  function weekMs(p) { return weekValid() ? (p.weekMs || 0) : 0; }
  function days() { return ((data && data.schedule && data.schedule.days) || []); }

  /* ---------------------------------------------------------- status */
  function drawStatus() {
    var now = Date.now(), ws = [], cur = null, next = null, i, big, until;
    days().forEach(function (day) { (day.windows || []).forEach(function (w) { ws.push({ s: Date.parse(w.startIso), e: Date.parse(w.endIso) }); }); });
    ws.sort(function (a, b) { return a.s - b.s; });
    for (i = 0; i < ws.length; i++) {
      if (ws[i].s <= now && now < ws[i].e) { cur = ws[i]; break; }
      if (ws[i].s > now) { next = ws[i]; break; }
    }
    if (!ws.length) { big = '—'; until = 'Lab hours not posted yet'; }
    else if (cur) { big = 'OPEN'; until = 'Until ' + clock(new Date(cur.e)); }
    else {
      big = 'CLOSED';
      if (next) {
        var same = dayKey(new Date(next.s)) === dayKey(new Date());
        until = 'Opens ' + (same ? 'at ' : fmt(new Date(next.s), { weekday: 'long' }) + ' ') + clock(new Date(next.s));
      } else until = 'No flying time posted in the next few weeks';
    }
    var cls = !ws.length ? '' : (cur ? 'open' : 'closed');
    all('[data-st="big"]').forEach(function (el) { el.textContent = big; if (el.parentNode.classList.contains('mega')) el.parentNode.className = 'mega sm ' + cls; });
    all('[data-st="until"]').forEach(function (el) { el.textContent = until; });
    var card = $('status'); if (card) { card.classList.remove('open', 'closed'); if (cls) card.classList.add(cls); }
    drawNow();
  }

  /* ---------------------------------------------------------- board */
  function drawBoard() {
    var pilots = ((data && data.pilots) || []).slice();
    pilots.sort(function (a, b) {
      var x = sortBy === 'week' ? weekMs(b) - weekMs(a) : 0;
      return x || (b.totalMs - a.totalMs) || a.name.localeCompare(b.name);
    });
    var max = 0;
    pilots.forEach(function (p) { max = Math.max(max, sortBy === 'week' ? weekMs(p) : p.totalMs); });
    var q = query.trim().toLowerCase(), rows = [], shown = 0, limit = showAll ? pilots.length : TOP;
    pilots.forEach(function (p, i) {
      var hit = q && p.name.toLowerCase().indexOf(q) >= 0;
      if (q && !hit) return;
      if (!q && i >= limit) return;
      shown++;
      var w = weekMs(p), v = max ? (sortBy === 'week' ? w : p.totalMs) / max : 0;
      rows.push('<li class="row' + (i < 3 ? ' top3' : '') + (hit ? ' hit' : '') + '"><span class="n">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
        '<span class="who">' + esc(p.name) + (p.lastSeen ? '<span class="seen">last flew ' + ago(p.lastSeen) + '</span>' : '') + '</span>' +
        '<span class="v' + (w ? '' : ' dim') + '">' + (w ? hours(w) : '&mdash;') + '<small>week</small></span>' +
        '<span class="v">' + hours(p.totalMs) + '<small>all-time</small></span>' +
        '<i class="bar" style="--v:' + v.toFixed(4) + '"></i></li>');
    });
    if (!data) rows.push('<li class="empty">Loading&hellip;</li>');
    else if (!pilots.length) rows.push('<li class="empty">No pilots yet &mdash; the board fills in after the kiosk\'s first upload. Be the first name on it.</li>');
    else if (!shown) rows.push('<li class="empty">No pilot called &ldquo;' + esc(query) + '&rdquo;. Sign in on the kiosk with your first name and last initial.</li>');
    $('rows').innerHTML = rows.join('');
    $('more').textContent = pilots.length ? 'Ranked by ' + (sortBy === 'week' ? 'hours this week, then all-time.' : 'all-time hours.') : '';
    var btn = $('showall');
    btn.hidden = !!q || pilots.length <= TOP;
    btn.textContent = showAll ? 'Top ' + TOP + ' only' : 'Show all ' + pilots.length + ' pilots';
    document.dispatchEvent(new CustomEvent('ba:board'));
  }

  /* ---------------------------------------------------------- flights, hours, stats */
  function drawFlights() {
    var list = (data && data.recent) || [];
    $('flights').innerHTML = list.length ? list.slice(0, 10).map(function (f) {
      return '<li class="strip"><span class="who">' + esc(f.name) + '</span><span class="when">' + when(f.start) + '</span><span class="len">' + hm(f.flownMs) + '</span></li>';
    }).join('') : '<li class="empty">No flights logged yet.</li>';
  }
  var axis = { a: 420, b: 960 };
  function drawWeek() {
    var list = days().slice(0, 7), today = dayKey(new Date()), a = 1440, b = 0;
    list.forEach(function (d) { (d.windows || []).forEach(function (w) { a = Math.min(a, mins(w.from)); b = Math.max(b, mins(w.to)); }); });
    if (b <= a) { a = 420; b = 960; }
    a = Math.floor(a / 60) * 60; b = Math.ceil(b / 60) * 60;
    axis = { a: a, b: b };
    var span = b - a, ticks = [], h;
    for (h = a; h <= b; h += 60) ticks.push('<span style="left:' + ((h - a) / span * 100).toFixed(2) + '%">' + (((h / 60 + 11) % 12) + 1) + '</span>');
    $('axis').innerHTML = list.length ? '<span></span><div class="ticks">' + ticks.join('') + '</div>' : '';
    $('week').innerHTML = list.length ? list.map(function (d) {
      var wins = (d.windows || []), isToday = d.date === today;
      var bars = wins.map(function (w) {
        var l = (mins(w.from) - a) / span * 100, wd = (mins(w.to) - mins(w.from)) / span * 100;
        return '<i class="win" style="left:' + l.toFixed(2) + '%;width:' + wd.toFixed(2) + '%"></i>';
      }).join('');
      var txt = wins.length ? wins.map(function (w) { return short(new Date(w.startIso)) + '&ndash;' + short(new Date(w.endIso)); }).join(' &middot; ') : esc(d.note || 'Closed');
      return '<div class="day' + (isToday ? ' today' : '') + (wins.length ? '' : ' shut') + '"><div class="d">' + esc(d.dow) + ' ' + esc(d.label) + '</div>' +
        '<div class="track" style="--tick:' + (60 / span * 100).toFixed(3) + '%">' + bars + '</div><div class="txt">' + txt + '</div></div>';
    }).join('') : '<div class="empty">Lab hours appear here after the kiosk\'s first upload.</div>';
    $('h-src').textContent = (data && data.schedule && data.schedule.closedLabel) ? 'Gaps = ' + data.schedule.closedLabel.toLowerCase() : '';
    drawNow();
  }
  /* the "now" needle on today's row, in lab time */
  function drawNow() {
    var track = document.querySelector('.day.today .track');
    if (!track) return;
    var old = track.querySelector('.now'); if (old) old.remove();
    var p = fmt(new Date(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':');
    var m = (+p[0]) * 60 + (+p[1]);
    if (m < axis.a || m > axis.b) return;
    var n = document.createElement('i'); n.className = 'now'; n.title = 'Now';
    n.style.left = ((m - axis.a) / (axis.b - axis.a) * 100).toFixed(2) + '%';
    track.appendChild(n);
  }
  function stats() {
    var t = (data && data.totals) || {}, wk = 0;
    ((data && data.pilots) || []).forEach(function (p) { wk += weekMs(p); });
    return { week: wk, all: t.clubMs || 0, pilots: t.pilots || 0, active: t.activePilots7 || 0 };
  }
  function drawStats() {
    var s = stats();
    $('s-week').textContent = hours(s.week);
    $('s-all').textContent = hours(s.all);
    $('s-pilots').textContent = s.pilots;
    $('s-active').textContent = s.active;
    $('updated').textContent = data && data.generated ? 'Updated ' + ago(data.generated) : 'Waiting for the kiosk';
  }
  function drawAll() { drawStats(); drawBoard(); drawFlights(); drawWeek(); drawStatus(); }

  all('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      sortBy = b.getAttribute('data-sort');
      all('.seg button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      drawBoard();
    });
  });
  $('find').addEventListener('input', function (e) { query = e.target.value; drawBoard(); });
  $('showall').addEventListener('click', function () { showAll = !showAll; drawBoard(); });
  all('[data-join]').forEach(function (a) { if (CFG.JOIN_URL) a.href = CFG.JOIN_URL; });
  all('[data-posters]').forEach(function (a) { if (CFG.POSTERS_URL) a.href = CFG.POSTERS_URL; });

  function load() {
    var url = CFG.DATA_URL || 'data.json';
    fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { data = j; drawAll(); document.dispatchEvent(new CustomEvent('ba:data')); })
      .catch(function () {
        if (!data) { data = {}; drawAll(); $('updated').textContent = 'Could not load the latest numbers'; document.dispatchEvent(new CustomEvent('ba:data')); }
      });
  }
  load();
  setInterval(load, CFG.REFRESH_MS || 3e5);   /* new numbers land every ~15 min */
  setInterval(drawStatus, 3e4);               /* open/closed flips on the minute */

  window.BAData = { stats: stats, hours: hours };
})();
