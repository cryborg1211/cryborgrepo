(function () {
  'use strict';

  var KEY = 'kpi-roadmap-v1';
  var C = window.COURSE;
  var MODS = C.modules;
  var storageOk = true;
  var S = load();

  // ---------- data ----------
  function blankModule() {
    return { a: {}, b: [null, null, null, null], c: { v: null, min: '' }, vio: false, vioNote: '', doneAt: null };
  }
  function blank() {
    var m = {};
    MODS.forEach(function (md) { m[md.id] = blankModule(); });
    return { v: 1, user: { name: '', start: '' }, modules: m, extra: {}, history: [] };
  }
  function normalize(s) {
    var b = blank();
    if (!s || typeof s !== 'object' || s.v !== 1) return b;
    s.user = Object.assign(b.user, s.user || {});
    s.extra = s.extra || {};
    s.modules = s.modules || {};
    MODS.forEach(function (md) {
      var st = Object.assign(blankModule(), s.modules[md.id] || {});
      if (!Array.isArray(st.b) || st.b.length !== 4) st.b = [null, null, null, null];
      st.c = Object.assign({ v: null, min: '' }, st.c || {});
      st.a = st.a || {};
      s.modules[md.id] = st;
    });
    s.history = Array.isArray(s.history) ? s.history : [];
    return s;
  }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { storageOk = false; }
    return normalize(raw);
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; }
  }
  function byId(id) { for (var i = 0; i < MODS.length; i++) if (MODS[i].id === id) return MODS[i]; return null; }

  // ---------- save to GitHub (branch data, file progress.json) ----------
  var GH = { owner: 'cryborg1211', repo: 'cryborgrepo', branch: 'data', path: 'progress.json' };
  var TOKEN_KEY = 'kpi-gh-token';
  var sync = { state: 'off', at: null, sha: null, timer: null, msg: '', loading: false, dirty: false };
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ } }
  function apiUrl() { return 'https://api.github.com/repos/' + GH.owner + '/' + GH.repo + '/contents/' + GH.path; }
  function b64enc(s) { return btoa(unescape(encodeURIComponent(s))); }
  function b64dec(s) { return decodeURIComponent(escape(atob(s.replace(/\n/g, '')))); }
  function ghHeaders() { return { 'Authorization': 'Bearer ' + getToken(), 'Accept': 'application/vnd.github+json' }; }
  function syncText() {
    switch (sync.state) {
      case 'saving': return '☁ Saving…';
      case 'pending': return '☁ Saving…';
      case 'loading': return '☁ Loading data…';
      case 'saved': return '☁ Saved to GitHub at ' + sync.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      case 'readonly': return '👁 Viewing data from GitHub. This device is not connected, so it cannot save.';
      case 'error': return '⚠ Not saved: ' + sync.msg;
      default: return '⚠ This device is not connected to GitHub. Scores stay on this device only.';
    }
  }
  function setSync(state, msg) {
    sync.state = state; sync.msg = msg || '';
    if (state === 'saved') sync.at = new Date();
    document.querySelectorAll('.sync-status').forEach(function (el) { el.textContent = syncText(); el.className = 'sync-status ' + state; });
  }
  function loadRemote() {
    var token = getToken();
    sync.loading = true; sync.dirty = false;
    setSync('loading');
    var req = token
      ? fetch(apiUrl() + '?ref=' + GH.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' })
      : fetch('https://raw.githubusercontent.com/' + GH.owner + '/' + GH.repo + '/' + GH.branch + '/' + GH.path + '?t=' + Date.now(), { cache: 'no-store' });
    return req.then(function (res) {
      if (res.status === 401 || res.status === 403) throw new Error('connection code wrong or expired');
      if (!res.ok) throw new Error('GitHub error ' + res.status);
      return res.json();
    }).then(function (j) {
      sync.loading = false;
      var data = j;
      if (token) { sync.sha = j.sha; data = JSON.parse(b64dec(j.content)); }
      var valid = data && data.v === 1 && data.modules;
      if (token && (sync.dirty || !valid)) { push(); return; }
      if (valid) { S = normalize(data); save(); render(); }
      setSync(token ? 'saved' : 'readonly');
    }).catch(function (err) {
      sync.loading = false;
      setSync(token ? 'error' : 'off', err.message === 'Failed to fetch' ? 'no internet' : err.message);
      if (token && sync.dirty) retryLater();
    });
  }
  function schedulePush() {
    if (!getToken()) { setSync('off'); return; }
    if (sync.loading) { sync.dirty = true; return; }
    clearTimeout(sync.timer);
    setSync('pending');
    sync.timer = setTimeout(function () { push(); }, 1200);
  }
  function push(retried, keepalive) {
    clearTimeout(sync.timer); sync.timer = null;
    if (!getToken()) return null;
    setSync('saving');
    var body = { message: 'Update KPI', content: b64enc(JSON.stringify(S)), branch: GH.branch };
    if (sync.sha) body.sha = sync.sha;
    return fetch(apiUrl(), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body), keepalive: !!keepalive }).then(function (res) {
      if ((res.status === 409 || res.status === 422) && !retried) {
        return fetch(apiUrl() + '?ref=' + GH.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { sync.sha = j ? j.sha : null; return push(true); });
      }
      if (res.status === 401 || res.status === 403) throw new Error('connection code wrong or expired');
      if (!res.ok) throw new Error('GitHub error ' + res.status);
      return res.json().then(function (j) { sync.sha = j.content.sha; setSync('saved'); });
    }).catch(function (err) {
      setSync('error', err.message === 'Failed to fetch' ? 'no internet, will retry' : err.message);
      retryLater();
    });
  }
  function retryLater() {
    clearTimeout(sync.timer);
    sync.timer = setTimeout(function () { if (getToken()) push(); }, 15000);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && sync.timer && sync.state === 'pending') push(false, true);
  });

  // ---------- scoring ----------
  function modScore(md) {
    var st = S.modules[md.id], n = md.exercises.length, done = 0;
    for (var i = 0; i < n; i++) if (st.a[i] && st.a[i].done) done++;
    var bsum = st.b.reduce(function (s, x) { return s + (x || 0); }, 0);
    var cv = st.c.v == null ? 0 : st.c.v;
    var raw = 0.4 * (done / n * 100) + 0.4 * (bsum / 16 * 100) + 0.2 * cv;
    var score = st.vio ? Math.min(raw, 60) : raw;
    var complete = done === n && st.b.every(function (x) { return x !== null; }) && st.c.v !== null;
    var started = done > 0 || st.b.some(function (x) { return x !== null; }) || st.c.v !== null;
    return { done: done, n: n, score: score, complete: complete, started: started };
  }
  function totals() {
    var kpi = 0, per = {};
    MODS.forEach(function (md) { var r = modScore(md); per[md.id] = r; kpi += md.weight / 100 * r.score; });
    return { kpi: kpi, per: per };
  }
  function passed(t) {
    return t.kpi >= C.passKpi && MODS.every(function (md) {
      return t.per[md.id].score >= md.min && !S.modules[md.id].vio;
    });
  }
  function r0(x) { return Math.round(x); }
  function r1(x) { return (Math.round(x * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }); }

  // ---------- dates ----------
  function parseDay(s) { if (!s) return null; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dueDate(md) {
    var d = parseDay(S.user.start);
    if (!d) return null;
    d.setDate(d.getDate() + md.weeks[md.weeks.length - 1] * 7 - 1);
    d.setHours(23, 59, 59, 999);
    return d;
  }
  function fmtDay(d) { return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }); }
  function fmtTime(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  function status(md, r) {
    var due = dueDate(md);
    if (r.complete) return { t: 'Done', c: 'ok' };
    if (due && new Date() > due) return { t: 'Overdue', c: 'no' };
    if (r.started) return { t: 'In progress', c: 'mid' };
    return { t: 'Not started', c: 'idle' };
  }

  // ---------- log ----------
  function log(mid, text) {
    S.history.push({ t: new Date().toISOString(), m: mid || '', text: text, kpi: Math.round(totals().kpi * 10) / 10 });
    if (S.history.length > 3000) S.history.splice(0, S.history.length - 3000);
  }
  function commit(mid, text) {
    var justDone = false;
    if (mid) {
      var st = S.modules[mid], r = modScore(byId(mid));
      if (r.complete && !st.doneAt) { st.doneAt = new Date().toISOString(); justDone = true; }
      if (!r.complete && st.doneAt) st.doneAt = null;
    }
    log(mid, text);
    if (justDone) log(mid, 'Completed ' + mid);
    save();
    render();
    schedulePush();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function splitTitle(s) {
    var k = s.indexOf(':');
    return k > 0 ? { h: s.slice(0, k), d: s.slice(k + 1).trim() } : { h: s, d: '' };
  }
  function route() {
    var raw = (location.hash || '').replace('#', '');
    if (raw === 'guide') return 'guide';
    if (raw.indexOf('bg-') === 0) return raw;
    var h = raw.toUpperCase();
    return byId(h) ? h : '';
  }

  // ---------- sidebar ----------
  function renderNav(t, cur) {
    var marks = { ok: '✓ Done', mid: 'In progress', no: 'Overdue', idle: '' };
    var html = '<div class="head">Learning roadmap</div>' +
      '<a class="nav-item guide" href="#guide"' + (cur === 'guide' ? ' aria-current="page"' : '') + '>📖 How to use</a>' +
      '<a class="nav-item" href="#"' + (cur === '' ? ' aria-current="page"' : '') + '>🏠 Home</a>';
    var L = window.LESSONS || [];
    if (L.length) {
      var curL = lessonRoute(cur);
      html += '<div class="grp">Lessons</div>';
      L.forEach(function (g) {
        html += '<a class="nav-item" href="#bg-' + g.id + '"' + (curL && curL.g === g ? ' aria-current="page"' : '') + '>' +
          '<span>' + esc(g.title) + '</span><span class="st">' + g.slides.length + ' slides</span></a>';
      });
    }
    html += '<div class="grp">7 modules</div>';
    MODS.forEach(function (md) {
      var s = status(md, t.per[md.id]);
      html += '<a class="nav-item" href="#' + md.id.toLowerCase() + '"' + (cur === md.id ? ' aria-current="page"' : '') + '>' +
        '<span>' + md.id + '. ' + esc(md.short || md.name) + '</span><span class="st ' + s.c + '">' + marks[s.c] + '</span></a>';
    });
    html += '<div class="kpi">KPI score<b>' + r1(t.kpi) + ' / 100</b><p class="sync-status ' + sync.state + '">' + esc(syncText()) + '</p></div>';
    document.getElementById('nav').innerHTML = html;
    var lr = lessonRoute(cur);
    var title = lr ? lr.g.title : cur === 'guide' ? 'How to use' : cur ? cur + '. ' + (byId(cur).short || byId(cur).name) : 'Home';
    document.getElementById('mbar-title').textContent = title;
  }

  // ---------- lessons ----------
  function lessonRoute(cur) {
    var m = /^bg-(.+?)(?:-(\d+))?$/.exec(cur || '');
    if (!m) return null;
    var g = (window.LESSONS || []).filter(function (x) { return x.id === m[1]; })[0];
    if (!g) return null;
    var i = Math.min(Math.max((+m[2] || 1) - 1, 0), g.slides.length - 1);
    return { g: g, i: i };
  }
  function viewLesson(lr) {
    var g = lr.g, i = lr.i, s = g.slides[i], n = g.slides.length;
    var prev = i > 0 ? '#bg-' + g.id + '-' + i : '';
    var next = i < n - 1 ? '#bg-' + g.id + '-' + (i + 2) : '';
    var nav = '<div class="slide-nav">' +
      (prev ? '<a class="btn" href="' + prev + '">← Previous</a>' : '<span></span>') +
      '<span class="count">Slide ' + (i + 1) + ' / ' + n + '</span>' +
      (next ? '<a class="btn main" href="' + next + '">Next →</a>' : '<a class="btn main" href="#">Done, back to Home</a>') + '</div>';
    return '<p class="lesson-title">' + esc(g.title) + '</p>' + nav +
      '<article class="slide">' + s.html + '</article>' + nav +
      (s.notes ? '<details class="rules"><summary>Speaker notes</summary><p class="notes">' + esc(s.notes) + '</p></details>' : '');
  }

  // ---------- guide page ----------
  function viewGuide() {
    var html = '<div class="guide"><h1>How to use</h1>' +
      '<p class="hint" style="margin:0 0 18px">This page tracks your learning over 5 weeks and calculates your KPI score. No login needed.</p>' +
      '<h2 class="sec">Use it in 4 steps</h2><ol class="big-steps">' +
      '<li><span class="n">1</span><div><b>Choose your start date</b><span>On the Home page, in the blue box. The page works out the deadline for each module.</span></div></li>' +
      '<li><span class="n">2</span><div><b>Open the module you are on</b><span>Click its name in the left sidebar (on a phone: the ☰ Contents button).</span></div></li>' +
      '<li><span class="n">3</span><div><b>Tick tasks done, rate your work, rate the timed check</b><span>The score updates at once.</span></div></li>' +
      '<li><span class="n">4</span><div><b>No need to click save</b><span>Every tick saves to GitHub. The line “☁ Saved at…” in the sidebar shows it is saved.</span></div></li></ol>' +
      '<h2 class="sec">View the lessons</h2><div class="box"><p style="margin:0">Left sidebar, <b>Lessons</b>: choose a part, click <b>Next</b> to go step by step. Modules M1 to M4 also have a <b>📖 View lesson</b> button.</p></div>' +
      '<h2 class="sec">Each module score has 3 parts</h2><div class="parts">' +
      '<div class="box"><b>40%</b>Tasks: tick every task.</div>' +
      '<div class="box"><b>40%</b>Work quality: Not yet, OK, or Good.</div>' +
      '<div class="box"><b>20%</b>Timed check: Fail, Partial, or Full pass.</div></div>' +
      '<h2 class="sec">When you pass</h2><div class="box"><ul class="simple">' +
      '<li>Total KPI score 75 or more.</li>' +
      '<li>Every module 60 or more.</li>' +
      '<li>M1 (Drive and security) and M7 (Capstone) 75 or more.</li>' +
      '<li>No breach of the data safety rules. A breach caps that module at 60.</li></ul></div>' +
      '<h2 class="sec">7 modules</h2><div class="box"><ul class="simple">' +
      MODS.map(function (md) {
        var w = md.weeks.length > 1 ? 'weeks ' + md.weeks[0] + '–' + md.weeks[md.weeks.length - 1] : 'week ' + md.weeks[0];
        return '<li><b>' + md.id + '. ' + esc(md.name) + '</b>: ' + md.hours + ' hours, ' + w + '.</li>';
      }).join('') + '</ul></div>' +
      '<h2 class="sec">Where the data is saved</h2><div class="box"><p style="margin:0">On GitHub, in the file <b>progress.json</b> on the <b>data</b> branch of the cryborgrepo repository. Every tick saves there. Open it on another computer or phone and you see the same scores. The repository is public, so anyone with the link can see the scores.</p>' +
      '<p class="sync-status ' + sync.state + '" style="margin:10px 0 0">' + esc(syncText()) + '</p></div>' +
      '<h2 class="sec" id="connect">Connect GitHub (set up once per device)</h2><div class="box">' +
      '<p style="margin:0 0 10px">A device that is not connected can view scores but cannot save. How to get a connection code:</p><ol class="simple">' +
      '<li>Sign in to GitHub with the repository owner account, open <b>github.com/settings/personal-access-tokens/new</b>.</li>' +
      '<li><b>Token name</b>: KPI web. <b>Expiration</b>: choose a period, for example 1 year.</li>' +
      '<li><b>Repository access</b>: Only select repositories, choose <b>cryborgrepo</b>.</li>' +
      '<li><b>Permissions › Repository permissions › Contents</b>: choose <b>Read and write</b>.</li>' +
      '<li>Click <b>Generate token</b>, copy the code, paste it in the box below, click <b>Connect</b>.</li></ol>' +
      '<div class="btn-row" style="margin-top:12px;align-items:center"><input type="password" id="gh-token" autocomplete="off" placeholder="Paste connection code" aria-label="GitHub connection code" style="flex:1 1 260px;min-height:52px;font-size:1rem;padding:8px 12px;border:2px solid var(--line);border-radius:10px">' +
      '<button type="button" class="btn main" data-act="gh-connect">Connect</button>' +
      (getToken() ? '<button type="button" class="btn" data-act="gh-disconnect">Disconnect this device</button>' : '') + '</div>' +
      '<p class="hint" style="margin:10px 0 0">This code can write to the repository: never send it to anyone, only paste it on the device used for scoring. It is kept in that device’s browser.</p></div>' +
      '<p style="margin-top:24px"><a class="btn main" href="#">Start: go to Home</a></p></div>';
    return html;
  }

  // ---------- home ----------
  function viewHome(t) {
    var ok = passed(t), gap = Math.max(0, C.passKpi - t.kpi);
    var msg = ok ? 'Roadmap passed.'
      : t.kpi >= C.passKpi ? 'Enough points, but some modules are below their minimum.'
      : 'You need ' + C.passKpi + ' points to pass. ' + r1(gap) + ' points to go.';
    var html = '';
    html += '<section class="hero"><div class="label">Your KPI score</div>' +
      '<div class="score">' + r1(t.kpi) + '<small> / 100</small></div>' +
      '<div class="msg">' + esc(msg) + '</div>' +
      '<label class="date">Start date <input type="date" id="u-start" value="' + esc(S.user.start) + '"></label></section>';

    html += '<h2 class="sec">7 modules</h2><p class="hint">Click a module to tick off what you have done.</p><div class="mods">';
    MODS.forEach(function (md) {
      var r = t.per[md.id], s = status(md, r), due = dueDate(md);
      html += '<a class="mod" href="#' + md.id.toLowerCase() + '">' +
        '<div class="top"><div class="name">' + md.id + '. ' + esc(md.name) + '</div><div class="pts">' + r0(r.score) + ' pts</div></div>' +
        '<div class="prog" aria-hidden="true"><i style="width:' + (r.done / r.n * 100) + '%"></i></div>' +
        '<div class="sub">' + r.done + '/' + r.n + ' tasks done' + (due ? ' · Due ' + fmtDay(due) : '') + '</div>' +
        '<span class="tag ' + s.c + '">' + s.t + '</span></a>';
    });
    html += '</div>';

    var recent = S.history.slice(-8).reverse();
    html += '<h2 class="sec">Recent activity</h2><div class="box">' +
      (recent.length ? '<ul class="log">' + recent.map(function (h) {
        return '<li><span class="when">' + esc(fmtTime(h.t)) + '</span>' + (h.m ? h.m + ': ' : '') + esc(h.text) + '</li>';
      }).join('') + '</ul>' : '<p style="margin:0">Nothing yet. Click a module to start.</p>') + '</div>';

    html += '<h2 class="sec">Saving</h2><div class="box"><p class="sync-status ' + sync.state + '" style="margin:0">' + esc(syncText()) + '</p>' +
      (getToken() ? '<p class="hint" style="margin:6px 0 0">Every tick saves automatically, nothing to click.</p>'
        : '<p class="hint" style="margin:6px 0 0">Whoever sets this up: go to <a href="#guide">How to use</a>, section Connect GitHub, to turn on auto-save for this device.</p>') + '</div>' +
      '<p><button type="button" class="link-danger" data-act="reset">Delete all data</button></p>';
    return html;
  }

  // ---------- module page ----------
  function viewModule(md, t) {
    var st = S.modules[md.id], r = t.per[md.id];
    var html = '<a class="btn back" href="#">← Back to Home</a>' +
      '<div class="mhead"><div class="code">Module ' + md.id + ' · ' + md.hours + ' hours</div><h1>' + esc(md.name) + '</h1>' +
      '<p class="intro">' + esc(md.intro) + '</p></div>' +
      lessonLinks(md.id) +
      '<div class="mscore"><b>' + r0(r.score) + '</b><span>/ 100 for this module' + (md.min > C.moduleMin ? ' · need ' + md.min + ' or more' : '') + '</span></div>';

    html += '<h2 class="sec">1. Tasks</h2><p class="hint">Tick each task when it is done.</p>';
    md.exercises.forEach(function (ex, i) {
      var it = st.a[i] || {}, p = splitTitle(ex), id = md.id + '-a-' + i;
      html += '<label class="task' + (it.done ? ' done' : '') + '" for="' + id + '">' +
        '<input type="checkbox" id="' + id + '" data-act="a" data-m="' + md.id + '" data-i="' + i + '"' + (it.done ? ' checked' : '') + '>' +
        '<span class="t"><b>' + esc(p.h) + '</b>' + (p.d ? '<span>' + esc(p.d) + '</span>' : '') + '</span></label>';
    });

    html += '<h2 class="sec">2. Rate your work</h2><p class="hint">Choose one level for each line.</p>';
    md.criteria.forEach(function (cr, i) {
      var v = st.b[i];
      html += '<div class="crit"><p>' + esc(cr) + '</p><div class="choices" role="group" aria-label="' + esc(cr) + '">' +
        choice(md.id, 'b', i, 0, 'Not yet', v === 0, 'no') +
        choice(md.id, 'b', i, 2, 'OK', v === 2, 'mid') +
        choice(md.id, 'b', i, 4, 'Good', v === 4, 'ok') + '</div></div>';
    });

    var cv = st.c.v;
    html += '<h2 class="sec">3. Timed check: ' + md.timed.minutes + ' minutes</h2><div class="crit"><p>' + esc(md.timed.text) + '.</p>' +
      '<p class="hint" style="margin:0 0 12px">“Full pass” means on time and correct.</p><div class="choices" role="group" aria-label="Timed check result">' +
      choice(md.id, 'c', 0, '', 'Not done', cv === null, 'idle') +
      choice(md.id, 'c', 0, 0, 'Fail', cv === 0, 'no') +
      choice(md.id, 'c', 0, 60, 'Partial', cv === 60, 'mid') +
      choice(md.id, 'c', 0, 100, 'Full pass', cv === 100, 'ok') + '</div></div>';

    html += '<details class="rules"' + (st.vio ? ' open' : '') + '><summary>Data safety rules</summary><ul>' +
      C.compliance.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<label class="vio"><input type="checkbox" data-act="vio" data-m="' + md.id + '"' + (st.vio ? ' checked' : '') + '> Breach (this module capped at 60)</label></details>';

    html += '<p style="margin-top:28px"><a class="btn main" href="#">← Back to Home</a></p>';
    return html;
  }
  function lessonLinks(mid) {
    var map = { M1: ['m1'], M2: ['m2', 'trello'], M3: ['m3'], M4: ['m4'] }, ids = map[mid] || [];
    var L = (window.LESSONS || []).filter(function (g) { return ids.indexOf(g.id) >= 0; });
    if (!L.length) return '';
    return '<div class="btn-row" style="margin-top:12px">' + L.map(function (g) {
      return '<a class="btn" href="#bg-' + g.id + '">📖 View lesson: ' + esc(g.title) + '</a>';
    }).join('') + '</div>';
  }
  function choice(mid, act, i, v, label, on, cls) {
    return '<button type="button" class="choice ' + cls + '" data-act="' + act + '" data-m="' + mid + '" data-i="' + i + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
  }

  // ---------- render ----------
  function render() {
    var focusAct = null, el = document.activeElement;
    if (el && el.getAttribute) focusAct = [el.getAttribute('data-act'), el.getAttribute('data-m'), el.getAttribute('data-i'), el.getAttribute('data-v')];
    var t = totals(), cur = route();
    renderNav(t, cur);
    var lr = lessonRoute(cur);
    document.getElementById('view').classList.toggle('wide', !!lr);
    document.getElementById('view').innerHTML = lr ? viewLesson(lr) : cur === 'guide' ? viewGuide() : (cur && byId(cur)) ? viewModule(byId(cur), t) : viewHome(t);
    document.title = 'KPI ' + r1(t.kpi) + ' · Learning roadmap';
    if (focusAct && focusAct[0]) {
      var sel = '[data-act="' + focusAct[0] + '"]' + (focusAct[1] ? '[data-m="' + focusAct[1] + '"]' : '') + (focusAct[2] ? '[data-i="' + focusAct[2] + '"]' : '') + (focusAct[3] != null ? '[data-v="' + focusAct[3] + '"]' : '');
      var again = document.querySelector(sel);
      if (again) again.focus({ preventScroll: true });
    }
  }

  // ---------- events ----------
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'u-start') {
      S.user.start = el.value;
      commit(null, 'Set start date');
      return;
    }
    var act = el.getAttribute('data-act'), mid = el.getAttribute('data-m'), i = +el.getAttribute('data-i');
    if (act === 'a') {
      var st = S.modules[mid], it = st.a[i] || {};
      it.done = el.checked; it.at = el.checked ? new Date().toISOString() : null;
      st.a[i] = it;
      commit(mid, (el.checked ? 'Done: ' : 'Unticked: ') + splitTitle(byId(mid).exercises[i]).h);
    } else if (act === 'vio') {
      S.modules[mid].vio = el.checked;
      commit(mid, el.checked ? 'Rule breach recorded' : 'Breach removed');
    }
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act'), mid = btn.getAttribute('data-m'), i = +btn.getAttribute('data-i');
    var raw = btn.getAttribute('data-v'), v = raw === '' ? null : +raw;
    if (act === 'b') {
      if (S.modules[mid].b[i] === v) return;
      S.modules[mid].b[i] = v;
      commit(mid, 'Work rated: ' + btn.textContent + ' (' + splitTitle(byId(mid).criteria[i]).h + ')');
    } else if (act === 'c') {
      if (S.modules[mid].c.v === v) return;
      S.modules[mid].c.v = v;
      commit(mid, 'Timed check: ' + btn.textContent);
    } else if (act === 'reset') {
      if (window.confirm('Delete all scores and the log? The data on GitHub is deleted too.')) {
        S = blank(); log(null, 'All data deleted'); save(); render(); schedulePush();
      }
    } else if (act === 'gh-connect') {
      var inp = document.getElementById('gh-token'), tok = inp ? inp.value.trim() : '';
      if (!tok) { window.alert('Paste the connection code in the box first.'); return; }
      setToken(tok); inp.value = '';
      render(); loadRemote();
    } else if (act === 'gh-disconnect') {
      setToken(''); sync.sha = null; render(); loadRemote();
    }
  });

  function setMenu(open) {
    document.getElementById('nav').classList.toggle('open', open);
    document.getElementById('menu-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  document.getElementById('menu-btn').addEventListener('click', function () {
    setMenu(!document.getElementById('nav').classList.contains('open'));
  });

  window.addEventListener('hashchange', function () { setMenu(false); render(); window.scrollTo(0, 0); });
  document.addEventListener('keydown', function (e) {
    var lr = lessonRoute(route());
    if (!lr || /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) return;
    if (e.key === 'ArrowRight' && lr.i < lr.g.slides.length - 1) location.hash = 'bg-' + lr.g.id + '-' + (lr.i + 2);
    if (e.key === 'ArrowLeft' && lr.i > 0) location.hash = 'bg-' + lr.g.id + '-' + lr.i;
  });
  if (!location.hash && S.history.length === 0) location.replace('#guide');
  render();
  loadRemote();
})();
