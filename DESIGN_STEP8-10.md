# THIẾT KẾ CHI TIẾT — BƯỚC 8 → 10 (chỉ để review)

> **Trạng thái: DESIGN ONLY.** Chưa sửa code, chưa chạy implement. Chỉ bắt đầu coding khi bạn nói "tiếp tục".
> Căn cứ: `SPEC.md` mục BƯỚC 8, 9, 10 và mã nguồn hiện tại trong `/workspace/daylaixe/laixe`.

---

## 0. Nền tảng và ràng buộc chung

**Có sẵn để tái dùng:**

| Thành phần | File | Ghi chú |
|---|---|---|
| Dữ liệu & tính toán | `src/store/DataContext.jsx` | `students, lessons, payments, settings`, `debt()`, `totalPaid()`, `studentStats()`, `getStudent()`, `replaceAll()`, `updateSettings()` |
| Ngày tháng | `src/lib/date.js` | `todayStr(), addDays(), formatDateVN(), formatWeekdayVN(), timeToMinutes(), minutesToTime()` |
| Tiền | `src/lib/money.js` | `formatVND()` |
| Hằng số | `src/lib/constants.js` | `LESSON_TYPES, MISTAKES, STATUS_COLORS, LICENSE_CLASSES...` |
| Soạn tin nhắn | `src/lib/reminder.js` | Đã có `buildLessonReminder(), buildDebtReminder(), normalizePhone(), openZalo(), openSms()` nhưng cần sửa chi tiết ở Bước 9 |
| CSV | `src/lib/csv.js` | Đã có `toCSV()` (BOM UTF-8) và `downloadCSV()` |
| Lưu trữ | `src/lib/storage.js` | `loadData(), saveData(), migrate()`; cần export thêm template mặc định ở Bước 10 |
| Modal/Xác nhận | `src/components/Modal.jsx`, `ConfirmDialog.jsx`, `EmptyState.jsx`, `Field.jsx` | Dùng lại, không viết lại |

**Ràng buộc (theo SPEC mục 0–3):**

- Không cài thư viện mới (không icon lib, không date lib, không Excel lib).
- Mọi chữ hiển thị là tiếng Việt có dấu; màn hình ưu tiên 360–420px; chữ ≥ 16px, nút ≥ 48px.
- Mỗi file ideally < 250 dòng → tách component nhỏ.
- Mỗi bước làm xong mới chuyển bước; mỗi bước kết thúc bằng `npm run build` + báo cáo, rồi dừng chờ lệnh.
- Bottom nav 5 tab cố định; ẩn ở các trang form. Trang `/remind-tomorrow` là trang thường → vẫn hiện bottom nav (có nút "← Quay lại" riêng).

**Vấn đề kỹ thuật đã biết cần xử lý trong 3 bước này:**

1. `src/lib/reminder.js` có 2 lỗi ESLint: biến `e`, `e2` trong `catch` không dùng → đổi sang `catch {}` (optional catch binding).
2. `openZalo()` hiện `console.log("Đã sao chép...")` thay vì báo cho người dùng → cần cơ chế toast.
3. `openZalo()` gọi `await copyToClipboard()` **rồi mới** `window.open()` → trình duyệt có thể chặn popup vì không còn trong user gesture. Thiết kế xử lý ở Bước 9.
4. `DataContext.jsx` còn 2 lỗi ESLint (`setReady` trong effect, export hook chung file component) — thuộc dọn dẹp chung, **không** nằm trong thiết kế 8–10; sẽ đề xuất một đợt cleanup riêng sau khi bạn duyệt.

---

# BƯỚC 8 — TRANG CHỦ "HÔM NAY"

## 8.1. Mục tiêu

Mở app là thấy ngay việc cần làm: lịch hôm nay, lịch ngày mai, các việc quá hạn và công nợ, cộng 3 lối tắt lớn.

## 8.2. Danh sách file

| Hành động | File | Trách nhiệm |
|---|---|---|
| Mới | `src/components/LessonCard.jsx` | Tách thẻ buổi học đang nằm nội bộ trong `Schedule.jsx` thành component dùng chung |
| Mới | `src/components/home/HomeHeader.jsx` | Lời chào theo giờ + ngày hôm nay |
| Mới | `src/components/home/QuickActions.jsx` | 3 nút lối tắt lớn |
| Mới | `src/components/home/NeedsAttention.jsx` | Buổi quá hạn + tổng nợ/số học viên nợ |
| Sửa | `src/pages/Home.jsx` | Thay placeholder bằng phần ghép các khối ở trên (~120 dòng) |
| Sửa | `src/pages/Schedule.jsx` | Bỏ `LessonCard` nội bộ, import component mới; truyền `highlightId={null}` |

