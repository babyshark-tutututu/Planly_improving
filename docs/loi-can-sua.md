# Lỗi cần sửa

Gặp lỗi thì ghi một dòng vào bảng dưới. Rảnh thì gửi file này cho Claude để sửa,
và dòng nào gõ sai sẽ được biến thành test trong `tests/parse.test.js`.

**Cách ghi:** chép nguyên dòng đã gõ (kể cả lỗi chính tả), ghi app ra gì, mình muốn ra gì.

| Ngày | Chế độ | Dòng đã gõ | App ra | Mình muốn ra | Đã sửa |
|---|---|---|---|---|---|
| 02/12 | Text | `vd: mai 9 30 đi bch k` | tên việc "đi bóng chuyền k" | "đi bóng chuyền không" | |

## Lỗi khác (giao diện, nút bấm, iPhone...)

- vd: 02/12, iPhone: bấm nút Nhập nhanh không mở → (chụp màn hình gửi kèm)

## Đã sửa (ghi lại để nhớ)

- 03/12: app mở nhanh (hiện bản trong máy trước), lịch kéo qua 0h tới 4h sáng, đọc `hnay` / `hôm nay` / `hôm kia`, không ghi ngày = hôm nay, vuốt xuống đóng bảng, tab Việc bấm + hoặc chỗ trống để thêm, tick = xong (vẫn ở trên lịch), "Để sau" = cất vào Lưu trữ, nút ↶ hoàn tác luôn hiện, bảng không đụng tai thỏ.
- 04/12: hai khối liền nhau có khe 3px (đổi `BLOCK_GAP` trong `src/app.html`); ô tick thành ô vuông 28px, có hiệu ứng nảy + vẽ dấu ✓; giữ **vạch màu bên trái** rồi kéo = dời việc, giữ **phần màu nhạt** rồi kéo = đổi thời lượng; thêm `.prettierignore` để Prettier không định dạng lại `index.html` (file do `build.sh` sinh ra).
