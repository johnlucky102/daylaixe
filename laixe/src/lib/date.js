// Hàm tiện ích ngày giờ - dùng Date gốc, không dùng thư viện ngoài

// Trả về YYYY-MM-DD theo giờ địa phương
export function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Cộng/trừ ngày
export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + n)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Định dạng dd/mm/yyyy
export function formatDateVN(dateStr) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y}`
}

// Thứ trong tuần: Thứ Hai... Chủ nhật
export function formatWeekdayVN(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  const weekdays = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
  return weekdays[d.getDay()]
}

// "07:30" -> 450 (phút)
export function timeToMinutes(timeStr) {
  if (!timeStr) return 0
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

// 450 -> "07:30"
export function minutesToTime(minutes) {
  // Dùng modulo 24 để đúng khi qua ngày mới (vd 23:30 + 60 = 00:30)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// Kiểm tra 2 buổi học trùng giờ (bỏ qua cancelled)
// a, b: { date, startTime, durationMin, status }
export function isOverlap(a, b) {
  if (a.status === 'cancelled' || b.status === 'cancelled') return false
  if (a.date !== b.date) return false
  const aStart = timeToMinutes(a.startTime)
  const aEnd = aStart + a.durationMin
  const bStart = timeToMinutes(b.startTime)
  const bEnd = bStart + b.durationMin
  return aStart < bEnd && bStart < aEnd
}