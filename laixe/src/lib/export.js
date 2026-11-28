// Dựng dữ liệu xuất CSV (dùng với toCSV/downloadCSV trong lib/csv.js)

import {
  COURSE_TYPES, STUDENT_STATUS, LESSON_TYPES, LESSON_STATUS, MISTAKES,
} from './constants.js'
import { formatDateVN } from './date.js'

export const STUDENT_COLUMNS = [
  { key: 'fullName', header: 'Họ tên' },
  { key: 'phone', header: 'SĐT' },
  { key: 'courseType', header: 'Khóa học' },
  { key: 'startDate', header: 'Ngày bắt đầu' },
  { key: 'courseStartDate', header: 'Ngày bắt đầu khóa' },
  { key: 'totalFee', header: 'Tổng học phí' },
  { key: 'paid', header: 'Đã đóng' },
  { key: 'debt', header: 'Còn nợ' },
  { key: 'doneCount', header: 'Số buổi đã học' },
  { key: 'totalKm', header: 'Tổng km' },
  { key: 'status', header: 'Trạng thái' },
]

export const LESSON_COLUMNS = [
  { key: 'date', header: 'Ngày' },
  { key: 'startTime', header: 'Giờ' },
  { key: 'studentName', header: 'Học viên' },
  { key: 'type', header: 'Loại buổi' },
  { key: 'status', header: 'Trạng thái' },
  { key: 'km', header: 'Km' },
  { key: 'actualMin', header: 'Số phút' },
  { key: 'mistakes', header: 'Lỗi' },
  { key: 'rating', header: 'Sao' },
  { key: 'note', header: 'Ghi chú' },
]

export const PAYMENT_COLUMNS = [
  { key: 'date', header: 'Ngày' },
  { key: 'studentName', header: 'Học viên' },
  { key: 'amount', header: 'Số tiền' },
  { key: 'method', header: 'Hình thức' },
  { key: 'note', header: 'Ghi chú' },
]

const labelOf = (list, id) => list.find(x => x.id === id)?.label || id || ''

export function buildStudentRows({ students, totalPaid, debt, studentStats }) {
  return students.map(s => {
    const stats = studentStats(s.id)
    return {
      fullName: s.fullName || '',
      phone: s.phone || '',
      courseType: labelOf(COURSE_TYPES, s.courseType),
      startDate: formatDateVN(s.startDate),
      courseStartDate: formatDateVN(s.courseStartDate),
      totalFee: Number(s.totalFee || 0),
      paid: totalPaid(s.id),
      debt: debt(s.id),
      doneCount: stats.doneCount,
      totalKm: stats.totalKm,
      status: labelOf(STUDENT_STATUS, s.status),
    }
  })
}

export function buildLessonRows({ lessons, getStudent }) {
  return lessons.map(l => ({
    date: formatDateVN(l.date),
    startTime: l.startTime || '',
    studentName: getStudent(l.studentId)?.fullName || '',
    type: labelOf(LESSON_TYPES, l.type),
    status: labelOf(LESSON_STATUS, l.status),
    km: Number(l.km || 0),
    actualMin: Number(l.actualMin || 0),
    mistakes: (l.mistakes || []).map(id => labelOf(MISTAKES, id)).filter(Boolean).join(', '),
    rating: Number(l.rating || 0),
    note: l.note || '',
  }))
}

export function buildPaymentRows({ payments, getStudent }) {
  return payments.map(p => ({
    date: formatDateVN(p.date),
    studentName: getStudent(p.studentId)?.fullName || '',
    amount: Number(p.amount || 0),
    method: p.method === 'transfer' ? 'Chuyển khoản' : 'Tiền mặt',
    note: p.note || '',
  }))
}
