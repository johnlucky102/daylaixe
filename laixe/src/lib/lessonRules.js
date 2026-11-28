// Cảnh báo riêng cho buổi đường trường (không chặn lưu)

import { timeToMinutes } from './date.js'

const INACTIVE = new Set(['cancelled', 'noshow'])

export function checkRoadWarnings({ lessons, studentId, date, startTime, durationMin, excludeLessonId = null }) {
  const warnings = []
  const dur = Number(durationMin) || 0

  if (dur < 5 || dur > 240) {
    warnings.push('Thời lượng đường trường nên nằm trong 5–240 phút')
  }

  const others = (Array.isArray(lessons) ? lessons : []).filter(l =>
    l.studentId === studentId && l.type === 'duongtruong' && l.date === date &&
    !INACTIVE.has(l.status) && l.id !== excludeLessonId)
  const total = others.reduce((sum, l) => sum + (Number(l.durationMin) || 0), 0) + dur
  if (total > 600) {
    warnings.push(`Tổng đường trường ngày này sẽ là ${total} phút (khuyến nghị tối đa 600)`)
  }

  const start = timeToMinutes(startTime)
  const end = start + dur
  for (const l of others) {
    const ls = timeToMinutes(l.startTime)
    const le = ls + (Number(l.durationMin) || 0)
    const gap = ls >= end ? ls - end : (le <= start ? start - le : 0)
    if (gap < 15) {
      warnings.push(`Cách buổi đường trường lúc ${l.startTime} chưa tới 15 phút`)
    }
  }
  return warnings
}
