import { useLocation, NavLink } from 'react-router-dom'

// Thanh điều hướng dưới cùng - 5 tab
const TABS = [
  { path: '/', label: 'Hôm nay', icon: '🏠', end: true },
  { path: '/students', label: 'Học viên', icon: '👥', end: false },
  { path: '/schedule', label: 'Lịch', icon: '📅', end: false },
  { path: '/payments', label: 'Học phí', icon: '💰', end: false },
  { path: '/settings', label: 'Cài đặt', icon: '⚙️', end: false },
]

// Các trang form không hiển thị bottom nav (dùng segment để khớp cả :id)
// pathname dạng: /students/new, /students/abc/edit, /lessons/new, /lessons/abc/edit, /lessons/abc/log
function shouldHideNav(pathname) {
  // /students/new -> ẩn
  // /students/:id/edit -> ẩn
  // /lessons/new, /lessons/:id/edit, /lessons/:id/log -> ẩn
  if (/^\/students\/(new|[^/]+\/edit)$/.test(pathname)) return true
  if (/^\/lessons\/(new|[^/]+\/(edit|log))$/.test(pathname)) return true
  return false
}

export default function BottomNav() {
  const location = useLocation()
  const pathname = location.pathname

  if (shouldHideNav(pathname)) return null

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-bottom" role="navigation" aria-label="Điều hướng chính">
      <div className="grid grid-cols-5 max-w-xl mx-auto">
        {TABS.map(tab => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 px-1 text-xs transition-colors ${
                isActive
                  ? 'text-primary'
                  : 'text-gray-500 active:text-gray-700'
              }`
            }
            aria-current={({ isActive }) => isActive ? 'page' : undefined}
          >
            <span className="text-xl" aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}