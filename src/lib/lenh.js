// Lệnh trong ô Nhập nhanh: sửa / xoá / đánh dấu việc ĐÃ CÓ, và thêm/bỏ từ viết tắt.
// Dùng được ở cả chế độ Script lẫn Text. Mỗi dòng một lệnh, có "- " ở đầu hay không đều được.
//
//   xoá <tên> [@ngày]                  xoá việc. Không ghi ngày + tên là lịch lặp → xoá cả lịch lặp
//                                      (các buổi đã qua vẫn giữ). Có @ngày → chỉ xoá buổi hôm đó.
//   sửa <tên> [@ngày] => <thay đổi>    đổi những gì ghi bên phải, cú pháp như Script:
//   dời <tên> [@ngày] => <thay đổi>      sửa Toán => 1h30m @every t2 13h45     (cả lịch lặp)
//                                        dời họp nhóm @mai => @t6 19h          (một việc)
//                                        sửa Toán @5/1 => @9h                  (chỉ buổi 5/1)
//                                        sửa bcao => Báo cáo vòng tỉnh p1      (đổi tên + ưu tiên)
//   xong <tên> [@ngày]                 đánh dấu xong (không ghi ngày = việc lẻ hoặc buổi hôm nay)
//   để sau <tên> [@ngày]               cất vào Lưu trữ
//   vt <từ> = <nghĩa>                  thêm từ viết tắt (vd: vt hh = hóa học)
//   bỏ vt <từ>                         bỏ một từ viết tắt
//
// File này chỉ ĐỌC lệnh và TÌM việc khớp. Việc ghi vào lịch nằm ở app.html (applyCommand).
import { newDraft } from './model.js';
import { parseScript } from './parse-script.js';
import { readDay, fold, addDays, splitNote } from './dates.js';
import { expand, DEFAULT_ABBREV } from './abbrev.js';

// Chữ đầu dòng (đã bỏ dấu) → lệnh. Cụm dài đặt trước để "xoá vt" không bị đọc thành "xoá".
const OPS = [
  ['bo viet tat', 'unabbr'], ['xoa viet tat', 'unabbr'], ['bo vt', 'unabbr'], ['xoa vt', 'unabbr'],
  ['viet tat', 'abbr'], ['vt', 'abbr'],
  ['de sau', 'later'],
  ['xoa', 'del'], ['del', 'del'],
  ['sua', 'edit'], ['doi', 'edit'], ['edit', 'edit'],
  ['xong', 'done'],
];
export const OP_NAME = { del: 'Xoá', edit: 'Sửa', done: 'Xong', later: 'Để sau', abbr: 'Thêm viết tắt', unabbr: 'Bỏ viết tắt' };
// Dấu ngăn giữa "việc nào" và "đổi thành gì"
const SEP = ['=>', '->', '→', 'thành', 'sang'];

/** Tách chữ, bỏ "- " ở đầu. */
const split = line => {
  let s = line.trim();
  if (s.startsWith('- ')) s = s.slice(2);
  return s.split(/\s+/).filter(Boolean);
};

/** Dòng này là lệnh không? Trả { op, n } (n = số chữ của tên lệnh) hoặc null. */
export function commandOf(line) {
  const w = split(line);
  for (const [key, op] of OPS) {
    const n = key.split(' ').length;
    if (w.length > n && fold(w.slice(0, n).join(' ')) === key) return { op, n };
  }
  return null;
}

/** Phần "việc nào": tên + @ngày (tuỳ chọn). */
function readTarget(w, now, dict) {
  const title = [];
  let date = null, bad = null;
  for (let i = 0; i < w.length; i++) {
    if (w[i].startsWith('@') && w[i].length > 1) {
      const day = readDay([w[i].slice(1), ...w.slice(i + 1)], 0, now);
      if (!day) { bad = w[i]; continue; }
      date = day.iso;
      // "@5/1" đã qua hơn 3 tháng → hiểu là năm sau (hôm nay 18/12 thì @5/1 = 5/1 năm tới)
      if (/^\d{1,2}\/\d{1,2}$/.test(w[i].slice(1)) && date < addDays(now, -90))
        date = String(Number(date.slice(0, 4)) + 1) + date.slice(4);
      i += day.n - 1; continue;
    }
    title.push(w[i]);
  }
  return { title: expand(title.join(' '), dict), date, bad };
}