> Không đổi route ở bước này (route `/remind-tomorrow` sẽ thêm ở Bước 9).

## 8.3. Cây component

```
Home (page)
├── HomeHeader
├── QuickActions
├── "Lịch hôm nay"  → LessonCard[] (highlightId = buổi sắp tới)
├── "Ngày mai"      → số buổi + nút sang /remind-tomorrow
└── NeedsAttention
    ├── danh sách buổi quá hạn → /lessons/:id/log
    └── tổng nợ + số học viên → /payments
```

## 8.4. Giao diện đề xuất (khung 390px)

```
┌──────────────────────────────┐
│ Chào buổi sáng, Thầy A       │  ← 20px, đậm
│ Thứ Bảy, 28/11/2026          │  ← 14px, xám
├──────────────────────────────┤
│ ┌────────┐┌────────┐         │
│ │+ Học   ││+ Buổi  │         │  ← 3 nút lớn, min-h 48px
│ │viên    ││học     │         │
│ └────────┘└────────┘         │
│ ┌──────────────────┐         │
│ │+ Thu tiền        │         │
│ └──────────────────┘         │
├──────────────────────────────┤
│ Lịch hôm nay (3)             │
│ ┌──────────────────────────┐ │
│ │07:00  Nguyễn Văn A   ✓   │ │ ← viền xanh: buổi sắp tới
│ │Sa hình • Sân tập         │ │
│ │[Ghi nhật ký] [Sửa]       │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │09:30  Trần Thị B         │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ Ngày mai: 2 buổi             │
│ [Nhắn nhắc tất cả →]         │
├──────────────────────────────┤
│ Cần chú ý                    │
│ ⚠ 1 buổi quá hạn chưa ghi   │
│   nhật ký  → mở từng buổi    │
│ 💰 2 học viên nợ 15.000.000đ │
│   → /payments                │
└──────────────────────────────┘
```

## 8.5. Logic chi tiết

**`HomeHeader`**

```js
const gio = new Date().getHours()
const chao = gio < 11 ? 'Chào buổi sáng' : gio < 17 ? 'Chào buổi chiều' : 'Chào buổi tối'
const tieuDe = settings.teacherName ? `${chao}, ${settings.teacherName}` : `${chao}, bạn`
const ngay = `${formatWeekdayVN(today)}, ${formatDateVN(today)}`
```

**Lịch hôm nay**

```js
const homNay = todayStr()
const todayLessons = lessons
  .filter(l => l.date === homNay && l.status !== 'cancelled')
  .sort((a, b) => a.startTime.localeCompare(b.startTime))

const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
const sapToi = todayLessons.find(l => timeToMinutes(l.startTime) >= nowMin)
const highlightId = sapToi?.id ?? null   // LessonCard nhận prop này → thêm 'ring-2 ring-primary'
```

- Nếu `todayLessons.length === 0` → `EmptyState` + nút "Thêm buổi học" → `/lessons/new?date=${homNay}`.
- Buổi đã hủy bị loại; buổi `noshow`/`done` vẫn hiện nhưng không được highlight.

**Ngày mai**

```js
const ngayMai = addDays(homNay, 1)
const soBuoiNgayMai = lessons.filter(l => l.date === ngayMai && l.status !== 'cancelled').length
```

- Hiện "Ngày mai: N buổi" + nút "Nhắn nhắc tất cả" → `/remind-tomorrow`.
- Nếu `N = 0` → vẫn hiện dòng "Ngày mai chưa có lịch", nút có thể để inactive hoặc ẩn (quyết định khi implement: **ẩn** để tránh route trống).

**Cần chú ý**

```js
const quaHan = lessons
  .filter(l => l.date < homNay && l.status === 'planned')
  .sort((a, b) => a.date.localeCompare(b.date))   // cũ nhất trước

const debtors = students.filter(s => s.status === 'active' && debt(s.id) > 0)
const tongNo = debtors.reduce((sum, s) => sum + debt(s.id), 0)
```

