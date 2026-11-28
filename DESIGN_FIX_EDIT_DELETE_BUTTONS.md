# Thiết kế fix: Nút **Sửa / Xóa** học viên bị che bởi thanh điều hướng

> **Chỉ thiết kế — chưa sửa code.** Chờ bạn review xác nhận mới thực hiện.

---

## 1. Vấn đề bạn đang gặp

Trang **chi tiết học viên** (`/students/:id`) có cụm 2 nút **Sửa** và **Xóa** nằm ở **cuối cùng** của trang, sau phần "Buổi học gần đây". Khi cuộn xuống đáy, 2 nút này nằm đúng vào vùng bị **thanh điều hướng cố định** (Hôm nay / Học viên / Lịch / Học phí / Cài đặt) che lên — nên bạn thấy một phần màu đỏ (nút Xóa) ló ra ngay trên thanh nav như ảnh chụp, nhưng không bấm được / không thấy rõ.

---

## 2. Nguyên nhân gốc (đã đo trực tiếp trong trình duyệt)

Đo bằng headless Chromium ở khung hình 390×780, trên dữ liệu mẫu có 1 học viên + 1 buổi học:

| Đối tượng | Giá trị đo được |
|---|---|
| `main` padding-bottom thực tế | **0px** |
| Chiều cao thanh nav cố định | **61px**, nằm ở `top: 719` (đáy màn hình) |
| Vị trí nút Sửa/Xóa sau khi cuộn xuống đáy | `top: 716`, `bottom: 764` → **bị nav che (`coveredByNav: true`)** |
| `main` khi bỏ class `safe-bottom` | padding-bottom = **96px** (= `pb-24`, đủ cao để nút clearance nav) |

**Kết luận:** Trong `Layout.jsx`, thẻ `<main>` mang **cả 2 class** `pb-24` và `safe-bottom`:

```jsx
<main className="flex-1 overflow-y-auto pb-24 px-4 safe-bottom">
```

- `pb-24` → `padding-bottom: 6rem` (96px) — đủ để đẩy nội dung lên khỏi nav 61px.
- `.safe-bottom` (định nghĩa trong `src/index.css`, `@layer utilities`) → `padding-bottom: env(safe-area-inset-bottom)`.

Cả hai đều là selector 1 class (cùng độ ưu tiên), và `.safe-bottom` được Tailwind phát ra **sau** `pb-24` nên **ghi đè** lại nó. Trên trình duyệt thường (không tai thỏ) `env(safe-area-inset-bottom) = 0px`, vì vậy padding-bottom thực tế của `main` bị collapse về **0px**. Hệ quả: nội dung cuối trang chạm sát đáy document và bị nav cố định chồng lên.

> Đây là lỗi CSS chung, không riêng trang học viên — mọi trang dài (Học phí, Cài đặt, Lịch, Nhắc lịch, thậm chí Home) đều có nguy cơ bị che ở phần cuối.

---

## 3. Phạm vi đề xuất sửa

| File | Thay đổi |
|---|---|
| `src/components/Layout.jsx` | Bỏ xung đột padding-bottom trên `<main>` (xem phương án bên dưới) |
| `src/index.css` | Thêm/chỉnh utility padding cuối cho vùng nội dung (phương án 1) |
| `src/pages/StudentDetail.jsx` | *(tuỳ chọn)* đưa cụm nút Sửa/Xóa lên đầu trang để dễ thấy hơn |

Không đụng tới: cấu trúc nav, routes, logic CRUD, dữ liệu localStorage, các step khác.

---

## 4. Phương án fix

### ✅ Phương án 1 — Khuyến nghị: tách riêng padding cuối, định nghĩa lại utility

Giữ `safe-bottom` cho đúng chỗ của nó (thanh nav), và tạo một utility riêng cho vùng nội dung đã **bao gồm cả safe-area**.

**`src/index.css`** — trong `@layer utilities`:

