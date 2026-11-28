import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useData } from '../store/useData.js'
import { COURSE_TYPES, STUDENT_STATUS, STUDENT_STATUS_COLORS, MISTAKES, LESSON_TYPES } from '../lib/constants.js'
import { formatDateVN } from '../lib/date.js'
import { formatVND } from '../lib/money.js'
import EmptyState from '../components/EmptyState.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import PaymentForm from '../components/PaymentForm.jsx'
import ProgressCard from '../components/ProgressCard.jsx'
import StudentWeeklySlots from '../components/StudentWeeklySlots.jsx'

export default function StudentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getStudent, deleteStudent, updateStudent, totalPaid, debt, studentStats, lessons, payments } = useData()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)

  const student = getStudent(id)
  if (!student) {
    return <div className="py-8 text-center text-gray-500">Không tìm thấy học viên.</div>
  }

  const stats = studentStats(id)
  const d = debt(id)
  const paid = totalPaid(id)
  const license = COURSE_TYPES.find(l => l.id === student.courseType)
  const statusInfo = STUDENT_STATUS.find(s => s.id === student.status)

  // Buổi học của học viên, mới nhất trước
  const studentLessons = lessons
    .filter(l => l.studentId === id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))

  // Các khoản thu của riêng học viên, mới nhất trước
  const studentPayments = payments
    .map((p, index) => ({ p, index }))
    .filter(item => item.p.studentId === id)
    .sort((a, b) => (b.p.date || '').localeCompare(a.p.date || '') || b.index - a.index)
    .map(item => item.p)

  // Đếm lỗi hay gặp (chỉ buổi done) - top 5
  const mistakeCount = {}
  studentLessons.filter(l => l.status === 'done').forEach(l => {
    (l.mistakes || []).forEach(mid => { mistakeCount[mid] = (mistakeCount[mid] || 0) + 1 })
  })
  const topMistakes = Object.entries(mistakeCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([mid, count]) => ({ ...MISTAKES.find(m => m.id === mid), count }))
    .filter(m => m.id)

  function handleDelete() {
    deleteStudent(id)
    navigate('/students')
  }

  return (
    <div className="py-4 space-y-4">
      {/* Đầu trang: tên, hạng, SĐT (gọi được), trạng thái */}
      <div className="card">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900">{student.fullName}</h1>
            <p className="text-sm text-gray-500 mt-1">{license?.label || student.courseType}</p>
            <a href={`tel:${student.phone}`} className="text-primary font-medium block mt-1">{student.phone}</a>
          </div>
          <span className={`px-3 py-1 text-sm rounded-full flex-shrink-0 ${STUDENT_STATUS_COLORS[student.status]}`}>
            {statusInfo?.label || student.status}
          </span>
        </div>
        {/* Nút Sửa / Xóa đặt ngay dưới thông tin để nhìn là thấy, không cần cuộn */}
        <div className="flex gap-3 pt-3 mt-3 border-t border-gray-100">
          <Link to={`/students/${id}/edit`} className="btn-secondary flex-1 text-center">Sửa</Link>
          <button onClick={() => setConfirmOpen(true)} className="btn-danger flex-1">Xóa</button>
        </div>
      </div>

      {/* Khối thống kê */}
      <div className="card">
        <h2 className="text-sm font-medium text-gray-500 mb-3">Thống kê</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Buổi đã học" value={stats.doneCount} />
          <Stat label="Tổng km" value={stats.totalKm} />
          <Stat label="Tổng giờ" value={stats.totalHours} />
          <Stat label="Sao TB" value={stats.avgRating || '—'} />
        </div>
      </div>

      {/* Khối học phí */}
      <div className="card">
        <h2 className="text-sm font-medium text-gray-500 mb-3">Học phí</h2>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-600">Tổng phí</span><span className="font-medium">{formatVND(student.totalFee)}</span></div>
          <div className="flex justify-between"><span className="text-gray-600">Đã đóng</span><span className="font-medium text-success">{formatVND(paid)}</span></div>
          <div className="flex justify-between"><span className="text-gray-600">{d > 0 ? 'Còn nợ' : d < 0 ? 'Đóng dư' : 'Đã đủ'}</span><span className={`font-medium ${d > 0 ? 'text-danger' : 'text-gray-700'}`}>{formatVND(Math.abs(d))}</span></div>
        </div>
        <button onClick={() => setPayOpen(true)} className="btn-primary w-full mt-3">Thu tiền</button>
      </div>

      {/* Lịch cố định phục vụ tạo lịch tự động */}
      <StudentWeeklySlots
        student={student}
        onSave={weeklySlots => updateStudent(id, { weeklySlots })}
      />

      {/* Tiến độ so với chương trình tối thiểu */}
      <ProgressCard
        student={student}
        lessons={lessons}
        onSave={priorProgress => updateStudent(id, { priorProgress })}
      />

      {/* Lịch sử đóng tiền của riêng học viên */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-gray-500">Lịch sử đóng tiền</h2>
          <Link to="/payments" className="text-xs text-primary">Xem tất cả</Link>
        </div>
        {studentPayments.length === 0 ? (
          <p className="text-sm text-gray-400">Chưa có khoản thu nào.</p>
        ) : (
          <div className="space-y-2">
            {studentPayments.slice(0, 5).map(p => (
              <div key={p.id} className="flex items-start justify-between gap-3 pb-2 border-b border-gray-100 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-success">{formatVND(p.amount)}</p>
                  <p className="text-xs text-gray-500">
                    {formatDateVN(p.date)} • {p.method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'}{p.note ? ` • ${p.note}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Khối lỗi hay gặp */}
      <div className="card">
        <h2 className="text-sm font-medium text-gray-500 mb-3">Lỗi hay gặp</h2>
        {topMistakes.length === 0 ? (
          <p className="text-sm text-gray-400">Chưa có dữ liệu lỗi (cần ghi nhật ký buổi học).</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {topMistakes.map(m => (
              <span key={m.id} className="px-3 py-1 text-sm rounded-full bg-orange-100 text-orange-800">{m.label} ({m.count})</span>
            ))}
          </div>
        )}
      </div>

      {/* Danh sách buổi học gần đây */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-gray-500">Buổi học gần đây</h2>
          <Link to="/schedule" className="text-xs text-primary">Xem lịch</Link>
        </div>
        {studentLessons.length === 0 ? (
          <EmptyState icon="📅" title="Chưa có buổi học" description="Vào Lịch để thêm buổi học cho học viên này." />
        ) : (
          <div className="space-y-2">
            {studentLessons.slice(0, 10).map(l => {
              const type = LESSON_TYPES.find(t => t.id === l.type)
              // Lỗi: hiển thị tối đa 3, còn lại +N
              const lessonMistakes = (l.mistakes || []).map(mid => MISTAKES.find(m => m.id === mid)).filter(Boolean)
              const shownMistakes = lessonMistakes.slice(0, 3)
              const extraCount = lessonMistakes.length - shownMistakes.length
              return (
                <Link key={l.id} to={`/lessons/${l.id}/log`} className="card block p-3 active:scale-[0.99] transition-transform">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">{formatDateVN(l.date)} - {l.startTime}</p>
                      <p className="text-xs text-gray-500">{type?.label}{l.status === 'done' ? ` • ${l.km} km` : ''}</p>
                    </div>
                    {l.rating > 0 && (
                      <span className="text-xs text-yellow-500 flex-shrink-0">{'★'.repeat(l.rating)}</span>
                    )}
                  </div>
                  {/* Lỗi: tối đa 3, còn lại +N */}
                  {shownMistakes.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {shownMistakes.map(m => (
                        <span key={m.id} className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-700">{m.label}</span>
                      ))}
                      {extraCount > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">+{extraCount}</span>
                      )}
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        )}
      </div>

      {/* Form thu tiền khóa sẵn học viên đang xem */}
      <PaymentForm
        key={`detail-${id}-${payOpen}`}
        open={payOpen}
        onClose={() => setPayOpen(false)}
        studentId={id}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Xóa học viên"
        message={`Xóa "${student.fullName}" sẽ xóa luôn cả buổi học và học phí liên quan. Bạn chắc chắn?`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

// Ô thống kê nhỏ
function Stat({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <p className="text-lg font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  )
}
