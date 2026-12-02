// Lịch sử thay đổi để Hoàn tác (mục 6: History).
const LIMIT = 30;
let stack = [];

export function record(label, before, after) {
  // TODO giai đoạn 3
}
export function undo() {
  // TODO giai đoạn 3
  return null;
}
export function canUndo() { return stack.length > 0; }
