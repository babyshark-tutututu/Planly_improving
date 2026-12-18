// Hàm phụ về ngày giờ, dùng chung cho parse-text.js và parse-script.js.
// Luôn dùng giờ máy (getFullYear/getMonth/getDate), không dùng toISOString()
// vì toISOString() đổi sang giờ UTC, ở Việt Nam dễ lệch mất một ngày.

/** 5 → '05' */
export const pad = n => String(n).padStart(2, '0');

/** Date → 'YYYY-MM-DD' */
export function isoDate(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

/** Ngày của `now` cộng thêm n ngày, trả 'YYYY-MM-DD'. */
export function addDays(now, n) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  return isoDate(d);
}

/** Thứ trong tuần theo kiểu Việt Nam: thứ Hai = 1 … Chủ nhật = 7. */
export function weekdayOf(d) {
  return ((d.getDay() + 6) % 7) + 1;
}

/** Chữ chỉ thứ → số 1..7. Nhận t2..t7, cn và mon..sun. Không nhận thì null. */
export function weekdayToken(tok) {
  const t = String(tok).toLowerCase();
  const vi = { t2: 1, t3: 2, t4: 3, t5: 4, t6: 5, t7: 6, cn: 7 };
  const en = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };
  return vi[t] || en[t] || null;
}

/** Ngày gần nhất SAU hôm nay rơi vào thứ `want` (1..7). Hôm nay thứ Ba mà gõ t3 → thứ Ba tuần sau. */
export function nextWeekday(now, want) {
  const today = weekdayOf(now);
  const plus = ((want - today + 6) % 7) + 1;   // luôn từ 1 đến 7
  return addDays(now, plus);
}

/**
 * 'd/m' → 'YYYY-MM-DD'. Năm lấy theo `now`.
 * rollYear = true: nếu ngày đã qua thì tự sang năm sau (dùng cho "until 15/1").
 * Sai (vd 31/2, 5/13) → null.
 */
export function dayMonth(tok, now, rollYear = false) {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(tok);
  if (!m) return null;
  const day = Number(m[1]), month = Number(m[2]);
  let year = now.getFullYear();
  const make = y => {
    const d = new Date(y, month - 1, day);
    return (d.getMonth() === month - 1 && d.getDate() === day) ? isoDate(d) : null;  // chặn 31/2
  };
  let iso = make(year);
  if (iso && rollYear && iso < isoDate(now)) iso = make(year + 1);
  return iso;
}

/** Giờ dạng '17h', '7h30', '23h59' → { hour, minute }. Không đúng dạng → null. (Không kiểm tra >23, để validate báo.) */
export function clock(tok) {
  const m = /^(\d{1,2})h(\d{1,2})?$/.exec(String(tok).toLowerCase());
  if (!m) return null;
  return { hour: Number(m[1]), minute: m[2] ? Number(m[2]) : 0 };
}

/**
 * Thời lượng → số phút. Nhận '45p', '45m', '1h', '1h30', '1h30m', '1h30p'.
 * Không đúng dạng → null.
 */
export function duration(tok) {
  const t = String(tok).toLowerCase();
  let m = /^(\d+)(p|m)$/.exec(t);
  if (m) return Number(m[1]);
  m = /^(\d+)h(?:(\d+)(?:p|m)?)?$/.exec(t);
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
  return null;
}

/** 'YYYY-MM-DD' + {hour, minute} → 'YYYY-MM-DDTHH:mm' */
export function joinDateTime(date, c) {
  return date + 'T' + pad(c.hour) + ':' + pad(c.minute);
}

/**
 * Tách ghi chú: phần sau "//" (đứng đầu dòng hoặc sau dấu cách) là ghi chú.
 * 'Họp 1h // mang laptop' → { line: 'Họp 1h', note: 'mang laptop' }. Link kiểu https://… không bị tách.
 */
export function splitNote(line) {
  const m = /(^|\s)\/\/(.*)$/.exec(line);
  if (!m) return { line, note: '' };
  return { line: line.slice(0, m.index), note: m[2].trim() };
}

// ---------------------------------------------------------------------------
// Chữ chỉ ngày tiếng Việt (dùng chung cho Text và Script).
// So khớp sau khi bỏ dấu (fold), nên gõ có dấu hay không dấu đều được:
// "hôm nay" = "hom nay", "thứ sáu" = "thu sau", "chủ nhật" = "chu nhat".

/** Bỏ dấu, đ → d, chữ thường. 'Thứ Sáu' → 'thu sau' */
export function fold(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
}

