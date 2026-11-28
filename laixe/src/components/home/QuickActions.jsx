import { Link } from 'react-router-dom'
import { todayStr } from '../../lib/date.js'

// 3 lối tắt lớn, dễ bấm trên xe
export default function QuickActions() {
  const today = todayStr()

  return (
    <div className="grid grid-cols-2 gap-2 mb-5">
      <Link to="/students/new" className="btn-primary text-center text-sm">+ Học viên</Link>
      <Link to={`/lessons/new?date=${today}`} className="btn-primary text-center text-sm">+ Buổi học</Link>
      <Link to="/payments" className="btn-secondary text-center text-sm col-span-2">+ Thu tiền</Link>
    </div>
  )
}
