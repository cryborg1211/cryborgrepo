(function () {
  'use strict';

  var KEY = 'kpi-roadmap-v1';
  var C = window.COURSE;
  var MODS = C.modules;
  var storageOk = true;
  var S = load();

  // ---------- dữ liệu ----------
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

  // ---------- lưu lên GitHub (nhánh data, file progress.json) ----------
  var GH = { owner: 'cryborg1211', repo: 'cryborgrepo', branch: 'data', path: 'progress.json' };
  var TOKEN_KEY = 'kpi-gh-token';
  var sync = { state: 'off', at: null, sha: null, timer: null, msg: '', loading: false, dirty: false };
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) { /* bỏ qua */ } }
  function apiUrl() { return 'https://api.github.com/repos/' + GH.owner + '/' + GH.repo + '/contents/' + GH.path; }
  function b64enc(s) { return btoa(unescape(encodeURIComponent(s))); }
  function b64dec(s) { return decodeURIComponent(escape(atob(s.replace(/\n/g, '')))); }
  function ghHeaders() { return { 'Authorization': 'Bearer ' + getToken(), 'Accept': 'application/vnd.github+json' }; }
  function syncText() {
    switch (sync.state) {
      case 'saving': return '☁ Đang lưu…';
      case 'pending': return '☁ Đang lưu…';
      case 'loading': return '☁ Đang tải dữ liệu…';
      case 'saved': return '☁ Đã lưu lên GitHub lúc ' + sync.at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      case 'readonly': return '👁 Đang xem dữ liệu trên GitHub. Máy này chưa kết nối nên không lưu được.';
      case 'error': return '⚠ Chưa lưu được: ' + sync.msg;
      default: return '⚠ Máy này chưa kết nối GitHub. Điểm chỉ nằm trong máy này.';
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
      if (res.status === 401 || res.status === 403) throw new Error('mã kết nối sai hoặc đã hết hạn');
      if (!res.ok) throw new Error('GitHub báo lỗi ' + res.status);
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
      setSync(token ? 'error' : 'off', err.message === 'Failed to fetch' ? 'mất mạng' : err.message);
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
    var body = { message: 'Cập nhật KPI', content: b64enc(JSON.stringify(S)), branch: GH.branch };
    if (sync.sha) body.sha = sync.sha;
    return fetch(apiUrl(), { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body), keepalive: !!keepalive }).then(function (res) {
      if ((res.status === 409 || res.status === 422) && !retried) {
        return fetch(apiUrl() + '?ref=' + GH.branch + '&t=' + Date.now(), { headers: ghHeaders(), cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { sync.sha = j ? j.sha : null; return push(true); });
      }
      if (res.status === 401 || res.status === 403) throw new Error('mã kết nối sai hoặc đã hết hạn');
      if (!res.ok) throw new Error('GitHub báo lỗi ' + res.status);
      return res.json().then(function (j) { sync.sha = j.content.sha; setSync('saved'); });
    }).catch(function (err) {
      setSync('error', err.message === 'Failed to fetch' ? 'mất mạng, sẽ tự thử lại' : err.message);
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

  // ---------- tính điểm ----------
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
  function r1(x) { return (Math.round(x * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); }

  // ---------- ngày ----------
  function parseDay(s) { if (!s) return null; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dueDate(md) {
    var d = parseDay(S.user.start);
    if (!d) return null;
    d.setDate(d.getDate() + md.weeks[md.weeks.length - 1] * 7 - 1);
    d.setHours(23, 59, 59, 999);
    return d;
  }
  function fmtDay(d) { return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }); }
  function fmtTime(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  function status(md, r) {
    var due = dueDate(md);
    if (r.complete) return { t: 'Đã xong', c: 'ok' };
    if (due && new Date() > due) return { t: 'Quá hạn', c: 'no' };
    if (r.started) return { t: 'Đang học', c: 'mid' };
    return { t: 'Chưa học', c: 'idle' };
  }

  // ---------- nhật ký ----------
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
    if (justDone) log(mid, 'Hoàn thành ' + mid);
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
    if (raw === 'huong-dan') return 'huong-dan';
    if (raw.indexOf('bg-') === 0) return raw;
    var h = raw.toUpperCase();
    return byId(h) ? h : '';
  }

  // ---------- thanh bên ----------
  function renderNav(t, cur) {
    var marks = { ok: '✓ Xong', mid: 'Đang học', no: 'Quá hạn', idle: '' };
    var html = '<div class="head">Lộ trình học</div>' +
      '<a class="nav-item guide" href="#huong-dan"' + (cur === 'huong-dan' ? ' aria-current="page"' : '') + '>📖 Hướng dẫn</a>' +
      '<a class="nav-item" href="#"' + (cur === '' ? ' aria-current="page"' : '') + '>🏠 Trang chính</a>';
    var L = window.LESSONS || [];
    if (L.length) {
      var curL = lessonRoute(cur);
      html += '<div class="grp">Bài giảng</div>';
      L.forEach(function (g) {
        html += '<a class="nav-item" href="#bg-' + g.id + '"' + (curL && curL.g === g ? ' aria-current="page"' : '') + '>' +
          '<span>' + esc(g.title) + '</span><span class="st">' + g.slides.length + ' trang</span></a>';
      });
    }
    html += '<div class="grp">7 bài học</div>';
    MODS.forEach(function (md) {
      var s = status(md, t.per[md.id]);
      html += '<a class="nav-item" href="#' + md.id.toLowerCase() + '"' + (cur === md.id ? ' aria-current="page"' : '') + '>' +
        '<span>' + md.id + '. ' + esc(md.short || md.name) + '</span><span class="st ' + s.c + '">' + marks[s.c] + '</span></a>';
    });
    html += '<div class="kpi">Điểm KPI<b>' + r1(t.kpi) + ' / 100</b><p class="sync-status ' + sync.state + '">' + esc(syncText()) + '</p></div>';
    document.getElementById('nav').innerHTML = html;
    var lr = lessonRoute(cur);
    var title = lr ? lr.g.title : cur === 'huong-dan' ? 'Hướng dẫn' : cur ? cur + '. ' + (byId(cur).short || byId(cur).name) : 'Trang chính';
    document.getElementById('mbar-title').textContent = title;
  }

  // ---------- bài giảng ----------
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
      (prev ? '<a class="btn" href="' + prev + '">← Trang trước</a>' : '<span></span>') +
      '<span class="count">Trang ' + (i + 1) + ' / ' + n + '</span>' +
      (next ? '<a class="btn main" href="' + next + '">Trang tiếp →</a>' : '<a class="btn main" href="#">Xong, về trang chính</a>') + '</div>';
    return '<p class="lesson-title">' + esc(g.title) + '</p>' + nav +
      '<article class="slide">' + s.html + '</article>' + nav +
      (s.notes ? '<details class="rules"><summary>Lời giảng chi tiết</summary><p class="notes">' + esc(s.notes) + '</p></details>' : '');
  }

  // ---------- trang hướng dẫn ----------
  function viewGuide() {
    var html = '<div class="guide"><h1>Hướng dẫn sử dụng</h1>' +
      '<p class="hint" style="margin:0 0 18px">Trang này giúp theo dõi việc học trong 5 tuần và tự tính điểm KPI. Không cần đăng nhập.</p>' +
      '<h2 class="sec">Dùng trong 4 bước</h2><ol class="big-steps">' +
      '<li><span class="n">1</span><div><b>Chọn ngày bắt đầu học</b><span>Ở trang chính, khung màu xanh. Trang sẽ tự tính hạn chót cho từng bài.</span></div></li>' +
      '<li><span class="n">2</span><div><b>Mở bài học đang học</b><span>Bấm tên bài ở thanh bên trái (trên điện thoại: nút ☰ Mục lục).</span></div></li>' +
      '<li><span class="n">3</span><div><b>Tích việc đã làm, chấm sản phẩm, chấm bài bấm giờ</b><span>Điểm tự cập nhật ngay.</span></div></li>' +
      '<li><span class="n">4</span><div><b>Không cần bấm lưu</b><span>Mỗi lần tích là tự lưu lên GitHub. Dòng “☁ Đã lưu lúc…” ở thanh bên cho biết đã lưu xong.</span></div></li></ol>' +
      '<h2 class="sec">Xem bài giảng</h2><div class="box"><p style="margin:0">Thanh bên trái, mục <b>Bài giảng</b>: chọn phần cần học, bấm <b>Trang tiếp</b> để đi từng bước. Trong mỗi bài học M1, M2 cũng có nút <b>📖 Xem bài giảng</b>.</p></div>' +
      '<h2 class="sec">Điểm mỗi bài học gồm 3 phần</h2><div class="parts">' +
      '<div class="box"><b>40%</b>Việc cần làm: tích đủ các việc.</div>' +
      '<div class="box"><b>40%</b>Sản phẩm: Chưa có, Tạm được, hoặc Tốt.</div>' +
      '<div class="box"><b>20%</b>Bấm giờ: Không đạt, Đạt 1 phần, hoặc Đạt hết.</div></div>' +
      '<h2 class="sec">Khi nào được tính Đạt</h2><div class="box"><ul class="simple">' +
      '<li>Điểm KPI tổng từ 75 trở lên.</li>' +
      '<li>Mọi bài học từ 60 điểm trở lên.</li>' +
      '<li>Bài M1 (Drive và bảo mật) và M7 (Capstone) từ 75 điểm.</li>' +
      '<li>Không vi phạm quy tắc an toàn dữ liệu. Có vi phạm thì bài đó tối đa 60 điểm.</li></ul></div>' +
      '<h2 class="sec">7 bài học</h2><div class="box"><ul class="simple">' +
      MODS.map(function (md) {
        var w = md.weeks.length > 1 ? 'tuần ' + md.weeks[0] + '–' + md.weeks[md.weeks.length - 1] : 'tuần ' + md.weeks[0];
        return '<li><b>' + md.id + '. ' + esc(md.name) + '</b>: ' + md.hours + ' giờ, ' + w + '.</li>';
      }).join('') + '</ul></div>' +
      '<h2 class="sec">Dữ liệu lưu ở đâu</h2><div class="box"><p style="margin:0">Trên GitHub, trong file <b>progress.json</b> ở nhánh <b>data</b> của kho cryborgrepo. Mỗi lần tích, trang tự lưu lên đó. Mở trên máy hay điện thoại khác cũng thấy cùng điểm. Repo đang để công khai nên ai có link cũng xem được điểm.</p>' +
      '<p class="sync-status ' + sync.state + '" style="margin:10px 0 0">' + esc(syncText()) + '</p></div>' +
      '<h2 class="sec" id="ket-noi">Kết nối GitHub (người cài đặt làm 1 lần cho mỗi máy)</h2><div class="box">' +
      '<p style="margin:0 0 10px">Máy chưa kết nối thì vẫn xem được điểm nhưng không lưu được. Cách lấy mã kết nối:</p><ol class="simple">' +
      '<li>Đăng nhập GitHub bằng tài khoản chủ kho, mở <b>github.com/settings/personal-access-tokens/new</b>.</li>' +
      '<li><b>Token name</b>: KPI web. <b>Expiration</b>: chọn thời hạn, ví dụ 1 năm.</li>' +
      '<li><b>Repository access</b>: Only select repositories, chọn <b>cryborgrepo</b>.</li>' +
      '<li><b>Permissions › Repository permissions › Contents</b>: chọn <b>Read and write</b>.</li>' +
      '<li>Bấm <b>Generate token</b>, sao chép mã, dán vào ô dưới, bấm <b>Kết nối</b>.</li></ol>' +
      '<div class="btn-row" style="margin-top:12px;align-items:center"><input type="password" id="gh-token" autocomplete="off" placeholder="Dán mã kết nối" aria-label="Mã kết nối GitHub" style="flex:1 1 260px;min-height:52px;font-size:1rem;padding:8px 12px;border:2px solid var(--line);border-radius:10px">' +
      '<button type="button" class="btn main" data-act="gh-connect">Kết nối</button>' +
      (getToken() ? '<button type="button" class="btn" data-act="gh-disconnect">Ngắt kết nối máy này</button>' : '') + '</div>' +
      '<p class="hint" style="margin:10px 0 0">Mã này cho phép ghi vào kho: không gửi cho ai, chỉ dán ở máy dùng để chấm điểm. Mã được giữ trong trình duyệt của máy đó.</p></div>' +
      '<p style="margin-top:24px"><a class="btn main" href="#">Bắt đầu: về trang chính</a></p></div>';
    return html;
  }

  // ---------- trang chính ----------
  function viewHome(t) {
    var ok = passed(t), gap = Math.max(0, C.passKpi - t.kpi);
    var msg = ok ? 'Đã đạt yêu cầu lộ trình.'
      : t.kpi >= C.passKpi ? 'Đủ điểm, nhưng còn bài học chưa đủ điểm tối thiểu.'
      : 'Cần ' + C.passKpi + ' điểm để đạt. Còn thiếu ' + r1(gap) + ' điểm.';
    var html = '';
    html += '<section class="hero"><div class="label">Điểm KPI của bạn</div>' +
      '<div class="score">' + r1(t.kpi) + '<small> / 100</small></div>' +
      '<div class="msg">' + esc(msg) + '</div>' +
      '<label class="date">Ngày bắt đầu học <input type="date" id="u-start" value="' + esc(S.user.start) + '"></label></section>';

    html += '<h2 class="sec">7 bài học</h2><p class="hint">Bấm vào từng bài để đánh dấu việc đã làm.</p><div class="mods">';
    MODS.forEach(function (md) {
      var r = t.per[md.id], s = status(md, r), due = dueDate(md);
      html += '<a class="mod" href="#' + md.id.toLowerCase() + '">' +
        '<div class="top"><div class="name">' + md.id + '. ' + esc(md.name) + '</div><div class="pts">' + r0(r.score) + ' đ</div></div>' +
        '<div class="prog" aria-hidden="true"><i style="width:' + (r.done / r.n * 100) + '%"></i></div>' +
        '<div class="sub">Xong ' + r.done + '/' + r.n + ' việc' + (due ? ' · Hạn ' + fmtDay(due) : '') + '</div>' +
        '<span class="tag ' + s.c + '">' + s.t + '</span></a>';
    });
    html += '</div>';

    var recent = S.history.slice(-8).reverse();
    html += '<h2 class="sec">Việc làm gần đây</h2><div class="box">' +
      (recent.length ? '<ul class="log">' + recent.map(function (h) {
        return '<li><span class="when">' + esc(fmtTime(h.t)) + '</span>' + (h.m ? h.m + ': ' : '') + esc(h.text) + '</li>';
      }).join('') + '</ul>' : '<p style="margin:0">Chưa có gì. Bấm vào một bài học để bắt đầu.</p>') + '</div>';

    html += '<h2 class="sec">Lưu dữ liệu</h2><div class="box"><p class="sync-status ' + sync.state + '" style="margin:0">' + esc(syncText()) + '</p>' +
      (getToken() ? '<p class="hint" style="margin:6px 0 0">Mỗi lần tích là tự lưu, không cần bấm gì.</p>'
        : '<p class="hint" style="margin:6px 0 0">Người cài đặt vào <a href="#huong-dan">Hướng dẫn</a>, phần Kết nối GitHub, để bật tự lưu cho máy này.</p>') + '</div>' +
      '<p><button type="button" class="link-danger" data-act="reset">Xóa hết dữ liệu</button></p>';
    return html;
  }

  // ---------- trang bài học ----------
  function viewModule(md, t) {
    var st = S.modules[md.id], r = t.per[md.id];
    var html = '<a class="btn back" href="#">← Về trang chính</a>' +
      '<div class="mhead"><div class="code">Bài học ' + md.id + ' · ' + md.hours + ' giờ</div><h1>' + esc(md.name) + '</h1>' +
      '<p class="intro">' + esc(md.intro) + '</p></div>' +
      lessonLinks(md.id) +
      '<div class="mscore"><b>' + r0(r.score) + '</b><span>/ 100 điểm bài này' + (md.min > C.moduleMin ? ' · cần từ ' + md.min : '') + '</span></div>';

    html += '<h2 class="sec">1. Việc cần làm</h2><p class="hint">Làm xong việc nào thì tích việc đó.</p>';
    md.exercises.forEach(function (ex, i) {
      var it = st.a[i] || {}, p = splitTitle(ex), id = md.id + '-a-' + i;
      html += '<label class="task' + (it.done ? ' done' : '') + '" for="' + id + '">' +
        '<input type="checkbox" id="' + id + '" data-act="a" data-m="' + md.id + '" data-i="' + i + '"' + (it.done ? ' checked' : '') + '>' +
        '<span class="t"><b>' + esc(p.h) + '</b>' + (p.d ? '<span>' + esc(p.d) + '</span>' : '') + '</span></label>';
    });

    html += '<h2 class="sec">2. Chấm sản phẩm</h2><p class="hint">Chọn một mức cho mỗi dòng.</p>';
    md.criteria.forEach(function (cr, i) {
      var v = st.b[i];
      html += '<div class="crit"><p>' + esc(cr) + '</p><div class="choices" role="group" aria-label="' + esc(cr) + '">' +
        choice(md.id, 'b', i, 0, 'Chưa có', v === 0, 'no') +
        choice(md.id, 'b', i, 2, 'Tạm được', v === 2, 'mid') +
        choice(md.id, 'b', i, 4, 'Tốt', v === 4, 'ok') + '</div></div>';
    });

    var cv = st.c.v;
    html += '<h2 class="sec">3. Bài bấm giờ: ' + md.timed.minutes + ' phút</h2><div class="crit"><p>' + esc(md.timed.text) + '.</p>' +
      '<p class="hint" style="margin:0 0 12px">“Đạt hết” là vừa kịp giờ vừa làm đúng.</p><div class="choices" role="group" aria-label="Kết quả bấm giờ">' +
      choice(md.id, 'c', 0, '', 'Chưa làm', cv === null, 'idle') +
      choice(md.id, 'c', 0, 0, 'Không đạt', cv === 0, 'no') +
      choice(md.id, 'c', 0, 60, 'Đạt 1 phần', cv === 60, 'mid') +
      choice(md.id, 'c', 0, 100, 'Đạt hết', cv === 100, 'ok') + '</div></div>';

    html += '<details class="rules"' + (st.vio ? ' open' : '') + '><summary>Quy tắc an toàn dữ liệu</summary><ul>' +
      C.compliance.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<label class="vio"><input type="checkbox" data-act="vio" data-m="' + md.id + '"' + (st.vio ? ' checked' : '') + '> Có vi phạm (bài này tối đa 60 điểm)</label></details>';

    html += '<p style="margin-top:28px"><a class="btn main" href="#">← Về trang chính</a></p>';
    return html;
  }
  function lessonLinks(mid) {
    var map = { M1: ['m1'], M2: ['m2', 'trello'] }, ids = map[mid] || [];
    var L = (window.LESSONS || []).filter(function (g) { return ids.indexOf(g.id) >= 0; });
    if (!L.length) return '';
    return '<div class="btn-row" style="margin-top:12px">' + L.map(function (g) {
      return '<a class="btn" href="#bg-' + g.id + '">📖 Xem bài giảng: ' + esc(g.title) + '</a>';
    }).join('') + '</div>';
  }
  function choice(mid, act, i, v, label, on, cls) {
    return '<button type="button" class="choice ' + cls + '" data-act="' + act + '" data-m="' + mid + '" data-i="' + i + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
  }

  // ---------- hiển thị ----------
  function render() {
    var focusAct = null, el = document.activeElement;
    if (el && el.getAttribute) focusAct = [el.getAttribute('data-act'), el.getAttribute('data-m'), el.getAttribute('data-i'), el.getAttribute('data-v')];
    var t = totals(), cur = route();
    renderNav(t, cur);
    var lr = lessonRoute(cur);
    document.getElementById('view').classList.toggle('wide', !!lr);
    document.getElementById('view').innerHTML = lr ? viewLesson(lr) : cur === 'huong-dan' ? viewGuide() : (cur && byId(cur)) ? viewModule(byId(cur), t) : viewHome(t);
    document.title = 'Điểm KPI ' + r1(t.kpi) + ' · Lộ trình học';
    if (focusAct && focusAct[0]) {
      var sel = '[data-act="' + focusAct[0] + '"]' + (focusAct[1] ? '[data-m="' + focusAct[1] + '"]' : '') + (focusAct[2] ? '[data-i="' + focusAct[2] + '"]' : '') + (focusAct[3] != null ? '[data-v="' + focusAct[3] + '"]' : '');
      var again = document.querySelector(sel);
      if (again) again.focus({ preventScroll: true });
    }
  }

  // ---------- sự kiện ----------
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'u-start') {
      S.user.start = el.value;
      commit(null, 'Đặt ngày bắt đầu học');
      return;
    }
    var act = el.getAttribute('data-act'), mid = el.getAttribute('data-m'), i = +el.getAttribute('data-i');
    if (act === 'a') {
      var st = S.modules[mid], it = st.a[i] || {};
      it.done = el.checked; it.at = el.checked ? new Date().toISOString() : null;
      st.a[i] = it;
      commit(mid, (el.checked ? 'Xong: ' : 'Bỏ tích: ') + splitTitle(byId(mid).exercises[i]).h);
    } else if (act === 'vio') {
      S.modules[mid].vio = el.checked;
      commit(mid, el.checked ? 'Ghi nhận vi phạm quy tắc' : 'Bỏ ghi nhận vi phạm');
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
      commit(mid, 'Chấm sản phẩm: ' + btn.textContent + ' (' + splitTitle(byId(mid).criteria[i]).h + ')');
    } else if (act === 'c') {
      if (S.modules[mid].c.v === v) return;
      S.modules[mid].c.v = v;
      commit(mid, 'Bài bấm giờ: ' + btn.textContent);
    } else if (act === 'reset') {
      if (window.confirm('Xóa hết điểm và nhật ký? Dữ liệu trên GitHub cũng bị xóa theo.')) {
        S = blank(); log(null, 'Xóa hết dữ liệu'); save(); render(); schedulePush();
      }
    } else if (act === 'gh-connect') {
      var inp = document.getElementById('gh-token'), tok = inp ? inp.value.trim() : '';
      if (!tok) { window.alert('Hãy dán mã kết nối vào ô trước.'); return; }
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
  if (!location.hash && S.history.length === 0) location.replace('#huong-dan');
  render();
  loadRemote();
})();