// Số ngày cộng thêm tính từ hôm nay. "hôm kia" ở app này = ngày sau ngày mai (theo quy ước của ông).
const DAY_WORDS = {
  'hn': 0, 'hnay': 0, 'nay': 0, 'hom nay': 0, 'bua nay': 0, 'hum nay': 0, 'ngay nay': 0,
  'hom ni': 0, 'bua ni': 0,
  'mai': 1, 'ngay mai': 1, 'bua mai': 1, 'sang mai': 1, 'toi mai': 1,
  'mot': 2, 'ngay mot': 2, 'bua mot': 2, 'hom kia': 2, 'ngay kia': 2,
  'hqua': -1, 'hom qua': -1, 'bua qua': -1,
};
// Thứ: thứ Hai = 1 … Chủ nhật = 7
const WEEKDAY_WORDS = {
  't2': 1, 'th2': 1, 'thu 2': 1, 'thu hai': 1, 'mon': 1,
  't3': 2, 'th3': 2, 'thu 3': 2, 'thu ba': 2, 'tue': 2,
  't4': 3, 'th4': 3, 'thu 4': 3, 'thu tu': 3, 'wed': 3,
  't5': 4, 'th5': 4, 'thu 5': 4, 'thu nam': 4, 'thu': 4,   // 'thu' = Thursday (tiếng Anh)
  't6': 5, 'th6': 5, 'thu 6': 5, 'thu sau': 5, 'fri': 5,
  't7': 6, 'th7': 6, 'thu 7': 6, 'thu bay': 6, 'sat': 6,
  'cn': 7, 'chu nhat': 7, 'chu nhut': 7, 'sun': 7,
};
// Chữ đi sau thứ: "thứ 6 tuần sau", "t3 tuần này"
const WEEK_WORDS = { 'tuan sau': 1, 'tuan toi': 1, 'tuan nay': 0 };

/** Ghép k chữ từ vị trí i rồi bỏ dấu. */
const joinFold = (w, i, k) => (i + k <= w.length ? fold(w.slice(i, i + k).join(' ')) : null);

/**
 * Đọc thứ ở vị trí i (1 hoặc 2 chữ). Trả { wd: 1..7, n: số chữ đã dùng } hoặc null.
 * Nhận: t2…t7, cn, th2, thứ 2, thứ hai, chủ nhật, mon…sun.
 */
export function readWeekday(w, i = 0) {
  for (const k of [2, 1]) {
    const key = joinFold(w, i, k);
    if (key && WEEKDAY_WORDS[key]) return { wd: WEEKDAY_WORDS[key], n: k };
  }
  return null;
}

/** 'd/m', 'd/m/yy', 'd/m/yyyy' → 'YYYY-MM-DD'; sai → null. */
export function dayMonthYear(tok, now) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(tok);
  if (!m) return dayMonth(tok, now);
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const day = Number(m[1]), month = Number(m[2]);
  const d = new Date(y, month - 1, day);
  return (d.getMonth() === month - 1 && d.getDate() === day) ? isoDate(d) : null;
}

/**
 * Đọc chữ chỉ ngày bắt đầu ở vị trí i của mảng chữ `w`.
 * Trả { iso: 'YYYY-MM-DD', n: số chữ đã dùng } hoặc null nếu không phải chữ chỉ ngày.
 * Nhận: hn, hnay, nay, hôm nay, bữa nay, mai, ngày mai, mốt, hôm kia, ngày kia, hqua, hôm qua,
 *       t2…cn, thứ 2, thứ hai, chủ nhật (+ "tuần sau" / "tuần này"), 5/12, 5/12/26, ngày 5/12.
 */
export function readDay(w, i, now) {
  // "ngày 5/12"
  if (w[i] && fold(w[i]) === 'ngay' && w[i + 1] && dayMonthYear(w[i + 1], now))
    return { iso: dayMonthYear(w[i + 1], now), n: 2 };
  if (w[i] && /^\d{1,2}\/\d{1,2}(\/\d{2}|\/\d{4})?$/.test(w[i])) {
    const iso = dayMonthYear(w[i], now);
    return iso ? { iso, n: 1 } : null;
  }
  for (const k of [2, 1]) {
    const key = joinFold(w, i, k);
    if (key && key in DAY_WORDS) return { iso: addDays(now, DAY_WORDS[key]), n: k };
  }
  const wd = readWeekday(w, i);
  if (!wd) return null;
  const week = joinFold(w, i + wd.n, 2);
  if (week && week in WEEK_WORDS) {
    // thứ đó của tuần này / tuần sau (tuần tính từ thứ Hai)
    const monday = 1 - weekdayOf(now);
    return { iso: addDays(now, monday + 7 * WEEK_WORDS[week] + wd.wd - 1), n: wd.n + 2 };
  }
  return { iso: nextWeekday(now, wd.wd), n: wd.n };
}
