import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useData } from '../store/useData.js'
import { LESSON_TYPES } from '../lib/constants.js'
import { formatDateVN, formatWeekdayVN } from '../lib/date.js'
import StarRating from '../components/StarRating.jsx'
import Field from '../components/Field.jsx'

// Danh sách lỗi
import { MISTAKES } from '../lib/constants.js'

export default function LessonLog() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lessons, students, updateLesson } = useData()
  const lesson = lessons.find(l => l.id === id)
  const student = lesson ? students.find(s => s.id === lesson.studentId) : null

  // State form - khởi tạo từ lesson hiện có
  const [status, setStatus] = useState(() => lesson?.status || 'planned')
  const [km, setKm] = useState(() => lesson?.status === 'done' ? (lesson.km || 0) : 0)
  const [actualMin, setActualMin] = useState(() => lesson?.status === 'done' ? (lesson.actualMin || lesson?.durationMin || 60) : (lesson?.durationMin || 60))
  const [mistakes, setMistakes] = useState(() => lesson?.status === 'done' ? (lesson.mistakes || []) : [])
  const [rating, setRating] = useState(() => lesson?.status === 'done' ? (lesson.rating || 0) : 0)
  const [note, setNote] = useState(() => lesson?.status === 'done' ? (lesson.note || '') : '')

  if (!lesson) {
    return <div className="py-8 text-center text-gray-500">Không tìm thấy buổi học.</div>
  }

  // Bật/tắt lỗi
  function toggleMistake(mid) {
    setMistakes(prev => prev.includes(mid) ? prev.filter(x => x !== mid) : [...prev, mid])
  }

  function handleSave() {
    const updates = { status }
    if (status === 'done') {
      updates.km = Number(km) || 0
      updates.actualMin = Number(actualMin) || 0
      updates.mistakes = mistakes
      updates.rating = rating
      updates.note = note
    }
    updateLesson(id, updates)
    // Quay về schedule đúng ngày của buổi học
    navigate(`/schedule?date=${lesson.date}`)
  }

  const type = LESSON_TYPES.find(t => t.id === lesson.type)

  return (
    <div className="py-4 space-y-4 pb-24">
      {/* Đầu trang: thông tin buổi (chỉ đọc) */}
      <div className="card">
        <h1 className="text-lg font-bold text-gray-900">{student?.fullName || 'Học viên'}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {formatWeekdayVN(lesson.date)}, {formatDateVN(lesson.date)} - {lesson.startTime}
        </p>
        <p className="text-sm text-gray-500">{type?.label} • {lesson.location || '—'}</p>
      </div>

      {/* 3 nút lớn chọn kết quả */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setStatus('done')}
          className={`py-4 rounded-lg font-medium text-sm ${status === 'done' ? 'bg-success text-white' : 'bg-gray-100 text-gray-700'}`}
        >
          Đã học
        </button>
        <button
          onClick={() => setStatus('noshow')}
          className={`py-4 rounded-lg font-medium text-sm ${status === 'noshow' ? 'bg-warning text-white' : 'bg-gray-100 text-gray-700'}`}
        >
          Học viên vắng
        </button>
        <button
          onClick={() => setStatus('cancelled')}
          className={`py-4 rounded-lg font-medium text-sm ${status === 'cancelled' ? 'bg-gray-600 text-white' : 'bg-gray-100 text-gray-700'}`}
        >
          Hủy buổi
        </button>
      </div>

      {/* Form chi tiết khi chọn "Đã học" */}
      {status === 'done' && (
        <div className="space-y-4">
          {/* Số km */}
          <div>
            <label className="label">Số km</label>
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={km}
                onChange={e => setKm(e.target.value)}
                className="input-field"
                min="0"
              />
              <button type="button" onClick={() => setKm(Number(km) + 5)} className="btn-secondary px-3">+5</button>
              <button type="button" onClick={() => setKm(Number(km) + 10)} className="btn-secondary px-3">+10</button>
            </div>
            {Number(km) === 0 && (lesson?.type === 'sahinh' || lesson?.type === 'duongtruong') && (
              <p className="text-xs text-warning mt-1">Km đang bằng 0. Nếu đã chạy xe, hãy cập nhật để tiến độ đúng.</p>
            )}
          </div>

          {/* Thời gian thực tế */}
          <div>
            <label className="label">Thời gian thực tế (phút)</label>
            <input
              type="number"
              inputMode="numeric"
              value={actualMin}
              onChange={e => setActualMin(e.target.value)}
              className="input-field"
              min="0"
            />
          </div>

          {/* Chọn lỗi - lưới chip */}
          <div>
            <label className="label">Lỗi mắc phải (chọn nhiều)</label>
            <div className="flex flex-wrap gap-2">
              {MISTAKES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMistake(m.id)}
                  className={`px-3 py-2 rounded-full text-sm ${
                    mistakes.includes(m.id) ? 'bg-danger text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Đánh giá sao */}
          <div>
            <label className="label">Đánh giá buổi học</label>
            <StarRating value={rating} onChange={setRating} />
          </div>

          {/* Ghi chú */}
          <Field label="Ghi chú" type="textarea" value={note} onChange={setNote} placeholder="Ghi chú thêm..." />
        </div>
      )}

      {/* Nút Lưu cố định dưới */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 safe-bottom z-40">
        <div className="max-w-[600px] mx-auto">
          <button onClick={handleSave} className="btn-primary w-full">Lưu nhật ký</button>
        </div>
      </div>
    </div>
  )
}
