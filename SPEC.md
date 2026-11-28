# SPEC: Sổ tay giáo viên dạy lái xe (Web app / PWA)

> File này dành cho Cline. Hãy đọc toàn bộ phần 0, 1, 2 trước, sau đó làm từng BƯỚC theo thứ tự.

---

## 0. QUY TẮC LÀM VIỆC CHO CLINE (BẮT BUỘC)

1. Chỉ làm MỘT bước mỗi lần. Làm xong bước nào thì chạy kiểm tra, báo kết quả, rồi DỪNG chờ tôi nói "tiếp tục".
2. Không tự thêm tính năng ngoài spec. Không tự đổi công nghệ.
3. Không cài thêm thư viện ngoài danh sách ở mục 1. Nếu thật sự cần, hỏi tôi trước.
4. Viết code đơn giản, dễ đọc, chú thích ngắn bằng tiếng Việt ở chỗ khó.
5. Mọi chữ hiển thị trên giao diện phải là TIẾNG VIỆT.
6. Sau mỗi bước, chạy `npm run build` để chắc chắn không lỗi. Nếu lỗi, tự sửa rồi mới báo.
7. Mỗi file nên dưới khoảng 250 dòng. Nếu dài hơn, tách thành component nhỏ.
8. Không xóa dữ liệu localStorage của người dùng khi sửa code. Nếu đổi cấu trúc dữ liệu, phải có hàm migrate.

---

## 1. CÔNG NGHỆ

- Vite + React (JavaScript, KHÔNG dùng TypeScript, để đơn giản)
- Tailwind CSS (bản mới nhất tương thích với Vite)
- react-router-dom (điều hướng)
- vite-plugin-pwa (cài lên màn hình điện thoại)
- Lưu dữ liệu: localStorage (chưa dùng server)
- Không dùng thư viện ngày giờ, không dùng thư viện xuất Excel. Dùng `Date` gốc và xuất file CSV tự viết.

Cấu trúc thư mục mục tiêu:

```
src/
  main.jsx
  App.jsx
  index.css
  lib/
    storage.js        // đọc/ghi localStorage, migrate
    id.js             // tạo id
    date.js           // hàm ngày giờ
    money.js          // định dạng tiền VND
    constants.js      // hạng bằng, loại buổi học, danh sách lỗi...
    csv.js            // xuất CSV
    reminder.js       // soạn tin nhắn, mở Zalo/SMS
  store/
    DataContext.jsx   // React Context giữ students, lessons, payments, settings
  components/
    Layout.jsx
    BottomNav.jsx
    Modal.jsx
    ConfirmDialog.jsx
    EmptyState.jsx
    StarRating.jsx
    Field.jsx         // input có nhãn
  pages/
    Home.jsx
    Students.jsx
    StudentDetail.jsx
    StudentForm.jsx
    Schedule.jsx
    LessonForm.jsx
    LessonLog.jsx
    Payments.jsx
    Settings.jsx
```

---

## 2. MÔ HÌNH DỮ LIỆU

Tất cả lưu trong localStorage dưới một key duy nhất: `laixe_data_v1`, là một object JSON:

```js
{
  version: 1,
  settings: { ... },
  students: [ ... ],
  lessons:  [ ... ],
  payments: [ ... ]
}
```

### 2.1 settings
```js
{
  teacherName: "",            // tên giáo viên
  defaultLocation: "",        // địa điểm tập mặc định
  defaultDurationMin: 60,     // thời lượng buổi học mặc định (phút)
  reminderTemplate: "Chào {ten}, mai {gio} ngày {ngay} có buổi tập lái tại {diadiem}. Thầy/cô {giaovien} nhắc em nhé."
}
```

### 2.2 student (học viên)
```js
{
  id: "string",
  fullName: "string",         // bắt buộc
  phone: "string",            // bắt buộc, chỉ giữ chữ số
  licenseClass: "B2",         // xem constants
  startDate: "YYYY-MM-DD",
  totalFee: 0,                // tổng học phí thỏa thuận (VND)
  status: "active",           // "active" | "completed" | "dropped"
  note: "",
  createdAt: "ISO string"
}
```

### 2.3 lesson (buổi học)
```js
{
  id: "string",
  studentId: "string",
  date: "YYYY-MM-DD",
  startTime: "HH:mm",
  durationMin: 60,
  location: "",
  type: "sahinh",             // xem constants
  status: "planned",          // "planned" | "done" | "cancelled" | "noshow"
  // các trường nhật ký, chỉ điền khi status = "done"
  km: 0,
  actualMin: 0,
  mistakes: [],               // mảng id lỗi, xem constants
  rating: 0,                  // 0 = chưa đánh giá, 1 đến 5
  note: ""
}
```

