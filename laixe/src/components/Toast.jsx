import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// Thông báo nhỏ, tự ẩn. Dùng chung cho các thao tác copy/lưu.
export default function Toast({ message, onClose, duration = 2500 }) {
  useEffect(() => {
    if (!message) return undefined
    const timer = setTimeout(() => onClose?.(), duration)
    return () => clearTimeout(timer)
  }, [message, onClose, duration])

  if (!message) return null

  return createPortal(
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] bg-gray-900 text-white text-sm px-4 py-3 rounded-lg shadow-lg text-center" role="status">
      {message}
    </div>,
    document.body,
  )
}
