import { useState } from 'react'
import { useData } from '../../store/useData.js'
import Field from '../Field.jsx'
import Toast from '../Toast.jsx'

// Khối 1: thông tin giáo viên
export default function TeacherInfoCard() {
  const { settings, updateSettings } = useData()
  const [form, setForm] = useState(() => ({
    teacherName: settings.teacherName || '',
    defaultLocation: settings.defaultLocation || '',
    defaultDurationMin: settings.defaultDurationMin || 60,
  }))
  const [toast, setToast] = useState('')

  const setField = (key, val) => setForm(f => ({ ...f, [key]: val }))

  function handleSave() {
    const phut = Number(form.defaultDurationMin)
    updateSettings({
      teacherName: form.teacherName.trim(),
      defaultLocation: form.defaultLocation.trim(),
      defaultDurationMin: Number.isFinite(phut) ? Math.min(240, Math.max(15, Math.round(phut))) : 60,
    })
    setToast('Đã lưu thông tin giáo viên')
  }

  return (
    <section className="card">
      <h2 className="font-bold text-gray-900 mb-3">1. Thông tin giáo viên</h2>
      <div className="space-y-3">
        <Field label="Tên giáo viên" value={form.teacherName} onChange={v => setField('teacherName', v)} placeholder="Ví dụ: Thầy A" />
        <Field label="Điểm tập mặc định" value={form.defaultLocation} onChange={v => setField('defaultLocation', v)} placeholder="Ví dụ: Sân tập" />
        <Field label="Thời lượng mặc định (phút)" type="number" value={form.defaultDurationMin} onChange={v => setField('defaultDurationMin', v)} />
        <button onClick={handleSave} className="btn-primary w-full">Lưu thay đổi</button>
      </div>
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
  )
}