### 2.4 payment (khoản đóng tiền)
```js
{
  id: "string",
  studentId: "string",
  date: "YYYY-MM-DD",
  amount: 0,                  // VND, số nguyên dương
  method: "cash",             // "cash" | "transfer"
  note: ""
}
```

### 2.5 Công thức tính (đặt trong DataContext hoặc lib, dùng lại nhiều nơi)
- `totalPaid(studentId)` = tổng `amount` của payments của học viên đó.
- `debt(studentId)` = `totalFee` trừ `totalPaid`. Nếu âm thì hiển thị là "Đóng dư".
- `doneLessons(studentId)` = các lesson có `status === "done"`.
- `totalKm(studentId)` = tổng `km` các buổi done.
- `totalHours(studentId)` = tổng `actualMin` các buổi done chia 60, làm tròn 1 chữ số thập phân.
- Hai buổi học TRÙNG GIỜ khi cùng `date` và khoảng [startTime, startTime + durationMin) giao nhau, bỏ qua các buổi có status `cancelled`.

### 2.6 constants.js
```js
LICENSE_CLASSES = [
  { id: "B1_AT", label: "B1 số tự động" },
  { id: "B1", label: "B1 số sàn" },
  { id: "B2", label: "B2" },
  { id: "C", label: "C" },
  { id: "D", label: "D" },
  { id: "E", label: "E" },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
]

LESSON_TYPES = [
  { id: "sahinh", label: "Sa hình" },
  { id: "duongtruong", label: "Đường trường" },
  { id: "cabin", label: "Cabin" },
  { id: "dat", label: "DAT" },
  { id: "khac", label: "Khác" },
]

MISTAKES = [
  { id: "chet_may", label: "Chết máy" },
  { id: "vao_cua", label: "Vào cua sai" },
  { id: "lui_chuong", label: "Lùi chuồng" },
  { id: "ghep_doc", label: "Ghép xe dọc" },
  { id: "ghep_ngang", label: "Ghép xe ngang" },
  { id: "doc_khoi_hanh", label: "Dừng/khởi hành ngang dốc" },
  { id: "guong", label: "Không quan sát gương" },
  { id: "danh_lai", label: "Đánh lái chậm/sai" },
  { id: "phanh_gap", label: "Phanh gấp" },
  { id: "toc_do", label: "Sai tốc độ" },
  { id: "xi_nhan", label: "Quên xi nhan" },
  { id: "so", label: "Sang số sai" },
]

LESSON_STATUS = [
  { id: "planned", label: "Chưa học" },
  { id: "done", label: "Đã học" },
  { id: "cancelled", label: "Hủy" },
  { id: "noshow", label: "Học viên vắng" },
]
```

---

## 3. THIẾT KẾ GIAO DIỆN (áp dụng cho mọi bước)

- Ưu tiên điện thoại (màn hình 360 đến 420px). Giáo viên dùng trên xe, có thể đeo găng, nên:
  - Chữ nội dung tối thiểu 16px, tiêu đề 20px trở lên.
  - Nút bấm cao tối thiểu 48px, bo góc, dễ chạm.
  - Khoảng cách giữa các nút tối thiểu 8px.
- Thanh điều hướng dưới cùng (bottom nav) cố định, 5 tab: **Hôm nay**, **Học viên**, **Lịch**, **Học phí**, **Cài đặt**.
- Màu: nền sáng, màu chính xanh dương đậm, màu cảnh báo (nợ) đỏ, màu thành công xanh lá. Tương phản cao, dễ đọc ngoài nắng.
- Mọi danh sách rỗng phải có thông báo hướng dẫn (EmptyState), ví dụ "Chưa có học viên. Bấm nút + để thêm."
- Xóa dữ liệu luôn có hộp xác nhận.
- Số tiền hiển thị dạng `1.500.000 đ`.
- Ngày hiển thị dạng `28/11/2026`, giờ dạng `07:30`.
- Máy tính để bàn: nội dung giới hạn chiều rộng tối đa 600px, căn giữa.

---

## BƯỚC 1: KHỞI TẠO DỰ ÁN

**Mục tiêu:** có khung dự án chạy được, trang trắng có tiêu đề.

