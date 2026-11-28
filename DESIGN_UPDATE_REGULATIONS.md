# Thiết kế cập nhật quy định đào tạo — **Rev 3 (theo review)**

> **Chỉ thiết kế — chưa sửa code.** Bản này **thay thế Rev 2**. Quy trình: **A → B → C → D → tạo lịch tự động**. Chờ bạn duyệt Rev 3 mới thực hiện.

---

## 0. Đã sửa theo review Rev 3

| # | Review | Đặt tại |
|---|---|---|
| 1 | `checkLessonSlot` tách **mates / rest**, kiểm tra trùng **rest trước**, rồi mới xét nhóm | C1, C2 |
| 2 | Lưu **`plannedDate`** cho buổi sinh tự động; khóa chống trùng = **`slotId\|plannedDate`** | "Tạo lịch tự động" |
| 3 | `deleteLessonsByBatch` **chỉ xóa buổi `planned`**, báo số buổi được giữ | "Hoàn tác" |
| 4 | **`saveData` ngay sau migrate**, sửa **thứ tự spread `slotId`**, chép chuỗi gốc sang key backup **khi JSON hỏng** | A3 |
| 5 | Thêm **`addLessons(array)`**, dùng **mảng làm việc** khi sinh lịch | A4, "Quy tắc sinh" |
| 6 | Sửa ví dụ B3 thành **34h / 239 km** | B3 + nghiệm thu 3 |
| 7 | Chính sách chặn: **cùng học viên = chặn**, **nhóm đầy = cảnh báo + xác nhận** | C1, C3 |

**Chỉnh nhỏ:** chuẩn hóa địa điểm · ép từ ngày ≥ hôm nay · ghi chú chưa tính lý thuyết · bỏ qua `cancelled/noshow` · hạn khóa **tính cả ngày đầu** · hằng `CURRENT_VERSION` · test bằng `node --test`.

**Migration sửa:** `A1→A1`, `A2→A`, còn lại → `OTHER`.

---

## A. Mô hình dữ liệu & quy định

### A1. Hằng số (`lib/constants.js`, `lib/storage.js`)

```js
// storage.js
export const CURRENT_VERSION = 2   // dùng ở mọi nơi, không hardcode 2

export const COURSE_TYPES = [
  { id:'B_AT', label:'B số tự động' }, { id:'B_MT', label:'B số sàn' },
  { id:'C1', label:'C1' }, { id:'A1', label:'A1' }, { id:'A', label:'A' },
  { id:'B1', label:'B1 (mô tô ba bánh)' }, { id:'OTHER', label:'Khác / nâng hạng' },
]
// Không export LICENSE_CLASSES. Cập nhật import: Students.jsx, StudentForm.jsx,
// StudentDetail.jsx, lib/export.js

export const COURSE_RULES = {
  B_AT:  { maxDays:90, groupMax:5, minMin:{san:2040,duong:1440,cabin:120}, minKm:{san:240,duong:710} },
  B_MT:  { maxDays:90, groupMax:5, minMin:{san:2040,duong:2400,cabin:120}, minKm:{san:240,duong:810} },
  C1:    { maxDays:90, groupMax:8, minMin:{san:2100,duong:2880,cabin:120}, minKm:{san:225,duong:825} },
  A1:    { maxDays:10, groupMax:1, minMin:null, minKm:null },
  A:     { maxDays:10, groupMax:1, minMin:null, minKm:null },
  B1:    { maxDays:10, groupMax:1, minMin:null, minKm:null },
  OTHER: { maxDays:60, groupMax:1, minMin:null, minKm:null },
}
```

### A2. Migration

```
mapOld: B1_AT→B_AT, B1→B_MT, B2→B_MT, A1→A1, A2→A, C/D/E/...→OTHER
```

- Giữ `licenseClass` gốc trong object (chỉ không dùng trong UI).
- `courseType` nếu đã có và nằm trong `COURSE_TYPES` → giữ; nếu không → `mapOld(licenseClass)` → `OTHER`.
- `courseStartDate = s.courseStartDate || s.startDate || ''`.
- `priorProgress = { san:{minutes:0,km:0}, duong:{...}, cabin:{...} }` — **deep-merge** với giá trị cũ (tránh thiếu key gây `NaN`).
- `weeklySlots: (s.weeklySlots || []).map(w => ({ ...w, slotId: w.slotId || newId() }))` ← **sửa thứ tự spread**: `slotId` đặt **sau** `...w` để không bị `null` ghi đè.
- `lessons`: thêm `slotId:null`, `plannedDate:null`, `batchId:null` nếu thiếu.
- `version = CURRENT_VERSION`.

