// Nút "Đồng bộ nhắc" → Phím tắt → app Lời nhắc (mục 3.1).
import { ENV } from '../env.js';

/** Danh sách việc cần nhắc trong N ngày tới. */
export function buildReminders(tasks, now = new Date(), days = ENV.REMIND_DAYS_AHEAD) {
  // TODO giai đoạn 5: [{id, title, alertAt, notes}]
  return [];
}

/** Mở shortcuts://run-shortcut; link quá dài thì chép JSON qua clipboard. */
export async function syncReminders(tasks) {
  // TODO giai đoạn 5
}
