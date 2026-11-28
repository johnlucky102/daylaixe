// Soạn tin nhắn nhắc lịch và nhắc nợ, mở Zalo/SMS

import { formatDateVN } from './date.js'
import { formatVND } from './money.js'

// Thay biến trong template
function fillTemplate(template, vars) {
  return (template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] || '')
}

// Chuẩn hóa số điện thoại: chỉ giữ chữ số, 84 -> 0
export function normalizePhone(phone) {
  if (!phone) return ''
  const digits = String(phone).replace(/\D/g, '')
  if (digits.startsWith('84')) return '0' + digits.slice(2)
  return digits
}

// Soạn tin nhắc buổi học
export function buildLessonReminder(lesson, student, settings) {
  const vars = {
    ten: student?.fullName || '',
    gio: lesson?.startTime || '',
    ngay: formatDateVN(lesson?.date),
    diadiem: lesson?.location || settings?.defaultLocation || '',
    giaovien: settings?.teacherName || '',
  }
  return fillTemplate(settings?.reminderTemplate, vars)
}

// Soạn tin nhắc nợ
export function buildDebtReminder(student, debt, settings) {
  const vars = {
    ten: student?.fullName || '',
    sotien: formatVND(debt),
    giaovien: settings?.teacherName || '',
  }
  const template = 'Chào {ten}, em còn thiếu {sotien} học phí khóa lái xe. Em sắp xếp gửi thầy/cô giúp nhé, cảm ơn em.'
  return fillTemplate(template, vars)
}

// Sao chép vào clipboard (có fallback cho trình duyệt cũ / HTTP)
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

// Mở Zalo: copy tin nhắn rồi mở zalo.me
// Mở tab TRONG user gesture (trước khi await) để tránh bị popup blocker chặn
export async function openZalo(phone, message) {
  const normalized = normalizePhone(phone)
  if (!normalized) return { copied: false, opened: false }

  const win = window.open('about:blank', '_blank')
  const copied = await copyText(message)
  if (win) win.location.href = 'https://zalo.me/' + normalized
  return { copied, opened: !!win }
}

// Mở SMS với nội dung điền sẵn
export function openSms(phone, message) {
  const normalized = normalizePhone(phone)
  if (!normalized) return false
  window.location.href = `sms:${normalized}?body=${encodeURIComponent(message || '')}`
  return true
}
