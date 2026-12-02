// Từ điển viết tắt do người dùng sửa (mục 6, quy tắc chống thay bừa).
export const DEFAULT_ABBREV = [
  { from: 'bcao', to: 'báo cáo', enabled: true },
  { from: 'qtrong', to: 'quan trọng', enabled: true },
  { from: 'lm', to: 'làm', enabled: true },
];

/** Thay theo từ nguyên vẹn; không đụng 't', 'h', 'p' đứng một mình. */
export function expand(text, dict = DEFAULT_ABBREV) {
  // TODO giai đoạn 2
  return text;
}

export function loadDict() { /* TODO: localStorage */ return DEFAULT_ABBREV; }
export function saveDict(dict) { /* TODO: localStorage */ }