**Việc cần làm:**
1. Tạo dự án: `npm create vite@latest laixe -- --template react`, vào thư mục, `npm install`.
2. Cài Tailwind CSS theo hướng dẫn chính thức cho Vite.
3. Cài: `react-router-dom`, `vite-plugin-pwa`.
4. Xóa file mẫu không dùng (App.css, logo, counter...).
5. Tạo đầy đủ thư mục và file rỗng theo cấu trúc ở mục 1 (file rỗng chỉ cần export component đơn giản hiển thị tên trang).
6. Trong `index.html`: đặt `lang="vi"`, title "Sổ tay lái xe", thêm thẻ `viewport` phù hợp điện thoại.
7. `App.jsx` dùng `BrowserRouter` (hoặc `HashRouter` để dễ deploy tĩnh) với các route:
   - `/` Home
   - `/students` Students
   - `/students/new` StudentForm
   - `/students/:id` StudentDetail
   - `/students/:id/edit` StudentForm
   - `/schedule` Schedule
   - `/lessons/new` LessonForm
   - `/lessons/:id/edit` LessonForm
   - `/lessons/:id/log` LessonLog
   - `/payments` Payments
   - `/settings` Settings

**Kiểm tra xong bước:**
- `npm run dev` chạy được, mở các đường dẫn thấy tên từng trang.
- `npm run build` không lỗi.

---

## BƯỚC 2: LỚP DỮ LIỆU (storage, context, tiện ích)

**Mục tiêu:** có nơi lưu và đọc dữ liệu thống nhất, các hàm tiện ích dùng lại.

**Việc cần làm:**
1. `lib/id.js`: hàm `newId()` trả về chuỗi ngẫu nhiên duy nhất (dùng `crypto.randomUUID()` nếu có, nếu không thì fallback bằng `Date.now()` + random).
2. `lib/date.js`:
   - `todayStr()` trả `YYYY-MM-DD` theo giờ địa phương (KHÔNG dùng `toISOString` vì lệch múi giờ).
   - `addDays(dateStr, n)`.
   - `formatDateVN(dateStr)` → `dd/mm/yyyy`.
   - `formatWeekdayVN(dateStr)` → "Thứ Hai", ..., "Chủ nhật".
   - `timeToMinutes("07:30")` → 450, và `minutesToTime(450)` → "07:30".
   - `isOverlap(a, b)` kiểm tra hai buổi học trùng giờ theo mục 2.5.
3. `lib/money.js`: `formatVND(n)` → `1.500.000 đ`; `parseMoney(str)` bỏ ký tự không phải số.
4. `lib/constants.js`: đúng như mục 2.6.
5. `lib/storage.js`:
   - `loadData()`: đọc `laixe_data_v1`, nếu chưa có hoặc hỏng thì trả dữ liệu mặc định (settings mặc định, mảng rỗng). Bọc `try/catch`.
   - `saveData(data)`: ghi JSON, bọc `try/catch`.
   - `migrate(data)`: hiện tại chỉ đảm bảo đủ các trường mặc định, có `version`.
6. `store/DataContext.jsx`:
   - Giữ state `data`, tự động `saveData` mỗi khi thay đổi.
   - Cung cấp hook `useData()` trả về `students, lessons, payments, settings` và các hàm:
     `addStudent, updateStudent, deleteStudent, addLesson, updateLesson, deleteLesson, addPayment, deletePayment, updateSettings, replaceAll(data)`.
   - `deleteStudent` phải xóa luôn lessons và payments của học viên đó.
   - Thêm các hàm tính: `getStudent(id)`, `totalPaid(id)`, `debt(id)`, `studentStats(id)` (trả về số buổi done, tổng km, tổng giờ).
   - `findConflict(date, startTime, durationMin, excludeLessonId)` trả về lesson bị trùng hoặc `null`.
7. Bọc `<DataProvider>` quanh `<App />` trong `main.jsx`.

**Kiểm tra xong bước:**
- Viết nhanh vài dòng thử trong một trang tạm (hoặc console): thêm một học viên, F5, dữ liệu vẫn còn.
- Xóa thử học viên, kiểm tra lessons/payments liên quan cũng mất.
- `npm run build` không lỗi. Sau khi kiểm tra, xóa code thử.

---

## BƯỚC 3: KHUNG GIAO DIỆN VÀ ĐIỀU HƯỚNG

**Mục tiêu:** có layout chung, thanh điều hướng dưới, các component dùng chung.

**Việc cần làm:**
1. `Layout.jsx`: chứa vùng nội dung cuộn (có padding dưới đủ để không bị che bởi bottom nav) và `BottomNav`. Bọc nội dung trong container `max-w-xl mx-auto`.
2. `BottomNav.jsx`: 5 tab theo mục 3, có icon (dùng emoji hoặc SVG inline, KHÔNG cài thư viện icon), tab đang chọn được tô màu. Ẩn bottom nav ở các trang form (StudentForm, LessonForm, LessonLog) để có thêm chỗ cho nút Lưu.
3. `Modal.jsx`: hộp thoại nền mờ, có nút đóng, nội dung truyền vào qua `children`.
4. `ConfirmDialog.jsx`: hỏi xác nhận với 2 nút "Hủy" và "Xóa" (màu đỏ). Props: `open, title, message, onConfirm, onCancel`.
5. `EmptyState.jsx`: icon lớn, dòng tiêu đề, dòng hướng dẫn.
6. `Field.jsx`: wrapper cho input gồm nhãn, input/select/textarea, thông báo lỗi nếu có. Input cao 48px.
7. `StarRating.jsx`: chọn từ 1 đến 5 sao, props `value, onChange, readOnly`.
8. Tạo class tiện ích trong `index.css` cho nút chính, nút phụ, nút nguy hiểm, thẻ card để dùng lại.

