// Từ điển viết tắt do người dùng sửa (mục 6, quy tắc chống thay bừa).
export const DEFAULT_ABBREV = [
  { from: 'bcao', to: 'báo cáo', enabled: true },
  { from: 'qtrong', to: 'quan trọng', enabled: true },
  { from: 'lm', to: 'làm', enabled: true },
  { from: 'ktra', to: 'kiểm tra', enabled: true },
  { from: 'đcau', to: 'đánh cầu', enabled: true },
  { from: 'bch', to: 'bóng chuyền', enabled: true },
  { from: 'clong', to: 'cầu lông', enabled: true },
  { from: 'vh', to: 'sân Vĩnh Hiệp', enabled: true },
  { from: 'đtai', to: 'đề tài', enabled: true },
  { from: 'mk', to: 'Minh Khôi', enabled: true },
  { from: 'mkhoi', to: 'Minh Khôi', enabled: true },
  { from: 'xh', to: 'Xuân Hiếu', enabled: true },
  { from: 'trg', to: 'trường', enabled: true },
  { from: 'đt', to: 'điện thoại', enabled: true },
  { from: 'qg', to: 'quốc gia', enabled: true },
  { from: 'nc', to: 'nước', enabled: true },
  { from: 'mt', to: 'máy tính', enabled: true },
  { from: 'bt', to: 'bài tập', enabled: true },
  { from: 'task', to: 'việc', enabled: true },
  { from: 'qt', to: 'Anh Trung', enabled: true },
  { from: 'nqt', to: 'Anh Trung', enabled: true },
  { from: 'qtrung', to: 'Anh Trung', enabled: true },
  { from: 'chs', to: 'chơi', enabled: true },
  { from: 'chx', to: 'chưa', enabled: true },
  { from: 'đg', to: 'đang', enabled: true },
  { from: 'ktpl', to: 'Kinh tế pháp luật', enabled: true },
  { from: 'cncn', to: 'Công nghệ công nghiệp', enabled: true },
  { from: 'td', to: 'thể dục', enabled: true },
  { from: 'hdtn', to: 'hoạt động trải nghiệm', enabled: true },
  { from: 'rbot', to: 'robot', enabled: true },
];

/**
 * Thay theo TỪ NGUYÊN VẸN: tách câu theo dấu cách, chữ nào trùng đúng một mục
 * trong từ điển thì thay. Nhờ vậy 'lm' được thay còn 'lmao' thì không.
 */
export function expand(text, dict = DEFAULT_ABBREV) {
  // normalize('NFC'): chữ có dấu (đ, ơ...) gõ từ máy khác nhau có thể mã hóa khác nhau, chuẩn hóa cho chắc
  return text.split(' ').map(word => {
    // tách dấu câu dính cuối chữ ("vh," → "vh" + ","), thay phần chữ rồi gắn dấu lại
    const m = /^(.*?)([.,;:!?)]*)$/.exec(word);
    const w = m[1].normalize('NFC').toLowerCase();
    const hit = dict.find(d => d.enabled && d.from.normalize('NFC') === w);
    return hit ? hit.to + m[2] : word;
  }).join(' ');
}

const KEY = 'lichviet.abbrev';

export function loadDict() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(saved)) return saved;
  } catch (e) { /* Safari chặn bộ nhớ hoặc dữ liệu hỏng → dùng mặc định */ }
  return DEFAULT_ABBREV;
}

export function saveDict(dict) {
  try { localStorage.setItem(KEY, JSON.stringify(dict)); } catch (e) {}
}