- Mỗi buổi quá hạn là một dòng bấm được → `/lessons/:id/log`.
- Khối nợ bấm → `/payments`. Nếu `tongNo === 0` → hiện "Không ai nợ tiền" màu xanh.
- Cả 2 khối đều có EmptyState riêng.

**`LessonCard.jsx` (tách từ Schedule)**

Props: `lesson, student, highlightId = null, onRemind = undefined`.

- Giữ nguyên phần hiển thị hiện tại (giờ bắt đầu/kết thúc, tên HV, loại buổi, địa điểm, badge trạng thái).
- Thêm `className` nếu `highlightId === lesson.id`: `ring-2 ring-primary` + chữ "Sắp tới" nhỏ.
- Thêm nút thứ 3 **"Nhắn nhắc"** (chỉ hiện khi `onRemind` được truyền hoặc khi component tự xử lý ở Bước 9) — xem thiết kế Bước 9.
- `Schedule.jsx` truyền `highlightId={null}` để giữ nguyên hành vi cũ.

## 8.6. Trường hợp biên

- Chưa có học viên/lịch/tiền nào → 3 khối đều rỗng, không lỗi, vẫn hiện 3 nút lối tắt.
- Giờ hệ thống 23:59 → không có buổi "sắp tới", không highlight ai.
- Buổi quá hạn nhưng đã `done` → không tính vào "cần chú ý".
- Học viên `completed`/`dropped` còn nợ → không tính vào tổng nợ (theo logic Bước 7).
- Tên học viên rất dài → `truncate`.

## 8.7. Nghiệm thu (theo SPEC)

- [ ] Có lịch hôm nay + ngày mai + 1 buổi hôm qua chưa ghi nhật ký → đủ 3 khối hiển thị đúng.
- [ ] Buổi gần nhất được viền xanh.
- [ ] Bấm buổi quá hạn mở đúng `LessonLog`; bấm tổng nợ tới `/payments`.
- [ ] `npm run build` không lỗi.

---

# BƯỚC 9 — NHẮN TIN NHẮC LỊCH VÀ NHẮC NỢ

## 9.1. Mục tiêu

Soạn sẵn tin nhắn, một chạm mở Zalo (copy trước, dán sau) hoặc SMS (điền sẵn nội dung), áp dụng được cho từng buổi học và cho từng khoản nợ.

## 9.2. Nguyên lý kỹ thuật quan trọng

> Link `https://zalo.me/{số}` **chỉ mở khung chat, KHÔNG tự điền nội dung**. Quy trình: sao chép nội dung vào clipboard trước → mở Zalo → người dùng dán.
> SMS thì dùng `sms:{số}?body={encodeURIComponent(nội dung)}`.

**Sửa lỗi popup blocker:** hiện `openZalo` await clipboard rồi mới `window.open` → có thể bị chặn. Thiết kế:

```js
export async function openZalo(phone, message) {
  // 1. Mở tab trống TRONG user gesture (trước khi await)
  const win = window.open('about:blank', '_blank')
  // 2. Copy nội dung (có fallback textarea nếu clipboard API lỗi)
  const copied = await copyToClipboard(message)
  // 3. Điều hướng tab đã mở tới Zalo
  if (win) win.location.href = 'https://zalo.me/' + normalizePhone(phone)
  return { copied }
}
```

`copyToClipboard()` đổi `catch (e)` → `catch {}` để hết lỗi ESLint. `openZalo` không `console.log` nữa; component hiển thị toast.

## 9.3. Danh sách file

| Hành động | File | Trách nhiệm |
|---|---|---|
| Sửa | `src/lib/reminder.js` | Sửa catch, trả `{copied}`, exported `copyText()`, guard số điện thoại rỗng |
| Mới | `src/components/Toast.jsx` | Thông báo nhỏ góc dưới, tự ẩn sau 2.5s (~40 dòng) |
| Mới | `src/components/ReminderModal.jsx` | Textarea chỉnh tin + 3 nút Zalo / SMS / Chỉ sao chép (~140 dòng) |
| Mới | `src/pages/RemindTomorrow.jsx` | Danh sách buổi ngày mai, đánh dấu "Đã nhắn" trong phiên (~170 dòng) |
| Sửa | `src/App.jsx` | Thêm `<Route path="remind-tomorrow" element={<RemindTomorrow />} />` |
| Sửa | `src/components/LessonCard.jsx` | Thêm nút "Nhắn nhắc" mở `ReminderModal` với tin nhắc buổi học |
| Sửa | `src/pages/Payments.jsx` | Bỏ `disabled` nút "Nhắc nợ", mở `ReminderModal` với `buildDebtReminder()` |

