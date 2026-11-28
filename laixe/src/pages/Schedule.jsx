import { useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useData } from '../store/DataContext.jsx'
import { todayStr, addDays, formatDateVN, formatWeekdayVN, timeToMinutes, minutesToTime } from '../lib/date.js'
import { LESSON_TYPES, STATUS_COLORS } from '../lib/constants.js'
import EmptyState from '../components/EmptyState.jsx'

export default function Schedule() {
  const { lessons, students, getStudent } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  // Ngày đang xem: lấy từ ?date= hoặc mặc định hôm nay
  const selectedDate = searchParams.get('date') || todayStr()

  function setDate(d) {
    setSearchParams({ date: d }, { replace: true })
  }

  // Dải 7 ngày của tuần chứa selectedDate (thứ Hai -> Chủ nhật)
  const weekDays = useMemo(() => {
    const d = new Date(selectedDate + 'T00:00:00')
    const dayOfWeek = d.getDay() // 0=CN, 1=T2
    const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
    const monday = addDays(selectedDate, offsetToMonday)
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  }, [selectedDate])

  // Buổi học của ngày đang chọn, sắp xếp theo giờ tăng dần
  const dayLessons = useMemo(() => {
    return lessons
      .filter(l => l.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [lessons, selectedDate])

  // Đếm số buổi mỗi ngày trong tuần
  const countByDate = useMemo(() => {
    const map = {}
    weekDays.forEach(d => { map[d] = 0 })
    lessons.forEach(l => {
      if (l.status !== 'cancelled' && map[l.date] !== undefined) map[l.date]++
    })
    return map
  }, [lessons, weekDays])

  const today = todayStr()

  return (
    <div className="py-4">
      {/* Thanh chọn ngày */}
      <div className="flex items-center gap-2 mb-3">
        <button onClick={() => setDate(addDays(selectedDate, -1))} className="w-10 h-12 rounded-lg bg-gray-200 text-xl text-gray-700 active:scale-95" aria-label="Hôm trước">‹</button>
        <div className="flex-1 text-center">
          <p className="font-medium text-gray-900">{formatWeekdayVN(selectedDate)}</p>
          <p className="text-sm text-gray-500">{formatDateVN(selectedDate)}</p>
        </div>
        <button onClick={() => setDate(addDays(selectedDate, 1))} className="w-10 h-12 rounded-lg bg-gray-200 text-xl text-gray-700 active:scale-95" aria-label="Hôm sau">›</button>
        <button onClick={() => setDate(today)} className="px-3 h-12 rounded-lg bg-primary text-white text-sm active:scale-95">Hôm nay</button>
      </div>

      <input
        type="date"
        value={selectedDate}
        onChange={e => setDate(e.target.value)}
        className="input-field mb-3"
        aria-label="Chọn ngày"
      />

      {/* Dải 7 ngày của tuần */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {weekDays.map(d => {
          const isSelected = d === selectedDate
          const isToday = d === today
          const count = countByDate[d] || 0
          const dayNum = new Date(d + 'T00:00:00').getDate()
          return (
            <button
              key={d}
              onClick={() => setDate(d)}
              className={`flex flex-col items-center justify-center py-2 rounded-lg text-sm transition-colors ${
                isSelected ? 'bg-primary text-white' : isToday ? 'bg-blue-100 text-primary' : 'bg-gray-100 text-gray-700'
              }`}
            >
              <span>{dayNum}</span>
              {count > 0 && (
                <span className={`text-xs mt-0.5 ${isSelected ? 'text-white' : 'text-primary'}`}>{count}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Danh sách buổi học của ngày */}
      {dayLessons.length === 0 ? (
        <EmptyState icon="📅" title="Hôm nay chưa có lịch" description="Bấm nút + để thêm buổi học." />
      ) : (
        <div className="space-y-2">
          {dayLessons.map(lesson => (
            <LessonCard key={lesson.id} lesson={lesson} student={getStudent(lesson.studentId)} />
          ))}
        </div>
      )}

      <Link
        to={`/lessons/new?date=${selectedDate}`}
        className="fixed bottom-20 right-4 z-40 w-14 h-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center text-3xl font-light active:scale-95 transition-transform"
        aria-label="Thêm buổi học"
      >
        +
      </Link>
    </div>
  )
}

// Thẻ buổi học
function LessonCard({ lesson, student }) {
  const start = timeToMinutes(lesson.startTime)
  const end = start + lesson.durationMin
  const endTime = minutesToTime(end)
  const type = LESSON_TYPES.find(t => t.id === lesson.type)
  const statusInfo = { planned: 'Chưa học', done: 'Đã học', cancelled: 'Hủy', noshow: 'Vắng' }
  return (
    <div className="card p-3">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-16">
          <p className="font-bold text-gray-900">{lesson.startTime}</p>
          <p className="text-xs text-gray-400">{endTime}</p>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{student?.fullName || 'Học viên'}</p>
          <p className="text-sm text-gray-500 truncate">{type?.label} • {lesson.location || '—'}</p>
        </div>
        <span className={`px-2 py-1 text-xs rounded-full flex-shrink-0 ${STATUS_COLORS[lesson.status]}`}>
          {statusInfo[lesson.status]}
        </span>
      </div>
      <div className="flex gap-2 mt-2">
        <Link to={`/lessons/${lesson.id}/log`} className="btn-primary flex-1 text-sm py-2">Ghi nhật ký</Link>
        <Link to={`/lessons/${lesson.id}/edit`} className="btn-secondary px-3 py-2 text-sm">Sửa</Link>
      </div>
    </div>
  )
}
