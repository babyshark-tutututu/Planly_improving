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
