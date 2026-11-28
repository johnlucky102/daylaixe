// Định dạng tiền VND

// 1500000 -> "1.500.000 đ"
export function formatVND(n) {
  if (n === undefined || n === null) return '0 đ'
  const num = Number(n)
  if (isNaN(num)) return '0 đ'
  return num.toLocaleString('vi-VN') + ' đ'
}

// "1.500.000 đ" -> 1500000
export function parseMoney(str) {
  if (!str) return 0
  return Number(str.replace(/[^\d]/g, '')) || 0
}