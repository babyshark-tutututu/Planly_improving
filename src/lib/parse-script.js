// Chế độ Script (mục 6.1), mỗi dòng một việc:
//   "- <tiêu đề> [45m|1h|1h30m] [@every t5 19h [until 15/1] | @daily 6h30 | @4/12 9h30] [!hạn] [p1|p2|p3] [#nhãn]"
// Cách đọc: duyệt từng chữ từ trái sang phải. Chữ nào khớp một mẫu (thời lượng, @..., until, !, p, #)
// thì lấy vào ô tương ứng; chữ không khớp mẫu nào thì thuộc tên việc.
import { newDraft, KIND } from './model.js';
import { validate } from './validate.js';
import { addDays, weekdayToken, dayMonth, clock, duration, joinDateTime } from './dates.js';

/** Đọc MỘT dòng Script, trả về một bản nháp. Dòng sai vẫn trả nháp, kèm errors. */
export function parseScript(line, now = new Date()) {
  const d = newDraft('script', line);
  d.kind = KIND.FLEXIBLE;
  const f = d.fields;
  const err = msg => d.errors.push(msg);

  let s = line.trim();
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
    f.hour = c.hour; f.minute = c.minute; return true;
  };

  for (let i = 0; i < w.length; i++) {
    const tok = w[i];
    const low = tok.toLowerCase();

    if (low === '@every') {                       // lặp hằng tuần: @every t5 19h
      const wd = w[i + 1] ? weekdayToken(w[i + 1]) : null;
      if (!wd) { err('@every cần thứ hợp lệ (t2..t7, cn, mon..sun), gặp "' + (w[i + 1] || '') + '"'); i++; continue; }
      f.repeat = { freq: 'weekly', weekday: wd, until: null };
      if (takeClock(i + 2, '@every')) i += 2; else i += 1;
      continue;
    }
    if (low === '@daily') {                       // hằng ngày: @daily 6h30
      f.repeat = { freq: 'daily', weekday: null, until: null };
      if (takeClock(i + 1, '@daily')) i += 1;
      continue;
    }
    if (low.startsWith('@')) {                    // một lần: @4/12 9h30
      const date = dayMonth(low.slice(1), now);
      if (!date) { err('không hiểu ngày "' + tok + '"'); continue; }
      f.date = date;
      if (takeClock(i + 1, tok)) i += 1;
      continue;
    }
    if (low === 'until') {                        // until 15/1 (tự sang năm sau nếu đã qua)
      until = w[i + 1] ? dayMonth(w[i + 1], now, true) : null;
      if (!until) err('until cần ngày dạng d/m');
      i += 1; continue;
    }
    if (low.startsWith('!')) {                    // hạn: !17h, !5/12 17h, !5/12
      const body = low.slice(1);
      const c = clock(body);
      if (c) { f.deadline = joinDateTime(f.date || addDays(now, 0), c); continue; }
      const date = dayMonth(body, now);
      if (!date) { err('không hiểu hạn "' + tok + '"'); continue; }
      const c2 = w[i + 1] ? clock(w[i + 1]) : null;
      if (c2) { f.deadline = joinDateTime(date, c2); i += 1; }
      else f.deadline = date + 'T23:59';
      continue;
    }
    if (/^p[1-3]$/.test(low)) { f.pri = Number(low[1]); continue; }
    if (/^#\S+$/.test(tok)) { f.tags.push(tok.slice(1)); continue; }

    const dur = duration(low);
    if (dur !== null && f.dur === null && !/^\d+p$/.test(low)) { f.dur = dur; continue; }

    title.push(tok);                              // không khớp mẫu nào → thuộc tên việc
  }

  if (until) {
    if (f.repeat) f.repeat.until = until;
    else err('until chỉ dùng sau @every hoặc @daily');
  }
  if (f.repeat) { d.kind = KIND.FIXED; f.date = null; }   // lịch lặp = lịch cố định, không dời

  f.title = title.join(' ');
  return validate(d, now);
}

/** Đọc nhiều dòng (dán cả thời khóa biểu), bỏ dòng trống. */
export function parseScriptLines(text, now = new Date()) {
  return text.split(/\r?\n/).filter(l => l.trim()).map(l => parseScript(l, now));
}
