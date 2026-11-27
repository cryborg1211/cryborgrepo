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
    var h = (location.hash || '').replace('#', '').toUpperCase();
    return byId(h) ? h : '';
  }

  // ---------- trang chính ----------
  function viewHome(t) {
    var ok = passed(t), gap = Math.max(0, C.passKpi - t.kpi);
    var msg = ok ? 'Đã đạt yêu cầu lộ trình.'
      : t.kpi >= C.passKpi ? 'Đủ điểm, nhưng còn bài học chưa đủ điểm tối thiểu.'
      : 'Cần ' + C.passKpi + ' điểm để đạt. Còn thiếu ' + r1(gap) + ' điểm.';
    var html = '';
    if (!storageOk) html += '<p class="notice">Máy đang chặn lưu dữ liệu. Hãy bấm “Sao lưu” trước khi đóng trang.</p>';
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

    html += '<h2 class="sec">Cách dùng</h2><div class="box"><ol class="steps">' +
      '<li>Chọn ngày bắt đầu học ở khung trên cùng.</li>' +
      '<li>Bấm vào bài học, làm xong việc nào thì tích việc đó.</li>' +
      '<li>Chấm sản phẩm và bài bấm giờ khi đã làm.</li>' +
      '<li>Mỗi tuần bấm “Sao lưu” để giữ dữ liệu.</li></ol></div>';

    var recent = S.history.slice(-8).reverse();
    html += '<h2 class="sec">Việc làm gần đây</h2><div class="box">' +
      (recent.length ? '<ul class="log">' + recent.map(function (h) {
        return '<li><span class="when">' + esc(fmtTime(h.t)) + '</span>' + (h.m ? h.m + ': ' : '') + esc(h.text) + '</li>';
      }).join('') + '</ul>' : '<p style="margin:0">Chưa có gì. Bấm vào một bài học để bắt đầu.</p>') + '</div>';

    html += '<h2 class="sec">Giữ dữ liệu</h2><p class="hint">Dữ liệu nằm trong máy này. Sao lưu để không bị mất khi đổi máy.</p>' +
      '<div class="btn-row"><button type="button" class="btn main" data-act="export">Sao lưu</button>' +
      '<button type="button" class="btn" data-act="import">Khôi phục từ file</button></div>' +
      '<p><button type="button" class="link-danger" data-act="reset">Xóa hết dữ liệu</button></p>';
    return html;
  }

  // ---------- trang bài học ----------
  function viewModule(md, t) {
    var st = S.modules[md.id], r = t.per[md.id];
    var html = '<a class="btn back" href="#">← Về trang chính</a>' +
      '<div class="mhead"><div class="code">Bài học ' + md.id + ' · ' + md.hours + ' giờ</div><h1>' + esc(md.name) + '</h1>' +
      '<p class="intro">' + esc(md.intro) + '</p></div>' +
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
  function choice(mid, act, i, v, label, on, cls) {
    return '<button type="button" class="choice ' + cls + '" data-act="' + act + '" data-m="' + mid + '" data-i="' + i + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
  }

  // ---------- hiển thị ----------
  function render() {
    var focusAct = null, el = document.activeElement;
    if (el && el.getAttribute) focusAct = [el.getAttribute('data-act'), el.getAttribute('data-m'), el.getAttribute('data-i'), el.getAttribute('data-v')];
    var t = totals(), cur = route();
    document.getElementById('view').innerHTML = cur ? viewModule(byId(cur), t) : viewHome(t);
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
    if (el.id === 'import-file') { importFile(el); return; }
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
    } else if (act === 'export') {
      download('sao-luu-kpi-' + today() + '.json', JSON.stringify(S, null, 2));
    } else if (act === 'import') {
      document.getElementById('import-file').click();
    } else if (act === 'reset') {
      if (window.confirm('Xóa hết điểm và nhật ký trong máy này? Nếu chưa sao lưu thì không lấy lại được.')) {
        S = blank(); log(null, 'Xóa hết dữ liệu'); save(); render();
      }
    }
  });

  function importFile(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (err) { window.alert('File này không đọc được.'); return; }
      if (!data || data.v !== 1 || !data.modules) { window.alert('Đây không phải file sao lưu của trang này.'); return; }
      if (!window.confirm('Thay dữ liệu hiện tại bằng file sao lưu?')) return;
      S = normalize(data); log(null, 'Khôi phục từ file sao lưu'); save(); render();
    };
    reader.readAsText(f);
    input.value = '';
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function download(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 0);
  }

  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  render();
})();
