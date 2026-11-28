# BƯỚC 7: HỌC PHÍ VÀ CÔNG NỢ — báo cáo triển khai

## Phạm vi đã làm

Tiếp tục trên repo `johnlucky102/daylaixe` (bản sao làm việc tại `/workspace/daylaixe`). Chỉ triển khai Bước 7 theo `SPEC.md`, không đụng vào các bước khác.

### 1. `laixe/src/pages/Payments.jsx`

- Giữ nguyên 2 ô số liệu: **Tổng còn nợ** (chỉ học viên `active`, chỉ tính nợ dương) và **Đã thu tháng này**.
- Tab **Công nợ**: sắp theo số nợ giảm dần, ẩn học viên đã đủ nợ / không còn học; mỗi dòng có nút **Thu tiền** và nút **Nhắc nợ** (để khóa, có `title` ghi rõ sẽ làm ở Bước 9).
- Tab **Lịch sử thu**: sắp mới nhất trước; cùng ngày thì khoản thêm sau đứng trước; ngày hiển thị `dd/mm/yyyy`; mỗi dòng có nút xóa với `ConfirmDialog` (kèm thông báo nợ sẽ tăng lại).
- Sửa lỗi: bỏ import `todayStr` không dùng, chặn lỗi khi `p.date` thiếu, và cho `PaymentForm` **mount lại mỗi lần mở** (`key` theo học viên + trạng thái mở) để không giữ lại học viên cũ khi bấm "Thu tiền" ở dòng khác.

### 2. `laixe/src/components/PaymentForm.jsx`

- Form dùng chung, đã có chip **Trả hết nợ** và các mệnh giá nhanh.
- Sửa cảnh báo đóng dư: hiện cả khi học viên vốn đã đóng dư (`debt < 0`), thay vì chỉ khi `debt > 0`.
- Thêm kiểm tra ngày thu không được để trống.

### 3. `laixe/src/pages/StudentDetail.jsx`

- Nút **Thu tiền** giờ đã mở form thật (trước đây chỉ có state, không render form).
- Thêm khối **Lịch sử đóng tiền** riêng của học viên (5 khoản gần nhất, có link "Xem tất cả" tới `/payments`).
- Nhãn công nợ rõ hơn: `Còn nợ` / `Đóng dư` / `Đã đủ`.

## Kiểm chứng

| Hạng mục | Kết quả |
|---|---|
| `npm run build` | ✅ Đạt (47 modules, sinh `dist/` + service worker PWA) |
| `npm run lint` | 14 lỗi → **10 lỗi**; các lỗi còn lại nằm ngoài Bước 7 (`reminder.js`, `LessonForm`, `LessonLog`, `Schedule`, `DataContext`) |
| Smoke test trình duyệt (Chromium headless, ví dụ 3 học viên) | ✅ **12/12 check đạt** |

Các check smoke đã xác nhận: tổng nợ 10 triệu (loại học viên đã xong), đã thu tháng này 5 triệu, thứ tự công nợ đúng, chip "Trả hết nợ" điền đúng 7 triệu, thu 4 triệu → nợ còn 6 triệu và đã thu tháng này 9 triệu, lịch sử có 3 khoản, trang chi tiết học viên hiện lịch sử và nợ mới, xóa khoản 4 triệu → nợ trở lại 10 triệu và lịch sử về 2 khoản.

## Ghi chú

- Code nằm tại `/workspace/daylaixe`, chưa được commit hay push lên GitHub.
- Chưa đụng tới Bước 8 ("Hôm nay") và Bước 9 ("Nhắn nhắc") theo đúng nguyên tắc một bước một lần của `SPEC.md`.
- Có thể chạy `cd /workspace/daylaixe/laixe && npm run dev` để xem trực tiếp.
