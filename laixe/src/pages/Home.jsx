import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../store/useData.js'
import { todayStr, addDays, timeToMinutes } from '../lib/date.js'
import LessonCard from '../components/LessonCard.jsx'
import HomeHeader from '../components/home/HomeHeader.jsx'
import QuickActions from '../components/home/QuickActions.jsx'
import NeedsAttention from '../components/home/NeedsAttention.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function Home() {
  const navigate = useNavigate()
  const { lessons, students, settings, getStudent, debt } = useData()

  const data = useMemo(() => {
    const homNay = todayStr()
    const ngayMai = addDays(homNay, 1)

    const todayLessons = lessons
      .filter(l => l.date === homNay && l.status !== 'cancelled')
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

    const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
    const upcoming = todayLessons.find(l => timeToMinutes(l.startTime) >= nowMin)

    const tomorrowCount = lessons.filter(l => l.date === ngayMai && l.status !== 'cancelled').length

    const overdue = lessons
      .filter(l => l.date < homNay && l.status === 'planned')
      .sort((a, b) => a.date.localeCompare(b.date))

    const debtors = students
      .filter(s => s.status === 'active' && debt(s.id) > 0)
      .sort((a, b) => debt(b.id) - debt(a.id))
    const totalDebt = debtors.reduce((sum, s) => sum + debt(s.id), 0)

    return { homNay, todayLessons, upcoming, tomorrowCount, overdue, debtors, totalDebt }
  }, [lessons, students, debt])

  return (
    <div className="py-4">
      <HomeHeader teacherName={settings.teacherName} />
      <QuickActions />

      {/* Lịch hôm nay */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-900">Lịch hôm nay</h2>
          <Link to="/schedule" className="text-sm text-primary">Xem lịch →</Link>
        </div>
        {data.todayLessons.length === 0 ? (
          <EmptyState
            icon="📅"
            title="Hôm nay chưa có lịch"
            description="Bấm nút + để thêm buổi học."
            actionLabel="+ Thêm buổi học"
            action={() => navigate(`/lessons/new?date=${data.homNay}`)}
          />
        ) : (
          <div className="space-y-2">
            {data.todayLessons.map(l => (
              <LessonCard
                key={l.id}
                lesson={l}
                student={getStudent(l.studentId)}
                highlightId={data.upcoming?.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Ngày mai */}
      <section className="card mt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-medium text-gray-900">Ngày mai</h2>
            <p className="text-sm text-gray-500 mt-1">
              {data.tomorrowCount > 0 ? `${data.tomorrowCount} buổi học đã xếp lịch` : 'Chưa có buổi học nào'}
            </p>
          </div>
          {data.tomorrowCount > 0 && (
            <Link to="/remind-tomorrow" className="btn-secondary text-sm py-2 flex-shrink-0">Nhắn nhắc tất cả</Link>
          )}
        </div>
      </section>

      <NeedsAttention
        overdue={data.overdue}
        getStudent={getStudent}
        debtors={data.debtors}
        totalDebt={data.totalDebt}
      />
    </div>
  )
}