### A3. `loadData()` an toàn (review điểm 4)

```js
export function loadData() {
  let raw = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const parsed = JSON.parse(raw)
    if ((parsed.version || 1) < CURRENT_VERSION && !localStorage.getItem(PRE_V2_KEY)) {
      localStorage.setItem(PRE_V2_KEY, JSON.stringify(parsed)) // backup bản gốc
    }
    const migrated = migrate(parsed)
    saveData(migrated)                 // ← lưu NGAY, không đợi effect của React
    return migrated
  } catch (e) {
    if (raw) {                         // ← JSON hỏng: chép chuỗi gốc sang key riêng
      try { localStorage.setItem(CORRUPT_KEY, raw) } catch {}
    }
    console.error('Lỗi đọc localStorage:', e)
    return DEFAULT_DATA
  }
}
```

- `PRE_V2_KEY = 'laixe_pre_v2_backup'` (object v1 đã parse).
- `CORRUPT_KEY = 'laixe_backup_json_hong'` (chuỗi raw khi parse lỗi) — **đề xuất**, xem mục chốt.
- `DEFAULT_DATA.version = CURRENT_VERSION`.
- `BackupCard.handleDownload()`, `DeleteDataCard.handleDelete()` ghi `version: CURRENT_VERSION`.
- Khôi phục vẫn qua `migrate(pendingData)` (có sẵn trong `BackupCard.jsx:handleRestore`) — test cả file v1.

### A4. `DataContext` — thêm API

| API | Mô tả |
|---|---|
| `addLessons(array)` | Nhận mảng buổi, gán `newId()` cho từng rồi `setData` **1 lần**. Trả về mảng đã tạo. Dùng cho sinh lịch. |
| `deleteLessonsByBatch(batchId)` | Chỉ xóa buổi có `batchId` khớp **và `status === 'planned'`**; trả `{ deleted, kept }`. Các buổi `done/noshow/cancelled` được giữ và **báo số lượng** trong toast. |
| `checkLessonSlot` | Expose hàm mới (mục C) với `data.lessons, data.students`. |
| `findConflict` | Giữ wrapper cũ, trả `lesson\|null`. |

---

## B. Tiến độ

### B1. Nguồn số liệu

`done = lessons.filter(l => l.studentId===id && l.status==='done' && l.type!=='dat' && l.type!=='khac')`

Cộng dồn: `sân = sahinh`, `đường = duongtruong`, `cabin = cabin`.
- Phút: `actualMin || durationMin` (fallback cho dữ liệu cũ chưa có actualMin).
- `total = actual + priorProgress`.
- **Ghi chú trong UI: "Chưa tính giờ lý thuyết"** (chỉ tính thực hành sân/đường/cabin).

### B2. Hai ngưỡng (mẫu B_MT)

| Hạng mục | Chương trình tối thiểu | Đủ điều kiện kiểm tra |
|---|---|---|
| Sân | `≥2040p` và `≥240km` | `≥2040p` và `≥120km` |
| Đường | `≥2400p` và `≥810km` | `≥1200p` và `≥810km` |
| Cabin | `≥120p` | `≥120p` |

So sánh bằng **phút nguyên**. Với `minMin: null` (mô tô/OTHER): chỉ hiện hạn khóa + ghi chú không áp dụng.

### B3. Giao diện (đã sửa ví dụ theo review điểm 6)

```
Tiến độ so với chương trình tối thiểu                  còn 42 ngày
┌────────────────────────────────────────────────────────────────────┐
│        Đã học          Chương trình tối thiểu   Đủ kiểm tra       │
│ Sân    34h / 239km      34h / 240km   ✗          34h / 120km  ✓   │
│ Đường  20h / 810km      40h / 810km   ✗          20h / 810km  ✓   │
│ Cabin  2h / —           2h / —        ✓          2h / —       ✓   │
└────────────────────────────────────────────────────────────────────┘
⚠ Có 2 buổi sân/đường đã học nhưng ghi 0 km — kiểm tra lại nhật ký.
Chưa tính giờ lý thuyết. Tham khảo, số liệu chính thức theo DAT/cabin của trung tâm.
```

