// Ô "Nhập nhanh": gõ hoặc dán nhiều dòng (Script hoặc Text) → bấm Đọc → bảng nháp sửa được → Thêm.
// File này chỉ lo phần giao diện. Việc đọc dòng nằm ở parse-script.js / parse-text.js,
// việc ghi vào lịch nằm ở app.html (window.LichVietApp.addDrafts).
//
// Mẹo học HTML: mọi thứ hiện trên màn hình ở đây đều là một chuỗi HTML (xem hàm rowHTML),
// được gán vào trang bằng innerHTML. Sửa chuỗi đó là thấy giao diện đổi.
import { parseScript } from './parse-script.js';
import { parseText } from './parse-text.js';
import { validate } from './validate.js';
import { loadDict, saveDict } from './abbrev.js';
import { parseMixed, findTargets, OP_NAME } from './lenh.js';

// CSS riêng cho bảng nháp, chèn vào trang một lần.
const CSS = `
.nh-area{width:100%;min-height:120px;background:var(--field);border:0;border-radius:12px;padding:12px 14px;
  font:15px/1.5 ui-monospace,Menlo,monospace;outline:none;resize:vertical;color:var(--text)}
.nh-row{background:var(--field);border-radius:12px;padding:10px 12px;display:grid;gap:8px;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-left:4px solid var(--accent)}
.nh-row.err{border-left-color:var(--red)}
.nh-row.ask{border-left-color:var(--orange)}
.nh-row .raw{grid-column:1/-1;font:12px ui-monospace,Menlo,monospace;color:var(--text-3)}
.nh-row label{min-width:0;display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--text-3)}
.nh-row label.full{grid-column:1/-1}
.nh-row label.nh-chk{grid-column:1/-1;flex-direction:row;align-items:center;gap:6px;font-size:13px;color:var(--text-2)}
.nh-row input,.nh-row select{background:var(--chip);border:0;border-radius:8px;padding:7px 9px;font-size:15px;
  color:var(--text);outline:none;min-width:0;width:100%}
.nh-row input[type=checkbox]{-webkit-appearance:checkbox;appearance:auto;width:20px;height:20px;padding:0;flex:none}
.nh-msg{grid-column:1/-1;font-size:13px}
.nh-msg.e{color:var(--red)} .nh-msg.a{color:var(--orange)}
.nh-rep{grid-column:1/-1;font-size:13px;color:var(--accent);font-weight:600}
.nh-row.cmd{border-left-color:var(--text-3)}
.nh-row.cmd.err{border-left-color:var(--red)} .nh-row.cmd.ask{border-left-color:var(--orange)}
.nh-op{grid-column:1/-1;font-size:15px;font-weight:600}
.nh-hit{grid-column:1/-1;font-size:13px;color:var(--text-2);display:flex;flex-direction:column;gap:2px}
`;
function addCSS() {
  if (document.getElementById('nh-css')) return;
  const st = document.createElement('style');
  st.id = 'nh-css'; st.textContent = CSS;
  document.head.appendChild(st);
}

// Chống chèn HTML lạ từ chữ người dùng gõ: '<' thành '&lt;' ...
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
// Ngày hiện kiểu Việt Nam dd/mm/yy. Ô nhập là ô chữ thường (không dùng type="date"
// vì ô ngày của trình duyệt hiện theo vùng của máy, có máy ra mm/dd/yy).
// '2026-12-05' → '05/12/26'
const showDate = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4) : '';
// '5/12', '05/12/26', '5/12/2026' → '2026-12-05'; trống → null; sai → undefined
function readDate(txt) {
  const t = txt.trim();
  if (!t) return null;
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(t);
  if (!m) return undefined;
  const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : new Date().getFullYear();
  const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
  if (d.getDate() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1) return undefined;   // chặn 31/2
  return y + '-' + pad(m[2]) + '-' + pad(m[1]);
}
// '17:00', '17h', '17h30', '9' → {hour, minute}; sai → null
function readTime(txt) {
  const m = /^(\d{1,2})(?:[:h](\d{1,2})?)?$/i.exec(txt.trim());
  return m ? { hour: Number(m[1]), minute: m[2] ? Number(m[2]) : 0 } : null;
}

