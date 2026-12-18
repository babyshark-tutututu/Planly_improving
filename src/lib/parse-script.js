// Chế độ Script (mục 6.1), mỗi dòng một việc:
//   "- <tiêu đề> [45m|1h|1h30m] [@every t5 19h [until 15/1] | @daily 6h30 | @4/12 9h30 | @mai 9h | @9h] [!hạn] [p1..p4] [#nhãn]"
// Lệnh sửa/xoá việc cũ và thêm từ viết tắt nằm ở lenh.js.
// Cách đọc: duyệt từng chữ từ trái sang phải. Chữ nào khớp một mẫu (thời lượng, @..., until, !, p, #)
// thì lấy vào ô tương ứng; chữ không khớp mẫu nào thì thuộc tên việc.
import { newDraft, KIND } from './model.js';
import { validate } from './validate.js';
import { addDays, readWeekday, readDay, dayMonth, dayMonthYear, clock, duration, joinDateTime, splitNote } from './dates.js';
import { expand, DEFAULT_ABBREV } from './abbrev.js';

/** Đọc MỘT dòng Script, trả về một bản nháp. Dòng sai vẫn trả nháp, kèm errors. */
export function parseScript(line, now = new Date(), abbrevDict = DEFAULT_ABBREV) {
  const d = newDraft('script', line);
  d.kind = KIND.FLEXIBLE;
  d.given = {};                 // ô nào dòng này có ghi (lệnh "sửa" chỉ đổi những ô này)
  const f = d.fields;
  const err = msg => d.errors.push(msg);

  const sn = splitNote(line);
  f.note = sn.note; if (sn.note) d.given.note = true;
  let s = sn.line.trim();
  if (!s) { err('dòng trống'); return validate(d, now); }
  if (s === '-' || s.startsWith('- ')) s = s.slice(1).trim();
  else err('thiếu "- " ở đầu dòng');

  const w = s.split(/\s+/).filter(Boolean);
  const title = [];
  let until = null;

  // Đọc giờ ở vị trí i; sai thì báo lỗi. Trả về true nếu đọc được.
  const takeClock = (i, what) => {
    const c = w[i] ? clock(w[i]) : null;
    if (!c) { err(what + ' thiếu giờ (vd 19h, 7h30)'); return false; }
    f.hour = c.hour; f.minute = c.minute; d.given.time = true; return true;
  };

  for (let i = 0; i < w.length; i++) {
    const tok = w[i];
    const low = tok.toLowerCase();

    if (low === '@every') {                       // lặp hằng tuần: @every t5 19h / @every thứ 5 19h
      const wd = readWeekday(w, i + 1);
      if (!wd) { err('@every cần thứ hợp lệ (t2..t7, cn, thứ 2, chủ nhật…), gặp "' + (w[i + 1] || '') + '"'); i++; continue; }
      f.repeat = { freq: 'weekly', weekday: wd.wd, until: null }; d.given.repeat = true;
      if (takeClock(i + 1 + wd.n, '@every')) i += 1 + wd.n; else i += wd.n;
      continue;
    }
    if (low === '@daily') {                       // hằng ngày: @daily 6h30
      f.repeat = { freq: 'daily', weekday: null, until: null }; d.given.repeat = true;
      if (takeClock(i + 1, '@daily')) i += 1;
      continue;
    }
    if (low.startsWith('@')) {                    // một lần: @4/12 9h30, @mai 9h, @thứ 6 19h, @9h (chỉ giờ)
      const only = clock(low.slice(1));
      if (only) { f.hour = only.hour; f.minute = only.minute; d.given.time = true; continue; }
      const day = readDay([tok.slice(1), ...w.slice(i + 1)], 0, now);
      if (!day) { err('không hiểu ngày "' + tok + '"'); continue; }
      f.date = day.iso; d.given.date = true;
      i += day.n - 1;
      if (takeClock(i + 1, tok)) i += 1;
      continue;
    }
    if (low === 'until') {                        // until 15/1 (tự sang năm sau nếu đã qua)
      until = w[i + 1] ? (/^\d{1,2}\/\d{1,2}$/.test(w[i + 1]) ? dayMonth(w[i + 1], now, true) : dayMonthYear(w[i + 1], now)) : null;
      d.given.until = true;
      if (!until) err('until cần ngày dạng d/m');
      i += 1; continue;
    }
    if (low.startsWith('!')) {                    // hạn: !17h, !5/12 17h, !5/12
      const body = low.slice(1);
      const c = clock(body);
      if (c) { f.deadline = joinDateTime(f.date || addDays(now, 0), c); d.given.deadline = true; continue; }
      const date = dayMonth(body, now);
      if (!date) { err('không hiểu hạn "' + tok + '"'); continue; }
      const c2 = w[i + 1] ? clock(w[i + 1]) : null;
      if (c2) { f.deadline = joinDateTime(date, c2); i += 1; }
      else f.deadline = date + 'T23:59';
      d.given.deadline = true;
      continue;
    }
    if (/^p[1-4]$/.test(low)) { f.pri = Number(low[1]); d.given.pri = true; continue; }
    if (/^#\S+$/.test(tok)) { f.tags.push(tok.slice(1)); continue; }

    const dur = duration(low);
    if (dur !== null && f.dur === null && !/^\d+p$/.test(low)) { f.dur = dur; d.given.dur = true; continue; }

    title.push(tok);                              // không khớp mẫu nào → thuộc tên việc
  }

  d.until = until;              // lệnh "sửa ... => until 15/2" dùng cái này
  if (until) {
    if (f.repeat) f.repeat.until = until;
    else err('until chỉ dùng sau @every hoặc @daily');
  }
  if (f.repeat) { d.kind = KIND.FIXED; f.date = null; }   // lịch lặp = lịch cố định, không dời
  else if (d.given.time && !d.given.date) f.date = addDays(now, 0);   // "@9h" không ghi ngày = hôm nay

  f.title = expand(title.join(' '), abbrevDict);
  if (f.title) d.given.title = true;
  return validate(d, now);
}

/** Đọc nhiều dòng (dán cả thời khóa biểu), bỏ dòng trống. */
export function parseScriptLines(text, now = new Date(), abbrevDict = DEFAULT_ABBREV) {
  return text.split(/\r?\n/).filter(l => l.trim()).map(l => parseScript(l, now, abbrevDict));
}
