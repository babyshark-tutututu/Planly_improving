// Dữ liệu việc (mục 6 kế hoạch). Planly đã có: id, title, note, date, start,
// dur, pri, folder, seriesId, done, doneAt, upd. Các trường dưới là phần thêm.
import { ENV } from '../env.js';

export const KIND = { FIXED: 'fixed', FLEXIBLE: 'flexible' };
export const STATUS = { TODO: 'todo', DOING: 'doing', DONE: 'done' };

/** Giá trị mặc định cho các trường mới. */
export function extraDefaults() {
  return {
    rawText: '',
    normText: '',
    kind: KIND.FLEXIBLE,
    deadline: null,          // 'YYYY-MM-DDTHH:mm' hoặc null
    untilDone: false,
    status: STATUS.TODO,
    needsConfirm: [],
    parentId: null,
  };
}

/** Bổ sung trường mới cho một việc cũ của Planly (migration). */
export function migrateTask(t) {
  // TODO giai đoạn 1
  return { ...extraDefaults(), ...t };
}

/** Một dòng nháp sau khi đọc (Script/Text/AI), chưa ghi vào lịch. */
export function newDraft(source, raw) {
  return {
    source,                  // 'script' | 'text' | 'ai' | 'ner'
    raw,                     // dòng gốc, không sửa
    fields: {
      date: null, hour: null, minute: null, title: '',
      dur: null, pri: ENV.DEFAULT_PRIORITY, deadline: null, untilDone: false,
      repeat: null, tags: [],
      note: '',              // ghi chú (phần sau "//" trong dòng)
    },
    kind: KIND.FLEXIBLE,
    unknown: [],             // ô có '?' (tô vàng)
    needsConfirm: [],        // lý do cần xác nhận
    errors: [],              // phần không hiểu (tô đỏ)
  };
}
