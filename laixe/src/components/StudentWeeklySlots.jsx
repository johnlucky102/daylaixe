import { useState } from 'react'
import { newId } from '../lib/id.js'
import { LESSON_TYPES } from '../lib/constants.js'

const WEEKDAYS = [
  { id: 2, label: 'Thứ Hai' }, { id: 3, label: 'Thứ Ba' }, { id: 4, label: 'Thứ Tư' },
  { id: 5, label: 'Thứ Năm' }, { id: 6, label: 'Thứ Sáu' }, { id: 7, label: 'Thứ Bảy' },
  { id: 1, label: 'Chủ nhật' },
]
// weekday trong ứng dụng: 0=CN, 1=T2 ... 6=T7. select dùng 1..7 (CN=1).
const toAppWeekday = v => Number(v) === 1 ? 0 : Number(v) - 1
const toSelectWeekday = v => Number(v) === 0 ? 1 : Number(v) + 1

export default function StudentWeeklySlots({ student, onSave }) {
  const slots = Array.isArray(student.weeklySlots) ? student.weeklySlots : []
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({
    weekday: '2', startTime: '07:00', durationMin: '60', type: 'sahinh', location: '',
  })

  function addSlot() {
    const next = [...slots, {
      slotId: newId(),
      weekday: toAppWeekday(draft.weekday),
      startTime: draft.startTime,
      durationMin: Number(draft.durationMin) || 60,
      type: draft.type,
      location: draft.location || '',
    }]
    onSave(next)
    setOpen(false)
    setDraft({ weekday: '2', startTime: '07:00', durationMin: '60', type: 'sahinh', location: '' })
  }

  function removeSlot(slotId) {
    onSave(slots.filter(s => s.slotId !== slotId))
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-gray-500">Lịch cố định</h2>
        <button type="button" onClick={() => setOpen(v => !v)} className="text-xs text-primary">
          {open ? 'Đóng' : '+ Thêm khung'}
        </button>
      </div>

      {slots.length === 0 ? (
        <p className="text-sm text-gray-400 mt-2">Chưa có khung giờ cố định.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {slots.map(s => {
            const wd = WEEKDAYS.find(w => toSelectWeekday(s.weekday) === Number(w.id))
            const type = LESSON_TYPES.find(t => t.id === s.type)
            return (
              <div key={s.slotId} className="flex items-center justify-between gap-2 p-2 bg-gray-50 rounded-lg">
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-gray-800">{wd?.label || '—'} · {s.startTime} · {s.durationMin}p</p>
                  <p className="text-xs text-gray-500 truncate">{type?.label || s.type}{s.location ? ` • ${s.location}` : ''}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeSlot(s.slotId)}
                  className="text-danger text-sm px-2 flex-shrink-0"
                  aria-label="Xóa khung giờ"
                >
                  ✕
                </button>
              </div>
            )
          })}
        </div>
      )}

      {open && (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg space-y-2">
          <div className="flex gap-2">
            <select
              className="input-field flex-1"
              value={draft.weekday}
              onChange={e => setDraft(d => ({ ...d, weekday: e.target.value }))}
              aria-label="Thứ"
            >
              {WEEKDAYS.map(w => <option key={w.id} value={w.id}>{w.label}</option>)}
            </select>
            <input
              type="time" className="input-field w-28"
              value={draft.startTime}
              onChange={e => setDraft(d => ({ ...d, startTime: e.target.value }))}
              aria-label="Giờ bắt đầu"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="number" min="1" className="input-field w-24"
              value={draft.durationMin}
              onChange={e => setDraft(d => ({ ...d, durationMin: e.target.value }))}
              aria-label="Thời lượng phút"
            />
            <select
              className="input-field flex-1"
              value={draft.type}
              onChange={e => setDraft(d => ({ ...d, type: e.target.value }))}
              aria-label="Loại buổi"
            >
              {LESSON_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <input
            className="input-field"
            value={draft.location}
            onChange={e => setDraft(d => ({ ...d, location: e.target.value }))}
            placeholder="Địa điểm..."
            aria-label="Địa điểm"
          />
          <button type="button" onClick={addSlot} className="btn-primary w-full text-sm py-2 min-h-0">Thêm khung</button>
        </div>
      )}
    </div>
  )
}
