import { useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { useData } from '../store/DataContext.jsx'
import { LESSON_TYPES } from '../lib/constants.js'
import { todayStr, addDays } from '../lib/date.js'
import { removeAccents } from '../lib/text.js'
import Field from '../components/Field.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'

const DURATIONS = [45, 60, 90, 120]

export default function LessonForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { settings, students, lessons, addLesson, updateLesson, deleteLesson, findConflict } = useData()
  const isEdit = !!id
  const existing = isEdit ? lessons.find(l => l.id === id) : null

  // Học viên đang học, sắp xếp theo tên
  const activeStudents = students
    .filter(s => s.status === 'active')
    .sort((a, b) => removeAccents(a.fullName).localeCompare(removeAccents(b.fullName)))

  const [form, setForm] = useState(() => existing || {
    studentId: '',
    date: searchParams.get('date') || todayStr(),
    startTime: '07:00',
    durationMin: settings.defaultDurationMin || 60,
    type: 'sahinh',
    location: settings.defaultLocation || '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [repeat, setRepeat] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const setField = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    if (errors[key]) setErrors(e => ({ ...e, [key]: '' }))

  // Kiểm tra trùng giờ (real-time)
  const conflict = findConflict(form.date, form.startTime, Number(form.durationMin), isEdit ? id : null)
  const conflictStudent = conflict ? students.find(s => s.id === conflict.studentId) : null

  function validate() {
    const e = {}
    if (!form.studentId) e.studentId = 'Vui lòng chọn học viên'
    if (!form.date) e.date = 'Vui lòng chọn ngày'
    if (!form.startTime) e.startTime = 'Vui lòng chọn giờ bắt đầu'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return

    // Nếu trùng giờ, cần xác nhận thêm
    if (conflict && !window.confirm(`Trùng với buổi của ${conflictStudent?.fullName} lúc ${conflict.startTime}. Vẫn lưu?`)) {
      return
    }

    const data = { ...form, durationMin: Number(form.durationMin) }

    if (isEdit) {
      updateLesson(id, data)
      navigate('/schedule')
      return
    }

    // Thêm buổi chính
    addLesson(data)

    // Tính năng lặp lại: tạo N buổi tiếp theo, mỗi buổi cách 7 ngày
    if (repeat > 0) {
      let skipped = 0
      for (let i = 1; i <= repeat; i++) {
        const nextDate = addDays(form.date, i * 7)
        const c = findConflict(nextDate, form.startTime, Number(form.durationMin), null)
        if (c) {
          skipped++
        } else {
          addLesson({ ...data, date: nextDate })
        }
      }
      if (skipped > 0) {
        alert(`Đã bỏ qua ${skipped} buổi trùng giờ khi lặp lại.`)
      }
    }
    navigate('/schedule')
  }

  function handleCancelLesson() {
    if (isEdit) {
      updateLesson(id, { status: 'cancelled' })
      navigate('/schedule')
    }
  }

  function handleDelete() {
    deleteLesson(id)
    navigate('/schedule')

  return (
    <form onSubmit={handleSubmit} className="py-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">{isEdit ? 'Sửa buổi học' : 'Thêm buổi học'}</h1>

      <Field label="Học viên" required value={form.studentId} onChange={v => setField('studentId', v)} error={errors.studentId}>
        <option value="">— Chọn học viên —</option>
        {activeStudents.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
      </Field>

      <Field label="Ngày" required type="date" value={form.date} onChange={v => setField('date', v)} error={errors.date} />

      <Field label="Giờ bắt đầu" required type="time" value={form.startTime} onChange={v => setField('startTime', v)} error={errors.startTime} />

      {/* Thời lượng + chip chọn nhanh */}
      <div>
        <label className="label">Thời lượng (phút)</label>
        <input
          type="number"
          value={form.durationMin}
          onChange={e => setField('durationMin', e.target.value)}
          className="input-field mb-2"
          min="1"
        />
        <div className="flex gap-2">
          {DURATIONS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => setField('durationMin', d)}
              className={`px-3 py-1.5 rounded-full text-sm ${Number(form.durationMin) === d ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <Field label="Loại buổi" value={form.type} onChange={v => setField('type', v)}>
        {LESSON_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
      </Field>

      <Field label="Địa điểm" value={form.location} onChange={v => setField('location', v)} placeholder="Sân tập..." />

      <Field label="Ghi chú" type="textarea" value={form.note} onChange={v => setField('note', v)} />

      {/* Cảnh báo trùng giờ */}
      {conflict && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          ⚠️ Trùng với buổi của <strong>{conflictStudent?.fullName}</strong> lúc <strong>{conflict.startTime}</strong>
        </div>
      )}

      {/* Tính năng lặp lại - chỉ khi thêm mới */}
      {!isEdit && (
        <div className="card">
          <label className="label">Tạo thêm N buổi mỗi tuần vào cùng giờ</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="12"
              value={repeat}
              onChange={e => setRepeat(Number(e.target.value))}
              className="flex-1"
            />
            <span className="w-12 text-center font-medium">{repeat} buổi</span>
          </div>
          {repeat > 0 && (
            <p className="text-xs text-gray-500 mt-1">Sẽ tạo {repeat} buổi tiếp theo, mỗi buổi cách 7 ngày. Buổi trùng giờ sẽ bị bỏ qua.</p>
          )}
        </div>
      )}

      {/* Khi sửa: nút Hủy buổi + Xóa */}
      {isEdit && (
        <div className="flex gap-3">
          {existing?.status !== 'cancelled' && (
            <button type="button" onClick={handleCancelLesson} className="btn-secondary flex-1">Hủy buổi</button>
          )}
          <button type="button" onClick={() => setConfirmDelete(true)} className="btn-danger flex-1">Xóa</button>
        </div>
      )}

      {/* Nút cố định dưới */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 safe-bottom z-40">
        <div className="max-w-[600px] mx-auto flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">Hủy</button>
          <button type="submit" className="btn-primary flex-1">Lưu</button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Xóa buổi học"
        message="Xóa buổi học này? Hành động không thể hoàn tác."
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  )
}
  }

  // Nếu chưa có học viên nào → hướng dẫn
  if (students.length === 0) {
    return (
      <div className="py-4">
        <EmptyState
          icon="👥"
          title="Chưa có học viên nào"
          description="Cần thêm học viên trước khi xếp lịch."
          action={<Link to="/students/new" className="btn-primary">+ Thêm học viên</Link>}
        />
      </div>
    )
  }

  if (isEdit && !existing) {
    return <div className="py-8 text-center text-gray-500">Không tìm thấy buổi học.</div>
  }

  }