const THU = ['', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy', 'Chủ nhật'];

let mode = 'text';     // 'script' hoặc 'text'
let drafts = [];       // các nháp sau khi bấm Đọc
let lastInput = '';    // giữ lại chữ đã gõ khi mở lại bảng

// Một việc / lịch lặp khớp lệnh → một dòng chữ để người dùng xem trước
const hitText = x => x.kind === 'week' || x.kind === 'daily'
  ? esc(x.title) + ' · lịch lặp ' + (x.kind === 'daily' ? 'hằng ngày' : (x.days || []).map(i => THU[i + 1]).join(', '))
  : esc(x.title) + (x.date ? ' · ' + showDate(x.date) : ' · chưa xếp ngày')
    + (x.start != null ? ' ' + pad(Math.floor(x.start / 60) % 24) + ':' + pad(x.start % 60) : '') + (x.done ? ' (đã xong)' : '');

/** Hàng của một dòng lệnh (xoá, sửa, xong, để sau, viết tắt): chỉ xem trước, không có ô sửa. */
function cmdHTML(d, i) {
  const c = d.cmd || {};
  const cls = d.errors.length ? 'err' : (d.needsConfirm.length ? 'ask' : '');
  let what = '';
  if (c.op === 'abbr') what = `<div class="nh-hit">${esc(c.from)} → ${esc(c.to)}</div>`;
  else if (c.op === 'unabbr') what = `<div class="nh-hit">bỏ "${esc(c.from)}"</div>`;
  else if (d.match) {
    const all = [...d.match.series, ...d.match.tasks];
    what = `<div class="nh-hit">${all.slice(0, 6).map(x => '• ' + hitText(x)).join('<br>')}${all.length > 6 ? '<br>… và ' + (all.length - 6) + ' việc nữa' : ''}</div>`;
  }
  return `
  <div class="nh-row cmd ${cls}" data-i="${i}">
    <div class="raw">${esc(d.raw)}</div>
    <div class="nh-op">${OP_NAME[c.op] || 'Lệnh'}${d.match ? ' · ' + (d.match.series.length + d.match.tasks.length) + ' mục' : ''}</div>
    ${what}
    ${d.errors.map(m => `<div class="nh-msg e">✕ ${esc(m)}</div>`).join('')}
    ${d.needsConfirm.map(m => `<div class="nh-msg a">? ${esc(m)}</div>`).join('')}
    ${d.needsConfirm.length && !d.errors.length
      ? `<label class="nh-chk"><input type="checkbox" data-k="ok" ${d.ok ? 'checked' : ''}>Đúng rồi, làm đi</label>` : ''}
  </div>`;
}

/** Lệnh xoá/sửa/xong/để sau: tìm việc khớp trong lịch, rồi gắn lỗi / câu hỏi xác nhận. */
function checkCommand(d) {
  const c = d.cmd;
  if (!c || !c.target || d.errors.length) return;
  const st = window.LichVietApp.state();
  d.match = findTargets(c, st.tasks, st.series, st.today);
  const n = d.match.tasks.length + d.match.series.length;
  if (!n) { d.errors.push('không tìm thấy việc "' + c.target.title + '"' + (c.target.date ? ' ngày ' + showDate(c.target.date) : '')); return; }
  const g = c.patch ? c.patch.given : {};
  if (c.op === 'edit' && d.match.series.length && g.date)
    d.errors.push('lịch lặp không có ngày riêng; muốn đổi một buổi thì ghi @ngày bên trái, vd: dời Toán @5/1 => @6/1 9h');
  if (c.op === 'edit' && d.match.tasks.length && g.repeat)
    d.errors.push('việc một lần không đổi thành lịch lặp được; xoá rồi thêm dòng mới');
  if (d.errors.length) return;
  if (d.match.fuzzy) d.needsConfirm.push('không có việc trùng tên y hệt, đây là các việc có chứa chữ "' + c.target.title + '"');
  if (c.op === 'del' && d.match.series.length) d.needsConfirm.push('xoá cả lịch lặp (các buổi đã qua vẫn giữ)');
  if (n > 1) d.needsConfirm.push('khớp ' + n + ' mục, làm hết?');
}

/** Một hàng nháp = một khối HTML có các ô sửa được. */
function rowHTML(d, i) {
  if (d.source === 'lenh') return cmdHTML(d, i);
  const f = d.fields;
  const time = f.hour != null ? pad(f.hour) + ':' + pad(f.minute || 0) : '';
  const cls = d.errors.length ? 'err' : (d.needsConfirm.length ? 'ask' : '');
  const rep = f.repeat
    ? (f.repeat.freq === 'daily' ? 'Lặp hằng ngày' : 'Lặp mỗi ' + THU[f.repeat.weekday])
      + (f.repeat.until ? ' đến ' + f.repeat.until.split('-').reverse().join('/') : '')
    : '';
  return `
  <div class="nh-row ${cls}" data-i="${i}">
    <div class="raw">${esc(d.raw)}</div>
    <label class="full">Việc<input data-k="title" value="${esc(f.title)}"></label>
    ${f.repeat ? `<div class="nh-rep">${rep} · lịch cố định</div>`
               : `<label>Ngày<input data-k="date" inputmode="numeric" placeholder="dd/mm/yy" value="${showDate(f.date)}"></label>`}
    <label>Giờ<input data-k="time" inputmode="numeric" placeholder="hh:mm" value="${time}"></label>
    <label>Thời lượng (phút)<input type="number" min="5" step="5" data-k="dur" value="${f.dur ?? ''}" placeholder="mặc định"></label>
    <label>Ưu tiên<select data-k="pri">
      <option value="1" ${f.pri === 1 ? 'selected' : ''}>p1 Cao</option>
      <option value="2" ${f.pri === 2 ? 'selected' : ''}>p2 Vừa</option>
      <option value="3" ${f.pri === 3 ? 'selected' : ''}>p3 Hơi thấp</option>
      <option value="4" ${f.pri === 4 ? 'selected' : ''}>p4 Thấp</option></select></label>
    <label class="full">Hạn chót<input data-k="deadline" inputmode="numeric" placeholder="dd/mm/yy hh:mm"
      value="${f.deadline ? showDate(f.deadline.slice(0, 10)) + ' ' + f.deadline.slice(11, 16) : ''}"></label>
    <label class="full">Ghi chú<input data-k="note" value="${esc(f.note)}" placeholder="(trống)"></label>
    <label class="nh-chk"><input type="checkbox" data-k="untilDone" ${f.untilDone ? 'checked' : ''}>Làm đến khi xong</label>
    ${d.errors.map(m => `<div class="nh-msg e">✕ ${esc(m)}</div>`).join('')}
    ${d.needsConfirm.map(m => `<div class="nh-msg a">? ${esc(m)}</div>`).join('')}
    ${d.needsConfirm.length && !d.errors.length
      ? `<label class="nh-chk"><input type="checkbox" data-k="ok" ${d.ok ? 'checked' : ''}>Đúng rồi, giữ nguyên</label>` : ''}
  </div>`;
}

/** Ô vừa sửa → ghi lại vào nháp, kiểm tra lại, vẽ lại hàng đó. */
function onEdit(e, box) {
  const el = e.target, k = el.dataset.k;
  const row = el.closest('.nh-row'); if (!k || !row) return;
  const d = drafts[Number(row.dataset.i)], f = d.fields;
  if (k === 'ok') { d.ok = el.checked; return; }
  if (k === 'title') f.title = el.value;
  if (k === 'note') { f.note = el.value; return; }
  const bad = [];                                       // ô gõ sai định dạng
  if (k === 'date') { const v = readDate(el.value); if (v === undefined) bad.push('ngày phải dạng dd/mm/yy'); else f.date = v; }
  if (k === 'time') {
    if (!el.value.trim()) { f.hour = null; f.minute = null; }
    else { const c = readTime(el.value); if (c) { f.hour = c.hour; f.minute = c.minute; } else bad.push('giờ phải dạng hh:mm'); }
  }
  if (k === 'dur') f.dur = el.value ? Number(el.value) : null;
  if (k === 'pri') f.pri = Number(el.value);
  if (k === 'deadline') {
    const [dPart = '', tPart = ''] = el.value.trim().split(/\s+/);
    const day = readDate(dPart), c = tPart ? readTime(tPart) : { hour: 23, minute: 59 };
    if (!dPart) f.deadline = null;
    else if (day && c) f.deadline = day + 'T' + pad(c.hour) + ':' + pad(c.minute);
    else bad.push('hạn phải dạng dd/mm/yy hh:mm');
  }
  if (k === 'untilDone') f.untilDone = el.checked;
  d.errors = []; d.needsConfirm = []; d.ok = false;   // kiểm tra lại từ đầu
  validate(d, new Date());
  d.errors.push(...bad);
  if (bad.length) {                                    // gõ sai: giữ nguyên chữ đã gõ để sửa tiếp, báo lỗi
    row.className = 'nh-row err';
    window.LichVietApp.toast(bad[0]);
  } else if (k !== 'title') {                                 // ô chữ thì khỏi vẽ lại để không mất con trỏ
    // Vẽ lại hàng ở lượt sau: thay hàng ngay lúc này làm ô đang gõ mất focus và bắn thêm sự kiện change.
    setTimeout(() => { if (row.isConnected) row.outerHTML = rowHTML(d, Number(row.dataset.i)); }, 0);
  } else {
    row.className = 'nh-row ' + (d.errors.length ? 'err' : d.needsConfirm.length ? 'ask' : '');
  }
}

export function openQuick() {
  const app = window.LichVietApp;
  addCSS();
  const sh = app.openSheet(`
    <div class="sh-h"><button class="tb" id="nhClose">Đóng</button><div class="t">Nhập nhanh</div>
      <button class="tb r strong" id="nhAdd">Thêm</button></div>
    <div class="sh-b">
      <div class="seg" id="nhMode">
        <button data-m="text">Text</button><button data-m="script">Script</button></div>
      <div class="hint" id="nhHint"></div>
      <textarea class="nh-area" id="nhIn" spellcheck="false" autocapitalize="off"></textarea>
      <button class="prim" id="nhRead">Đọc</button>
      <div id="nhList" style="display:flex;flex-direction:column;gap:10px"></div>
    </div>`);
  const $ = sel => sh.querySelector(sel);
  const input = $('#nhIn'), list = $('#nhList');
  input.value = lastInput;

  const HINT = {
    text: 'Mỗi dòng: ngày giờ phút việc [thời lượng] [p1-4] [hạn ...] [?] [// ghi chú]. Ví dụ: mai 9 30 làm bcao 1h p1 hạn 17h. Ngày: hnay, nay, mai, mốt, hôm kia, thứ 6, t6 tuần sau, 5/12; bỏ trống = hôm nay. p1 Cao, p2 Vừa, p3 Hơi thấp, p4 Thấp.',
    script: 'Mỗi dòng: - tên [45m] [// ghi chú] [@every t5 19h] [until 15/1] [@daily 6h30] [@4/12 9h | @mai 9h] [!hạn] [p1-4] [#nhãn]. Sửa việc cũ: xoá Toán @5/1 · dời họp @mai => @t6 19h · sửa Toán => 1h30m · xong bcao · để sau đọc sách · vt hh = hóa học',
  };
  const showMode = () => {
    sh.querySelectorAll('#nhMode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    $('#nhHint').textContent = HINT[mode];
    input.placeholder = mode === 'text' ? 'mai 9 30 làm bcao 1h p1\nt5 19 00 học lý 45p' : '- Toán 1h30m @every t2 7h until 15/1 #hoc';
  };
  showMode();
  $('#nhMode').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    mode = b.dataset.m; showMode();
  });

  $('#nhRead').addEventListener('click', () => {
    lastInput = input.value;
    const now = new Date();
    // dòng lệnh (xoá/sửa/xong/vt…) đọc bằng lenh.js, dòng thường đọc theo chế độ đang chọn
    drafts = parseMixed(input.value, mode === 'text' ? parseText : parseScript, now, loadDict());
    drafts.forEach(checkCommand);
    list.innerHTML = drafts.length ? drafts.map(rowHTML).join('') : '<div class="hint">Chưa có dòng nào.</div>';
  });

  list.addEventListener('change', e => onEdit(e, list));
  list.addEventListener('input', e => { if (e.target.dataset.k === 'title' || e.target.dataset.k === 'note') onEdit(e, list); });

  $('#nhClose').addEventListener('click', () => { lastInput = input.value; app.closeSheet(); });

  $('#nhAdd').addEventListener('click', () => {
    if (!drafts.length) { app.toast('Bấm Đọc trước đã'); return; }
    const bad = drafts.filter(d => d.errors.length).length;
    const wait = drafts.filter(d => !d.errors.length && d.needsConfirm.length && !d.ok).length;
    if (bad || wait) {
      app.toast((bad ? bad + ' dòng lỗi (đỏ)' : '') + (bad && wait ? ', ' : '') +
                (wait ? wait + ' dòng cần xác nhận (cam)' : '') + '. Sửa hoặc tick "Đúng rồi" trước.');
      return;
    }
    // từ viết tắt: ghi vào từ điển trên máy (không nằm trong lịch nên không hoàn tác bằng ↶)
    const ab = drafts.filter(d => d.cmd && (d.cmd.op === 'abbr' || d.cmd.op === 'unabbr'));
    if (ab.length) {
      let dict = loadDict().filter(x => !ab.some(d => d.cmd.from === x.from.toLowerCase()));
      ab.forEach(d => { if (d.cmd.op === 'abbr') dict.push({ from: d.cmd.from, to: d.cmd.to, enabled: true }); });
      saveDict(dict);
    }
    const rest = drafts.filter(d => !ab.includes(d));
    const r = rest.length ? app.addDrafts(rest) : { add: 0, cmd: 0 };
    drafts = []; lastInput = '';
    app.closeSheet();
    const parts = [];
    if (r.add) parts.push('thêm ' + r.add + ' việc');
    if (r.cmd) parts.push('đổi ' + r.cmd + ' mục');
    if (ab.length) parts.push(ab.length + ' từ viết tắt');
    app.toast('Đã ' + (parts.join(', ') || 'xong'), r.add + r.cmd > 0);
  });

  setTimeout(() => input.focus(), 250);
}
