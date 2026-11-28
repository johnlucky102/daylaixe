import { useState } from 'react'
import { useData } from '../store/useData.js'
import { generateSchedule } from '../lib/schedule.js'
import { todayStr, formatDateVN } from '../lib/date.js'
import Modal from './Modal.jsx'
import Toast from './Toast.jsx'

export default function AutoScheduleModal({ isOpen, onClose }) {
  const { students, lessons, addLessons, deleteLessonsByBatch, recentBatches, pushBatch, removeBatch } = useData()
  const [fromDate, setFromDate] = useState(todayStr())
  const [weeks, setWeeks] = useState(4)
  const [preview, setPreview] = useState(null)
  const [toast, setToast] = useState('')

  const slotStudents = students.filter(s => s.status === 'active' && (s.weeklySlots || []).length > 0)

  function handleDate(v) {
    setFromDate(v && v < todayStr() ? todayStr() : v)
    setPreview(null)
  }

  function handlePreview() {
    const date = fromDate && fromDate >= todayStr() ? fromDate : todayStr()
    setFromDate(date)
    setPreview(generateSchedule({ lessons, students, fromDate: date, weeks: Number(weeks) || 4 }))
  }

  function handleCreate() {
    if (!preview) return
    if (preview.report.created > 100 &&
        !window.confirm(`Sắp tạo ${preview.report.created} buổi (>100). Tiếp tục?`)) {
      return
    }
    const created = addLessons(preview.lessons)
    pushBatch({ batchId: preview.batchId, count: created.length })
    setToast(`Đã tạo ${created.length} buổi`)
    setPreview(null)
    onClose?.()
  }

  function handleUndo(batchId) {
    const r = deleteLessonsByBatch(batchId)
    removeBatch(batchId)
    setToast(`Đã xóa ${r.deleted} buổi chưa học; giữ lại ${r.kept} buổi đã ghi nhận`)
  }

  const r = preview?.report

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Tạo lịch tự động">
        <p className="text-sm text-gray-500 mb-3">
          Sinh buổi từ khung giờ cố định của {slotStudents.length} học viên đang học.
        </p>

        {slotStudents.length === 0 ? (
          <p className="text-sm text-gray-400">
            Chưa có học viên nào có lịch cố định. Vào chi tiết học viên để thêm khung giờ.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Từ ngày</label>
                <input
                  type="date" className="input-field"
                  value={fromDate} min={todayStr()}
                  onChange={e => handleDate(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Số tuần</label>
                <input
                  type="number" className="input-field" min="1" max="52"
                  value={weeks}
                  onChange={e => { setWeeks(e.target.value); setPreview(null) }}
                />
              </div>
            </div>

            <button type="button" onClick={handlePreview} className="btn-secondary w-full mt-3">
              Xem trước (không ghi dữ liệu)
            </button>

            {r && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm space-y-1">
                <p className="font-medium text-gray-900">Dự kiến: {r.created} buổi</p>
                <p className="text-gray-600">Trùng: {r.conflict} · Quá hạn: {r.overdue} · Đã tồn tại: {r.existing} · Nhóm đầy: {r.groupFull}</p>
                {r.overdueNames.length > 0 && (
                  <p className="text-xs text-gray-500">Quá hạn: {r.overdueNames.join(', ')}</p>
                )}
                {r.items.slice(0, 5).map((it, i) => (
                  <p key={i} className="text-xs text-gray-500">
                    {formatDateVN(it.date)} · {it.startTime} · {it.student}
                  </p>
                ))}
                {r.roadWarnings.length > 0 && (
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-xs font-medium text-yellow-800">Cảnh báo đường trường ({r.roadWarnings.length}):</p>
                    {r.roadWarnings.slice(0, 6).map((w, i) => (
                      <p key={i} className="text-xs text-yellow-800">
                        {formatDateVN(w.date)} {w.student} {w.startTime} — {w.warnings.join('; ')}
                      </p>
                    ))}
                  </div>
                )}
                <button type="button" onClick={handleCreate} className="btn-primary w-full mt-2">
                  Xác nhận tạo {r.created} buổi
                </button>
              </div>
            )}
          </>
        )}

        {recentBatches.length > 0 && (
          <div className="mt-4 pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-500 mb-2">Lần sinh gần đây</p>
            {recentBatches.map(b => (
              <div key={b.batchId} className="flex items-center justify-between text-xs py-1">
                <span className="text-gray-600">{b.count} buổi</span>
                <button type="button" onClick={() => handleUndo(b.batchId)} className="text-danger">
                  Hoàn tác
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </>
  )
}
