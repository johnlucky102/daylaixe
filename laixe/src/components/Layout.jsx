import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

// Layout chung: nội dung cuộn + bottom nav cố định
// Nội dung giới hạn 600px căn giữa (theo spec mục 3)
export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Vùng nội dung - .app-content tạo đệm cuối (nav + safe-area) nên không bị che */}
      <main className="flex-1 overflow-y-auto px-4 app-content">
        <div className="max-w-[600px] mx-auto w-full">
          <Outlet />
        </div>
      </main>
      {/* Bottom nav */}
      <BottomNav />
    </div>
  )
}