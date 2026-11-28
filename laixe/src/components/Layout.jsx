import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

// Layout chung: nội dung cuộn + bottom nav cố định
// Nội dung giới hạn 600px căn giữa (theo spec mục 3)
export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Vùng nội dung - có padding-bottom để không bị che bởi bottom nav */}
      <main className="flex-1 overflow-y-auto pb-24 px-4 safe-bottom">
        <div className="max-w-[600px] mx-auto w-full">
          <Outlet />
        </div>
      </main>
      {/* Bottom nav */}
      <BottomNav />
    </div>
  )
}