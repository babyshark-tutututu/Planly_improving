// Chế độ Text theo khung (mục 6.1):
// "<ngày> <giờ> <phút> <việc...> [thời lượng] [p1|p2|p3] [hạn ...] [?]"
import { newDraft, KIND } from './model.js';
import { expand } from './abbrev.js';
import { validate } from './validate.js';

/** Dòng có đúng khung không (đúng thì đọc tại máy, khỏi gọi AI). */
export function isFramed(line) {
  // TODO giai đoạn 2
  return false;
}

export function parseText(text, now = new Date(), abbrevDict, settings) {
  // TODO giai đoạn 2
  return [];
}
