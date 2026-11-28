import { formatDateVN, formatWeekdayVN, todayStr } from '../../lib/date.js'

// Lời chào theo giờ + ngày hôm nay
export default function HomeHeader({ teacherName }) {
  const gio = new Date().getHours()
  const chao = gio < 11 ? 'Chào buổi sáng' : gio < 17 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const tieuDe = teacherName ? `${chao}, ${teacherName}` : `${chao}, bạn`
  const today = todayStr()

  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold text-gray-900">{tieuDe}</h1>
      <p className="text-sm text-gray-500 mt-1">{formatWeekdayVN(today)}, {formatDateVN(today)}</p>
    </div>
  )
}
