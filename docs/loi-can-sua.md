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
- 18/12: thêm mức **Hơi thấp** (giữa Thấp và Vừa; Script/Text: p1 Cao, p2 Vừa, p3 Hơi thấp, p4 Thấp; dữ liệu cũ tự chuyển, xem `migratePri` trong `src/app.html`); **lệnh sửa việc cũ** trong Nhập nhanh (`src/lib/lenh.js`): `xoá Toán @5/1`, `dời họp @mai => @t6 19h`, `sửa Toán => 1h30m @every t3 13h45`, `xong bcao`, `để sau đọc sách`; **thêm từ viết tắt bằng lệnh** `vt hh = hóa học`, bỏ bằng `bỏ vt hh`; Script cũng thay chữ viết tắt; đọc thêm chữ ngày: nay, bữa nay, hôm ni, ngày mai, bữa mai, tối mai, ngày mốt, ngày kia, hqua, hôm qua, th6, thứ 6, thứ sáu, chủ nhật, "tuần sau"/"tuần này", ngày 5/12, 5/12/26 (hàm `readDay` trong `src/lib/dates.js`); hiệu ứng: bấm tab = trang hiện lên nhẹ, vuốt đổi ngày = lịch trượt ngang, bỏ tick = ô co lại rồi nảy; tên ngày góc trái nằm riêng một hàng, không bị cắt "…".
- 18/12 (tối): ô tick to hơn (34px, khối ngắn tự co cho vừa) và vùng bấm rộng hơn ô 8px mỗi bên; bảng việc vuốt xuống ở **bất kỳ đâu** để đóng, nhưng phần nội dung phải vuốt nhanh + dài (≥140px trong 0,45 giây) và nội dung đang ở trên cùng, để không nhầm với lướt.
- 18/12 (khuya): ghi chú bằng `//`: phần sau `//` trong dòng Script/Text vào ô Ghi chú, tên giữ ngắn; bảng nháp có ô Ghi chú; lệnh `sửa X => // ghi chú mới` đổi ghi chú. Trên lịch (khối, dạng danh sách, tab Việc) ghi chú hiện chữ nhỏ ngay dưới tên, một dòng, dài thì "…", bấm vào việc để xem đủ.