- `34h/239km` → **Đủ kiểm tra ✓** (239 ≥ 120), **Chương trình tối thiểu ✗** (239 < 240).
- Cột "Đã học" đổi phút → `XhYY` chỉ để đọc; phép so sánh vẫn dùng phút.

### B4. "Đã học trước đó" & nhắc km = 0

- Ô thu gọn trong khối tiến độ: Sân (giờ+km), Đường (giờ+km), Cabin (giờ). Nhập giờ → lưu `minutes = Math.round(Number(gio)*60)`. Lưu qua `updateStudent`, cộng vào `actual`.
- Nhắc km=0 (không chặn): (a) `LessonLog.jsx` khi lưu buổi `done` sân/đường mà `km===0`; (b) khối tiến độ nếu `minutes>0` mà `km===0` (**dùng tổng sau khi cộng priorProgress**).

### B5. Hạn khóa — **tính cả ngày đầu**

```
deadline = addDays(courseStartDate, maxDays - 1)   // ← 90 ngày = ngày thứ 90 là hạn cuối
N = (deadline - today) / 86400000 + 1              // tính cả hôm nay lẫn deadline, N ≥ 1
```

- `today <= deadline` → "còn **N** ngày"; `today > deadline` → "đã quá hạn **M** ngày" (đỏ, không chặn).
- `courseStartDate` trống → ẩn.
- `LessonForm.jsx`: nếu `form.date > deadline` → banner vàng "Nằm ngoài hạn khóa (dd/mm/yyyy). Vẫn có thể lưu."

---

## C. `checkLessonSlot` — tách mates/rest (review điểm 1 & 7)

### C1. API

```js
checkLessonSlot(lessons, students, candidate, excludeLessonId = null)
// candidate = { date, startTime, durationMin, studentId, courseType, location, type, plannedDate? }
// → { conflict, group:{count,max,full}, reason, warning, needsConfirm }
```

**Quy ước:** bỏ qua lesson có `status === 'cancelled'` hoặc `'noshow'`; bỏ qua `excludeLessonId`.

### C2. Thuật toán (đúng thứ tự)

```
0. studentOf = Map(students by id); courseOf(l) = studentOf.get(l.studentId)?.courseType
   loc(loc) = (loc||'').trim().replace(/\s+/g,' ').toLowerCase()   // chuẩn hóa địa điểm

1. PHÂN RẢ:
   isGroupable(l) = candidate.type==='sahinh' && l.type==='sahinh'
                    && l.date===candidate.date && l.startTime===candidate.startTime
                    && loc(l.location)===loc(candidate.location)
                    && courseOf(l)===candidate.courseType
   mates = lessons.filter(isGroupable)
   rest  = lessons.filter(l => !isGroupable(l))

2. KIỂM TRA REST TRƯỚC (hard):
   - cùng date + startTime + studentId  → { conflict:l, reason:'same-student' }   [CHẶN]
   - giao đoạn thời gian (logic cũ)      → { conflict:l, reason:'overlap' }        [CHẶN]
   Nếu có → return ngay, không xét nhóm.

3. XÉT MATES:
   - có mate cùng studentId             → { conflict:l, reason:'same-student' }   [CHẶN]
   - count = mates.length
   - Nếu count < groupMax → { conflict:null, group:{count:count+1,max,full:false} }
   - Nếu count >= groupMax → { conflict:null, group:{count,max,full:true},
                                warning:'Nhóm đã đầy (x/y)', needsConfirm:true }  [CẢNH BÁO + XÁC NHẬN]
   - Nếu candidate không phải sahinh → mates rỗng, chỉ còn bước 2.
```

**Chính sách chặn (review điểm 7):**
- `same-student` (kể cả trong nhóm) → **chặn cứng**, không cho lưu.
- `overlap` với `rest` → **chặn cứng** như cũ.
- `group-full` → **không chặn**: hiện cảnh báo + yêu cầu xác nhận; sau khi xác nhận vẫn lưu (vượt `groupMax` có chủ đích).