**Kiểm tra xong bước:**
- Bấm qua lại 5 tab hoạt động, tab đang chọn sáng lên.
- Xem trên chế độ giả lập điện thoại của trình duyệt (F12), không bị tràn ngang.

---

## BƯỚC 4: QUẢN LÝ HỌC VIÊN

**Mục tiêu:** thêm, xem, sửa, xóa, tìm kiếm học viên.

**Trang `Students.jsx` (danh sách):**
- Ô tìm kiếm trên cùng, lọc theo tên hoặc số điện thoại (không phân biệt hoa thường, bỏ dấu càng tốt: viết hàm `removeAccents` trong `lib/`).
- Bộ lọc nhanh dạng chip: "Đang học" (mặc định), "Đã xong", "Nghỉ", "Tất cả".
- Mỗi học viên là một thẻ hiển thị: tên, hạng bằng, SĐT, số buổi đã học, và nhãn đỏ "Nợ 1.500.000 đ" nếu còn nợ.
- Bấm thẻ → vào `/students/:id`.
- Nút tròn "+" cố định góc dưới phải → `/students/new`.
- Danh sách rỗng → EmptyState.

**Trang `StudentForm.jsx` (thêm/sửa):**
- Các trường: Họ tên (bắt buộc), SĐT (bắt buộc, 9 đến 11 chữ số), Hạng bằng (select), Ngày bắt đầu (mặc định hôm nay), Tổng học phí (nhập số, hiển thị định dạng tiền), Trạng thái (chỉ hiện khi sửa), Ghi chú.
- Kiểm tra dữ liệu khi bấm Lưu, hiện lỗi dưới từng ô.
- Cảnh báo (không chặn) nếu SĐT đã tồn tại ở học viên khác.
- Nút "Lưu" cố định dưới cùng, nút "Hủy" quay lại.

**Trang `StudentDetail.jsx` (chi tiết):**
- Đầu trang: tên, hạng bằng, SĐT (bấm vào để gọi: `tel:`), trạng thái.
- Khối thống kê: số buổi đã học, tổng km, tổng giờ, điểm sao trung bình.
- Khối học phí: tổng, đã đóng, còn nợ (đỏ nếu nợ), nút "Thu tiền" (mở form thu tiền ở Bước 7, tạm thời có thể để nút chưa hoạt động).
- Khối "Lỗi hay gặp": đếm số lần mỗi lỗi qua các buổi done, hiển thị 5 lỗi nhiều nhất dạng chip kèm số lần. (Bước 4 chưa có lesson nên hiện rỗng, sẽ hoạt động sau Bước 6.)
- Danh sách các buổi học gần đây (mới nhất trước).
- Nút "Sửa" và nút "Xóa" (có ConfirmDialog, nói rõ sẽ xóa cả buổi học và học phí liên quan).

**Kiểm tra xong bước:**
- Thêm 3 học viên mẫu, tìm kiếm, sửa, xóa đều đúng. F5 dữ liệu còn.
- Nhập SĐT sai không lưu được và có thông báo lỗi.

---

## BƯỚC 5: LỊCH DẠY

**Mục tiêu:** xếp lịch buổi học, xem lịch theo ngày, không trùng giờ.

**Trang `Schedule.jsx`:**
- Thanh chọn ngày trên cùng: nút ‹ (hôm trước), ngày đang xem kèm thứ, nút › (hôm sau), nút "Hôm nay". Có thể chạm vào ngày để chọn bằng `<input type="date">`.
- Dưới thanh ngày: dải 7 ngày của tuần hiện tại, mỗi ngày hiển thị số lượng buổi học bằng một chấm hoặc số nhỏ, bấm để chuyển ngày.
- Danh sách buổi học của ngày đang chọn, sắp xếp theo giờ tăng dần. Mỗi thẻ: giờ bắt đầu đến giờ kết thúc, tên học viên, loại buổi, địa điểm, nhãn trạng thái có màu (Chưa học: xám xanh, Đã học: xanh lá, Hủy: xám, Vắng: cam).
- Mỗi thẻ có các nút nhanh: "Bắt đầu/Ghi nhật ký" (→ `/lessons/:id/log`), "Nhắn nhắc" (Bước 9), "Sửa".
- Nút "+" → `/lessons/new?date=YYYY-MM-DD` (truyền ngày đang xem).
- Ngày không có buổi → EmptyState "Hôm nay chưa có lịch".

