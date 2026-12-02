// Ví dụ lấy từ mục 6.1 kế hoạch. Bỏ "todo: true" khi làm xong bộ đọc.
import { parseScript } from '../src/lib/parse-script.js';
import { parseText } from '../src/lib/parse-text.js';

const NOW = new Date('2026-12-01T16:00:00+07:00'); // thứ Ba 01/12/2026

export const tests = [
  { name: 'Khung module nạp được', run: () => {
      if (typeof parseScript !== 'function' || typeof parseText !== 'function') throw new Error('thiếu hàm');
  } },
  { name: 'Script: "- Lý 45m @every t5 19h #hoc" → lịch cố định thứ Năm 19:00', todo: true },
  { name: 'Script: dòng sai cú pháp được tô đỏ, không bị bỏ', todo: true },
  { name: 'Text: "mai 9 30 làm bcao 1h p1 hạn 17h" → 02/12 09:30, 60p, p1, hạn 17:00', todo: true },
  { name: 'Text: "t5 19 00 học lý 45p" → 03/12 19:00, 45p', todo: true },
  { name: 'Text: "hn 10 00 làm bài ?" → đến khi xong, hỏi thời lượng', todo: true },
  { name: 'Text: "- - - đọc sách 30p p3" → chưa có giờ', todo: true },
  { name: 'Text: "mai 3 00 họp nhóm" → cần xác nhận (giờ sáng sớm)', todo: true },
];
