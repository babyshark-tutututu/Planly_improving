// GIAI ĐOẠN SAU (mục 6.2): câu tự do → dòng Script qua API kiểu OpenAI.
// AI chỉ trả về dòng Script; KHÔNG ghi vào lịch. Key lấy từ Cài đặt.
import { ENV } from '../../env.js';

export function isReady(settings) { return false; }

/** Câu lệnh để nút "Chép câu lệnh" dùng khi offline. */
export function buildPrompt(sentence, context) {
  // TODO giai đoạn 6
  return '';
}

export async function toScript(sentence, context, settings) {
  throw new Error('Chưa làm: gọi AI (giai đoạn 6)');
}