## 9.4. `ReminderModal.jsx`

**Props:** `open, onClose, phone, studentName, initialMessage`.

```
┌────────────────────────────────┐
│ Nhắn nhắc        [×]           │
├────────────────────────────────┤
│ Gửi cho: Nguyễn Văn A          │
│ SĐT: 0912 345 678              │
│                                │
│ ┌────────────────────────────┐ │
│ │Chào A, mai 07:00 có buổi   │ │ ← textarea sửa được
│ │tập tại Sân tập...          │ │
│ └────────────────────────────┘ │
│                                │
│ [ Zalo ] [ SMS ] [Chỉ copy]    │
└────────────────────────────────┘
```

**Hành động:**

| Nút | Hành vi |
|---|---|
| Zalo | `await openZalo(phone, message)` → nếu `copied` hiện toast **"Đã sao chép tin nhắn, dán vào Zalo"**; nếu không copy được hiện toast "Không sao chép được, hãy chọn và copy thủ công". Đóng modal. |
| SMS | `openSms(phone, message)` (rời trang tới app nhắn tin) → đóng modal. |
| Chỉ sao chép | `copyText(message)` → toast "Đã sao chép tin nhắn". Giữ modal mở để sửa tiếp. |

- `message` là state riêng, khởi tạo từ `initialMessage` mỗi lần mở (dùng `key` như pattern PaymentForm để tránh giữ tin cũ).
- Nếu `phone` rỗng → 3 nút disabled + dòng "Chưa có số điện thoại".
- Dùng `Modal` có sẵn; `Toast` render qua `createPortal` để không bị modal chặn.

## 9.5. Trang `/remind-tomorrow`

```
┌────────────────────────────────┐
│ ← Quay lại                     │
│ Nhắn nhắc ngày mai             │
│ Thứ Bảy, 29/11/2026 • 2 buổi  │
├────────────────────────────────┤
│ 07:00  Nguyễn Văn A            │
│ Sa hình • Sân tập              │
│ "Chào A, mai 07:00 có buổi..." │
│ [Zalo] [SMS] [✎ Sửa tin]       │
│ ─────────────────────────────  │
│ 08:30  Trần Thị B        ✓Đã nhắn│
│ [Zalo] [SMS] [✎ Sửa tin]       │
├────────────────────────────────┤
│ (bottom nav vẫn hiện)          │
└────────────────────────────────┘
```

- Nguồn: `lessons.filter(l => l.date === addDays(todayStr(), 1) && l.status === 'planned')`, sort theo giờ.
- Tin mặc định mỗi dòng: `buildLessonReminder(lesson, getStudent(lesson.studentId), settings)`.
- State tạm `sentIds` (Set của `lesson.id`): sau khi bấm Zalo hoặc SMS thì thêm vào → hiện badge "Đã nhắn". **Không lưu localStorage**, reload là mất (đúng spec).
- Nút "✎ Sửa tin" mở `ReminderModal` với tin của dòng đó; khi bấm Zalo/SMS trong modal cũng đánh dấu đã nhắn.
- EmptyState: "Ngày mai chưa có buổi học nào".

## 9.6. Điểm chạm khác

- **LessonCard (Home + Schedule):** nút "Nhắn nhắc" → mở `ReminderModal` với `buildLessonReminder(lesson, student, settings)` và `student.phone`.
- **Payments:** nút "Nhắc nợ" bỏ `disabled` → mở `ReminderModal` với `buildDebtReminder(student, debt(student.id), settings)`; tiêu đề "Nhắc nợ".
- **Settings:** chỉ thêm ô chỉnh `reminderTemplate` ở Bước 10; Bước 9 dùng template có sẵn trong `settings`.

## 9.7. Trường hợp biên

