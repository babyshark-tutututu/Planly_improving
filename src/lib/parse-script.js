// Chế độ Script (mục 6.1): "- <tiêu đề> [45m|1h|1h30m] [@every t5 19h [until 15/1]
// | @daily 6h30 | @4/12 9h30] [!hạn] [p1|p2|p3] [#nhãn]"
import { newDraft, KIND } from './model.js';
import { validate } from './validate.js';

/** @returns {Array} danh sách nháp, mỗi dòng một nháp */
export function parseScript(text, now = new Date()) {
  // TODO giai đoạn 2
  return [];
}
