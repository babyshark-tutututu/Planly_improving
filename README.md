# Lịch Việt

Lịch cá nhân tiếng Việt cho iPhone (PWA), dựa trên
[Planly](https://github.com/drkokorev/Planly) của Daniil Kokorev (giấy phép MIT,
giữ nguyên trong `LICENSE`). README gốc của Planly: `README.planly.md`.

Kế hoạch đầy đủ: `docs/ke-hoach/ke-hoach-app-lich.md`.

## Chạy thử trên máy (Windows/macOS/Linux)

```bash
bash build.sh                 # tạo index.html + dist/
python -m http.server 4321    # rồi mở http://localhost:4321
```

Test: mở `http://localhost:4321/tests/`.

## Cấu trúc

```
src/app.html          code gốc Planly (giao diện + logic), build.sh ghép vào index.html
src/i18n.js           bản dịch giao diện (tiếng Việt mặc định)
src/main.js           điểm vào module mới, đưa ra window.LichViet
src/env.js            cấu hình mặc định (KHÔNG chứa key)
src/lib/
  model.js            trường dữ liệu mới: kind, deadline, untilDone, status…
  abbrev.js           từ điển viết tắt
  dates.js            hàm phụ ngày giờ (mai, t5, 5/12, 7h30, 1h30)
  parse-script.js     chế độ Script (lịch cố định, cú pháp kiểu Super Productivity)
  parse-text.js       chế độ Text theo khung ngày → giờ → phút → việc…
  validate.js         kiểm tra, gắn cờ "cần xác nhận"
  nhap.js             ô Nhập nhanh + bảng nháp sửa từng ô
  ghiloi.js           tờ notepad Ghi lỗi (icon nhỏ góc phải thanh dưới)
  scheduler.js        xếp lịch, kiểm tra trùng
  history.js          hoàn tác
  backup.js           xuất/nhập .json
  shortcuts.js        "Đồng bộ nhắc" qua Phím tắt iPhone
  ai/gemini.js        (sau) câu tự do → dòng Script qua API kiểu OpenAI
  ai/ner.js           (sau) model NER nhỏ chạy offline
tests/                test chạy trong trình duyệt
docs/                 kế hoạch, hướng dẫn Phím tắt, loi-can-sua.md
```

## Tiến độ

- [x] Giai đoạn 0: khung dự án
- [x] Giai đoạn 1: tiếng Việt + dữ liệu + xuất/nhập
- [x] Giai đoạn 2: hai chế độ nhập Script/Text (68 test; còn: màn sửa từ điển trong app)
- [ ] Giai đoạn 3: xếp lịch + hoàn tác
- [ ] Giai đoạn 4: view tuần + "đến khi xong"
- [ ] Giai đoạn 5: nhắc việc qua Phím tắt
- [ ] Giai đoạn 6: Gemini
- [ ] Giai đoạn 7: model NER offline

## Bảo mật

Không ghi API key vào code. Key nhập trong Cài đặt của app, chỉ lưu trên máy.
