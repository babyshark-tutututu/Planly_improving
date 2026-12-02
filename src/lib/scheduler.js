// Xếp lịch + kiểm tra trùng (mục 7). Không bao giờ dời việc kind 'fixed'.
// Planly đã có conflicts() và freeSlots() trong app.html; sẽ dùng lại.
import { KIND } from './model.js';

/** Trả về bản xem trước kèm lý do; KHÔNG ghi gì. */
export function proposePlan(newTasks, allTasks, settings, now = new Date()) {
  // TODO giai đoạn 3
  return { changes: [], unplaced: [], reasons: [] };
}

/** Nút +15 / +30 phút cho việc "đến khi xong". */
export function extendTask(task, minutes, allTasks, settings) {
  // TODO giai đoạn 4
  return proposePlan([], allTasks, settings);
}
