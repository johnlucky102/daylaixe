import { useState } from 'react'
import { useData } from '../../store/useData.js'
import { DEFAULT_SETTINGS, CURRENT_VERSION } from '../../lib/storage.js'
import ConfirmDialog from '../ConfirmDialog.jsx'
import Modal from '../Modal.jsx'
import Toast from '../Toast.jsx'

// Khối 5: xóa toàn bộ dữ liệu - 2 lần xác nhận
export default function DeleteDataCard() {
  const { replaceAll } = useData()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typeOpen, setTypeOpen] = useState(false)
  const [text, setText] = useState('')
  const [toast, setToast] = useState('')

  function handleDelete() {
    replaceAll({
      version: CURRENT_VERSION,
      settings: { ...DEFAULT_SETTINGS },
      students: [],
      lessons: [],
      payments: [],
    })
    setTypeOpen(false)
    setText('')
    setToast('Đã xóa toàn bộ dữ liệu')
  }

  return (
    <section className="card border-danger">
      <h2 className="font-bold text-danger mb-3">5. Xóa toàn bộ dữ liệu</h2>
      <p className="text-sm text-gray-500 mb-3">Hành động này không thể hoàn tác. Hãy tải bản sao lưu trước nếu cần.</p>
      <button onClick={() => setConfirmOpen(true)} className="btn-danger w-full">Xóa toàn bộ dữ liệu</button>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận xóa"
        message="Xóa toàn bộ học viên, buổi học và học phí? Hành động này không thể hoàn tác."
        onConfirm={() => { setConfirmOpen(false); setTypeOpen(true) }}
        onCancel={() => setConfirmOpen(false)}
      />

      <Modal isOpen={typeOpen} onClose={() => { setTypeOpen(false); setText('') }} title="Xóa vĩnh viễn">
        <div className="space-y-3">
          <p className="text-sm text-gray-600">Gõ <strong className="text-danger">XOA</strong> để xác nhận.</p>
          <input
            className="input-field"
            value={text}
            onChange={e => setText(e.target.value)}
            aria-label="Nhập XOA để xác nhận"
            autoComplete="off"
          />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { setTypeOpen(false); setText('') }} className="btn-secondary">Hủy</button>
            <button onClick={handleDelete} disabled={text !== 'XOA'} className="btn-danger disabled:opacity-50">Xóa vĩnh viễn</button>
          </div>
        </div>
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
  )
}
