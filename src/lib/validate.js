// Kiểm tra nháp, không dùng AI. Dùng chung cho Text và Script.
//   Lỗi (errors, tô đỏ):         giờ > 23, phút > 59, thiếu tên việc.
//   Cần xác nhận (needsConfirm):  giờ 0..5, ngày đã qua, "đến khi xong" mà chưa có thời lượng.
import { ENV } from '../env.js';
import { isoDate } from './dates.js';

export function validate(draft, now = new Date()) {
  const f = draft.fields;
  const add = (list, msg) => { if (!list.includes(msg)) list.push(msg); };

  if (f.hour !== null && (f.hour < 0 || f.hour > 23)) add(draft.errors, 'giờ phải từ 0 đến 23');
  if (f.minute !== null && (f.minute < 0 || f.minute > 59)) add(draft.errors, 'phút phải từ 0 đến 59');
  if (!f.title.trim()) add(draft.errors, 'thiếu tên việc');

  if (f.hour !== null && f.hour >= 0 && f.hour < ENV.EARLY_HOUR_CONFIRM + 1)
    add(draft.needsConfirm, 'giờ sáng sớm, đúng không?');
  if (f.date && f.date < isoDate(now))
    add(draft.needsConfirm, 'ngày đã qua, có phải năm sau không?');
  if (f.untilDone && f.dur === null)
    add(draft.needsConfirm, 'thời lượng dự kiến là bao lâu?');

  return draft;
}
