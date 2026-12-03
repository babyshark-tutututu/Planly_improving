// Chế độ Text theo khung (mục 6.1):
//   "<ngày> <giờ> <phút> <việc...> [thời lượng] [p1|p2|p3] [hạn ...] [?]"
// Cách đọc:
//   1. Ba chữ đầu cố định: ngày, giờ, phút. Không ghi ngày (mở đầu bằng giờ) = hôm nay.
//   2. Phần đuôi đọc TỪ CUỐI LÊN: '?', p1-3, thời lượng, "hạn ...". Gặp chữ lạ thì dừng.
//   3. Chữ còn lại ở giữa là tên việc (có thay chữ viết tắt).
//   4. validate() gắn cờ lỗi / cần xác nhận.
import { newDraft, KIND } from './model.js';
import { expand, DEFAULT_ABBREV } from './abbrev.js';
import { validate } from './validate.js';
import { addDays, weekdayToken, nextWeekday, dayMonth, clock, duration, joinDateTime } from './dates.js';

/** Chữ đầu dòng → 'YYYY-MM-DD'; '-' → null; không hiểu → undefined. */
function readDate(tok, now) {
  const t = tok.toLowerCase();
  if (t === '-') return null;
  if (t === 'hn' || t === 'hnay') return addDays(now, 0);
  if (t === 'mai') return addDays(now, 1);
  if (t === 'mốt' || t === 'mot') return addDays(now, 2);
  const wd = weekdayToken(t);
  if (wd) return nextWeekday(now, wd);
  const dm = dayMonth(t, now);       // không tự sang năm sau: ngày đã qua thì validate hỏi lại
  return dm === null ? undefined : dm;
}

const isNum = s => /^\d{1,2}$/.test(s);
// Giờ gõ liền một chữ: '19h30', '19h', '19:30' → {hour, minute}; không phải → null
const joinedClock = s => {
  const m = /^(\d{1,2})(?:h|:)(\d{1,2})?$/i.exec(s || '');
  return m ? { hour: Number(m[1]), minute: m[2] ? Number(m[2]) : 0 } : null;
};
// Chữ đệm hay đứng trước thời lượng: "khoảng 2h", "cỡ 45p" → bỏ đi, không tính vào tên việc
const FILLER = ['khoảng', 'khoang', 'cỡ', 'co', 'tầm', 'tam', 'chừng', 'trong'];

// Ngày viết hai chữ → gộp thành một chữ để đọc như các ngày khác.
// "hôm kia" ở app này = ngày sau ngày mai (theo quy ước của ông Khôi), giống "mốt".
const TWO_WORD_DATE = { 'hôm nay': 'hn', 'hom nay': 'hn', 'hôm kia': 'mốt', 'hom kia': 'mốt' };
// Tách dòng thành chữ. Không ghi ngày (dòng mở đầu bằng giờ, vd "9 30 ..." hay "19h30 ...") → thêm "hn" = hôm nay.
function words(line) {
  const w = line.trim().split(/\s+/).filter(Boolean);
  const two = w.length > 1 ? TWO_WORD_DATE[(w[0] + ' ' + w[1]).toLowerCase()] : undefined;
  if (two) w.splice(0, 2, two);
  else if (w.length && (isNum(w[0]) || joinedClock(w[0]))) w.unshift('hn');
  return w;
}

/** Dòng có đúng khung không (đúng thì đọc tại máy, khỏi gọi AI). */
export function isFramed(line, now = new Date()) {
  const w = words(line);
  if (w.length < 3) return false;
  return readDate(w[0], now) !== undefined && (w[1] === '-' || isNum(w[1]) || !!joinedClock(w[1]));
}

/** Đọc MỘT dòng, trả về một bản nháp (xem newDraft trong model.js). */
export function parseText(line, now = new Date(), abbrevDict = DEFAULT_ABBREV) {
  const d = newDraft('text', line);
  d.kind = KIND.FLEXIBLE;
  const f = d.fields;
  const w = words(line);

  // 1) Ngày
  const date = w.length ? readDate(w[0], now) : undefined;
  if (date === undefined) d.errors.push('không hiểu ngày "' + (w[0] || '') + '"');
  else f.date = date;

  // 2) Giờ và phút. Giờ là '-' thì phút có thể là '-' hoặc bỏ hẳn.
  let i = 1;
  if (w[i] === '-') {
    i++;
    if (w[i] === '-') i++;
  } else if (joinedClock(w[i])) {           // '19h30' gõ liền
    const c = joinedClock(w[i]); f.hour = c.hour; f.minute = c.minute; i++;
  } else if (isNum(w[i] || '')) {
    f.hour = Number(w[i]); i++;
    if (isNum(w[i] || '')) { f.minute = Number(w[i]); i++; }
    else if (w[i] === '-') { f.minute = 0; i++; }
    else f.minute = 0;
  } else {
    d.errors.push('thiếu giờ (gõ "-" nếu chưa có giờ)');
  }

  // 3) Phần đuôi, đọc từ cuối lên
  const rest = w.slice(i);
  while (rest.length) {
    const last = rest[rest.length - 1];
    const prev = rest[rest.length - 2];
    const prev2 = rest[rest.length - 3];

    if (last === '?') { f.untilDone = true; rest.pop(); continue; }

    if (/^p[1-3]$/i.test(last)) { f.pri = Number(last[1]); rest.pop(); continue; }

    // "hạn 5/12 17h"
    if (prev2 && prev2.toLowerCase() === 'hạn' && dayMonth(prev, now) && clock(last)) {
      f.deadline = joinDateTime(dayMonth(prev, now), clock(last));
      rest.splice(-3); continue;
    }
    // "hạn 17h" → cùng ngày với việc (chưa có ngày thì lấy hôm nay)
    if (prev && prev.toLowerCase() === 'hạn' && clock(last)) {
      f.deadline = joinDateTime(f.date || addDays(now, 0), clock(last));
      rest.splice(-2); continue;
    }
    // "hạn 5/12" → hết ngày đó
    if (prev && prev.toLowerCase() === 'hạn' && dayMonth(last, now)) {
      f.deadline = dayMonth(last, now) + 'T23:59';
      rest.splice(-2); continue;
    }

    const dur = duration(last);
    if (dur !== null && f.dur === null) {
      f.dur = dur; rest.pop();
      if (rest.length && FILLER.includes(rest[rest.length - 1].toLowerCase())) rest.pop();
      continue;
    }

    break;   // chữ lạ → phần còn lại là tên việc
  }

  // 4) Tên việc
  f.title = expand(rest.join(' '), abbrevDict);

  return validate(d, now);
}

/** Đọc nhiều dòng (mỗi dòng một việc), bỏ dòng trống. */
export function parseTextLines(text, now = new Date(), abbrevDict = DEFAULT_ABBREV) {
  return text.split(/\r?\n/).filter(l => l.trim()).map(l => parseText(l, now, abbrevDict));
}
