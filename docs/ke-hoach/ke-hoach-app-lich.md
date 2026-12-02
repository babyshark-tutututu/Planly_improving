---
title: "Kế hoạch app lịch cá nhân tiếng Việt cho iPhone 12"
subtitle: "Nghiên cứu mã nguồn, AI nhỏ và cách cài đặt (bản 6, ngày 02/12/2026)"
lang: vi
---

**Quy ước nhãn** dùng trong toàn bộ tài liệu:

- **[XM]** đã xác minh từ tài liệu chính thức hoặc từ chính mã nguồn (tui đã clone repo và đọc code).
- **[CT]** tui đã chạy thử thật trong môi trường Linux (không phải trên iPhone).
- **[SL]** suy luận từ dữ kiện, chưa có bằng chứng trực tiếp.
- **[CKT]** cần kiểm thử trên iPhone 12 thì mới kết luận được.

Không có mục nào trong tài liệu này đã được chạy trên iPhone. Các con số dung lượng là kích thước file trên Hugging Face, không phải RAM khi chạy.

# 1. Kết luận ngắn

**Chọn: fork Planly (giấy phép MIT) làm PWA, tự thêm bộ đọc câu tiếng Việt bằng từ điển + quy tắc, chưa dùng model ở bản đầu.**

Lý do:

1. Planly là một file HTML thuần (`src/app.html` khoảng 2.626 dòng, không framework), đã có timeline ngày, kéo thả, việc không giờ, 4 mức ưu tiên, tìm khung trống, phát hiện trùng giờ, sao lưu qua clipboard, service worker để chạy offline, và có ảnh chụp chạy trên iPhone **[XM]**. Một file như vậy rất hợp để sửa bằng Claude Code, không cần Mac, chạy được ngay trên Windows bằng `python -m http.server`.
2. fluid-calendar gần Motion nhất về thuật toán xếp lịch (có chấm điểm khung giờ theo hạn chót, ưu tiên, năng lượng) nhưng cần Next.js + PostgreSQL + server, README tự ghi "ACTIVE DEVELOPMENT VERY BUGGY", và không offline **[XM]**. Quá nặng cho cá nhân mới học. Tui chỉ **mượn ý tưởng chấm điểm** của nó (MIT cho phép).
3. AI hướng A (quy tắc) đủ cho các câu mẫu, chạy tức thì, 0 MB model. Model 0,5–0,6B dạng web có file 480–570 MB và có báo cáo Safari iOS chỉ cấp ổn định khoảng 300 MB cho WebAssembly, nên **chưa thể hứa chạy được** trên iPhone 12 (4 GB RAM) **[CKT]**.
4. Giới hạn lớn nhất của PWA trên iPhone: **không có thông báo hẹn giờ cục bộ** khi app đóng. Muốn có thì phải dùng Web Push qua server (miễn phí được với Cloudflare, nhưng phải tự dựng) hoặc chuyển sang Capacitor (cần Mac/Xcode). **Ông đã chọn (01/12/2026):** dùng **Phím tắt (Shortcuts)** đẩy nhắc việc sang app Lời nhắc của iPhone. App Lời nhắc tự báo khi khóa màn hình, không cần ký app, không cần Mac, không hết hạn 7 ngày (xem mục 3.1).

# 2. Bảng repo và model đã kiểm tra

