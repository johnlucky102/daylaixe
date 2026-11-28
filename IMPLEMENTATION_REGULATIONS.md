# Triển khai Rev 3 — Quy định đào tạo & tạo lịch tự động

Đã code theo Rev 3 đã duyệt. Chưa commit/push lên GitHub.

## A. Dữ liệu & migrate

- `lib/constants.js`: thay `LICENSE_CLASSES` bằng `COURSE_TYPES` (B_AT, B_MT, C1, A1, A, B1, OTHER) + `COURSE_RULES` lưu phút (`minMin`).
- `lib/storage.js`: `CURRENT_VERSION = 2`; migrate `B1_AT→B_AT, B1→B_MT, B2→B_MT, A1→A1, A2→A, còn lại OTHER`; thêm `courseStartDate`, `priorProgress` (deep-merge), `weeklySlots`/`slotId` (sửa thứ tự spread), `slotId/plannedDate/batchId` cho lesson. `loadData()` backup bản gốc trước migrate, `saveData()` ngay sau migrate, JSON hỏng → chép chuỗi gốc sang `laixe_backup_json_hong`.
- Cập nhật `Students.jsx`, `StudentForm.jsx`, `StudentDetail.jsx`, `export.js`, `BackupCard`, `DeleteDataCard` (không còn alias `LICENSE_CLASSES`, backup/reset ghi version 2).
- `DataContext`: thêm `addLessons(array)`, `deleteLessonsByBatch(batchId)` (chỉ xóa buổi `planned`, trả `{deleted, kept}`), expose `checkLessonSlot`, giữ `findConflict` wrapper.

## B. Tiến độ

- `lib/courseProgress.js`: `computeProgress`, `courseDeadline` (`maxDays-1`, tính cả ngày đầu), `daysUntilDeadline`, `formatMinutes`. 2 ngưỡng: chương trình tối thiểu / đủ kiểm tra; so sánh phút nguyên; 50% km sân = 120 km.
- `components/ProgressCard.jsx`: bảng 3 dòng (Sân/Đường/Cabin) kèm 2 cột ngưỡng; 34h/239km → Đủ kiểm tra ✓ / Chương trình tối thiểu ✗; ô "Giờ/km đã học trước đó"; nhắc km=0; ghi chú "Chưa tính giờ lý thuyết...".
- `LessonForm`: banner vàng khi xếp sau hạn khóa (không chặn). `LessonLog`: nhắc km=0.

## C. checkLessonSlot

- `lib/schedule.js`: tách **mates/rest**, check rest trước (same-student + overlap = chặn), rồi xét mates; chuẩn hóa địa điểm; bỏ qua `cancelled/noshow`. Cùng học viên = chặn; nhóm đầy = `needsConfirm` (cảnh báo + xác nhận). `findConflict` giữ wrapper trả `lesson|null`.
- `LessonForm` dùng hàm mới, hiện "Sa hình nhóm: x/y", xác nhận khi nhóm đầy.

## D. Đường trường

- `lib/lessonRules.js`: `checkRoadWarnings` (5–240 phút, tổng ngày >600, cách <15 phút). Hiện hộp vàng trong `LessonForm`, vẫn cho lưu.

## Tạo lịch tự động

- `components/StudentWeeklySlots.jsx`: khung giờ cố định trên trang học viên (slotId do `newId()`).
- `components/AutoScheduleModal.jsx`: từ ngày mặc định hôm nay (ép ≥ hôm nay), mặc định 4 tuần, luôn dryRun, xác nhận >100 buổi, báo cáo (tạo/trùng/quá hạn/tồn tại/nhóm đầy/cảnh báo đường trường), hoàn tác theo `batchId`.
- `generateSchedule`: dùng mảng làm việc, khóa `slotId|plannedDate`, lưu `plannedDate` bất biến, đường trường vi phạm **vẫn tạo + liệt kê**. Lô gần đây lưu trong sessionStorage để hoàn tác sau khi reload.

## Kiểm tra

- `npm run build`: pass (PWA generated).
- `npm run lint`: **0 error**.
- `npm test` (`node --test`, 4 file / 29 test): **29/29 pass**.
- Browser (Chromium 390×780): **24/24 check pass** — migrate v1→v2 + backup, 34h/239km 2 ngưỡng, lịch cố định có slotId, dryRun không ghi, tạo buổi có batchId/plannedDate, hoàn tác giữ buổi cũ, banner quá hạn.
- Tunnel `https://match-cells-education-fine.trycloudflare.com`: HTTP 200.

Thiết kế: `DESIGN_UPDATE_REGULATIONS.md` (Rev 3). Dữ liệu test nằm trong localStorage của trình duyệt trên tunnel; dùng **Cài đặt → Xóa toàn bộ dữ liệu** để reset.
