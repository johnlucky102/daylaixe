import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../store/DataContext.jsx'
import { removeAccents } from '../lib/text.js'
import { formatVND } from '../lib/money.js'
import { LICENSE_CLASSES } from '../lib/constants.js'
import EmptyState from '../components/EmptyState.jsx'

// Bộ lọc nhanh dạng chip
const FILTERS = [
  { id: 'active', label: 'Đang học' },
  { id: 'completed', label: 'Đã xong' },
  { id: 'dropped', label: 'Nghỉ' },
  { id: 'all', label: 'Tất cả' },
]

export default function Students() {
  const { students, debt, doneLessons } = useData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('active')

  // Lọc học viên theo từ khóa + trạng thái
  const filtered = useMemo(() => {
    const q = removeAccents(query).toLowerCase().trim()
    return students
      .filter(s => {
        if (filter !== 'all' && s.status !== filter) return false
        if (q) {
          const name = removeAccents(s.fullName).toLowerCase()
          const phone = s.phone || ''
          if (!name.includes(q) && !phone.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => removeAccents(a.fullName).localeCompare(removeAccents(b.fullName)))
  }, [students, query, filter])

  return (
    <div className="py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-3">Học viên</h1>

      <input
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Tìm theo tên hoặc số điện thoại..."
        className="input-field mb-3"
        aria-label="Tìm kiếm học viên"
      />

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f.id ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        students.length === 0 ? (
          <EmptyState icon="👥" title="Chưa có học viên" description="Bấm nút + để thêm học viên đầu tiên." />
        ) : (
          <EmptyState icon="🔍" title="Không tìm thấy học viên" description="Thử đổi từ khóa hoặc bộ lọc." />
        )
      ) : (
        <div className="space-y-2">
          {filtered.map(s => (
            <StudentCard key={s.id} student={s} debt={debt(s.id)} doneCount={doneLessons(s.id).length} />
          ))}
        </div>
      )}

      <Link
        to="/students/new"
        className="fixed bottom-20 right-4 z-40 w-14 h-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center text-3xl font-light active:scale-95 transition-transform"
        aria-label="Thêm học viên mới"
      >
        +
      </Link>
    </div>
  )
}

function StudentCard({ student, debt, doneCount }) {
  const license = LICENSE_CLASSES.find(l => l.id === student.licenseClass)
  return (
    <Link to={`/students/${student.id}`} className="card flex items-center gap-3 p-3 active:scale-[0.99] transition-transform">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium text-gray-900 truncate">{student.fullName}</p>
          <span className="text-xs text-gray-500 flex-shrink-0">{license?.label || student.licenseClass}</span>
        </div>
        <p className="text-sm text-gray-500 truncate">{student.phone}</p>
        <p className="text-xs text-gray-400 mt-0.5">{doneCount} buổi đã học</p>
      </div>
      {debt > 0 && (
        <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700 font-medium flex-shrink-0">
          Nợ {formatVND(debt)}
        </span>
      )}
    </Link>
  )
}