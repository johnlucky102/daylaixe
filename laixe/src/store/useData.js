import { useContext } from 'react'
import { DataContext } from './context.js'

// Hook dùng ở mọi trang/component cần dữ liệu
export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData phải dùng trong DataProvider')
  return ctx
}