```css
/* Khoảng đệm cuối vùng nội dung: 96px ( clears nav 61px ) + vùng an toàn tai thỏ */
.app-content {
  padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
}

/* Giữ nguyên cho thanh nav */
.safe-bottom {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
```

**`src/components/Layout.jsx`**:

```jsx
<main className="flex-1 overflow-y-auto px-4 app-content">
  <div className="max-w-[600px] mx-auto w-full">
    <Outlet />
  </div>
</main>
```

→ Bỏ `pb-24` và `safe-bottom` khỏi `<main>`, thay bằng `app-content`. `<nav>` vẫn giữ `safe-bottom` như cũ.

**Ưu điểm:** đúng một chỗ, fix global cho mọi trang, vẫn hỗ trợ tai thỏ (safe-area được cộng thêm chứ không ghi đè). **Đây là phương án tôi đề xuất.**

### Phương án 2 — Tối thiểu (1 dòng)

Chỉ bỏ `safe-bottom` khỏi `<main>`, giữ nguyên `pb-24`:

```jsx
<main className="flex-1 overflow-y-auto pb-24 px-4">
```

**Ưu:** sửa 1 dòng, padding-bottom = 96px > nav 61px. **Nhược:** trên máy có tai thỏ, nav cao thêm ~34px (tổng ~95px) nên 96px chỉ vừa đủ, rất sát — kém bền. Phù hợp nếu bạn muốn thay đổi nhỏ nhất.

### 🔧 Cải tiến UX bổ sung (tuỳ chọn, nên làm cùng)

Dù đã fix padding, nút Sửa/Xóa vẫn nằm **cuối danh sách buổi học** — với học viên có nhiều buổi, bạn phải cuộn khá xa mới thấy. Đề xuất **đưa cụm nút lên đầu trang**, ngay dưới card thông tin học viên (cạnh tên / hạng / SĐT):

```
┌─────────────────────────────┐
│ Nguyễn Văn A        [Active]│
│ Hạng B2 · 0912345678        │
│ ─────────────────────────── │
│  [ Sửa ]      [ Xóa ]       │  ← cụm nút chuyển lên đây
└─────────────────────────────┘
   [Thống kê] [Học phí] [Lịch sử...] [Buổi học...]
```

- Giữ nguyên hành vi: **Sửa** = `Link` tới `/students/:id/edit`, **Xóa** = mở `ConfirmDialog`.
- Chỉ di chuyển vị trí JSX của khối `{/* Nút Sửa / Xóa */}` từ cuối `StudentDetail.jsx` lên sau card đầu trang.
- Lợi ích: nhìn là thấy, không cần cuộn; vẫn giữ padding fix ở trên để các trang khác không bị che.

---

## 5. Tiêu chí nghiệm thu (sau khi bạn duyệt và tôi thực hiện)

1. Compute style của `main` có `padding-bottom ≥ 61px + safe-area` (dự kiến `calc(96px + inset)`).
2. Ở khung hình 390×780, cuộn xuống đáy `/students/:id`: nút **Sửa** và **Xóa** **không** bị nav che, bấm được.
3. Thử cả 2 trường hợp: học viên **có ít buổi** và **có 10 buổi** — đều thấy nút.
4. Kiểm tra các trang dài khác (Học phí, Cài đặt, Lịch) không còn nội dung bị che ở đáy.
5. `npm run build` và `npm run lint` vẫn sạch (0 error).
6. Test tay trên link tunnel rằng bạn đang dùng.

---

## 6. Câu hỏi cho bạn trước khi thực hiện

1. Chọn **Phương án 1** (khuyến nghị) hay **Phương án 2** (tối thiểu)?
2. Có muốn luôn **đưa nút Sửa/Xóa lên đầu trang** (mục 4 - cải tiến UX) không, hay chỉ fixpadding để giữ nguyên vị trí cũ?

Trả lời (hoặc nói "tiếp tục" để dùng mặc định: **Phương án 1 + đưa nút lên đầu**), tôi mới bắt đầu sửa.