### C3. Wrapper & dùng

```js
export function findConflict(lessons, date, startTime, durationMin, excludeLessonId=null) {
  return checkLessonSlot(lessons, [], { date, startTime, durationMin }, excludeLessonId).conflict
}
```

- `LessonForm.jsx`: gọi `checkLessonSlot`, truyền `courseType` từ học viên chọn; hiện "Sa hình nhóm: 3/5"; nếu `needsConfirm` → `window.confirm("Nhóm đã đầy... Vẫn xếp?")` rồi mới lưu.
- Bộ sinh lịch gọi cùng hàm này trên **mảng làm việc**.

---

## D. Cảnh báo đường trường

`lib/lessonRules.js → checkRoadWarnings({ lessons, studentId, date, startTime, durationMin, excludeLessonId })`
Bỏ qua `cancelled/noshow`. Dùng `durationMin`.

| Điều kiện | Cảnh báo |
|---|---|
| `<5` hoặc `>240` phút | "Thời lượng đường trường nên nằm trong 5–240 phút" |
| Tổng phút đường trường trong ngày + buổi mới `>600` | "Tổng đường trường ngày này sẽ là X phút (khuyến nghị tối đa 600)" |
| Có buổi đường trường khác cùng ngày, cách nhau `<15 phút` | "Cách buổi đường trường lúc HH:MM chưa tới 15 phút" |

Hiện hộp vàng trong `LessonForm.jsx`, **vẫn cho lưu**.

---

## Tạo lịch tự động

### Cấu trúc & khóa

- Slot: `{ slotId, weekday, startTime, durationMin, type, location }`; `slotId` do `newId()`.
- Lesson sinh ra: `{ date, plannedDate, slotId, batchId, status:'planned', ... }`.
  - `date` = ngày diễn ra (có thể sửa sau); **`plannedDate` = ngày sinh gốc, bất biến** (định danh).
  - Lesson tạo tay: `slotId/plannedDate/batchId = null`.
- **Khóa chống trùng = `slotId + '|' + plannedDate`** (review điểm 2). Đổi giờ slot hay dời `date` đều không tạo trùng.

### Luồng modal (`AutoScheduleModal.jsx`)

| Thành phần | Hành vi |
|---|---|
| **Từ ngày** | mặc định hôm nay; **ép `value >= today`** (min attribute + clamp trong JS nếu dán ngày quá khứ) |
| **Số tuần** | mặc định **4**; giới hạn bởi `deadline` từng học viên (`courseStartDate + maxDays - 1`) |
| **DryRun** | luôn chạy trước, **không ghi**; hiện số buổi, vài buổi đầu, số bỏ qua (trùng / quá hạn / đã tồn tại / nhóm đầy), số cảnh báo đường trường |
| **Xác nhận tạo** | sau dryRun; gọi `addLessons(mảng)` 1 lần; nếu tổng **>100** → hộp xác nhận riêng |
| **Hoàn tác** | `deleteLessonsByBatch(batchId)` → toast "Đã xóa X buổi chưa học; giữ lại Y buổi đã ghi nhận" + danh sách 3 lô gần đây |

### Quy tắc sinh (dùng mảng làm việc)

```
batchId = newId()
working = [...lessons]          // review điểm 5
newOnes = []
for mỗi slot, mỗi tuần, mỗi ngày:
  plannedDate = date tính được
  if plannedDate > deadline(học viên)        → đếm "quá hạn"; continue
  if working có key slotId|plannedDate        → đếm "đã tồn tại"; continue  (kể cả cancelled/noshow)
  r = checkLessonSlot(working, students, candidate)
  if r.reason === 'same-student' || 'overlap' → đếm "trùng"; continue
  if r.needsConfirm                          → đếm "nhóm đầy", ghi vào báo cáo, VẪN tạo (đã xác nhận trong dryRun)
  item = { id:'__tmp_'+newOnes.length, date:plannedDate, plannedDate, slotId, batchId, status:'planned', ... }
  working.push(item); newOnes.push(item)     // để các vòng sau thấy buổi vừa tạo
  w = checkRoadWarnings(...)
  if w.length → đếm "cảnh báo đường trường", ghi chi tiết, VẪN tạo (review điểm 7)
addLessons(newOnes.map(({id,...rest}) => rest))   // bỏ id tạm, DataContext gán id thật
```

