import { useRef, useState } from 'react'
import { useData } from '../../store/useData.js'
import { migrate, CURRENT_VERSION } from '../../lib/storage.js'
import { downloadBackup, parseBackupFile } from '../../lib/backup.js'
import ConfirmDialog from '../ConfirmDialog.jsx'
import Toast from '../Toast.jsx'

function formatThoiGian(iso) {
  if (!iso) return 'Chưa từng sao lưu'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Chưa từng sao lưu'
  const p = n => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// Khối 3: sao lưu và khôi phục
export default function BackupCard() {
  const { students, lessons, payments, settings, updateSettings, replaceAll } = useData()
  const fileRef = useRef(null)
  const [pendingData, setPendingData] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  function handleDownload() {
    downloadBackup({ version: CURRENT_VERSION, settings, students, lessons, payments })
    updateSettings({ lastBackupAt: new Date().toISOString() })
    setToast('Đã tải bản sao lưu')
  }

  async function handleFile(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    setError('')
    const result = parseBackupFile(await file.text())
    if (result.ok) setPendingData(result.data)
    else setError(result.error)
  }

  function handleRestore() {
    if (!pendingData) return
    replaceAll(migrate(pendingData))
    setPendingData(null)
    setToast('Đã khôi phục dữ liệu')
  }

  return (
    <section className="card">
      <h2 className="font-bold text-gray-900 mb-3">3. Sao lưu dữ liệu</h2>
      <p className="text-sm text-gray-500">Dữ liệu chỉ lưu trên điện thoại này. Hãy tải bản sao lưu thường xuyên.</p>
      <p className="text-xs text-gray-400 mt-2">Lần sao lưu gần nhất: {formatThoiGian(settings.lastBackupAt)}</p>

      <div className="grid grid-cols-2 gap-2 mt-3">
        <button onClick={handleDownload} className="btn-primary text-sm">Tải bản sao lưu</button>
        <button onClick={() => fileRef.current?.click()} className="btn-secondary text-sm">Khôi phục từ file</button>
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleFile} className="hidden" aria-label="Chọn file sao lưu" />

      {error && <p className="error-text mt-2" role="alert">{error}</p>}

      <ConfirmDialog
        open={!!pendingData}
        title="Khôi phục dữ liệu"
        message="Dữ liệu hiện tại sẽ bị thay thế. Bạn chắc chắn muốn khôi phục?"
        confirmText="Khôi phục"
        variant="warning"
        onConfirm={handleRestore}
        onCancel={() => setPendingData(null)}
      />
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
  )
}
