import { Link } from 'react-router-dom'
import { formatDateVN } from '../../lib/date.js'
import { formatVND } from '../../lib/money.js'

// Khối "Cần chú ý": buổi quá hạn chưa ghi nhật ký + công nợ
export default function NeedsAttention({ overdue, getStudent, debtors, totalDebt }) {
  const coViec = overdue.length > 0 || debtors.length > 0

  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold text-gray-900 mb-3">Cần chú ý</h2>

      {!coViec && (
        <div className="card text-sm text-success">Mọi thứ đã được cập nhật. Không có gì cần chú ý.</div>
      )}

      {overdue.length > 0 && (
        <div className="card mb-3">
          <p className="font-medium text-gray-900 mb-2">⚠ {overdue.length} buổi quá hạn chưa ghi nhật ký</p>
          <div className="space-y-2">
            {overdue.slice(0, 10).map(l => (
              <Link
                key={l.id}
                to={`/lessons/${l.id}/log`}
                className="flex items-center justify-between gap-3 bg-orange-50 rounded-lg p-2 active:scale-[0.99] transition-transform"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{getStudent(l.studentId)?.fullName || 'Học viên'}</p>
                  <p className="text-xs text-gray-500">{formatDateVN(l.date)} • {l.startTime}</p>
                </div>
                <span className="text-xs text-primary flex-shrink-0">Ghi ngay →</span>
              </Link>
            ))}
          </div>
          {overdue.length > 10 && (
            <p className="text-xs text-gray-400 mt-2">Và {overdue.length - 10} buổi khác...</p>
          )}
        </div>
      )}

      {debtors.length > 0 && (
        <Link to="/payments" className="card block active:scale-[0.99] transition-transform">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900">💰 Công nợ học phí</p>
              <p className="text-xs text-gray-500 mt-1">{debtors.length} học viên còn nợ</p>
            </div>
            <span className="text-danger font-bold flex-shrink-0">{formatVND(totalDebt)}</span>
          </div>
        </Link>
      )}
    </section>
  )
}