- SĐT lưu dạng `0912...`, `+84912...`, `84 912...` → `normalizePhone()` đưa về `0912...`.
- SĐT rỗng/không phải số → nút disabled, không mở link hỏng.
- Clipboard bị từ chối (HTTPS/permission) → fallback `textarea + execCommand('copy')`; nếu vẫn lỗi → toast hướng dẫn copy tay.
- SMS trên desktop không có app nhắn tin → trình duyệt có thể không phản ứng; thêm dòng ghi chú nhỏ dưới nút SMS: "Trên máy tính, hãy dùng điện thoại để gửi SMS".
- Tin nhắn có dấu `{ten}`... chưa được thay → `fillTemplate` trả chuỗi rỗng cho biến thiếu (đúng hành vi hiện tại); cần đảm bảo template mặc định luôn có sẵn.

## 9.8. Nghiệm thu (theo SPEC)

- [ ] Trên điện thoại, bấm Zalo → nội dung vào clipboard + trang Zalo mở ra (có toast).
- [ ] Bấm SMS → app nhắn tin mở, nội dung điền sẵn, đúng số đã chuẩn hóa.
- [ ] Đổi mẫu tin trong Cài đặt (sang Bước 10) → tin mới dùng mẫu mới.
- [ ] Trang ngày mai: bấm xong 1 dòng → hiện "Đã nhắn"; reload → mất trạng thái.
- [ ] `npm run build` không lỗi; 2 lỗi ESLint trong `reminder.js` được xóa.

---

# BƯỚC 10 — CÀI ĐẶT, SAO LƯU VÀ XUẤT DỮ LIỆU

## 10.1. Mục tiêu

Người dùng không sợ mất dữ liệu: cấu hình giáo viên, mẫu tin nhắn, backup/khôi phục, xuất CSV, xóa toàn bộ có kiểm soát.

## 10.2. Danh sách file

| Hành động | File | Trách nhiệm |
|---|---|---|
| Mới | `src/lib/backup.js` | Tên file, tải JSON, đọc/kiểm tra file khôi phục (~90 dòng) |
| Mới | `src/lib/export.js` | Dựng 3 bộ row CSV từ dữ liệu + helper (~120 dòng) |
| Mới | `src/components/settings/TeacherInfoCard.jsx` | Thông tin giáo viên (~70 dòng) |
| Mới | `src/components/settings/MessageTemplateCard.jsx` | Mẫu tin nhắn + khôi phục mặc định (~90 dòng) |
| Mới | `src/components/settings/BackupCard.jsx` | Tải/khôi phục + trạng thái lần sao lưu (~140 dòng) |
| Mới | `src/components/settings/ExportCard.jsx` | 3 nút xuất CSV (~80 dòng) |
| Mới | `src/components/settings/DeleteDataCard.jsx` | Xóa toàn bộ, 2 lần xác nhận + gõ "XOA" (~120 dòng) |
| Sửa | `src/pages/Settings.jsx` | Thay placeholder bằng phần ghép 5 card + footer (~80 dòng) |
| Sửa | `src/lib/storage.js` | Export `DEFAULT_REMINDER_TEMPLATE` để nút "Khôi phục mẫu" dùng |

## 10.3. Giao diện đề xuất

```
┌────────────────────────────────┐
│ Cài đặt                        │
├────────────────────────────────┤
│ 1. Thông tin giáo viên         │
│ Tên giáo viên   [Thầy A      ] │
│ Điểm tập mặc định [Sân tập   ] │
│ Thời lượng (phút) [60         ]│
│ [ Lưu thay đổi ]               │
├────────────────────────────────┤
│ 2. Mẫu tin nhắn nhắc           │
│ ┌────────────────────────────┐ │
│ │Chào {ten}, mai {gio} ...   │ │
│ └────────────────────────────┘ │
│ Biến: {ten} {gio} {ngay}       │
│       {diadiem} {giaovien}     │
│ [Khôi phục mẫu mặc định]       │
├────────────────────────────────┤
│ 3. Sao lưu dữ liệu             │
│ Dữ liệu chỉ lưu trên điện      │
│ thoại này. Hãy tải bản sao     │
│ lưu thường xuyên.              │
│ Lần sao lưu gần nhất: 28/11... │
│ [Tải bản sao lưu]              │
│ [Khôi phục từ file]            │
├────────────────────────────────┤
│ 4. Xuất Excel (CSV)            │
│ [Học viên] [Buổi học] [Học phí]│
├────────────────────────────────┤
│ 5. ⚠ Xóa toàn bộ dữ liệu      │
│ [ Xóa toàn bộ dữ liệu ]        │
├────────────────────────────────┤
│ Phiên bản 1.0                  │
│ Dữ liệu của bạn không được     │
│ gửi đi đâu cả.                 │
└────────────────────────────────┘
```