**Trang `LessonForm.jsx` (thêm/sửa):**
- Trường: Học viên (select, chỉ liệt kê học viên "Đang học", sắp xếp theo tên; bắt buộc), Ngày, Giờ bắt đầu, Thời lượng (phút; mặc định từ settings; có chip chọn nhanh 45/60/90/120), Loại buổi, Địa điểm (mặc định từ settings), Ghi chú.
- Khi chọn Ngày/Giờ/Thời lượng, gọi `findConflict`. Nếu trùng, hiển thị cảnh báo màu đỏ ngay trên form: "Trùng với buổi của {tên} lúc {giờ}". Cho phép lưu tiếp nhưng phải bấm xác nhận thêm một lần.
- Nếu chưa có học viên nào → hiện thông báo hướng dẫn thêm học viên trước, có nút đi tới `/students/new`.
- Khi sửa: có nút "Hủy buổi" (đổi status thành `cancelled`) và nút "Xóa" (có ConfirmDialog).
- Tính năng "Lặp lại": ô tùy chọn "Tạo thêm N buổi mỗi tuần vào cùng giờ" (N từ 0 đến 12, mặc định 0). Khi lưu tạo N buổi tiếp theo, mỗi buổi cách 7 ngày. Buổi nào trùng giờ thì bỏ qua và báo lại số buổi đã bỏ qua.

**Kiểm tra xong bước:**
- Tạo 2 buổi trùng giờ → thấy cảnh báo.
- Tạo buổi lặp 4 tuần → thấy đủ 5 buổi (1 + 4) ở 5 ngày khác nhau.
- Chuyển qua lại các ngày, dải 7 ngày hiển thị đúng số buổi.

---

## BƯỚC 6: NHẬT KÝ BUỔI HỌC

**Mục tiêu:** sau mỗi buổi, ghi nhanh kết quả trong vài chạm.

**Trang `LessonLog.jsx` (`/lessons/:id/log`):**
- Đầu trang hiển thị: tên học viên, ngày giờ, loại buổi (chỉ đọc).
- Chọn kết quả buổi học bằng 3 nút lớn: "Đã học", "Học viên vắng", "Hủy buổi".
- Nếu chọn "Đã học", hiện thêm:
  - Số km (nhập số, mặc định 0, có nút +5 / +10 nhanh).
  - Thời gian thực tế (phút), mặc định bằng `durationMin` của buổi.
  - Chọn lỗi: lưới chip bấm bật/tắt từ danh sách `MISTAKES`, có thể chọn nhiều.
  - Đánh giá: StarRating 1 đến 5.
  - Ghi chú (textarea).
- Nút "Lưu" lớn ở dưới. Lưu xong quay về `/schedule` đúng ngày của buổi học.
- Nếu buổi đã có nhật ký (status `done`), mở lại trang này sẽ điền sẵn dữ liệu cũ để sửa.

**Cập nhật `StudentDetail.jsx`:**
- Khối "Lỗi hay gặp" và điểm sao trung bình hoạt động thật từ dữ liệu.
- Danh sách buổi học: mỗi dòng hiển thị ngày, loại buổi, số km, sao, các lỗi (hiển thị tối đa 3 lỗi, còn lại ghi "+N"). Bấm dòng để mở lại `LessonLog`.

**Kiểm tra xong bước:**
- Ghi nhật ký cho 3 buổi của một học viên với lỗi khác nhau, vào chi tiết học viên thấy thống kê km, giờ, lỗi hay gặp đúng.
- Sửa lại nhật ký, số liệu cập nhật theo.

---

## BƯỚC 7: HỌC PHÍ VÀ CÔNG NỢ

**Mục tiêu:** biết ai còn nợ bao nhiêu, ghi các lần thu tiền.

**Trang `Payments.jsx`:**
- Đầu trang: 2 ô số liệu lớn: "Tổng còn nợ" (tổng debt dương của mọi học viên đang học) và "Đã thu tháng này" (tổng amount của payments trong tháng hiện tại).
- Hai tab nội dung:
  1. **Công nợ**: danh sách học viên còn nợ (debt > 0), sắp xếp nợ nhiều nhất lên đầu. Mỗi dòng: tên, đã đóng / tổng phí, số nợ (đỏ), nút "Thu tiền", nút "Nhắc nợ" (Bước 9).
  2. **Lịch sử thu**: danh sách payments mới nhất trước, mỗi dòng: ngày, tên học viên, số tiền, hình thức (Tiền mặt / Chuyển khoản), ghi chú. Mỗi dòng có nút xóa (có ConfirmDialog).