/** Đọc MỘT dòng lệnh → bản nháp có d.cmd. Dòng sai vẫn trả nháp, kèm errors. */
export function parseCommand(line, now = new Date(), dict = DEFAULT_ABBREV) {
  const d = newDraft('lenh', line);
  const c = commandOf(line);
  if (!c) { d.errors.push('không phải lệnh'); return d; }
  // lệnh sửa: phần "//" bên phải = ghi chú mới; lệnh khác: bỏ ghi chú
  const w = split(c.op === 'edit' ? line : splitNote(line).line).slice(c.n);
  d.cmd = { op: c.op };

  if (c.op === 'abbr' || c.op === 'unabbr') {
    // "vt hh = hóa học", "vt hh=hóa học" hoặc "vt hh hóa học"
    const all = w.join(' ');
    const eqAt = all.indexOf('=');
    const from = (eqAt >= 0 ? all.slice(0, eqAt) : (w[0] || '')).trim().toLowerCase();
    const to = (eqAt >= 0 ? all.slice(eqAt + 1) : w.slice(1).join(' ')).trim();
    d.cmd.from = from;
    if (!from) d.errors.push('thiếu từ viết tắt');
    else if (/\s/.test(from)) d.errors.push('từ viết tắt phải là một chữ liền');
    if (c.op === 'abbr') {
      d.cmd.to = to;
      if (!to) d.errors.push('thiếu nghĩa (vd: vt hh = hóa học)');
    }
    d.fields.title = from;
    return d;
  }

  let left = w, right = null;
  const at = w.findIndex(x => SEP.includes(x.toLowerCase()));
  if (at >= 0) { left = w.slice(0, at); right = w.slice(at + 1); }
  d.cmd.target = readTarget(left, now, dict);
  d.fields.title = d.cmd.target.title;
  if (d.cmd.target.bad) d.errors.push('không hiểu ngày "' + d.cmd.target.bad + '"');
  if (!d.cmd.target.title) d.errors.push('thiếu tên việc cần ' + OP_NAME[c.op].toLowerCase());

  if (c.op === 'edit') {
    if (!right || !right.length) {
      d.errors.push('lệnh sửa cần "=>" và phần đổi, vd: sửa Toán @5/1 => @6/1 9h');
      return d;
    }
    // Phần bên phải đọc như một dòng Script. Chỉ những ô có ghi mới được đổi.
    const p = parseScript('- ' + right.join(' '), now, dict);
    const errs = p.errors.filter(e => e !== 'thiếu tên việc' && !e.startsWith('until chỉ dùng'));
    d.errors.push(...errs);
    if (p.given.date) d.needsConfirm.push(...p.needsConfirm.filter(m => m.startsWith('ngày đã qua')));
    d.cmd.patch = { fields: p.fields, given: p.given, until: p.until };
    if (!Object.keys(p.given).length) d.errors.push('chưa ghi đổi thành gì');
  }
  return d;
}

/** Đọc nhiều dòng: dòng lệnh → parseCommand, dòng thường → hàm `parseLine` của chế độ đang chọn. */
export function parseMixed(text, parseLine, now = new Date(), dict = DEFAULT_ABBREV) {
  return text.split(/\r?\n/).filter(l => l.trim())
    .map(l => (commandOf(l) ? parseCommand(l, now, dict) : parseLine(l, now, dict)));
}

/**
 * Tìm việc khớp lệnh trong dữ liệu của app.
 *   tasks, series: mảng của Planly (S.tasks, S.series); today: 'YYYY-MM-DD'.
 * So tên sau khi bỏ dấu và chữ hoa. Có việc trùng tên y hệt thì chỉ lấy các việc đó;
 * không có thì lấy việc có tên CHỨA chữ đã gõ (fuzzy = true, app sẽ hỏi lại).
 * Trả { tasks: [...], series: [...], fuzzy }.
 */
export function findTargets(cmd, tasks, series, today) {
  const key = fold(cmd.target.title).trim();
  const date = cmd.target.date;
  const op = cmd.op;
  let candT, candS = [];
  if (date) {
    // có ngày → chỉ việc (kể cả buổi của lịch lặp) nằm đúng ngày đó
    candT = tasks.filter(t => t.date === date && !t.later && !(op === 'done' && t.done));
  } else if (op === 'done' || op === 'later') {
    // không ngày → việc lẻ chưa xong, hoặc buổi hôm nay của lịch lặp
    candT = tasks.filter(t => !t.done && !t.later && (t.seriesId ? t.date === today : true));
  } else {
    // xoá / sửa không ngày → cả lịch lặp, và việc lẻ chưa qua (hoặc chưa xếp ngày)
    candS = series;
    candT = tasks.filter(t => !t.seriesId && !t.later && (!t.date || t.date >= today));
  }
  const same = x => fold(x.title || '').trim() === key;
  const part = x => key && fold(x.title || '').includes(key);
  let rT = candT.filter(same), rS = candS.filter(same), fuzzy = false;
  if (!rT.length && !rS.length) { rT = candT.filter(part); rS = candS.filter(part); fuzzy = true; }
  return { tasks: rT, series: rS, fuzzy: fuzzy && (rT.length + rS.length > 0) };
}
