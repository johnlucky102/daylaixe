# Fix: nút Sửa / Xóa học viên bị che bởi bottom nav

Đã thực hiện theo phương án mặc định đã duyệt: **Phương án 1 + đưa nút lên đầu trang**.

## Nguyên nhân
`Layout.jsx` gán cả `pb-24` lẫn `safe-bottom` cho `<main>`. Utility `.safe-bottom` (`padding-bottom: env(safe-area-inset-bottom)`) được phát ra sau nên ghi đè `pb-24` (96px) → padding-bottom thực tế = **0px**. Nội dung cuối trang (cụm nút Sửa/Xóa) bị thanh nav cố định (61px) chồng lên — đo được tại khung 390×780: nút `top:716–764`, nav `top:719`.

## Thay đổi

| File | Nội dung |
|---|---|
| `src/index.css` | Thêm utility `.app-content { padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px)) }`; giữ `.safe-bottom` riêng cho nav, thêm fallback `0px` |
| `src/components/Layout.jsx` | `<main>` bỏ `pb-24` + `safe-bottom`, dùng `app-content` |
| `src/pages/StudentDetail.jsx` | Chuyển cụm nút **Sửa / Xóa** từ cuối trang lên ngay dưới card thông tin học viên (có đường kẻ ngăn, hành vi giữ nguyên) |

## Kiểm tra

- `npm run build`: pass (PWA output generated)
- `npm run lint`: **0 error**
- Browser (headless Chromium 390×780): **10/10 checks pass**
  - Nút Sửa/Xóa nhìn thấy ngay khi mở trang, với 1 và với 10 buổi học
  - padding `main` = 96px > nav 61px; nội dung cuối không bị che
  - Các trang `/settings`, `/payments`, `/schedule` không còn nội dung bị che ở đáy
  - Nút **Sửa** điều hướng đúng tới `/students/s1/edit`
- Tunnel `https://match-cells-education-fine.trycloudflare.com`: HTTP 200, vẫn dùng được để test.

Thiết kế chi tiết: `DESIGN_FIX_EDIT_DELETE_BUTTONS.md`. Chưa commit/push lên GitHub.
