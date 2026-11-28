import { useState } from 'react'
import Modal from './Modal.jsx'
import Toast from './Toast.jsx'
import { copyText, normalizePhone, openSms, openZalo } from '../lib/reminder.js'

// Hộp soạn tin nhắn dùng chung: nhắc buổi học, nhắc nợ
export default function ReminderModal({ open, onClose, phone, studentName, initialMessage = '', title = 'Nhắn nhắc', onSent }) {
  const [message, setMessage] = useState(initialMessage)
  const [toast, setToast] = useState('')
  const soDienThoai = normalizePhone(phone)

  async function handleZalo() {
    const result = await openZalo(phone, message)
    setToast(result.copied
      ? 'Đã sao chép tin nhắn, dán vào Zalo'
      : 'Không sao chép được, hãy chọn và copy thủ công')
    if (result.opened) onSent?.()
    onClose?.()
  }

  function handleSms() {
    const ok = openSms(phone, message)
    if (!ok) { setToast('Chưa có số điện thoại'); return }
    onSent?.()
    onClose?.()
  }

  async function handleCopy() {
    const ok = await copyText(message)
    setToast(ok ? 'Đã sao chép tin nhắn' : 'Không sao chép được, hãy copy thủ công')
  }

  return (
    <>
      <Modal isOpen={open} onClose={onClose} title={title}>
        <div className="space-y-3">
          <p className="text-sm text-gray-600">Gửi cho: <span className="font-medium text-gray-900">{studentName || 'Học viên'}</span></p>
          <p className="text-sm text-gray-500">SĐT: {soDienThoai || '—'}</p>

          <textarea
            className="input-field min-h-[120px]"
            value={message}
            onChange={e => setMessage(e.target.value)}
            aria-label="Nội dung tin nhắn"
          />

          {!soDienThoai && (
            <p className="error-text">Học viên chưa có số điện thoại.</p>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button onClick={handleZalo} disabled={!soDienThoai} className="btn-primary text-sm px-2">Zalo</button>
            <button onClick={handleSms} disabled={!soDienThoai} className="btn-secondary text-sm px-2">SMS</button>
            <button onClick={handleCopy} className="btn-secondary text-sm px-2">Chỉ copy</button>
          </div>
          <p className="text-xs text-gray-400">Trên máy tính, hãy dùng điện thoại để gửi SMS.</p>
        </div>
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </>
  )
}
