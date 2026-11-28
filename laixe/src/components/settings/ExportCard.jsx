import { useState } from 'react'
import { useData } from '../../store/useData.js'
import { toCSV, downloadCSV } from '../../lib/csv.js'
import { todayStr } from '../../lib/date.js'
import {
  STUDENT_COLUMNS, LESSON_COLUMNS, PAYMENT_COLUMNS,
  buildStudentRows, buildLessonRows, buildPaymentRows,
} from '../../lib/export.js'
import Toast from '../Toast.jsx'

// Khối 4: xuất CSV cho Excel
export default function ExportCard() {
  const { students, lessons, payments, getStudent, totalPaid, debt, studentStats } = useData()
  const [toast, setToast] = useState('')

  const ngay = todayStr()

  function exportStudents() {
    const rows = buildStudentRows({ students, totalPaid, debt, studentStats })
    downloadCSV(`laixe-hoc-vien-${ngay}.csv`, toCSV(rows, STUDENT_COLUMNS))
    setToast(`Đã xuất ${rows.length} học viên`)
  }

  function exportLessons() {
    const rows = buildLessonRows({ lessons, getStudent })
    downloadCSV(`laixe-buoi-hoc-${ngay}.csv`, toCSV(rows, LESSON_COLUMNS))
    setToast(`Đã xuất ${rows.length} buổi học`)
  }

  function exportPayments() {
    const rows = buildPaymentRows({ payments, getStudent })
    downloadCSV(`laixe-hoc-phi-${ngay}.csv`, toCSV(rows, PAYMENT_COLUMNS))
    setToast(`Đã xuất ${rows.length} khoản thu`)
  }

  return (
    <section className="card">
      <h2 className="font-bold text-gray-900 mb-3">4. Xuất Excel (CSV)</h2>
      <p className="text-sm text-gray-500 mb-3">File CSV mở được bằng Excel, giữ nguyên dấu tiếng Việt.</p>
      <div className="grid grid-cols-3 gap-2">
        <button onClick={exportStudents} className="btn-secondary text-sm px-2">Học viên</button>
        <button onClick={exportLessons} className="btn-secondary text-sm px-2">Buổi học</button>
        <button onClick={exportPayments} className="btn-secondary text-sm px-2">Học phí</button>
      </div>
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
  )
}
