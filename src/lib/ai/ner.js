// GIAI ĐOẠN SAU (mục 6.3): model NER nhỏ chạy offline.
// Nhãn BIO: DATE, TIME, ANCHOR, DUR, TITLE, DEADLINE, PRI, SEP, UNTIL.
export const LABELS = ['DATE', 'TIME', 'ANCHOR', 'DUR', 'TITLE', 'DEADLINE', 'PRI', 'SEP', 'UNTIL'];

export function isReady() { return false; }
export async function tag(sentence) {
  throw new Error('Chưa làm: model NER (giai đoạn 7)');
}
/** Ghép nhãn thành dòng Script (tách việc theo SEP, tra TKB cho ANCHOR). */
export function assemble(tags, timetable, now = new Date()) {
  // TODO giai đoạn 7
  return [];
}