- Học viên không còn nợ thì không xuất hiện ở tab Công nợ. Nếu rỗng → EmptyState "Không ai còn nợ".

**Form thu tiền (dùng `Modal`, tái sử dụng ở `Payments` và `StudentDetail`):**
- Trường: Học viên (khóa sẵn nếu mở từ trang học viên), Số tiền (bắt buộc, lớn hơn 0; có chip gợi ý nhanh: "Trả hết nợ" điền sẵn đúng số nợ, và các mệnh giá 200.000 / 500.000 / 1.000.000), Ngày (mặc định hôm nay), Hình thức, Ghi chú.
- Nếu số tiền lớn hơn số nợ, hiện cảnh báo vàng "Số tiền lớn hơn số nợ, sẽ thành đóng dư" nhưng vẫn cho lưu.
- Lưu xong, cập nhật ngay công nợ ở mọi nơi.

**Cập nhật `StudentDetail.jsx`:** nút "Thu tiền" mở form thu tiền này, và có danh sách lịch sử đóng tiền riêng của học viên đó.

**Kiểm tra xong bước:**
- Học viên có tổng phí 10.000.000, thu 3.000.000 → còn nợ 7.000.000 đúng ở cả trang Học phí và trang chi tiết.
- Thu "Trả hết nợ" → học viên biến mất khỏi tab Công nợ.
- Xóa một khoản thu → nợ tăng lại đúng.

---

## BƯỚC 8: TRANG CHỦ "HÔM NAY"

**Mục tiêu:** mở app lên là thấy ngay việc cần làm.

**Trang `Home.jsx`:**
- Lời chào theo giờ ("Chào buổi sáng, {teacherName}" nếu đã đặt tên, ngược lại "Chào bạn") và ngày hôm nay kèm thứ.
- Khối "Lịch hôm nay": các buổi học hôm nay theo giờ tăng dần, dùng lại cùng component thẻ buổi học của `Schedule`. Buổi sắp tới gần nhất được làm nổi bật (viền xanh). Nếu hôm nay trống → EmptyState + nút "Thêm buổi học".
- Khối "Ngày mai": số buổi học ngày mai và nút "Nhắn nhắc tất cả" (đi vào màn hình nhắc hàng loạt ở Bước 9).
- Khối "Cần chú ý":
  - Các buổi trong quá khứ vẫn ở trạng thái "Chưa học" (chưa ghi nhật ký) → hiện số lượng và bấm vào để mở từng buổi cần ghi.
  - Tổng số tiền đang bị nợ và số học viên còn nợ, bấm vào đi tới `/payments`.
- Các nút lối tắt lớn: "+ Học viên", "+ Buổi học", "+ Thu tiền".

**Kiểm tra xong bước:**
- Tạo dữ liệu mẫu cho hôm nay, ngày mai, một buổi hôm qua chưa ghi nhật ký → thấy đúng ở 3 khối.

---

## BƯỚC 9: NHẮN TIN NHẮC LỊCH VÀ NHẮC NỢ

**Mục tiêu:** soạn sẵn tin nhắn, bấm một cái là mở Zalo hoặc SMS.

**Lưu ý kỹ thuật quan trọng:** Link Zalo (`https://zalo.me/{số}`) chỉ mở cuộc trò chuyện, KHÔNG tự điền sẵn nội dung. Vì vậy quy trình đúng là: **sao chép nội dung vào clipboard trước, sau đó mở Zalo**, người dùng chỉ cần dán. SMS thì có thể điền sẵn nội dung bằng `sms:{số}?body={nội dung đã encodeURIComponent}`.

**`lib/reminder.js`:**
1. `buildLessonReminder(lesson, student, settings)`: thay các biến trong `settings.reminderTemplate`:
   `{ten}` tên học viên, `{gio}` giờ bắt đầu, `{ngay}` ngày dạng dd/mm/yyyy, `{diadiem}` địa điểm buổi học (nếu trống thì lấy địa điểm mặc định), `{giaovien}` tên giáo viên.
2. `buildDebtReminder(student, debt, settings)`: tin nhắn nhắc học phí lịch sự, ví dụ: "Chào {ten}, em còn thiếu {số tiền} học phí khóa lái xe. Em sắp xếp gửi thầy/cô giúp nhé, cảm ơn em." (số tiền định dạng VND).
3. `normalizePhone(phone)`: bỏ ký tự không phải số; nếu bắt đầu bằng `84` thì đổi thành `0` + phần còn lại; dùng cho link.
4. `openZalo(phone, message)`: `navigator.clipboard.writeText(message)` (bọc `try/catch`, nếu lỗi thì dùng fallback `textarea` + `document.execCommand('copy')`), hiện thông báo nhỏ "Đã sao chép tin nhắn, dán vào Zalo", rồi `window.open('https://zalo.me/' + normalizePhone(phone), '_blank')`.
5. `openSms(phone, message)`: `window.location.href = 'sms:' + normalizePhone(phone) + '?body=' + encodeURIComponent(message)`.

