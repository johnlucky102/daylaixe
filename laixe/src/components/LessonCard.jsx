import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LESSON_TYPES, STATUS_COLORS } from '../lib/constants.js'
import { timeToMinutes, minutesToTime } from '../lib/date.js'
import { useData } from '../store/useData.js'
import { buildLessonReminder } from '../lib/reminder.js'
import ReminderModal from './ReminderModal.jsx'

// Thẻ buổi học dùng chung ở Trang chủ và Lịch
const STATUS_LABELS = {
  planned: 'Chưa học',
  done: 'Đã học',
  cancelled: 'Hủy',
  noshow: 'Vắng',
}

export default function LessonCard({ lesson, student, highlightId = null, onSent }) {
  const { settings } = useData()
  const [remindOpen, setRemindOpen] = useState(false)
  const end = minutesToTime(timeToMinutes(lesson.startTime) + lesson.durationMin)
  const type = LESSON_TYPES.find(t => t.id === lesson.type)
  const highlighted = highlightId === lesson.id

  return (
    <div className={`card p-3 ${highlighted ? 'ring-2 ring-primary' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-16">
          <p className="font-bold text-gray-900">{lesson.startTime}</p>
          <p className="text-xs text-gray-400">{end}</p>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{student?.fullName || 'Học viên'}</p>
          <p className="text-sm text-gray-500 truncate">{type?.label} • {lesson.location || '—'}</p>
        </div>
        <span className={`px-2 py-1 text-xs rounded-full flex-shrink-0 ${STATUS_COLORS[lesson.status]}`}>
          {STATUS_LABELS[lesson.status]}
        </span>
      </div>

      {highlighted && (
        <p className="text-xs text-primary font-medium mt-2">Buổi sắp tới</p>
      )}

      <div className="flex gap-2 mt-2">
        <Link to={`/lessons/${lesson.id}/log`} className="btn-primary flex-1 text-sm py-2">Ghi nhật ký</Link>
        <Link to={`/lessons/${lesson.id}/edit`} className="btn-secondary px-3 py-2 text-sm">Sửa</Link>
        <button onClick={() => setRemindOpen(true)} className="btn-secondary px-3 py-2 text-sm">Nhắn nhắc</button>
      </div>

      <ReminderModal
        key={`lesson-${lesson.id}-${remindOpen}`}
        open={remindOpen}
        onClose={() => setRemindOpen(false)}
        phone={student?.phone}
        studentName={student?.fullName}
        initialMessage={buildLessonReminder(lesson, student, settings)}
        onSent={() => onSent?.(lesson.id)}
      />
    </div>
  )
}
