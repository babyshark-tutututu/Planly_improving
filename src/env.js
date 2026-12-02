// Cấu hình chung của app. File này được commit lên repo công khai:
// KHÔNG ghi API key hay mật khẩu vào đây. Key Gemini nhập trong Cài đặt,
// chỉ lưu trên máy (localStorage).
export const ENV = {
  APP_NAME: 'Lịch Việt',
  APP_VERSION: '0.1.0',
  MODE: 'dev',                       // 'dev' | 'prod'
  LOCALE: 'vi',
  TIMEZONE: 'Asia/Ho_Chi_Minh',

  // Mặc định cho người dùng (đổi được trong Cài đặt)
  DEFAULT_DURATION_MIN: 60,          // thời lượng khi không ghi
  DEFAULT_PRIORITY: 2,               // p2 = vừa
  EARLY_HOUR_CONFIRM: 5,             // giờ 0..5 thì hỏi lại
  REMIND_DAYS_AHEAD: 14,             // số ngày gửi sang Phím tắt
  SHORTCUT_NAME: 'Lich cua tui',     // tên Phím tắt trên iPhone
  SHORTCUT_URL_MAX: 2000,            // dài hơn thì chép qua clipboard

  // AI (giai đoạn sau, mục 6.2–6.3 kế hoạch). Chỉ là giá trị mặc định,
  // không có key ở đây.
  AI: {
    ENABLED: false,
    ENDPOINT: '',                    // API kiểu OpenAI /chat/completions
    MODEL: '',
  },
  NER: {
    ENABLED: false,
    MODEL_URL: '',                   // ONNX int8, giai đoạn 7
  },
};