Mỗi khối là một `.card`, tiêu đề 16px đậm; các nút `btn-secondary`, riêng nút xóa dùng `btn-danger`.

## 10.4. Chi tiết từng khối

### 10.4.1. Thông tin giáo viên

- 3 `Field`: `teacherName`, `defaultLocation`, `defaultDurationMin` (type number, min 15, max 240).
- State local khởi tạo từ `settings`; nút **"Lưu thay đổi"** → `updateSettings({...})` rồi toast "Đã lưu".
- Quyết định thiết kế: dùng nút Lưu rõ ràng thay vì autosave, tránh ghi liên tục khi đang gõ.

### 10.4.2. Mẫu tin nhắn nhắc

- `textarea` sửa `settings.reminderTemplate`; lưu khi bấm "Lưu mẫu tin" (dùng chung cơ chế với khối 1).
- Dòng ghi chú liệt kê 5 biến: `{ten}, {gio}, {ngay}, {diadiem}, {giaovien}`.
- Nút "Khôi phục mẫu mặc định" → gán `DEFAULT_REMINDER_TEMPLATE` (export mới từ `storage.js`) + lưu ngay + toast.

### 10.4.3. Sao lưu / khôi phục (`lib/backup.js`)

```js
export function backupFilename() {
  return `laixe-backup-${todayStr()}.json`      // YYYY-MM-DD theo giờ địa phương
}

export function downloadBackup(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  // tạo <a download>, click, revokeObjectURL (giống downloadCSV)
}

export function parseBackupFile(text) {
  try {
    const obj = JSON.parse(text)
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'File không đúng định dạng JSON.' }
    if (!Array.isArray(obj.students) || !Array.isArray(obj.lessons) || !Array.isArray(obj.payments)) {
      return { ok: false, error: 'File thiếu students / lessons / payments.' }
    }
    return { ok: true, data: obj }
  } catch {
    return { ok: false, error: 'Không đọc được file JSON.' }
  }
}
```

**Tải backup:** `downloadBackup({ students, lessons, payments, settings, version })` → sau đó `updateSettings({ lastBackupAt: new Date().toISOString() })`.

**Khôi phục:** `<input type="file" accept=".json,application/json" hidden>` → đọc `await file.text()` → `parseBackupFile()`:

- Hợp lệ → mở `ConfirmDialog` tiêu đề "Khôi phục dữ liệu", nội dung "Dữ liệu hiện tại sẽ bị thay thế. Bạn chắc chắn?" → khi xác nhận: `replaceAll(migrate(result.data))` (`migrate` điền field thiếu) → toast "Đã khôi phục".
- Không hợp lệ → hiện `error-text` đỏ với nội dung lỗi, **không thay đổi dữ liệu**.
- Dòng nhắc cố định: "Dữ liệu chỉ lưu trên điện thoại này. Hãy tải bản sao lưu thường xuyên."
- `lastBackupAt` hiển thị `formatDateVN(ngay) + ' ' + HH:mm`; nếu `null` → "Chưa từng sao lưu".

### 10.4.4. Xuất Excel / CSV (`lib/export.js` + `lib/csv.js`)

Dùng `toCSV(rows, columns)` + `downloadCSV(filename, csv)` có sẵn. Tên file: `laixe-hoc-vien-YYYY-MM-DD.csv`, `laixe-buoi-hoc-...`, `laixe-hoc-phi-...`.

| Bộ | Cột (đúng thứ tự spec) | Nguồn giá trị |
|---|---|---|
| Học viên | Họ tên, SĐT, Hạng bằng, Ngày bắt đầu, Tổng học phí, Đã đóng, Còn nợ, Số buổi đã học, Tổng km, Trạng thái | `student`, `totalPaid()`, `debt()`, `studentStats()`, `LICENSE_CLASSES`, `STUDENT_STATUS` |
| Buổi học | Ngày, Giờ, Học viên, Loại buổi, Trạng thái, Km, Số phút, Lỗi, Sao, Ghi chú | `lesson`, `getStudent()`, `LESSON_TYPES`, `LESSON_STATUS`, `MISTAKES` (nối label bằng ", ") |
| Học phí | Ngày, Học viên, Số tiền, Hình thức, Ghi chú | `payment`, `getStudent()`, `cash → Tiền mặt`, `transfer → Chuyển khoản` |

