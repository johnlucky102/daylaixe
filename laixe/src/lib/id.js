// Tạo ID ngẫu nhiên duy nhất
export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback cho trình duyệt cũ
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}