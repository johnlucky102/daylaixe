# Thiết kế: Giảm thao tác tay khi xếp lịch học

> **Chỉ thiết kế — chưa sửa code.** Chờ bạn chọn phương án rồi mới thực hiện.

---

## 1. Tình trạng hiện tại & nỗi đau

Hiện tại mỗi buổi học được tạo qua **Thêm buổi học**: chọn 1 học viên → ngày → giờ → thời lượng → loại buổi → địa điểm → Lưu. Muốn xếp lịch cho 20 học viên thì phải lặp lại cả quy trình 20 lần.

Có sẵn 1 công cụ hỗ trợ: thanh **"Tạo thêm N buổi mỗi tuần"** trong `LessonForm.jsx`. Nhưng nó chỉ **nhân bản cùng 1 học viên** ở cùng 1 khung giờ trong N tuần — không giải quyết được việc phải xếp cho **nhiều học viên khác nhau**.

Điểm mạnh có thể tận dụng:
- `findConflict()` trong `store/DataContext.jsx` đã kiểm tra trùng giờ tốt (so sánh khoảng thời gian, bỏ qua buổi `cancelled`).
- `date.js` đã có `addDays`, `formatWeekdayVN`, `timeToMinutes`, v.v. — đủ để tính lịch lặp mà không cần thư viện mới.

---

## 2. Bốn giải pháp (so sánh nhanh)

| | Giải pháp | Phù hợp khi nào | Công sức | Đánh giá |
|---|---|---|---|---|
| **A** ⭐ | **Lịch cố định theo học viên + nút "Tạo lịch tự động"** — mỗi học viên khai báo khung giờ cố định 1 lần (vd. T2/T4 07:00), sau đó bấm 1 nút là sinh ra toàn bộ buổi của nhiều tuần cho **tất cả** học viên | Học viên có lịch đều hàng tuần (đa số trường hợp) | Trung bình | **Khuyến nghị** — đúng tinh thần "khai báo 1 lần, dùng mãi" |
| **B** | **Lưới xếp lịch cả tuần** — màn hình lưới 7 ngày × các khung giờ, bấm/chạm vào ô để gán học viên,[xem và sửa tất cả trong 1 màn hình] | Lịch không cố định, cần xếp nhiều buổi linh hoạt trong tuần | Trung bình–Cao | Trực quan nhưng vẫn gán từng ô |
| **C** | **Trợ lý "Xếp nhanh học viên chưa có lịch"** — liệt kê học viên đang học nhưng chưa có buổi sắp tới, gợi ý khung giờ trống gần nhất, 1 chạm để xếp | Có vài học viên bị sót, cần xử lý nhanh | Thấp | Bổ trợ tốt cho A, có thể làm sau |
| **D** | **Nhập/dán lịch từ bảng text/CSV** — dán danh sách "học viên, thứ, giờ" rồi parse thành buổi | Bạn đã có lịch sẵn trên Excel/giấy | Trung bình | Tiện nhưng cần định dạng, dễ sai |

**Đề xuất:** làm **A** trước (giải quyết gốc rễ), sau đó nếu cần thì thêm **C**. B/D để sau, tùy nhu cầu thực tế của bạn.

---

## 3. Thiết kế chi tiết — Phương án A (khuyến nghị)

### 3.1. Mô hình dữ liệu mới

Thêm trường `weeklySlots` vào mỗi học viên (trong `students`), lưu trong `localStorage` như hiện tại:

```js
student.weeklySlots = [
  { weekday: 1, startTime: '07:00', durationMin: 60, type: 'sahinh',  location: 'Sân tập' },
  { weekday: 4, startTime: '18:30', durationMin: 60, type: 'duongtruong', location: '' },
]
// weekday: 0 = Chủ nhật, 1 = Thứ Hai ... 6 = Thứ Bảy (khớp Date.getDay())
```

- Học viên cũ chưa có trường này → coi như `[]`, không ảnh hưởng dữ liệu hiện tại.
- Nếu bạn muốn giữ `localStorage` tương thích 100%, thêm `weeklySlots: []` trong `loadData()/migrate()` ở `lib/storage.js`.

### 3.2. Giao diện

**(a) Trang chi tiết học viên** — thêm card **"Lịch cố định"** (ngay dưới card thông tin, cạnh nút Sửa/Xóa):

```
Lịch cố định                          [+ Thêm khung]
┌──────────────────────────────────────────────┐
│ Thứ Hai   07:00  60p  Sa hình   Sân tập  [✕]│
│ Thứ Năm   18:30  60p  Đường trường       [✕]│
└──────────────────────────────────────────────┘
```

Mỗi dòng: chọn thứ, giờ, thời lượng, loại buổi, địa điểm, nút xóa. Có thể thêm nhiều khung/tuần cho 1 học viên.

**(b) Trang Lịch** — thêm nút **"Tạo lịch tự động"** cạnh nút `+`:

- Mở modal: chọn **Từ ngày** (mặc định Thứ Hai tuần này) và **Số tuần** (mặc định 4, tối đa 8).
- Hiện danh sách học viên sẽ được sinh lịch: "12 học viên đang học có lịch cố định → dự kiến ~96 buổi".
- Nút **"Tạo lịch"** → thực thi và hiện kết quả: `Đã tạo 92 buổi · Bỏ qua 3 buổi trùng giờ · 1 buổi đã tồn tại`.