**Quyết định định dạng:** ngày dùng `dd/mm/yyyy`; tiền ghi **số nguyên không dấu chấm** (ví dụ `3000000`) để Excel sum được; BOM UTF-8 đã có trong `toCSV()`. Khi dữ liệu rỗng vẫn xuất file chỉ có header.

### 10.4.5. Xóa toàn bộ dữ liệu

Hai lần xác nhận (đúng spec):

1. Bấm nút đỏ → `ConfirmDialog`: "Xóa toàn bộ dữ liệu? Hành động này không thể hoàn tác."
2. Xác nhận → mở modal thứ 2 có ô nhập: "Gõ **XOA** để xác nhận". Nút "Xóa vĩnh viễn" bị disable cho đến khi `input === 'XOA'` (không trim/lowercase — phải đúng chữ hoa).
3. Khi xóa: `replaceAll({ version: 1, settings: { ...defaults }, students: [], lessons: [], payments: [] })` (reset cả settings) → toast "Đã xóa toàn bộ dữ liệu". DataContext tự ghi localStorage.

### 10.4.6. Footer

Dòng cuối: `Phiên bản 1.0` + `Dữ liệu của bạn không được gửi đi đâu cả.`

## 10.5. Trường hợp biên & rủi ro

- File backup sai cấu trúc / JSON hỏng → báo lỗi rõ, dữ liệu cũ nguyên vẹn.
- Backup chứa `settings` thiếu field → `migrate()` điền default.
- File backup rất lớn → vẫn đọc được bằng `file.text()`; không giới hạn kích thước (dữ liệu localStorage vốn nhỏ).
- Người dùng bấm "Tải bản sao lưu" nhiều lần → `lastBackupAt` cập nhật lần cuối.
- Xóa toàn bộ trong lúc modal khác đang mở → đóng tất cả modal trước khi reset.
- CSV có tên học viên chứa dấu phẩy/nháy kép/xuống dòng → `escapeCsvValue()` xử lý (đã có).
- `URL.createObjectURL` phải `revokeObjectURL` sau click để tránh rò rỉ bộ nhớ.

## 10.6. Nghiệm thu (theo SPEC)

- [ ] Tải backup → xóa toàn bộ → khôi phục từ file → mọi thứ trở lại đúng.
- [ ] Mở CSV bằng Excel: tiếng Việt hiển thị đúng dấu, tiền là số có thể tính tổng.
- [ ] Khôi phục file JSON bậy → có báo lỗi, dữ liệu cũ vẫn nguyên.
- [ ] Đổi mẫu tin nhắn → tin nhắc ở Bước 9 dùng mẫu mới.
- [ ] Nút xóa yêu cầu gõ "XOA", bấm xong dữ liệu về rỗng.
- [ ] `npm run build` không lỗi.

---

# 11. TRÌNH TỰ TRIỂN KHAI ĐỀ XUẤT (khi bạn nói "tiếp tục")

| Đợt | Việc | Kiểm tra |
|---|---|---|
| 1 | Bước 8: tách `LessonCard`, viết Home + 3 component con | build + smoke 3 khối |
| 2 | Bước 9: sửa `reminder.js`, Toast, ReminderModal, trang `/remind-tomorrow`, wiring Payments + LessonCard | build + lint (hết 2 lỗi reminder) + smoke Zalo/SMS giả lập |
| 3 | Bước 10: backup, CSV, 5 card Settings | build + smoke backup/restore/CSV/xóa |

Mỗi đợt kết thúc bằng báo cáo riêng và **dừng chờ lệnh tiếp theo**, đúng nguyên tắc "một bước mỗi lần" trong `SPEC.md`.

**Không nằm trong thiết kế này:** Bước 11 (PWA icon PNG/precache/banner cài đặt) và Bước 12 (dữ liệu mẫu, rà soát cuối, deploy) — sẽ thiết kế riêng nếu bạn yêu cầu.

---

**👉 Chờ bạn review. Tôi sẽ không sửa code cho đến khi bạn nói "tiếp tục".**
