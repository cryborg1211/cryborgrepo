(function () {
  'use strict';

  var KEY = 'kpi-roadmap-v1';
  var C = window.COURSE;
  var MODS = C.modules;
  var storageOk = true;
  var S = load();

  // ---------- state ----------
  function blankModule() {
    return { a: {}, b: [null, null, null, null], c: { v: null, min: '' }, vio: false, vioNote: '', doneAt: null };
  }
  function blank() {
    var m = {};
    MODS.forEach(function (md) { m[md.id] = blankModule(); });
    return { v: 1, user: { name: '', start: '' }, modules: m, extra: { logPct: '', legalPct: '', updateMin: '' }, history: [] };
  }
  function normalize(s) {
    var b = blank();
    if (!s || s.v !== 1 || typeof s !== 'object') return b;
    s.user = Object.assign(b.user, s.user || {});
    s.extra = Object.assign(b.extra, s.extra || {});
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

  // ---------- scoring ----------
  function modScore(md) {
    var st = S.modules[md.id];
    var n = md.exercises.length;
    var done = 0;
    for (var i = 0; i < n; i++) if (st.a[i] && st.a[i].done) done++;
    var A = done / n * 100;
    var bsum = st.b.reduce(function (s, x) { return s + (x || 0); }, 0);
    var B = bsum / 16 * 100;
    var Cv = st.c.v == null ? 0 : st.c.v;
    var raw = 0.4 * A + 0.4 * B + 0.2 * Cv;
    var score = st.vio ? Math.min(raw, 60) : raw;
    var complete = done === n && st.b.every(function (x) { return x !== null; }) && st.c.v !== null;
    var started = done > 0 || st.b.some(function (x) { return x !== null; }) || st.c.v !== null;
    return { A: A, B: B, C: Cv, done: done, n: n, bsum: bsum, score: score, capped: st.vio && raw > 60, complete: complete, started: started };
  }
  function totals() {
    var kpi = 0, per = {};
    MODS.forEach(function (md) { var r = modScore(md); per[md.id] = r; kpi += md.weight / 100 * r.score; });
    return { kpi: kpi, per: per };
  }
  function grade(k) {
    if (k >= 90) return { t: 'Xuất sắc', c: 'ok' };
    if (k >= 75) return { t: 'Đạt', c: 'good' };
    if (k >= 60) return { t: 'Cần ôn', c: 'warn' };
    return { t: 'Chưa đạt', c: 'bad' };
  }
  function conditions(t) {
    var allMin = MODS.every(function (md) { return t.per[md.id].score >= C.moduleMin; });
    var keyMods = MODS.filter(function (md) { return md.min > C.moduleMin; });
    var keyOk = keyMods.every(function (md) { return t.per[md.id].score >= md.min; });
    var noVio = MODS.every(function (md) { return !S.modules[md.id].vio; });
    return [
      { ok: t.kpi >= C.passKpi, text: 'KPI tổng từ ' + C.passKpi },
      { ok: allMin, text: 'Mọi module từ ' + C.moduleMin },
      { ok: keyOk, text: keyMods.map(function (m) { return m.id; }).join(' và ') + ' từ 75' },
      { ok: noVio, text: 'Không vi phạm tuân thủ' }
    ];
  }
  function r1(x) { return (Math.round(x * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); }

  // ---------- dates ----------
  function parseDay(s) { if (!s) return null; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dueDate(md) {
    var d = parseDay(S.user.start);
    if (!d) return null;
    d.setDate(d.getDate() + md.weeks[md.weeks.length - 1] * 7 - 1);
    d.setHours(23, 59, 59, 999);
    return d;
  }
  function fmtDay(d) { return d ? d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'; }
  function fmtTime(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  function status(md, r) {
    var due = dueDate(md), st = S.modules[md.id], now = new Date();
    if (r.complete) {
      if (due && st.doneAt && new Date(st.doneAt) > due) return { t: 'Xong, trễ hạn', c: 'warn' };
      return { t: 'Xong', c: 'ok' };
    }
    if (due && now > due) return { t: 'Quá hạn', c: 'bad' };
    if (r.started) return { t: 'Đang làm', c: 'good' };
    return { t: 'Chưa bắt đầu', c: 'idle' };
  }
  function onTimeCount() {
    var n = 0;
    MODS.forEach(function (md) {
      var st = S.modules[md.id], due = dueDate(md);
      if (st.doneAt && (!due || new Date(st.doneAt) <= due)) n++;
    });
    return n;
  }

  // ---------- history ----------
  function log(mid, text) {
    var t = totals();
    S.history.push({ t: new Date().toISOString(), m: mid || '', text: text, kpi: Math.round(t.kpi * 10) / 10 });
    if (S.history.length > 3000) S.history.splice(0, S.history.length - 3000);
  }
  function commit(mid, text) {
    var justDone = false;
    if (mid) {
      var md = byId(mid), st = S.modules[mid], r = modScore(md);
      if (r.complete && !st.doneAt) { st.doneAt = new Date().toISOString(); justDone = true; }
      if (!r.complete && st.doneAt) st.doneAt = null;
    }
    log(mid, text);
    if (justDone) log(mid, 'Hoàn thành module');
    save();
    render();
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function short(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function route() {
    var h = (location.hash || '').replace('#', '');
    if (/^m[1-9]$/.test(h) && byId(h.toUpperCase())) return h;
    if (h === 'lich-su' || h === 'huong-dan') return h;
    return 'tong-quan';
  }

  // ---------- render: shell ----------
  function renderHeader(t) {
    var g = grade(t.kpi), conds = conditions(t);
    var pass = conds.every(function (c) { return c.ok; });
    document.getElementById('score-hero').innerHTML =
      '<div><div class="big num">' + r1(t.kpi) + '<small> / 100</small></div></div>' +
      '<div class="hero-meta"><span>KPI tổng</span><span class="pill ' + g.c + '">' + g.t + '</span>' +
      '<span>' + (pass ? 'Đủ điều kiện Đạt' : 'Chưa đủ điều kiện Đạt') + '</span></div>';
    var nm = document.getElementById('u-name'), sd = document.getElementById('u-start');
    if (document.activeElement !== nm) nm.value = S.user.name || '';
    if (document.activeElement !== sd) sd.value = S.user.start || '';
    document.getElementById('course-title').textContent = C.title;
  }
  function renderTabs(cur, t) {
    var html = '<a class="tab" href="#tong-quan"' + (cur === 'tong-quan' ? ' aria-current="page"' : '') + '>Tổng quan</a>';
    MODS.forEach(function (md) {
      var r = t.per[md.id], id = md.id.toLowerCase();
      var dot = r.complete ? 'ok' : (r.started ? 'prog' : '');
      html += '<a class="tab" href="#' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + md.id +
        '<span class="dot ' + dot + '" aria-hidden="true"></span></a>';
    });
    html += '<a class="tab" href="#lich-su"' + (cur === 'lich-su' ? ' aria-current="page"' : '') + '>Lịch sử</a>';
    html += '<a class="tab" href="#huong-dan"' + (cur === 'huong-dan' ? ' aria-current="page"' : '') + '>Hướng dẫn</a>';
    document.getElementById('tabs').innerHTML = html;
  }

  // ---------- render: overview ----------
  function viewOverview(t) {
    var g = grade(t.kpi), conds = conditions(t);
    var html = '';
    if (!storageOk) html += '<p class="notice">Trình duyệt đang chặn lưu dữ liệu (chế độ ẩn danh hoặc đã tắt lưu trữ). Thay đổi sẽ mất khi đóng trang; hãy xuất JSON thường xuyên.</p>';
    if (!S.user.start) html += '<p class="notice">Nhập <b>Ngày bắt đầu</b> ở đầu trang để có hạn chót từng module và chỉ số đúng hạn.</p>';
    html += '<div class="cards">' +
      '<div class="card"><div class="k">KPI tổng</div><div class="v num">' + r1(t.kpi) + '</div><div class="s">Thang 100, trung bình có trọng số 7 module</div></div>' +
      '<div class="card"><div class="k">Xếp loại theo điểm</div><div class="v"><span class="pill ' + g.c + '" style="font-size:1rem">' + g.t + '</span></div><div class="s">Từ 90 Xuất sắc · 75–89 Đạt · 60–74 Cần ôn</div></div>' +
      '<div class="card"><div class="k">Điều kiện Đạt</div><ul class="checks">' + conds.map(function (c) {
        return '<li><span class="mark ' + (c.ok ? 'y' : 'n') + '" aria-hidden="true">' + (c.ok ? '✓' : '✗') + '</span><span>' + esc(c.text) + (c.ok ? '' : ' (chưa đạt)') + '</span></li>';
      }).join('') + '</ul></div>' +
      '<div class="card"><div class="k">Đúng hạn</div><div class="v num">' + onTimeCount() + '/7</div><div class="s">Mục tiêu từ 6/7 module xong đúng tuần</div></div>' +
      '</div>';

    html += '<section class="block"><h2>Điểm từng module</h2><p class="lede">Bấm vào một dòng để mở module, tích bài và chấm tiêu chí.</p><div class="tablewrap"><table class="num"><thead><tr>' +
      '<th>Module</th><th class="r">Trọng số</th><th class="r">A bài</th><th class="r">B sản phẩm</th><th class="r">C bấm giờ</th><th class="r">Điểm</th><th class="r">Đóng góp</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>';
    MODS.forEach(function (md) {
      var r = t.per[md.id], s = status(md, r);
      html += '<tr class="link" data-go="' + md.id.toLowerCase() + '" tabindex="0">' +
        '<td><b>' + md.id + '</b> ' + esc(md.name) + '</td>' +
        '<td class="r">' + md.weight + '%</td>' +
        '<td class="r">' + r.done + '/' + r.n + '</td>' +
        '<td class="r">' + r.bsum + '/16</td>' +
        '<td class="r">' + (S.modules[md.id].c.v == null ? '—' : r.C) + '</td>' +
        '<td class="r"><b>' + r1(r.score) + '</b>' + (r.capped ? ' <span class="pill bad">trần 60</span>' : '') +
        '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, r.score)) + '%"></i></div></td>' +
        '<td class="r">' + r1(md.weight / 100 * r.score) + '</td>' +
        '<td>' + fmtDay(dueDate(md)) + '</td>' +
        '<td><span class="pill ' + s.c + '">' + s.t + '</span></td></tr>';
    });
    html += '</tbody><tfoot><tr><td>KPI tổng</td><td class="r">100%</td><td></td><td></td><td></td><td></td><td class="r">' + r1(t.kpi) + '</td><td></td><td></td></tr></tfoot></table></div></section>';

    html += '<section class="block"><h2>KPI theo thời gian</h2><p class="lede">Mỗi điểm là KPI tổng sau một lần cập nhật. Vạch ngang là ngưỡng 60, 75 và 90.</p><div class="chart">' + chartSvg() + '</div></section>';

    var e = S.extra;
    html += '<section class="block"><h2>KPI phụ</h2><p class="lede">Không tính vào điểm tổng. Tự nhập khi có số liệu.</p><div class="extra">' +
      '<label>Bộ dữ liệu có trong nhật ký nguồn (%)<input type="number" min="0" max="100" data-act="extra" data-f="logPct" data-key="x-log" value="' + esc(e.logPct) + '"><small>Mục tiêu 100%</small></label>' +
      '<label>Thông tin pháp lý đã kiểm chứng (%)<input type="number" min="0" max="100" data-act="extra" data-f="legalPct" data-key="x-legal" value="' + esc(e.legalPct) + '"><small>Mục tiêu từ 90%</small></label>' +
      '<label>Thời gian cập nhật dashboard hằng tuần (phút)<input type="number" min="0" data-act="extra" data-f="updateMin" data-key="x-upd" value="' + esc(e.updateMin) + '"><small>Mục tiêu không quá 30 phút</small></label>' +
      '</div></section>';
    return html;
  }

  function chartSvg() {
    var pts = S.history.filter(function (h) { return typeof h.kpi === 'number'; });
    if (pts.length < 2) return '<div class="empty">Biểu đồ hiện khi có từ 2 lần cập nhật trở lên.</div>';
    if (pts.length > 400) { var step = Math.ceil(pts.length / 400); pts = pts.filter(function (_, i) { return i % step === 0 || i === pts.length - 1; }); }
    var W = 640, H = 200, L = 34, R = 12, T = 10, B = 26;
    var t0 = new Date(pts[0].t).getTime(), t1 = new Date(pts[pts.length - 1].t).getTime();
    var span = Math.max(t1 - t0, 1);
    function x(t) { return L + (new Date(t).getTime() - t0) / span * (W - L - R); }
    function y(v) { return T + (100 - v) / 100 * (H - T - B); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="KPI tổng theo thời gian, hiện tại ' + r1(pts[pts.length - 1].kpi) + '">';
    [0, 60, 75, 90, 100].forEach(function (v) {
      var dash = (v === 60 || v === 75 || v === 90) ? ' stroke-dasharray="4 4"' : '';
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"' + dash + '/>';
      s += '<text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + v + '</text>';
    });
    var path = '', area = '';
    pts.forEach(function (p, i) {
      var px = x(p.t).toFixed(1), py = y(p.kpi).toFixed(1);
      path += (i ? 'L' : 'M') + px + ' ' + py;
    });
    area = path + 'L' + x(pts[pts.length - 1].t).toFixed(1) + ' ' + y(0) + 'L' + x(pts[0].t).toFixed(1) + ' ' + y(0) + 'Z';
    s += '<path d="' + area + '" fill="var(--good)" fill-opacity=".10"/>';
    s += '<path d="' + path + '" fill="none" stroke="var(--good)" stroke-width="2" stroke-linejoin="round"/>';
    var last = pts[pts.length - 1];
    s += '<circle cx="' + x(last.t) + '" cy="' + y(last.kpi) + '" r="4" fill="var(--accent)"/>';
    s += '<text x="' + L + '" y="' + (H - 6) + '" font-size="10" fill="var(--muted)">' + esc(fmtDay(new Date(pts[0].t))) + '</text>';
    s += '<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + esc(fmtDay(new Date(last.t))) + '</text>';
    return s + '</svg>';
  }

  // ---------- render: module ----------
  function viewModule(md, t) {
    var st = S.modules[md.id], r = t.per[md.id], s = status(md, r), due = dueDate(md);
    var weeks = md.weeks.length > 1 ? 'Tuần ' + md.weeks[0] + '–' + md.weeks[md.weeks.length - 1] : 'Tuần ' + md.weeks[0];
    var html = '<div class="mhead"><div><p class="eyebrow">' + md.id + ' · ' + weeks + '</p><h2>' + esc(md.name) + '</h2><div class="chips">' +
      '<span class="chip">' + md.hours + ' giờ</span><span class="chip">Trọng số ' + md.weight + '%</span>' +
      (md.min > C.moduleMin ? '<span class="chip">Tối thiểu ' + md.min + ' điểm</span>' : '') +
      '<span class="chip">Hạn ' + fmtDay(due) + '</span><span class="pill ' + s.c + '">' + s.t + '</span></div></div>' +
      '<div class="breakdown num"><div><span class="k">A</span><span class="v">' + Math.round(r.A) + '</span></div>' +
      '<div><span class="k">B</span><span class="v">' + Math.round(r.B) + '</span></div>' +
      '<div><span class="k">C</span><span class="v">' + r.C + '</span></div>' +
      '<div><span class="k">Điểm</span><span class="v main">' + r1(r.score) + '</span></div></div></div>';

    html += '<div class="guide"><p>' + esc(md.intro) + '</p><ul>' + md.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';

    html += '<section class="block"><h2>A · Bài thực hành (' + r.done + '/' + r.n + ')</h2><p class="lede">Tích khi đã làm xong. Ghi link hoặc ghi chú bằng chứng (ảnh, file Drive) để chấm.</p><div class="items">';
    md.exercises.forEach(function (ex, i) {
      var it = st.a[i] || {};
      var id = md.id + '-a-' + i;
      html += '<div class="item' + (it.done ? ' done' : '') + '">' +
        '<input type="checkbox" id="' + id + '" data-key="' + id + '" data-act="a" data-m="' + md.id + '" data-i="' + i + '"' + (it.done ? ' checked' : '') + '>' +
        '<label class="t" for="' + id + '"><strong>Bài ' + (i + 1) + '.</strong> ' + esc(ex) + '</label>' +
        '<div class="meta">' + (it.done && it.at ? '<span>Xong lúc ' + esc(fmtTime(it.at)) + '</span>' : '') +
        '<input type="text" placeholder="Bằng chứng: link Drive, ảnh, ghi chú" aria-label="Bằng chứng bài ' + (i + 1) + '" data-key="' + id + '-n" data-act="note" data-m="' + md.id + '" data-i="' + i + '" value="' + esc(it.note || '') + '"></div></div>';
    });
    html += '</div></section>';

    html += '<section class="block"><h2>B · Sản phẩm (' + r.bsum + '/16)</h2><p class="legend">0 = không có · 2 = dùng được nhưng còn lỗi · 4 = dùng thật, ổn định</p><div class="items">';
    md.criteria.forEach(function (cr, i) {
      var v = st.b[i];
      html += '<div class="crit"><div class="t"><strong>Tiêu chí ' + (i + 1) + '.</strong> ' + esc(cr) + '</div><div class="seg" role="group" aria-label="Điểm tiêu chí ' + (i + 1) + '">' +
        segBtn(md.id, 'b', i, '', 'Chưa chấm', v === null, '') +
        segBtn(md.id, 'b', i, 0, '0', v === 0, 'zero') +
        segBtn(md.id, 'b', i, 2, '2', v === 2, 'two') +
        segBtn(md.id, 'b', i, 4, '4', v === 4, 'four') + '</div></div>';
    });
    html += '</div></section>';

    var cv = st.c.v;
    html += '<section class="block"><h2>C · Bấm giờ</h2><div class="timed"><div><b>' + md.timed.minutes + ' phút:</b> ' + esc(md.timed.text) + '</div>' +
      '<div class="row"><div class="seg" role="group" aria-label="Kết quả bấm giờ">' +
      segBtn(md.id, 'c', 0, '', 'Chưa làm', cv === null, '') +
      segBtn(md.id, 'c', 0, 0, 'Không đạt (0)', cv === 0, 'zero') +
      segBtn(md.id, 'c', 0, 60, 'Đạt 1 trong 2 (60)', cv === 60, 'two') +
      segBtn(md.id, 'c', 0, 100, 'Đạt cả 2 (100)', cv === 100, 'four') + '</div>' +
      '<label>Thời gian thực tế <input type="number" min="0" step="0.5" data-key="' + md.id + '-cmin" data-act="cmin" data-m="' + md.id + '" value="' + esc(st.c.min) + '"> phút</label></div>' +
      '<div class="muted" style="font-size:.8rem">Hai điều kiện: đúng thời gian và đúng độ chính xác.</div></div></section>';

    html += '<section class="block"><h2>Tuân thủ</h2><div class="vio"><label class="main"><input type="checkbox" data-key="' + md.id + '-vio" data-act="vio" data-m="' + md.id + '"' + (st.vio ? ' checked' : '') + '> Có vi phạm tuân thủ (module bị giới hạn tối đa 60 điểm)</label><ul>' +
      C.compliance.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<input type="text" placeholder="Ghi chú vi phạm và cách khắc phục" aria-label="Ghi chú vi phạm" data-key="' + md.id + '-vn" data-act="vionote" data-m="' + md.id + '" value="' + esc(st.vioNote) + '"></div></section>';

    var mh = S.history.filter(function (h) { return h.m === md.id; }).slice(-15).reverse();
    html += '<section class="block"><h2>Lịch sử ' + md.id + '</h2>' + histList(mh, 'Chưa có thay đổi nào ở module này.') + '</section>';
    return html;
  }
  function segBtn(mid, act, i, v, label, on, cls) {
    return '<button type="button" class="' + cls + '" data-key="' + mid + '-' + act + '-' + i + '-' + v + '" data-act="' + act + '" data-m="' + mid + '" data-i="' + i + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
  }
  function histList(list, empty) {
    if (!list.length) return '<p class="muted">' + empty + '</p>';
    return '<ul class="hist num">' + list.map(function (h) {
      return '<li><span class="when">' + esc(fmtTime(h.t)) + '</span><span class="mid">' + esc(h.m || '—') + '</span><span>' + esc(h.text) + '</span><span class="k">KPI ' + r1(h.kpi) + '</span></li>';
    }).join('') + '</ul>';
  }

  // ---------- render: history ----------
  var histFilter = '';
  function viewHistory() {
    var list = S.history.filter(function (h) { return !histFilter || h.m === histFilter; }).slice().reverse();
    var opts = '<option value="">Tất cả</option>' + MODS.map(function (md) { return '<option value="' + md.id + '"' + (histFilter === md.id ? ' selected' : '') + '>' + md.id + '</option>'; }).join('');
    return '<section class="block"><h2>Lịch sử làm bài</h2><p class="lede">Mọi lần tích bài, chấm tiêu chí, bấm giờ đều được ghi lại kèm KPI tổng tại thời điểm đó.</p>' +
      '<div class="toolbar"><label>Lọc <select data-act="hfilter" data-key="hfilter">' + opts + '</select></label>' +
      '<button type="button" class="btn primary" data-act="export" data-key="export">Xuất JSON (sao lưu)</button>' +
      '<button type="button" class="btn" data-act="csv" data-key="csv">Xuất CSV lịch sử</button>' +
      '<button type="button" class="btn" data-act="import" data-key="import">Nhập JSON</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
      '<button type="button" class="btn danger" data-act="reset" data-key="reset">Xóa toàn bộ dữ liệu</button></div>' +
      '<p class="muted" style="font-size:.84rem">' + S.history.length + ' mục. Dữ liệu chỉ nằm trong trình duyệt này; đổi máy hoặc xóa dữ liệu trình duyệt sẽ mất, nên xuất JSON mỗi tuần.</p>' +
      histList(list, 'Chưa có lịch sử.') + '</section>';
  }

  // ---------- render: guide ----------
  function viewGuide() {
    var mods = MODS.map(function (md) { return '<li><b>' + md.id + '</b> ' + esc(md.name) + ': ' + md.hours + ' giờ, trọng số ' + md.weight + '%' + (md.min > C.moduleMin ? ', tối thiểu ' + md.min : '') + '</li>'; }).join('');
    return '<div class="doc">' +
      '<h2>Cách dùng</h2><ol>' +
      '<li>Nhập tên và <b>ngày bắt đầu</b> ở đầu trang. Hạn chót từng module tính theo ngày này.</li>' +
      '<li>Mở từng module (M1 đến M7). Làm xong bài nào thì <b>tích</b> bài đó và dán link bằng chứng.</li>' +
      '<li>Khi có sản phẩm, chấm <b>4 tiêu chí</b>: 0, 2 hoặc 4 điểm.</li>' +
      '<li>Làm bài <b>bấm giờ</b> rồi chọn kết quả: không đạt, đạt 1 trong 2, đạt cả 2.</li>' +
      '<li>Nếu có lỗi tuân thủ, tích ô <b>vi phạm</b>: module bị giới hạn tối đa 60 điểm.</li>' +
      '<li>Mỗi tuần vào <b>Lịch sử</b> bấm “Xuất JSON” để sao lưu.</li></ol>' +
      '<h2>Cách tính điểm</h2><pre>Điểm module = 0,4 × A + 0,4 × B + 0,2 × C\nA = số bài xong ÷ tổng số bài × 100\nB = tổng điểm 4 tiêu chí ÷ 16 × 100\nC = 100 (đạt cả 2) · 60 (đạt 1) · 0 (không đạt)\nKPI tổng = Σ trọng số × điểm module</pre>' +
      '<h2>Điều kiện Đạt</h2><ul><li>KPI tổng từ 75</li><li>Mọi module từ 60</li><li>M1 (Drive và bảo mật) và M7 (capstone) từ 75</li><li>Không vi phạm tuân thủ</li></ul>' +
      '<h2>Xếp loại</h2><ul><li>Từ 90: Xuất sắc</li><li>75–89: Đạt</li><li>60–74: Cần ôn, làm lại module dưới 75 trong 1 tuần</li><li>Dưới 60: Chưa đạt, học lại từ module yếu nhất</li></ul>' +
      '<h2>7 module</h2><ul>' + mods + '</ul>' +
      '<h2>Lỗi tuân thủ</h2><ul>' + C.compliance.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h2>Dữ liệu lưu ở đâu</h2><p>Trong bộ nhớ của trình duyệt đang dùng (localStorage), không gửi lên máy chủ nào. Mở trên máy khác sẽ thấy trống: dùng “Xuất JSON” ở máy cũ và “Nhập JSON” ở máy mới.</p>' +
      '</div>';
  }

  // ---------- main render ----------
  function render() {
    var activeKey = document.activeElement && document.activeElement.getAttribute('data-key');
    var t = totals(), cur = route();
    renderHeader(t);
    renderTabs(cur, t);
    var v = document.getElementById('view');
    if (cur === 'tong-quan') v.innerHTML = viewOverview(t);
    else if (cur === 'lich-su') v.innerHTML = viewHistory();
    else if (cur === 'huong-dan') v.innerHTML = viewGuide();
    else v.innerHTML = viewModule(byId(cur.toUpperCase()), t);
    document.title = 'KPI ' + r1(t.kpi) + ' · Lộ trình 5 tuần';
    if (activeKey) {
      var el = document.querySelector('[data-key="' + activeKey + '"]');
      if (el && el !== document.activeElement) el.focus({ preventScroll: true });
    }
  }

  // ---------- events ----------
  document.addEventListener('change', function (e) {
    var el = e.target, act = el.getAttribute('data-act'), mid = el.getAttribute('data-m');
    var i = +el.getAttribute('data-i');
    if (el.id === 'u-name') { S.user.name = el.value.trim(); commit(null, 'Đổi tên người học: ' + (S.user.name || '(trống)')); return; }
    if (el.id === 'u-start') { S.user.start = el.value; commit(null, 'Đặt ngày bắt đầu: ' + (el.value ? fmtDay(parseDay(el.value)) : '(trống)')); return; }
    if (!act) return;
    var md = mid && byId(mid), st = mid && S.modules[mid];
    if (act === 'a') {
      var it = st.a[i] || {};
      it.done = el.checked; it.at = el.checked ? new Date().toISOString() : null;
      st.a[i] = it;
      commit(mid, (el.checked ? 'Xong bài ' : 'Bỏ tích bài ') + (i + 1) + ': ' + short(md.exercises[i], 60));
    } else if (act === 'note') {
      var it2 = st.a[i] || { done: false };
      it2.note = el.value.trim(); st.a[i] = it2;
      commit(mid, 'Cập nhật bằng chứng bài ' + (i + 1));
    } else if (act === 'cmin') {
      st.c.min = el.value;
      commit(mid, 'Ghi thời gian bấm giờ: ' + (el.value || '—') + ' phút');
    } else if (act === 'vio') {
      st.vio = el.checked;
      commit(mid, el.checked ? 'Đánh dấu vi phạm tuân thủ (trần 60 điểm)' : 'Bỏ đánh dấu vi phạm tuân thủ');
    } else if (act === 'vionote') {
      st.vioNote = el.value.trim();
      commit(mid, 'Cập nhật ghi chú vi phạm');
    } else if (act === 'extra') {
      var f = el.getAttribute('data-f');
      S.extra[f] = el.value;
      var names = { logPct: 'Bộ dữ liệu có nhật ký', legalPct: 'Pháp lý đã kiểm', updateMin: 'Thời gian cập nhật dashboard' };
      commit(null, 'KPI phụ · ' + names[f] + ': ' + (el.value || '—'));
    } else if (act === 'hfilter') {
      histFilter = el.value; render();
    }
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    var row = e.target.closest('tr[data-go]');
    if (row && !btn) { location.hash = row.getAttribute('data-go'); return; }
    if (!btn || btn.tagName !== 'BUTTON') return;
    var act = btn.getAttribute('data-act'), mid = btn.getAttribute('data-m'), i = +btn.getAttribute('data-i');
    var raw = btn.getAttribute('data-v'), v = raw === '' ? null : +raw;
    if (act === 'b') {
      var st = S.modules[mid];
      if (st.b[i] === v) return;
      st.b[i] = v;
      commit(mid, 'Tiêu chí ' + (i + 1) + ': ' + (v === null ? 'chưa chấm' : v + '/4'));
    } else if (act === 'c') {
      var st2 = S.modules[mid];
      if (st2.c.v === v) return;
      st2.c.v = v;
      var lbl = { 0: 'không đạt', 60: 'đạt 1 trong 2', 100: 'đạt cả 2' };
      commit(mid, 'Bấm giờ: ' + (v === null ? 'chưa làm' : lbl[v] + ' (' + v + ')'));
    } else if (act === 'export') {
      download('kpi-lo-trinh-' + today() + '.json', JSON.stringify(S, null, 2), 'application/json');
    } else if (act === 'csv') {
      var rows = [['thoi_gian', 'module', 'noi_dung', 'kpi_tong']].concat(S.history.map(function (h) { return [h.t, h.m, h.text, h.kpi]; }));
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      download('lich-su-kpi-' + today() + '.csv', '﻿' + csv, 'text/csv');
    } else if (act === 'import') {
      document.getElementById('import-file').click();
    } else if (act === 'reset') {
      if (window.confirm('Xóa toàn bộ tiến độ và lịch sử trong trình duyệt này? Không khôi phục được nếu chưa xuất JSON.')) {
        S = blank(); log(null, 'Xóa toàn bộ dữ liệu'); save(); render();
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    var row = e.target.closest && e.target.closest('tr[data-go]');
    if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = row.getAttribute('data-go'); }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id !== 'import-file' || !e.target.files || !e.target.files[0]) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (err) { window.alert('File không phải JSON hợp lệ.'); return; }
      if (!data || data.v !== 1 || !data.modules) { window.alert('File không đúng định dạng sao lưu của web KPI này.'); return; }
      if (!window.confirm('Thay dữ liệu hiện tại bằng file đã chọn?')) return;
      S = normalize(data); log(null, 'Nhập dữ liệu từ file JSON'); save(); render();
    };
    reader.readAsText(e.target.files[0]);
  });

  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 0);
  }

  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  render();
})();