| # | Nguồn | Giấy phép | Đã có trong code (đã xác minh) | Còn thiếu so với yêu cầu |
|---|---|---|---|---|
| 1 | [drkokorev/Planly](https://github.com/drkokorev/Planly) | MIT ([LICENSE](https://github.com/drkokorev/Planly/blob/main/LICENSE)) | Timeline ngày, việc có thời lượng, 4 mức ưu tiên (`pri`), lặp lại, phát hiện trùng giờ (`conflicts()`), tìm khung trống (`freeSlots()`, `freeWindows()`), tự xếp vào khung trống đầu tiên, lưu `localStorage`, sao lưu/khôi phục qua clipboard, đồng bộ tùy chọn (Cloudflare KV hoặc Docker), PWA + service worker. Commit đầu 18/09/2026, mới nhất 12/10/2026 (v1.0.3), 10 commit **[XM]** | Không có tiếng Việt (6 ngôn ngữ: en, ru, es, de, zh, hi), không có trường hạn chót, không có thông báo, không có view tuần, không có nhập bằng câu, không có hoàn tác/xem trước khi dời. Repo rất mới, một tác giả: rủi ro ngừng bảo trì **[SL]** |
| 2 | [dotnetfactory/fluid-calendar](https://github.com/dotnetfactory/fluid-calendar) | MIT | Model `Task` có `dueDate`, `duration`, `priority`, `isAutoScheduled`, `scheduleLocked`; `SlotScorer.ts` chấm điểm khung theo hạn chót (trọng số 3,0), ưu tiên (1,8), năng lượng (1,5)…; đồng bộ Google/Outlook/CalDAV. Bản 1.5.0, commit mới nhất 21/09/2026 **[XM]** | Cần Node + PostgreSQL 15+ + Redis/BullMQ + OAuth Google; README tự cảnh báo "very buggy"; không offline, không phải PWA **[XM]**. Có SaaS và dịch vụ review trả phí kèm theo, nhưng bản self-host vẫn MIT |
| 3 | [super-productivity/super-productivity](https://github.com/super-productivity/super-productivity) (đề xuất thêm) | MIT | Angular + Capacitor, có thư mục `ios/`, có `@capacitor/local-notifications`, có file dịch `vi.json`, có bản trên App Store, commit 30/11/2026 **[XM]** | Rất lớn (Angular, Electron, Android, iOS); build iOS cần Mac. Hợp để **dùng ngay bản App Store** hơn là tự sửa **[SL]** |
| 4 | [wanasit/chrono](https://github.com/wanasit/chrono) (thư viện đọc ngày giờ) | MIT | Có locale `vi` (bộ đọc thứ, giờ, "ngày mai", "tối"…) **[XM]** | Tui chạy thử bản 2.10.3 **[CT]**: "ngày mai 9 giờ 30" đúng; nhưng "Mai 9h30…" ra rỗng, "10h làm bài" ra rỗng, "tối thứ năm" ra sai ngày, "thứ 5 tuần sau 8h" bị đọc thành ngày 5/1/2027. Không đủ tin cậy để làm lõi; chỉ tham khảo |
| 5 | Model: [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct), [Qwen3-0.6B](https://huggingface.co/Qwen/Qwen3-0.6B), [PhoBERT](https://github.com/VinAIResearch/PhoBERT), [DistilBERT multilingual](https://huggingface.co/distilbert/distilbert-base-multilingual-cased) | Qwen: Apache-2.0; PhoBERT base/large v1: MIT; **PhoBERT-base-v2: AGPL-3.0**; DistilBERT: Apache-2.0 **[XM]** | Xem mục 2.1 | Chưa có benchmark nào trên iPhone 12 |

Số sao và số issue mở trên GitHub: tui không lấy được vì API GitHub bị chặn trong môi trường này, nên không ghi.

## 2.1 Ba hướng AI

| Tiêu chí | A. Từ điển + quy tắc | B. LLM nhỏ local (Qwen) | C. Encoder fine-tune (PhoBERT/DistilBERT) |
|---|---|---|---|
| Hỗ trợ tiếng Việt | Do mình viết | Qwen2.5: model card liệt kê tiếng Việt trong 29+ ngôn ngữ; Qwen3: "100+ languages" **[XM]** | PhoBERT chuyên tiếng Việt nhưng cần tách từ trước (VnCoreNLP, viết bằng Java) **[XM]**; DistilBERT multilingual có tiếng Việt |
| File model | 0 MB | ONNX q4f16: Qwen2.5-0.5B 483 MB, Qwen3-0.6B 570 MB; int8: 512 / 618 MB ([onnx-community](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct)) **[XM]** | ~135M tham số; ONNX int8 ước khoảng 130–140 MB **[SL]** |
| RAM khi chạy | Vài MB **[SL]** | Lớn hơn file (thêm KV cache, runtime). Có báo cáo WebKit chỉ ~300 MB ổn định cho WebAssembly trên iOS ([bug 269777](https://bugs.webkit.org/show_bug.cgi?id=269777)) **[CKT]** | Thấp hơn B nhiều **[SL]**, **[CKT]** |
| Độ trễ | < 10 ms **[SL]** | Sinh từng token, có thể vài giây/câu **[CKT]** | Một lượt chạy, có thể < 200 ms **[CKT]** |
| Thinking | Không áp dụng | Qwen3 mặc định bật thinking; tắt bằng `enable_thinking=False` hoặc `/no_think` **[XM]** | Không áp dụng |
| Rủi ro | Phải viết nhiều quy tắc | Bịa giá trị, chậm, nặng | Cần dữ liệu gắn nhãn để fine-tune |

Phân biệt ba kỹ thuật:

- **Lượng tử hóa (quantization):** giữ nguyên model, chỉ giảm số bit lưu trọng số (fp16 → int8 → 4-bit) để file nhỏ hơn. Không cần huấn luyện. Ví dụ các file `model_q4f16.onnx` ở trên.
- **Fine-tune:** huấn luyện tiếp model có sẵn trên dữ liệu của mình (ví dụ 2.000 câu lịch tiếng Việt đã gắn nhãn) để nó làm đúng việc. Làm được trên Kaggle/Colab GPU miễn phí **[SL]**.
- **Chưng cất (distillation):** dùng model lớn (thầy) để gắn nhãn hoặc tạo đầu ra, rồi huấn luyện model nhỏ (trò) bắt chước. Ở đây hợp lý nhất: dùng Claude/Qwen lớn để sinh và gắn nhãn câu mẫu, rồi fine-tune encoder nhỏ hướng C.

Không cần huấn luyện từ đầu ở bất kỳ hướng nào.

**Khuyến nghị:** MVP dùng A. Thu thập các câu mà A đánh dấu "không hiểu" làm dữ liệu. Giai đoạn sau, nếu cần, thử C với DistilBERT multilingual hoặc PhoBERT-base **v1 (MIT)**; tránh PhoBERT-base-v2 nếu muốn phân phối bản sửa mà không phải công bố mã theo AGPL. B chỉ thử khi có benchmark trên máy thật.

# 3. So sánh PWA và app iOS

| Tiêu chí | 1. PWA (thêm vào màn hình chính) | 2. Capacitor / native | 3. Fork app có sẵn rồi build |
|---|---|---|---|
| Cần Mac/Xcode | Không | Có (Xcode chỉ chạy trên macOS) **[XM]** | Có nếu là app iOS |
| Tài khoản Apple | Không | Apple Account miễn phí đủ để cài lên máy mình **[XM]** | Như cột 2 |
| Thời hạn | Không hết hạn | Miễn phí: profile hết hạn sau **7 ngày**, tối đa 3 app/thiết bị, phải build cài lại ([Apple](https://developer.apple.com/support/compare-memberships)) **[XM]**. Trả phí 99 USD/năm: khoảng 1 năm, có TestFlight | Như cột 2 |
| Offline | Có, nhờ service worker | Có | Tùy app |
| Thông báo khi đóng app/khóa màn hình | **Không có hẹn giờ cục bộ.** Chỉ có Web Push (iOS 16.4+, phải thêm vào màn hình chính, xin quyền bằng thao tác bấm) cần **server gửi push** ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)) **[XM]** | Có: `@capacitor/local-notifications` hẹn giờ ngay trên máy, không cần server ([Capacitor](https://capacitorjs.com/docs/apis/local-notifications)) **[XM]** | Tùy app |
| Model local | WebAssembly/WebGPU trong Safari; WebGPU có từ Safari 26 ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)), giới hạn bộ nhớ chặt **[CKT]** | Có thể dùng llama.cpp/Core ML native, kiểm soát RAM tốt hơn **[SL]** | Tùy |
| Cần HTTPS | Có. Service worker và "Thêm vào MH chính" dạng app cần origin an toàn; Cloudflare Pages hoặc GitHub Pages cấp HTTPS miễn phí **[XM]** | Không (file nằm trong app) | Không |
| Làm trên Windows đến đâu | **100%** | Viết code web + chạy thử trên trình duyệt; bước build/ký phải có Mac (hoặc dịch vụ macOS trên cloud) | Tương tự cột 2 |

Ghi chú:

- iPhone 12 lên được iOS 26 (hỗ trợ từ iPhone 11 trở lên) ([MacRumors](https://www.macrumors.com/2025/06/09/ios-26-supports-iphone-11-and-newer/)) **[XM]**. RAM iPhone 12 là 4 GB ([MacRumors](https://www.macrumors.com/2020/10/14/how-much-ram-iphone-12-pro-has/)) **[XM]**; 128 GB là bộ nhớ lưu trữ.
- File HTML gửi qua Zalo/Files **không** tự cài thành app; phải mở từ một địa chỉ HTTPS rồi chọn Chia sẻ → Thêm vào MH chính. File IPA không cài được trên iPhone thường nếu không ký bằng tài khoản Apple.
- Dữ liệu PWA: Safari có chính sách xóa dữ liệu web không dùng 7 ngày, nhưng WebKit nói app trên màn hình chính có bộ đếm riêng theo số ngày dùng thật ([WebKit Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)) **[XM]**. Có báo cáo mâu thuẫn, nên **bắt buộc có nút xuất bản sao lưu** và gọi `navigator.storage.persist()` **[CKT]**. Xóa icon khỏi màn hình chính sẽ xóa dữ liệu của app đó.
- Không có Mac mà vẫn muốn build iOS: có thể dùng runner macOS của GitHub Actions (miễn phí cho repo public theo [GitHub Docs](https://docs.github.com/en/billing/reference/actions-runner-pricing)), nhưng ký và cài lên máy vẫn cần chứng chỉ Apple, và với tài khoản miễn phí thì rất bất tiện **[SL]**.

**Chọn hướng 1 (PWA) + Phím tắt cho nhắc việc.** Capacitor + ký bằng Sideloadly/AltStore chỉ là phương án dự phòng.

## 3.1 Nhắc việc qua Phím tắt (hướng đã chọn)

Luồng chạy:

1. Trong PWA, người dùng bấm **"Đồng bộ nhắc"**. App tạo chuỗi JSON các việc còn lại có giờ (tiêu đề, thời điểm báo, ghi chú, id) rồi mở link `shortcuts://run-shortcut?name=<tên>&input=text&text=<JSON đã mã hóa URL>`. Apple có tài liệu cho dạng link này trong hướng dẫn Phím tắt ([Apple Support](https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios)) **[XM]**.
2. Phím tắt nhận chữ đầu vào, đọc JSON (hành động "Lấy từ điển từ đầu vào"), **xóa toàn bộ lời nhắc trong danh sách riêng** (ví dụ "Lịch của tui"), rồi lặp qua từng việc để **thêm lời nhắc có ngày giờ báo** vào danh sách đó.
3. (Tùy chọn) Bước cuối mở lại địa chỉ app. Có thể link sẽ mở trong Safari thay vì cửa sổ app ở màn hình chính **[CKT]**.

Ưu điểm: thông báo do app Lời nhắc của iOS hiện, nên có cả khi khóa màn hình; 0 đồng; không hết hạn.

Giới hạn:

- Phải bấm nút, không tự chạy ngầm; màn hình chuyển qua app Phím tắt một lúc.
- Lần đầu iOS hỏi quyền truy cập Lời nhắc và có thể hỏi "Mở trong Phím tắt?".
- Mở `shortcuts://` từ PWA ở màn hình chính: **[CKT]**, phải thử đầu tiên ở giai đoạn 0.
- Độ dài link có giới hạn; nếu danh sách dài thì chỉ gửi các việc trong 7–14 ngày tới **[SL]**. Dự phòng: app chép JSON vào clipboard, Phím tắt đọc từ clipboard.
- Cách "xóa hết rồi tạo lại" làm mất dấu tích hoàn thành bên app Lời nhắc; trạng thái hoàn thành lấy theo PWA.

# 4. Sơ đồ kiến trúc

```
 Người dùng gõ câu
        │
        ▼
 [1] Chuẩn hóa viết tắt  ←── Từ điển người dùng (sửa được)
        │   giữ câu gốc + bản đã chuẩn hóa
        ▼
 [2] Bộ trích thông tin: Script/khung → quy tắc; câu tự do → Gemini API
        │   (Gemini chỉ trả về dòng Script, không ghi lịch)
        │   → ý định, tiêu đề, ngày, giờ bắt đầu, thời lượng,
        │     hạn chót, ưu tiên, cờ "cần xác nhận"
        ▼
 [3] Code xác thực (thuần JS, không AI)
        │   ngày có thật? giờ 0–23? hạn chót sau giờ bắt đầu?
        │   thiếu sáng/chiều? → cần xác nhận
        ▼
 [4] Bộ xếp lịch + kiểm tra trùng (thuật toán thường)
        │   không đụng lịch cố định; đề xuất phương án
        ▼
 [5] Màn hình XÁC NHẬN: xem trước, giải thích, sửa tay
        │   chỉ khi người dùng bấm "Đồng ý" mới ghi
        ▼
 [6] Kho dữ liệu (localStorage/IndexedDB) + lịch sử để HOÀN TÁC
        │
        ├──► Timeline ngày/tuần, bảng
        ├──► Nhắc trong app (khi đang mở)
        ├──► Nút "Đồng bộ nhắc" → Phím tắt → app Lời nhắc iOS
        └──► Xuất/nhập JSON sao lưu
```

Nguyên tắc: AI/quy tắc chỉ **đề xuất** một bản nháp; không thành phần nào ngoài bước [5] được ghi vào lịch.

# 5. Phạm vi MVP và phần làm sau

**MVP (bản 1):**

1. Giao diện tiếng Việt (thêm `vi` vào `i18n.js` của Planly).
2. Ô nhập nhiều dòng với **hai chế độ Script và Text** (mục 6.1); mỗi dòng ra một hàng nháp sửa được từng ô.
3. Từ điển viết tắt có màn hình sửa.
4. Bộ đọc cho hai chế độ (Script kiểu SP, Text theo khung cố định), có cờ "cần xác nhận".
5. Thêm trường: `deadline`, `kind` (cố định/linh hoạt), `untilDone`, `status`.
6. Kiểm tra trùng giờ, đề xuất xếp việc linh hoạt, xem trước, giải thích, hoàn tác.
7. "Đến khi xong": hỏi thời lượng dự kiến, nút "+15 / +30 phút".
8. View tuần (Planly hiện chỉ có ngày + lịch tháng).
9. Xuất/nhập file JSON.
10. Nhắc trong app khi đang mở (toast).
11. Nút "Đồng bộ nhắc" + file Phím tắt để nhắc khi khóa màn hình (mục 3.1).
12. Chế độ Text gọi Gemini API cho câu tự do; dòng đúng khung đọc tại máy; nút "Chép câu lệnh" khi mất mạng (mục 6.2).

**Làm sau:**

- Nhập câu tự do không theo khung ("Tối thứ 5 học lý 45p") và lệnh sửa lịch bằng câu ("Dời việc báo cáo sang chiều…").
- (Dự phòng) Web Push qua Cloudflare Worker, hoặc bọc Capacitor rồi build trên GitHub Actions và cài bằng Sideloadly/AltStore (ký lại 7 ngày/lần).
- Model hướng C cho các câu quy tắc không hiểu.
- Đồng bộ nhiều máy (Planly đã có sẵn).

# 6. Cấu trúc dữ liệu và ví dụ

```js
Task = {
  id: "t_8f3a",
  title: "Làm báo cáo",
  rawText: "Mai 9h30 làm bcao 1h, qtrong cao, hạn 17h", // câu gốc, không sửa
  normText: "mai 9h30 làm báo cáo 1h, quan trọng cao, hạn 17h",
  kind: "flexible",          // "fixed" (lịch cố định) | "flexible" (dời được)
  date: "2026-12-02",        // ngày bắt đầu, null nếu chưa xếp
  start: 570,                // phút từ 0h (9:30), null nếu chưa xếp
  dur: 60,                   // phút
  deadline: "2026-12-02T17:00", // null nếu không có
  pri: 3,                    // 0 thấp, 1 thường, 2 cao, 3 khẩn
  untilDone: false,
  status: "todo",            // "todo" | "doing" | "done"
  needsConfirm: [],          // danh sách điểm mơ hồ
  parentId: null,            // phần nối tiếp của việc "đến khi xong"
  updatedAt: 1764590000000
}

Abbrev = { from: "bcao", to: "báo cáo", wholeWord: true, enabled: true }

History = { id, at, label: "Xếp 3 việc", before: [Task...], after: [Task...] } // để hoàn tác
```

Ví dụ (giả sử hôm nay là thứ Ba 01/12/2026, giờ Việt Nam):

| Câu gõ | Kết quả nháp | Cần xác nhận |
|---|---|---|
| "Mai 9h30 làm bcao 1h, qtrong cao, hạn 17h" | title "Làm báo cáo"; date 02/12; start 09:30; dur 60; deadline 02/12 17:00; pri 2 | Không ("9h30" trong khoảng 7–11 coi là sáng theo cài đặt; "17h" rõ ràng) |
| "Tối thứ 5 học lý 45p" | title "Học lý"; date 03/12 (thứ Năm gần nhất); start null; khung "tối" 18:00–22:00; dur 45 | Hỏi giờ cụ thể hoặc cho phép tự xếp trong khung tối |
| "10h làm bài đến khi xong" | title "Làm bài"; date hôm nay; start 10:00; untilDone true; dur = mặc định đã đồng ý (vd 60) | "10h" sáng hay tối? (nếu bây giờ đã quá 10h sáng) và hỏi thời lượng dự kiến |
| "Dời việc báo cáo sang chiều, giữ nguyên lịch học" | intent "move"; target = việc có tiêu đề gần "báo cáo"; khung 13:00–17:00; khóa các việc "học" | Nếu có hơn 1 việc "báo cáo" thì hỏi chọn việc nào |
| "3h họp nhóm" | start 3:00 hoặc 15:00 | **Có**: không tự đoán |

Quy tắc chống thay bừa: "t", "h", "p" chỉ được hiểu là "tôi/thứ", "giờ", "phút" khi đứng cạnh số theo mẫu (`9h`, `45p`, `t5`); đứng một mình thì giữ nguyên.

## 6.1 Hai chế độ nhập (ông chốt ngày 02/12/2026)

App có một ô nhập với **hai nút chọn chế độ: Script và Text**. Cả hai đều cho ra bản nháp để ông xem và sửa, rồi mới bấm "Thêm".

### Chế độ Script: cho lịch cố định (thời khóa biểu)

Dùng khi ông nhờ Claude đổi TKB ra script rồi dán vào. Cú pháp mượn theo cú pháp ngắn của Super Productivity (đã đọc trong code của SP, file `short-syntax.ts` **[XM]**), nên Claude hay chính ông viết đều dễ. Mỗi dòng là một việc:

```
- <tiêu đề> [thời lượng] [@khi] [!hạn] [p1|p2|p3] [#nhãn]
```

| Phần | Cách viết | Ví dụ |
|---|---|---|
| Thời lượng | `45m`, `1h`, `1h30m` | `45m` |
| Lặp hằng tuần | `@every <thứ> <giờ>`, nhận cả `mon..sun` lẫn `t2..t7, cn` | `@every t5 19h` |
| Hằng ngày | `@daily <giờ>` | `@daily 6h30` |
| Một lần | `@<ngày> <giờ>` | `@4/12 9h30` |
| Khoảng áp dụng | `until <ngày>` sau `@every` | `@every t2 7h until 15/1` |
| Hạn chót | `!<ngày/giờ>` | `!17h`, `!5/12 17h` |
| Ưu tiên | `p1` cao, `p2` vừa, `p3` thấp (giống SP) | `p1` |
| Nhãn | `#tên` | `#hoc` |

Quy tắc:

- Dòng có `@every` hoặc `@daily` mặc định là **lịch cố định** (`kind: "fixed"`): bộ xếp lịch không bao giờ dời.
- Giờ viết theo 24h (`19h`, `7h30`), nên không có chuyện sáng/chiều mơ hồ.
- Dòng sai cú pháp không bị bỏ qua âm thầm: hiện màu đỏ, ghi rõ phần nào không hiểu.

Ví dụ TKB:

```
- Toán 1h30m @every t2 7h until 15/1 #hoc
- Lý 45m @every t5 19h until 15/1 #hoc
- Thể dục 1h @every t4 15h #hoc
```

### Chế độ Text: cho việc thêm hằng ngày

Gõ chữ bình thường nhưng theo **khung thứ tự cố định**:

```
<ngày> <giờ> <phút> <việc...> [thời lượng] [ưu tiên] [hạn ...] [?]
```

| Vị trí | Ý nghĩa | Cách viết | Bỏ trống |
|---|---|---|---|
| 1 | Ngày | `hn` (hôm nay), `mai`, `mốt`, `t2..t7`, `cn`, `4/12` | `-` = chưa có ngày, để app tự xếp |
| 2 | Giờ | `0`–`23` (24h) | `-` = chưa có giờ |
| 3 | Phút | `0`–`59` | `-` hoặc bỏ khi giờ là `-` |
| 4 | Việc | chữ thường, có áp từ điển viết tắt | bắt buộc |
| 5 | Thời lượng | `45p`, `45m`, `1h`, `1h30` | mặc định trong Cài đặt |
| 6 | Ưu tiên | `p1`, `p2`, `p3` | `p2` |
| 7 | Hạn chót | `hạn 17h`, `hạn 5/12 17h` | không có hạn |
| 8 | Đến khi xong | `?` | không |

Vì thứ tự cố định nên bộ đọc gần như không phải đoán. Việc ở chế độ Text mặc định là **việc linh hoạt** (`kind: "flexible"`), dời được khi trùng giờ.

Chỗ vẫn gắn cờ "cần xác nhận":

- Giờ `0`–`5`: hỏi lại "giờ sáng sớm, đúng không?", vì có thể ông quen gõ kiểu 12 giờ.
- Ngày đã qua (ví dụ `30/11`): hỏi có phải năm sau không.
- Thiếu phần việc, hoặc số không hợp lệ (`25` giờ, `70` phút).

Ví dụ (hôm nay thứ Ba 01/12/2026):

| Dòng gõ | Kết quả nháp | Cần xác nhận |
|---|---|---|
| `mai 9 30 làm bcao 1h p1 hạn 17h` | "Làm báo cáo", 02/12 09:30, 60 phút, ưu tiên cao, hạn 02/12 17:00 | Không |
| `t5 19 00 học lý 45p` | "Học lý", 03/12 19:00, 45 phút, ưu tiên vừa | Không |
| `hn 10 00 làm bài ?` | "Làm bài", hôm nay 10:00, đến khi xong, thời lượng mặc định | Hỏi thời lượng dự kiến |
| `- - - đọc sách 30p p3` | "Đọc sách", 30 phút, chưa có giờ | Không; app đề xuất khung trống |
| `mai 3 00 họp nhóm` | 02/12 03:00 | **Có**: giờ sáng sớm |

**Dễ chỉnh:** sau khi đọc, mỗi dòng hiện thành một hàng có 8 ô (ngày, giờ, phút, việc, thời lượng, ưu tiên, hạn, đến khi xong). Bấm vào ô nào thì sửa ô đó, không phải gõ lại cả dòng. Có nút **"Chèn khung"** điền sẵn `mai 9 00 ` để ông chỉ cần gõ tiếp tên việc.

Câu tự do không theo khung được xử lý bằng AI, xem mục 6.2.

## 6.2 AI cho chế độ Text: Gemini API (ông chốt ngày 02/12/2026)

Ông muốn gõ tự nhiên, ví dụ: *"mai làm báo cáo cỡ 2h sau tan hc, r nghe mấy bài html"*. Câu này cần biết TKB ("sau tan học"), tách 2 việc, xếp nối nhau và đoán thời lượng mơ hồ, nên quy tắc không làm nổi. Ông có gói Gemini Pro nên chọn **Gemini API**.

**Nguyên tắc: AI chỉ dịch câu ra dòng Script.** Gemini không bao giờ ghi vào lịch. Kết quả của nó đi qua đúng bộ đọc Script, bộ kiểm tra và bảng nháp 8 ô như mục 6.1; ông bấm "Thêm" thì mới lưu.

Luồng chạy khi bấm "Đọc" ở chế độ Text:

1. Dòng nào đã đúng khung (`mai 9 30 làm bcao 1h p1`) thì app tự đọc, **không gọi AI** (nhanh, không tốn hạn mức, chạy cả khi offline).
2. Dòng còn lại gửi lên Gemini, kèm: ngày giờ hiện tại, thứ trong tuần, TKB các ngày liên quan (lấy từ các lịch cố định đã nhập), từ điển viết tắt, giờ ngủ/thức trong Cài đặt.
3. Gemini trả về các dòng Script. Phần không chắc thì để `?` (ví dụ `?m`, `@2/12 ?`), kèm một dòng giải thích ngắn sau dấu `//`.
4. App đọc các dòng đó như Script, tô vàng ô có `?` để ông điền, tô đỏ dòng sai cú pháp.
5. Mất mạng hoặc hết hạn mức: nút **"Chép câu lệnh"** chép sẵn toàn bộ câu lệnh để ông dán vào app Gemini/Claude, rồi dán kết quả về chế độ Script.

Ví dụ (giả sử TKB thứ Tư tan lúc 11:30; số này tui giả định, chưa có TKB thật của ông):

```
mai làm báo cáo cỡ 2h sau tan hc, r nghe mấy bài html
→
- Làm báo cáo 2h @2/12 11h30 p2      // "sau tan học" = 11h30 theo TKB thứ Tư
- Nghe bài HTML ?m @2/12 13h30 #hoc   // "mấy bài" chưa rõ thời lượng
```

Câu lệnh hệ thống gửi Gemini (bản đầu, sẽ chỉnh khi thử):

```text
Bạn chuyển câu tiếng Việt về kế hoạch cá nhân thành các dòng Script.
Chỉ trả về các dòng Script, mỗi dòng một việc, không giải thích ngoài "//".
Cú pháp: - <tiêu đề> [45m|1h|1h30m|?m] [@<d/m> <HhMM>|@<d/m> ?] [!<hạn>]
[p1|p2|p3] [#nhãn]. Giờ 24h. Mặc định p2.
Quy tắc:
- Không bịa. Thông tin không có trong câu hoặc TKB thì ghi "?".
- "sau tan học/tan hc" = giờ kết thúc tiết cuối của ngày đó theo TKB.
- "rồi", "r", "xong" = việc sau bắt đầu ngay khi việc trước kết thúc,
  nhưng không đè lên lịch cố định trong TKB.
- Giờ mơ hồ sáng/chiều không suy ra được từ ngữ cảnh thì ghi "?".
- "cỡ", "khoảng" + thời lượng: lấy đúng con số đó.
Bây giờ: {now} ({thứ}). TKB liên quan: {tkb}. Viết tắt: {abbrev}.
Câu: {text}
```

Cài đặt và chi phí, kiểm tra ngày 02/12/2026:

- **Gói Gemini Pro (Google AI Pro) không tự cho dùng API.** Gói trả phí trong app Gemini và API là hai đường tính tiền riêng; API cần **API key tạo trong Google AI Studio** (nhiều nguồn thứ ba nói giống nhau, tui chưa thấy trang Google ghi thẳng câu này). Google có thông báo gói AI Pro/Ultra kèm **tín dụng Google Cloud hằng tháng dùng được cho Gemini API**, phải gắn vào tài khoản thanh toán ([Google Blog](https://blog.google/innovation-and-ai/technology/developers-tools/google-cloud-credits-gdp-ai-studio/)) **[XM]**. Số tiền tín dụng và điều kiện nạp trước tui chưa xác minh được từ trang Google.
- **Bản API miễn phí (free tier)** vẫn có, giới hạn số lần gọi theo phút/ngày tùy model và tùy project; các bài tổng hợp ghi số khác nhau, nên xem đúng hạn mức trong AI Studio của ông ([Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)). Dùng cá nhân vài chục câu/ngày thì nhiều khả năng đủ **[SL]**, **[CKT]**.
- **Riêng tư:** nhiều nguồn cho biết dữ liệu gửi qua bản miễn phí có thể được Google dùng để cải thiện sản phẩm; bản trả phí thì không **[cần đọc điều khoản hiện hành]**. Đừng gõ thông tin nhạy cảm vào câu.
- **Giữ key ở đâu:** app ở GitHub Pages là công khai, nên **tuyệt đối không ghi key vào code**. Cách đơn giản nhất: ô nhập key trong Cài đặt, key chỉ lưu trên iPhone của ông (localStorage), gọi API thẳng từ app. Cách chắc hơn: Cloudflare Worker giữ key làm biến bí mật, app gọi Worker kèm mật khẩu riêng. Bản đầu dùng cách đơn giản; nên đặt **giới hạn ngân sách/hạn mức** cho key trong Google Cloud để lỡ lộ key cũng không mất tiền.
- Gọi Gemini API thẳng từ trình duyệt (CORS) trên Safari iOS: **[CKT]**, thử ngay ở giai đoạn 0; không được thì chuyển sang Worker.
- **Đổi model không cần sửa code:** phần gọi AI viết theo chuẩn API kiểu OpenAI (`/chat/completions`). Trong Cài đặt có 3 ô: địa chỉ API, key, tên model. Gemini có cổng kiểu OpenAI; Qwen qua Alibaba Cloud Model Studio cũng có ([Alibaba](https://www.alibabacloud.com/help/en/model-studio/what-is-model-studio)). Qwen trên Alibaba: hạn mức miễn phí 90 ngày cho người mới, vùng Singapore, cần xác minh danh tính; nên bật "Free Quota Only" ([Alibaba](https://www.alibabacloud.com/help/en/model-studio/new-free-quota)) **[XM]**.
- **Dung lượng mạng:** mỗi lần gọi chỉ gửi/nhận chữ, ước tính vài KB đến khoảng 10 KB **[SL]**, **[CKT]**.

### Có nên fine-tune không

**Chưa nên ở bản đầu.** Model lớn qua API (Gemini, Qwen bản lớn) làm tốt việc này bằng câu lệnh + **10–20 ví dụ mẫu** (few-shot) viết bằng đúng kiểu gõ của ông. Fine-tune cần hàng trăm cặp "câu → dòng Script đúng" mà hiện chưa có. Lộ trình:

1. **Bản đầu:** câu lệnh + ví dụ mẫu. Ví dụ mẫu để trong Cài đặt, ông thêm được.
2. **Tự gom dữ liệu khi dùng:** mỗi lần ông bấm "Thêm", app lưu lại bộ ba *câu gốc, dòng AI trả về, dòng ông sửa cuối cùng* (chỉ trên máy, xuất ra file JSONL được). Câu nào ông phải sửa nhiều thì tự động thành ví dụ mẫu mới.
3. **Khi có khoảng 300–500 câu:** đo tỉ lệ đúng. Nếu Gemini đã đúng ≥ 90% thì không cần fine-tune.
4. **Muốn chạy offline:** không fine-tune Qwen (nhỏ nhất vẫn ~400–480 MB sau nén, quá nặng cho PWA), mà huấn luyện một **model encoder nhỏ làm NER + slot filling**, xem mục 6.3.

## 6.3 Model offline nhẹ: NER + slot filling (ông chốt ngày 02/12/2026)

**Mục tiêu:** chạy ngay trong PWA, không cần mạng, file model khoảng **≤ 150 MB**. Model này không tự viết câu; nó chỉ **gán nhãn cho từng từ**, phần còn lại do code thường làm.

**Tên gọi:** encoder model (kiểu BERT), bài toán token classification / NER, trong trợ lý ảo gọi là NLU: intent detection + slot filling. Khác với model sinh (generative) như Qwen, Gemini.

**Nhãn (theo kiểu BIO):**

| Nhãn | Ý nghĩa | Ví dụ trong "mai làm báo cáo cỡ 2h sau tan hc, r nghe mấy bài html" |
|---|---|---|
| DATE | ngày | "mai" |
| TIME | giờ cụ thể | (không có) |
| ANCHOR | mốc tương đối theo lịch | "sau tan hc" |
| DUR | thời lượng | "cỡ 2h"; "mấy bài" là DUR mơ hồ |
| TITLE | tên việc | "làm báo cáo", "nghe … bài html" |
| DEADLINE | hạn chót | (không có) |
| PRI | ưu tiên | (không có) |
| SEP | ranh giới sang việc tiếp theo | "r" |
| UNTIL | "đến khi xong" | (không có) |

Thêm một nhãn cho cả câu (**intent**): thêm việc / dời việc / xóa việc.

**Chọn model:** DistilBERT multilingual cased (Apache-2.0, có tiếng Việt, khoảng 135 triệu tham số; nén int8 ước khoảng 130 MB **[SL]**). Phương án khác: PhoBERT-base **v1** (MIT, chuyên tiếng Việt nhưng phải tách từ trước); tránh PhoBERT-base-v2 vì AGPL. Có thể thử model encoder nhỏ hơn nếu cần nhẹ hơn nữa, và cắt bớt từ vựng không dùng **[SL]**.

**Dữ liệu huấn luyện:** lấy từ file JSONL app tự gom (mục 6.2). Gemini đóng vai "thầy": ngoài dòng Script, yêu cầu nó trả thêm vị trí từng nhãn trong câu; ông sửa trong app thì bản sửa là đáp án cuối. Thêm câu tổng hợp do Gemini sinh theo đúng kiểu gõ của ông (viết tắt, không dấu) để đủ khoảng 1.000–3.000 câu **[SL]**. Giữ riêng 15–20% câu thật làm bộ kiểm tra, không dùng để huấn luyện.

**Pipeline đầy đủ:**

```
Câu gõ
  │
  ├─ Dòng đúng khung Text / Script ──► bộ đọc quy tắc (tại máy)
  │
  └─ Câu tự do
        │
        ├─ Có mạng + có key ──► Gemini (API kiểu OpenAI) ──► dòng Script
        │
        └─ Offline (sau khi có model) ──► Chuẩn hóa viết tắt
                                           ──► Encoder NER (ONNX int8, chạy trong trình duyệt)
                                           ──► nhãn DATE/TIME/ANCHOR/DUR/TITLE/SEP…
                                           ──► Code ghép: tách việc theo SEP, đổi ANCHOR
                                               bằng TKB ("sau tan hc" = hết tiết cuối),
                                               việc sau nối tiếp việc trước, thiếu → "?"
                                           ──► dòng Script
  ▼
Bộ đọc Script ─► Kiểm tra ─► Bảng nháp 8 ô (ông sửa) ─► bấm "Thêm" ─► Lịch
                                                   └─► lưu {câu, kết quả, bản sửa} → JSONL
```

**Huấn luyện trên Kaggle:** fine-tune token classification bằng Hugging Face Transformers (GPU miễn phí của Kaggle), xuất ONNX, lượng tử hóa int8, chạy trong app bằng Transformers.js hoặc ONNX Runtime Web.

**Tiêu chí đưa vào app:** trên bộ câu giữ riêng, ghép ra dòng Script đúng ≥ 90% sau khi ông sửa ≤ 1 ô; trên iPhone 12 tải model không làm app bị đóng, đọc một câu dưới 300 ms **[CKT]**. Không đạt thì vẫn dùng Gemini + nút "Chép câu lệnh" khi offline.

# 7. Thuật toán ưu tiên và xung đột (pseudocode)

```
hàm DE_XUAT_XEP(viecMoi, lich, caiDat):
    coDinh   = lich.loc(kind == "fixed")
    linhHoat = lich.loc(kind == "flexible" và status != "done") + [viecMoi]

    # 1) Việc mới có giờ cố định thì chỉ kiểm tra trùng, không dời lịch cố định
    neu viecMoi.kind == "fixed":
        trung = TIM_TRUNG(viecMoi, coDinh)
        neu trung khác rỗng: tra_ve CANH_BAO(trung)   # người dùng tự quyết

    # 2) Sắp việc linh hoạt: hạn gần trước, rồi ưu tiên cao, rồi việc dài
    linhHoat.sap_xep(theo = (deadline tăng dần, pri giảm dần, dur giảm dần))

    keHoach = []
    banDo = coDinh                                 # các khối đã chiếm
    cho moi v trong linhHoat:
        khung = KHUNG_TRONG(banDo, tu = max(bayGio, v.ganNhat),
                            den = v.deadline hoặc cuoiNgay(+7 ngày),
                            gioLamViec = caiDat)
        chon = khung đầu tiên có độ dài >= v.dur
               (nếu v có khung "sáng/chiều/tối" thì chỉ xét trong khung đó)
        neu chon tồn tại:
            keHoach.them(v -> chon, lyDo = "hạn " + v.deadline + ", ưu tiên " + v.pri)
            banDo.them(chon)
        nguoc_lai:
            keHoach.them(v -> KHONG_XEP_DUOC,
                         lyDo = "không còn khung đủ " + v.dur + " phút trước hạn")

    tra_ve keHoach          # chỉ là bản xem trước, chưa ghi

hàm AP_DUNG(keHoach):
    luu History(before = bản chụp cũ, after = bản mới)
    ghi các thay đổi

hàm HOAN_TAC():
    lấy History cuối, ghi lại "before"

hàm THEM_THOI_GIAN(viec, phut):          # nút +15 / +30
    viec.dur += phut
    neu viec trùng việc sau: chạy lại DE_XUAT_XEP cho các việc linh hoạt phía sau

hàm KET_THUC_PHIEN(viec "đến khi xong", chuaXong):
    neu chuaXong:
        tao viecMoi(parentId = viec.id, dur = hỏi người dùng hoặc mặc định 30)
        DE_XUAT_XEP(viecMoi, ...)        # xếp phần còn lại, không kéo dài vô hạn
```

Ý tưởng điểm số của fluid-calendar (`SlotScorer.ts`) có thể thêm sau, thay cho "khung đầu tiên", khi muốn xếp khéo hơn.

# 8. Kế hoạch theo giai đoạn

| Giai đoạn | Việc | Tiêu chí hoàn thành |
|---|---|---|
| 0. Chuẩn bị (1–2 buổi) | Fork Planly lên GitHub của ông; chạy local trên Windows; deploy lên GitHub Pages hoặc Cloudflare Pages (HTTPS miễn phí); thêm vào MH chính iPhone | Mở được app trên iPhone 12 khi bật chế độ máy bay; thử một nút mở `shortcuts://run-shortcut?name=Test` từ app ở màn hình chính và chạy được |
| 1. Tiếng Việt + dữ liệu | Thêm `vi` vào `i18n.js`; thêm trường `deadline`, `kind`, `untilDone`, `status`; xuất/nhập JSON | Toàn bộ chữ trên giao diện là tiếng Việt; xuất file rồi nhập lại ra đúng dữ liệu |
| 2. Hai chế độ nhập | `parse-script.js` (Script) + `parse-text.js` (Text theo khung) + từ điển viết tắt + bảng nháp sửa từng ô + bộ test ≥ 100 dòng | 100% dòng đúng cú pháp ra đúng; mọi dòng sai hoặc mơ hồ đều được gắn cờ, không dòng nào bị bỏ qua âm thầm; dán TKB 10 môn ra đủ 10 lịch cố định |
| 3. Xếp lịch + hoàn tác | Viết `scheduler.js` theo mục 7; màn hình xem trước; nút hoàn tác | Không có test nào làm dời lịch cố định; hoàn tác trả lại đúng trạng thái trước |
| 4. View tuần + "đến khi xong" | Timeline tuần; nút +15/+30; xếp phần còn lại | Dùng thật 1 tuần không mất dữ liệu |
| 5. Nhắc nhở | Nhắc khi mở app; nút "Đồng bộ nhắc"; làm và chia sẻ file Phím tắt (xóa danh sách riêng rồi tạo lại) | Đồng bộ 20 việc, khóa máy, lời nhắc hiện đúng giờ; đồng bộ lần 2 không bị trùng |
| 6. AI Gemini | Ô nhập key; gọi Gemini cho câu tự do; câu lệnh mục 6.2; nút "Chép câu lệnh"; bộ 50 câu tự do để chấm | ≥ 80% câu ra đúng sau khi ông sửa ≤ 1 ô; 0 lần AI ghi thẳng vào lịch; câu có thông tin thiếu luôn ra `?` chứ không bịa |
| 7. Model offline NER (tùy chọn) | Khi đã gom 300–500 câu thật: thêm câu tổng hợp, gán nhãn BIO, fine-tune encoder (DistilBERT multilingual) trên Kaggle, xuất ONNX int8, chạy bằng Transformers.js; code ghép nhãn → dòng Script (mục 6.3) | ≥ 90% đúng trên bộ câu giữ riêng; model ≤ 150 MB; đọc một câu < 300 ms trên iPhone 12 và app không bị đóng |

# 9. Kế hoạch kiểm thử trên iPhone 12

| Hạng mục | Cách thử | Đạt khi |
|---|---|---|
| Nhập tiếng Việt | Gõ bằng bàn phím Telex/VNI mặc định của iOS, có dấu và không dấu, dán nhiều dòng | Không mất dấu, không nhảy con trỏ, mỗi dòng ra một nháp |
| Hai chế độ nhập | Dán TKB dạng Script do Claude viết; gõ 20 dòng Text theo khung, có viết tắt | Mỗi dòng ra đúng một hàng nháp; sửa từng ô được; dòng sai tô đỏ |
| Dòng mơ hồ | `mai 3 00 họp`, `30/11 9 00 học`, `t5 25 00 học` | Luôn hiện "cần xác nhận" |
| Tốc độ | Đo `performance.now()` quanh hàm đọc câu và xếp lịch, với 500 việc | Đọc câu < 50 ms, xếp lịch < 200 ms **[CKT]** |
| RAM | Kết nối Safari Web Inspector (cần Mac) hoặc quan sát app có bị tải lại khi chuyển app | Không bị tải lại sau 10 lần chuyển qua lại |
| Offline | Bật chế độ máy bay, đóng hẳn app, mở lại | Mở được, thấy đủ dữ liệu, thêm việc được |
| Lưu dữ liệu | Không mở app 8–10 ngày rồi mở lại; khởi động lại máy | Dữ liệu còn nguyên; có bản sao lưu dự phòng |
| Đổi ngày | Mở app lúc 23:59, để qua 00:00; đổi múi giờ trong Cài đặt | "Mai", "hôm nay" tính đúng theo ngày mới |
| Thông báo | Hẹn nhắc 2 phút, rồi (a) để app mở, (b) chuyển app khác, (c) khóa màn hình | Nhắc trong app đạt (a); sau khi bấm "Đồng bộ nhắc", app Lời nhắc báo được cả (b) và (c) |
| Phím tắt | Đồng bộ, sửa/xóa 1 việc trong app, đồng bộ lại; thử 100 việc | Không trùng, không sót; nếu link quá dài thì cách dự phòng clipboard chạy được |

# 10. Chi phí

| Hạng mục | Phương án MVP | Chi phí | Điều kiện / giới hạn |
|---|---|---|---|
| Mã nguồn | Planly (MIT), chrono-node (MIT) | 0 đồng | Giữ file LICENSE và dòng bản quyền gốc khi phân phối bản sửa |
| Hosting | GitHub Pages hoặc Cloudflare Pages | 0 đồng | Repo/trang công khai trên GitHub Pages (tài khoản free); Cloudflare free: 100k lần gọi function/ngày, 1k lần ghi KV/ngày theo README Planly **[XM]** |
| Đồng bộ | Không dùng ở MVP | 0 đồng | Nếu bật: dùng Cloudflare free như trên |
| API AI | Gemini API cho câu tự do | 0 đồng nếu nằm trong free tier hoặc trong tín dụng Cloud của gói Pro | Câu gửi lên Google; free tier có hạn mức và điều khoản dùng dữ liệu riêng; đặt giới hạn ngân sách cho key |
| Thông báo | Nhắc trong app + Phím tắt → app Lời nhắc | 0 đồng | Phải bấm "Đồng bộ nhắc" sau khi sửa lịch |
| Build/phân phối | PWA không cần build iOS | 0 đồng | Capacitor: cần Mac; tài khoản Apple miễn phí thì cài lại 7 ngày/lần; 99 USD/năm nếu muốn ổn định ([Apple](https://developer.apple.com/support/compare-memberships)) |
| Claude Code | Công cụ sửa code | Theo gói Claude ông đang dùng | Không tính vào chi phí app |

**"0 đồng" chỉ đúng khi:** dùng PWA, không đồng bộ hoặc đồng bộ trong hạn mức Cloudflare free, Gemini API trong free tier hoặc tín dụng có sẵn, nhắc khi khóa màn hình qua Phím tắt (phải bấm đồng bộ), và tự sao lưu bằng file.

# 11. Prompt triển khai cho Claude Code

```text
Bối cảnh: Tôi fork repo MIT https://github.com/drkokorev/Planly. App là PWA
một file: sửa src/app.html và src/i18n.js, chạy ./build.sh để tạo index.html
và sw.js. Không đổi giấy phép, giữ LICENSE gốc. Tôi dùng Windows và iPhone 12
(4 GB RAM, iOS 26), người mới học, nên giải thích ngắn từng bước.

Mục tiêu giai đoạn này (chỉ làm đúng các mục dưới, không thêm framework,
không thêm server; API AI duy nhất được dùng là Gemini ở mục 11):

1. Thêm tiếng Việt "vi" vào src/i18n.js cho mọi chuỗi; đặt "vi" làm mặc định.
2. Mở rộng dữ liệu Task (hàm normalize trong app.html) với: rawText, normText,
   kind ("fixed"|"flexible", mặc định "flexible"), deadline (ISO hoặc null),
   untilDone (bool), status ("todo"|"doing"|"done"), needsConfirm (mảng chuỗi),
   parentId. Dữ liệu cũ phải đọc được (migration trong hàm load).
3. Ô nhập có hai chế độ, chọn bằng nút: "Script" và "Text". Đặc tả đầy đủ
   ở mục 6.1 của tài liệu kế hoạch (dán kèm). Viết thuần JS, không thư viện:
   - src/parse-script.js: parseScript(text, now) -> mảng bản nháp. Mỗi dòng
     "- <tiêu đề> [45m|1h|1h30m] [@every <thứ> <giờ> [until <ngày>]|@daily
     <giờ>|@<ngày> <giờ>] [!<hạn>] [p1|p2|p3] [#nhãn]". Thứ nhận cả mon..sun
     và t2..t7, cn. Giờ 24h dạng 7h, 7h30. Dòng có @every/@daily -> kind
     "fixed" và tạo chuỗi lặp (dùng cơ chế series lặp sẵn có của Planly).
   - src/parse-text.js: parseText(text, now, abbrevDict, settings) theo khung
     "<ngày> <giờ> <phút> <việc...> [thời lượng] [p1|p2|p3] [hạn ...] [?]".
     Ngày: hn, mai, mốt, t2..t7, cn, d/m, hoặc "-". Giờ 0-23 hoặc "-".
     Phút 0-59 hoặc "-". Áp từ điển viết tắt chỉ cho phần tên việc, theo từ
     nguyên vẹn, giữ dòng gốc ở rawText. Mặc định kind "flexible", p2.
   - Gắn needsConfirm (không tự đoán) khi: giờ 0-5, ngày đã qua, thiếu tên
     việc, số không hợp lệ, "?" mà chưa có thời lượng.
   - Dòng sai cú pháp: vẫn hiện trong bảng nháp, tô đỏ, ghi phần không hiểu.
   - Viết tests/parse.test.html chạy trong trình duyệt với mọi ví dụ ở mục 6.1.
4. Màn hình từ điển viết tắt trong Cài đặt: thêm, sửa, tắt, xóa; lưu localStorage.
   Mặc định: bcao→báo cáo, qtrong→quan trọng, lm→làm.
5. Kết quả đọc hiện thành bảng nháp: mỗi dòng là một hàng 8 ô (ngày, giờ,
   phút, việc, thời lượng, ưu tiên, hạn, đến khi xong), bấm ô nào sửa ô đó,
   hiện dòng gốc và cảnh báo cần xác nhận; nút "Chèn khung" điền sẵn
   "mai 9 00 "; chỉ ghi khi tôi bấm "Thêm".
6. Tạo src/scheduler.js theo nguyên tắc: không bao giờ dời việc kind "fixed";
   việc flexible sắp theo hạn chót, rồi ưu tiên, rồi thời lượng; trả về bản
   xem trước kèm lý do; báo "không còn khung phù hợp"; dùng lại conflicts() và
   freeSlots() có sẵn. Thêm lịch sử để Hoàn tác thay đổi gần nhất.
7. "Đến khi xong": hỏi thời lượng dự kiến (mặc định 60 phút, tôi đổi được);
   nút "+15 phút" và "+30 phút"; khi bấm "Chưa xong" thì tạo phần nối tiếp và
   xếp vào khung trống tiếp theo, không đặt lịch vô hạn.
8. Xuất/nhập file .json (dùng <a download> và <input type=file>), gọi
   navigator.storage.persist() nếu có.
9. Nhắc việc khi app đang mở (toast).
10. Nút "Đồng bộ nhắc": tạo JSON các việc chưa xong có giờ trong 14 ngày tới
   [{id, title, alertAt (ISO, giờ Việt Nam), notes}], mở
   shortcuts://run-shortcut?name=Lich%20cua%20tui&input=text&text=<JSON
   encodeURIComponent>. Nếu link dài hơn 2.000 ký tự thì chép JSON vào
   clipboard và mở link không có text. Viết docs/phim-tat.md hướng dẫn tôi
   tự tạo Phím tắt trên iPhone từng bước: nhận đầu vào (hoặc clipboard),
   lấy từ điển, tìm và xóa mọi lời nhắc trong danh sách "Lịch của tui",
   lặp qua từng việc để thêm lời nhắc có ngày báo. Ghi rõ trong Cài đặt:
   "Nhắc khi khóa màn hình chỉ có sau khi bấm Đồng bộ nhắc".

11. Chế độ Text dùng Gemini API cho câu tự do, theo mục 6.2 tài liệu kế hoạch:
   - Cài đặt có 3 ô: địa chỉ API (chuẩn kiểu OpenAI /chat/completions),
     key, tên model; mặc định là cổng kiểu OpenAI của Gemini với một model
     Flash đang có trong free tier (kiểm tra tên hiện hành trên
     ai.google.dev). Key lưu localStorage, KHÔNG ghi vào code hay repo.
   - Ô "Ví dụ mẫu" (few-shot) trong Cài đặt, gửi kèm câu lệnh.
   - Mỗi lần bấm "Thêm", lưu {câu gốc, dòng AI trả về, dòng cuối cùng sau
     khi tôi sửa, thời điểm} vào localStorage; có nút xuất file .jsonl.
   - Dòng đúng khung Text thì đọc bằng parse-text.js, không gọi AI.
   - Dòng còn lại gửi Gemini (fetch tới generativelanguage.googleapis.com)
     với câu lệnh hệ thống ở mục 6.2, kèm ngày giờ hiện tại, TKB liên quan
     (lấy từ việc kind "fixed"), từ điển viết tắt, ví dụ mẫu. Nhận về dòng Script, đưa
     qua parse-script.js, ô "?" tô vàng, dòng sai tô đỏ.
   - Không bao giờ ghi vào lịch nếu tôi chưa bấm "Thêm".
   - Lỗi mạng, hết hạn mức (HTTP 429) hoặc chưa có key: báo rõ bằng tiếng
     Việt và hiện nút "Chép câu lệnh" để tôi dán sang app Gemini/Claude.
   - Viết tests/gemini.mock.test.html dùng câu trả lời giả để test luồng
     mà không tốn hạn mức.

Cách làm: làm từng mục, sau mỗi mục chạy test và cho tôi xem diff ngắn.
Không tự ý refactor phần không liên quan. Báo rõ cái gì đã chạy thử, cái gì
chưa. Cuối cùng hướng dẫn deploy lên GitHub Pages để mở trên iPhone.
```

# Nguồn chính

- Planly: <https://github.com/drkokorev/Planly> (đã clone, đọc `src/app.html`, `README.md`, `LICENSE`).
- fluid-calendar: <https://github.com/dotnetfactory/fluid-calendar> (đã clone, đọc `README.md`, `prisma/schema.prisma`, `src/services/scheduling/SlotScorer.ts`).
- Super Productivity: <https://github.com/super-productivity/super-productivity>.
- chrono: <https://github.com/wanasit/chrono> (đã chạy thử chrono-node 2.10.3).
- Qwen2.5-0.5B-Instruct: <https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct>; Qwen3-0.6B: <https://huggingface.co/Qwen/Qwen3-0.6B>; bản ONNX: <https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct>, <https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX>.
- PhoBERT và giấy phép từng bản: <https://github.com/VinAIResearch/PhoBERT>; DistilBERT multilingual: <https://huggingface.co/distilbert/distilbert-base-multilingual-cased>.
- Apple, so sánh tài khoản: <https://developer.apple.com/support/compare-memberships>.
- WebKit Web Push: <https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/>; chính sách lưu trữ: <https://webkit.org/blog/14403/updates-to-storage-policy/>; giới hạn bộ nhớ WebAssembly: <https://bugs.webkit.org/show_bug.cgi?id=269777>.
- Apple, chạy Phím tắt từ URL: <https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios>.
- Google: tín dụng Cloud cho gói AI Pro/Ultra dùng với Gemini API: <https://blog.google/innovation-and-ai/technology/developers-tools/google-cloud-credits-gdp-ai-studio/>; hạn mức Gemini API: <https://ai.google.dev/gemini-api/docs/rate-limits>.
- Capacitor Local Notifications: <https://capacitorjs.com/docs/apis/local-notifications>.
- WebGPU trên Safari 26: <https://web.dev/blog/webgpu-supported-major-browsers>.
- GitHub Actions pricing: <https://docs.github.com/en/billing/reference/actions-runner-pricing>.
