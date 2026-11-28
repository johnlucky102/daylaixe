// Tiện ích xử lý chữ tiếng Việt

// Bỏ dấu tiếng Việt để tìm kiếm dễ hơn
// "Nguyễn Văn A" -> "Nguyen Van A"
export function removeAccents(str) {
  if (!str) return ''
  return str
    .normalize('NFD') // tách dấu khỏi chữ cái
    .replace(/[\u0300-\u036f]/g, '') // xóa các ký tự dấu
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
}

// Chuẩn hóa để tìm kiếm: bỏ dấu, chữ thường, xóa khoảng trắng thừa
export function normalizeSearch(str) {
  return removeAccents(str).toLowerCase().trim().replace(/\s+/g, ' ')
}