**Component `ReminderModal.jsx`:**
- Hiển thị nội dung tin nhắn trong một `textarea` cho phép chỉnh sửa trước khi gửi.
- 3 nút: "Zalo" (sao chép + mở Zalo), "SMS", "Chỉ sao chép".
- Dùng cho: nút "Nhắn nhắc" trên thẻ buổi học, nút "Nhắc nợ" ở trang Học phí.

**Màn hình "Nhắn nhắc ngày mai" (modal hoặc trang `/remind-tomorrow`):**
- Liệt kê các buổi học ngày mai (status `planned`), mỗi buổi một dòng: tên học viên, giờ, nút "Zalo" và nút "SMS". Sau khi bấm gửi một dòng, đánh dấu dòng đó "Đã nhắn" ngay trong phiên (state tạm, không cần lưu lâu dài).

**Trang `Settings.jsx` (phần mẫu tin nhắn):**
- Ô chỉnh `reminderTemplate`, bên dưới ghi chú các biến có thể dùng, và nút "Khôi phục mẫu mặc định".

**Kiểm tra xong bước:**
- Trên điện thoại (hoặc giả lập), bấm "Zalo" → nội dung vào clipboard và trang Zalo mở ra.
- Bấm "SMS" → mở ứng dụng nhắn tin với nội dung điền sẵn, đúng số điện thoại.
- Đổi mẫu tin nhắn trong Cài đặt, tin nhắn mới dùng mẫu mới.

---

## BƯỚC 10: CÀI ĐẶT, SAO LƯU VÀ XUẤT DỮ LIỆU

**Mục tiêu:** người dùng không sợ mất dữ liệu.

**Trang `Settings.jsx` hoàn chỉnh gồm các khối:**
1. **Thông tin giáo viên:** tên, địa điểm tập mặc định, thời lượng mặc định (phút). Tự lưu khi thay đổi hoặc có nút Lưu rõ ràng.
2. **Mẫu tin nhắn nhắc:** như Bước 9.
3. **Sao lưu dữ liệu:**
   - Nút "Tải bản sao lưu": tải về file `laixe-backup-YYYY-MM-DD.json` chứa toàn bộ dữ liệu.
   - Nút "Khôi phục từ file": chọn file `.json`, kiểm tra cấu trúc hợp lệ (có `students`, `lessons`, `payments` là mảng), hỏi xác nhận "Dữ liệu hiện tại sẽ bị thay thế", rồi gọi `replaceAll`. Nếu file sai định dạng → báo lỗi rõ ràng, không thay đổi gì.
   - Dòng nhắc nhở: "Dữ liệu chỉ lưu trên điện thoại này. Hãy tải bản sao lưu thường xuyên." Hiển thị "Lần sao lưu gần nhất: ..." (lưu mốc thời gian vào settings khi tải).
4. **Xuất Excel (CSV):** 3 nút xuất "Học viên", "Buổi học", "Học phí".
   - Dùng `lib/csv.js`: thêm BOM UTF-8 (`\uFEFF`) ở đầu để Excel đọc đúng tiếng Việt, đặt giá trị trong dấu nháy kép và escape dấu nháy.
   - Cột CSV học viên: Họ tên, SĐT, Hạng bằng, Ngày bắt đầu, Tổng học phí, Đã đóng, Còn nợ, Số buổi đã học, Tổng km, Trạng thái.
   - Cột CSV buổi học: Ngày, Giờ, Học viên, Loại buổi, Trạng thái, Km, Số phút, Lỗi (nối bằng dấu phẩy), Sao, Ghi chú.
   - Cột CSV học phí: Ngày, Học viên, Số tiền, Hình thức, Ghi chú.
5. **Xóa toàn bộ dữ liệu:** nút đỏ, hai lần xác nhận (phải gõ chữ "XOA" để xác nhận).
6. Ở cuối trang: số phiên bản app và dòng "Dữ liệu của bạn không được gửi đi đâu cả."

**Kiểm tra xong bước:**
- Tải backup, xóa toàn bộ, khôi phục từ file → mọi thứ trở lại đúng.
- Mở file CSV bằng Excel, tiếng Việt hiển thị đúng dấu.
- Khôi phục từ một file JSON bậy → có báo lỗi, dữ liệu cũ vẫn nguyên.

---

