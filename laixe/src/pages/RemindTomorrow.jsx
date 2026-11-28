import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../store/useData.js'
import { addDays, formatDateVN, formatWeekdayVN, todayStr } from '../lib/date.js'
import { LESSON_TYPES } from '../lib/constants.js'
import { buildLessonReminder, openSms, openZalo } from '../lib/reminder.js'
import EmptyState from '../components/EmptyState.jsx'
import ReminderModal from '../components/ReminderModal.jsx'
import Toast from '../components/Toast.jsx'

// Nhắn nhắc hàng loạt các buổi học ngày mai
export default function RemindTomorrow() {
  const { lessons, settings, getStudent } = useData()
  const [sentIds, setSentIds] = useState(() => new Set())
  const [editLesson, setEditLesson] = useState(null)
  const [toast, setToast] = useState('')

  const ngayMai = addDays(todayStr(), 1)
  const ds = lessons
    .filter(l => l.date === ngayMai && l.status === 'planned')
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  function markSent(id) {
    setSentIds(prev => new Set(prev).add(id))
  }

  async function handleZalo(lesson, student) {
    const tin = buildLessonReminder(lesson, student, settings)
    const result = await openZalo(student?.phone, tin)
    setToast(result.copied ? 'Đã sao chép, dán vào Zalo nhé' : 'Không sao chép được, hãy copy thủ công')
    if (result.opened) markSent(lesson.id)
  }

  function handleSms(lesson, student) {
    const tin = buildLessonReminder(lesson, student, settings)
    if (openSms(student?.phone, tin)) markSent(lesson.id)
    else setToast('Học viên chưa có số điện thoại')
  }

  return (
    <div className="py-4">
      <Link to="/" className="text-sm text-primary">← Quay lại</Link>
      <h1 className="text-xl font-bold text-gray-900 mt-3">Nhắn nhắc ngày mai</h1>
      <p className="text-sm text-gray-500 mt-1">{formatWeekdayVN(ngayMai)}, {formatDateVN(ngayMai)} • {ds.length} buổi</p>

      <div className="mt-4 space-y-3">
        {ds.length === 0 ? (
          <EmptyState icon="📭" title="Ngày mai chưa có buổi học nào" description="Vào Lịch để xếp buổi học cho ngày mai." />
        ) : ds.map(lesson => {
          const student = getStudent(lesson.studentId)
          const type = LESSON_TYPES.find(t => t.id === lesson.type)
          const daNhan = sentIds.has(lesson.id)
          return (
            <div key={lesson.id} className="card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{lesson.startTime} • {student?.fullName || 'Học viên'}</p>
                  <p className="text-xs text-gray-500 mt-1">{type?.label} • {lesson.location || '—'}</p>
                </div>
                {daNhan && <span className="text-xs text-success flex-shrink-0">✓ Đã nhắn</span>}
              </div>

              <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-2 mt-2 line-clamp-2">
                {buildLessonReminder(lesson, student, settings)}
              </p>

              <div className="grid grid-cols-3 gap-2 mt-3">
                <button onClick={() => handleZalo(lesson, student)} className="btn-primary text-sm px-2">Zalo</button>
                <button onClick={() => handleSms(lesson, student)} className="btn-secondary text-sm px-2">SMS</button>
                <button onClick={() => setEditLesson(lesson)} className="btn-secondary text-sm px-2">✎ Sửa tin</button>
              </div>
            </div>
          )
        })}
      </div>

      {editLesson && (
        <ReminderModal
          key={`remind-${editLesson.id}-${!!editLesson}`}
          open={!!editLesson}
          onClose={() => setEditLesson(null)}
          phone={getStudent(editLesson.studentId)?.phone}
          studentName={getStudent(editLesson.studentId)?.fullName}
          initialMessage={buildLessonReminder(editLesson, getStudent(editLesson.studentId), settings)}
          title="Sửa tin nhắn"
          onSent={() => markSent(editLesson.id)}
        />
      )}
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