**(c) Trang Hôm nay** (tuỳ chọn) — quick action thứ 4 "Tạo lịch tự động" trỏ tới cùng modal.

### 3.3. Thuật toán sinh lịch

```
Với mỗi học viên status === 'active' và có weeklySlots:
  Với mỗi khung slot của học viên:
    Với mỗi tuần i = 0..(soTuan-1):
      date = addDays(tuBatDau, i*7 + (slot.weekday - weekdayOfMonday + 7) % 7)
      key  = studentId + '|' + date + '|' + startTime

      Nếu key đã tồn tại trong lessons (bất kể trạng thái) → bỏ qua (đếm "đã tồn tại")
      Nếu findConflict(date, startTime, durationMin) tìm thấy buổi của học viên KHÁC → bỏ qua (đếm "trùng giờ")
      Ngược lại → addLesson({ studentId, date, startTime, durationMin,
                              type, location, status:'planned', ... })
```

**Nguyên tắc chống lặp & an toàn:**
1. **Không tạo trùng khi bấm lại lần 2** — dùng khóa `(studentId, date, startTime)`, kể cả buổi đã `cancelled` cũng bỏ qua (tránh "hồi sinh" buổi đã hủy). Muốn tạo lại thì bạn chủ động xóa/sửa buổi đó.
2. **Ưu tiên ai khai báo trước** nếu 2 học viên cùng khung giờ: người đầu được tạo, người sau bị bỏ qua và hiện tên trong báo cáo.
3. **Chỉ sinh cho học viên `status === 'active'`** — học viên "Đã xong"/"Nghỉ" bị bỏ qua, có nhắc trong báo cáo.
4. **Giới hạn tối đa 8 tuần / lần** để tránh bấm nhầm tạo hàng trăm buổi.
5. **Sửa/xóa khung cố định không đụng vào buổi đã sinh** (buổi đã sinh là dữ liệu độc lập, bạn sửa/xóa như thường trong Lịch). Ghi rõ điều này trong UI.

### 3.4. File sẽ thêm/sửa

| File | Việc |
|---|---|
| `src/lib/schedule.js` *(mới)* | `weekdayToDate()`, `generateLessons()` — thuần logic, dễ test |
| `src/components/StudentWeeklySlots.jsx` *(mới)* | Card quản lý khung giờ cố định trên trang học viên |
| `src/components/AutoScheduleModal.jsx` *(mới)* | Modal chọn khoảng tuần + xem trước + kết quả |
| `src/pages/StudentDetail.jsx` | Nhúng card lịch cố định |
| `src/pages/Schedule.jsx` | Thêm nút "Tạo lịch tự động" + modal |
| `src/store/DataContext.jsx` | Thêm `saveWeeklySlots(studentId, slots)`; tái dùng `addLesson/findConflict` |
| `src/lib/storage.js` | `migrate()` thêm `weeklySlots: []` cho học viên cũ |
| `src/pages/Home.jsx` | *(tuỳ chọn)* quick action thứ 4 |

Không đụng tới: học phí, nhắc nợ, báo cáo, cài đặt, luồng đăng nhập (không có).

### 3.5. Trường hợp biên cần test

- Học viên cũ không có `weeklySlots` → không lỗi, không sinh buổi.
- Bấm "Tạo lịch" 2 lần liên tiếp → không tạo thêm buổi nào (idempotent).
- 2 học viên cùng khung giờ → 1 được tạo, 1 bị bỏ qua + hiện tên.
- Buổi `cancelled` tại đúng khung → vẫn bỏ qua (không hồi sinh).
- Chọn 8 tuần → tối đa ~8×7×số khung buổi, có giới hạn và xác nhận.
- Đổi khung cố định rồi sinh tiếp → buổi cũ giữ nguyên, buổi mới theo khung mới.

---

## 4. Tiêu chí nghiệm thu (nếu bạn duyệt A)

1. Khai báo lịch cố định cho 3 học viên (mỗi người 2 khung/tuần) → bấm 1 lần "Tạo lịch", 4 tuần → tạo đúng ~24 buổi trong Lịch.
2. Bấm lại lần 2 → **0 buổi mới**, báo cáo "đã tồn tại 24".
3. Có 2 học viên trùng khung → báo cáo nêu đúng tên người bị bỏ qua.
4. Học viên "Nghỉ" không bị sinh lịch.
5. Giữ nguyên dữ liệu học phí/nhật ký sau khi sinh lịch.
6. `npm run build` + `npm run lint` sạch; test browser ≥ 15 check; test trên tunnel.

---

## 5. Câu hỏi cho bạn

1. Chọn phương án **A** (khuyến nghị), hay muốn **A + C**, hay **B** / **D**?
2. Với A: mặc định sinh **4 tuần** có hợp với cách bạn xếp lịch không? (có thể đổi thành 2 hoặc 8)
3. Bạn có muốn lịch cố định nằm **trang học viên** (thiết kế ở trên) hay gom hết về **1 màn hình quản lý lịch cố định** riêng?

Trả lời (hoặc chỉ nói "tiếp tục" = dùng **A, 4 tuần, card trên trang học viên**), tôi mới bắt đầu code.