## BƯỚC 11: PWA (CÀI LÊN MÀN HÌNH ĐIỆN THOẠI)

**Mục tiêu:** mở như app thật, dùng được cả khi mất mạng.

**Việc cần làm:**
1. Cấu hình `vite-plugin-pwa` trong `vite.config.js` với `registerType: 'autoUpdate'`.
2. Manifest: `name: "Sổ tay lái xe"`, `short_name: "Sổ tay lái"`, `display: "standalone"`, `start_url: "/"`, `background_color` và `theme_color` theo màu chính, `lang: "vi"`.
3. Tạo icon 192x192 và 512x512 (PNG, đặt trong `public/`). Nếu chưa có hình, tạo icon đơn giản bằng SVG rồi chuyển, hoặc dùng hình nền màu chính với chữ "L".
4. Cấu hình precache để toàn bộ app chạy được offline.
5. Thêm một banner nhỏ ở Cài đặt hướng dẫn: "Cài app: mở bằng Chrome (Android) → ⋮ → Thêm vào màn hình chính. Trên iPhone: Safari → Chia sẻ → Thêm vào màn hình chính."
6. Nếu dùng `HashRouter` thì `start_url` đặt là `"./"` cho phù hợp.

**Kiểm tra xong bước:**
- `npm run build` rồi `npm run preview`, mở DevTools → Application → Manifest không báo lỗi, Service Worker đã đăng ký.
- Tắt mạng, tải lại trang, app vẫn mở được và dữ liệu còn.

---

## BƯỚC 12: HOÀN THIỆN, KIỂM THỬ, TRIỂN KHAI

**Mục tiêu:** sẵn sàng đưa cho giáo viên dùng thử.

**Việc cần làm:**
1. Rà lại toàn bộ chữ trên giao diện: đúng tiếng Việt có dấu, nhất quán cách gọi ("học viên", "buổi học", "học phí").
2. Thêm nút "Tạo dữ liệu mẫu" trong Cài đặt (chỉ để thử): tạo 5 học viên, 15 buổi học, vài khoản thu. Có xác nhận trước khi chạy.
3. Rà các trường hợp biên và sửa nếu lỗi:
   - Học viên bị xóa nhưng còn buổi học tham chiếu (không được xảy ra, kiểm tra lại logic).
   - Thời lượng 0 hoặc giờ không hợp lệ.
   - Số tiền âm, số tiền rất lớn.
   - Tên rất dài làm vỡ giao diện (dùng `truncate` hoặc xuống dòng hợp lý).
   - Ngày chuyển tháng, chuyển năm khi lặp lịch hàng tuần.
   - Mở app lần đầu khi localStorage trống.
4. Tối ưu: không render lại thừa quá mức, danh sách dài (100+ học viên) vẫn mượt.
5. Viết `README.md` ngắn: cách chạy (`npm install`, `npm run dev`), cách build, cách triển khai.
6. Triển khai miễn phí lên Vercel hoặc Netlify: đẩy lên GitHub, kết nối repo, build command `npm run build`, thư mục output `dist`. (Nếu Cline không thể tự làm, hướng dẫn tôi từng bước.)

**Kiểm tra xong bước (danh sách nghiệm thu tổng):**
- [ ] Thêm/sửa/xóa học viên hoạt động, tìm kiếm hoạt động.
- [ ] Tạo buổi học, cảnh báo trùng giờ, lặp lịch hàng tuần.
- [ ] Ghi nhật ký buổi học, thống kê lỗi hay gặp đúng.
- [ ] Thu tiền, công nợ đúng ở mọi trang.
- [ ] Trang "Hôm nay" hiển thị đủ 3 khối.
- [ ] Nhắn Zalo (sao chép + mở) và SMS hoạt động trên điện thoại thật.
- [ ] Sao lưu, khôi phục, xuất CSV mở được bằng Excel.
- [ ] Cài lên màn hình chính, chạy offline.
- [ ] `npm run build` không có lỗi hay cảnh báo nghiêm trọng.
- [ ] Giao diện dùng thoải mái trên màn hình 360px.

---

## PHỤ LỤC: Ý TƯỞNG PHÁT TRIỂN SAU (KHÔNG LÀM TRONG PHIÊN BẢN NÀY)

Chỉ để tham khảo, Cline KHÔNG được tự làm các mục này:
- Đăng nhập và lưu dữ liệu trên Supabase để dùng nhiều thiết bị.
- Trung tâm có nhiều giáo viên, quản lý chung.
- Học viên tự xem lịch và học phí của mình qua link riêng.
- Bộ câu hỏi lý thuyết 600 câu để học viên ôn.
- Xuất báo cáo PDF tiến độ từng học viên.
- Thông báo đẩy (push notification) nhắc lịch.
