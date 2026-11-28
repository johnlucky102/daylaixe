import { useState } from 'react'
import { useData } from '../../store/useData.js'
import { DEFAULT_REMINDER_TEMPLATE } from '../../lib/storage.js'
import Toast from '../Toast.jsx'

// Khối 2: mẫu tin nhắn nhắc
export default function MessageTemplateCard() {
  const { settings, updateSettings } = useData()
  const [template, setTemplate] = useState(settings.reminderTemplate || DEFAULT_REMINDER_TEMPLATE)
  const [toast, setToast] = useState('')

  function handleSave() {
    updateSettings({ reminderTemplate: template })
    setToast('Đã lưu mẫu tin nhắn')
  }

  function handleRestore() {
    setTemplate(DEFAULT_REMINDER_TEMPLATE)
    updateSettings({ reminderTemplate: DEFAULT_REMINDER_TEMPLATE })
    setToast('Đã khôi phục mẫu mặc định')
  }

  return (
    <section className="card">
      <h2 className="font-bold text-gray-900 mb-3">2. Mẫu tin nhắn nhắc</h2>
      <textarea
        className="input-field min-h-[110px]"
        value={template}
        onChange={e => setTemplate(e.target.value)}
        aria-label="Mẫu tin nhắn nhắc"
      />
      <p className="text-xs text-gray-500 mt-2">
        Biến có thể dùng: {'{ten}'} {'{gio}'} {'{ngay}'} {'{diadiem}'} {'{giaovien}'}
      </p>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button onClick={handleSave} className="btn-primary text-sm">Lưu mẫu tin</button>
        <button onClick={handleRestore} className="btn-secondary text-sm">Khôi phục mặc định</button>
      </div>
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
  )
}