Báo cáo: `Đã tạo X · Trùng Y · Quá hạn Z · Đã tồn tại T · Nhóm đầy G · Cảnh báo đường trường W`.

---

## Thứ tự & test

**Thứ tự:** A → B → C → D → tự động.

**File mới:** `lib/schedule.js`, `lib/courseProgress.js`, `lib/lessonRules.js`, `components/AutoScheduleModal.jsx`, `components/StudentWeeklySlots.jsx`, `tests/*.test.mjs`.

**Test `node --test`** (thêm script `"test": "node --test tests/*.test.mjs"`):
- `tests/schedule.test.mjs` — mates/rest, same-student chặn, group-full cần xác nhận, overlap cũ, wrapper `findConflict`, chuẩn hóa địa điểm.
- `tests/storage.test.mjs` — migrate v1→v2 (A1→A1, A2→A, B1_AT/B1/B2→B…), idempotent, backup trước migrate, JSON hỏng → key backup, `saveData` sau migrate, spread `slotId`. Dùng stub `globalThis.localStorage`.
- `tests/courseProgress.test.mjs` — 2 ngưỡng, phút nguyên, 34h/239km, priorProgress, km=0, hạn khóa tính cả ngày đầu.
- `tests/generator.test.mjs` — dryRun không ghi, khóa `slotId|plannedDate`, `batchId`, undo giữ buổi không-planned, mảng làm việc, ép từ ngày.

Module logic thuần không dùng DOM để test được bằng Node; riêng `storage.js` test qua stub localStorage.

---

## Tiêu chí nghiệm thu

1. Migrate v1 (`B1_AT/B1/B2/A1/A2/C`) → `B_AT/B_MT/B_MT/A1/A/OTHER`, `version=2`, backup key tồn tại, `saveData` ngay, reload idempotent; JSON hỏng → chuỗi gốc ở key backup.
2. Khôi phục file v1 → qua `migrate()` → v2.
3. **Sân 34h/239km → Đủ kiểm tra ✓, Chương trình tối thiểu ✗**; 34h/119km → cả 2 ✗; 34h/240km → cả 2 ✓. Đường 1200p/810km → đủ kiểm tra; 2400p/810 → cả 2 đạt.
4. `priorProgress` cộng đúng; km=0 nhắc ở LessonLog và khối tiến độ; có ghi chú "Chưa tính giờ lý thuyết".
5. Hạn khóa 90 ngày từ 01/11 → hạn cuối **29/01** (tính cả ngày đầu); "còn N" đếm cả 2 đầu.
6. Cùng học viên cùng khung → chặn; overlap rest → chặn; nhóm đầy → cảnh báo + xác nhận rồi vẫn lưu; 2 khóa khác nhau → báo trùng cũ; địa điểm `"Sân A"` và `"  sân   a "` coi là cùng.
7. Wrapper `findConflict()` vẫn trả `lesson|null`.
8. Sinh lịch: dryRun không ghi; slotId|plannedDate chống trùng; sửa `date` không tạo trùng; undo chỉ xóa `planned` và báo số giữ; mặc định hôm nay/4 tuần; ép từ ngày quá khứ về hôm nay; >100 buổi xác nhận; đường trường vi phạm vẫn tạo + liệt kê; nhóm đầy liệt kê trong báo cáo.
9. `npm test` (node --test) all pass; `npm run build` + `npm run lint` sạch; browser test ≥25 check; test trên tunnel.

---

## Còn 2 điểm nhỏ cần chốt (có mặc định)

1. **Key backup khi JSON hỏng**: tôi dùng `'laixe_backup_json_hong'` (chuỗi raw), tách riêng `'laixe_pre_v2_backup'` (object v1). Muốn gộp chung 1 key không?
2. **Nhóm đầy khi sinh tự động**: dryRun đã là bước xác nhận; tôi cho **vẫn tạo vượt groupMax** và liệt kê trong báo cáo. Đúng ý bạn chứ?

> Nói **"tiếp tục"** = duyệt Rev 3 với 2 mặc định trên, tôi bắt đầu code theo thứ tự A→B→C→D→tự động.
