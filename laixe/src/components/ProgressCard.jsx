import { useState } from 'react'
import { computeProgress, formatMinutes } from '../lib/courseProgress.js'

const ROW_LABEL = { san: 'Sân', duong: 'Đường', cabin: 'Cabin' }

export default function ProgressCard({ student, lessons, onSave }) {
  const p = computeProgress({ lessons, student })
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(() => {
    const pr = student.priorProgress || {}
    return {
      san: { hours: String(Math.round((Number(pr.san?.minutes) || 0) / 60 * 100) / 100), km: String(pr.san?.km || 0) },
      duong: { hours: String(Math.round((Number(pr.duong?.minutes) || 0) / 60 * 100) / 100), km: String(pr.duong?.km || 0) },
      cabin: { hours: String(Math.round((Number(pr.cabin?.minutes) || 0) / 60 * 100) / 100) },
    }
  })

  function savePrior() {
    const toMin = v => Math.round((Number(v) || 0) * 60)
    onSave({
      san: { minutes: toMin(draft.san.hours), km: Number(draft.san.km) || 0 },
      duong: { minutes: toMin(draft.duong.hours), km: Number(draft.duong.km) || 0 },
      cabin: { minutes: toMin(draft.cabin.hours), km: 0 },
    })
    setOpen(false)
  }

  const remainText = !p.remaining
    ? null
    : p.remaining.expired
      ? `đã quá hạn ${p.remaining.days} ngày`
      : `còn ${p.remaining.days} ngày`

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-gray-500">Tiến độ so với chương trình tối thiểu</h2>
        {remainText && (
          <span className={`text-xs font-medium flex-shrink-0 ${p.remaining.expired ? 'text-danger' : 'text-primary'}`}>
            {remainText}
          </span>
        )}
      </div>

      {!p.applicable ? (
        <p className="text-sm text-gray-400 mt-3">
          Không áp dụng chuẩn giờ/km trong ứng dụng cho khóa này. Chỉ hiển thị hạn khóa.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100">
                <th className="text-left py-1 font-normal"></th>
                <th className="text-left py-1 font-normal">Đã học</th>
                <th className="text-left py-1 font-normal">Chương trình tối thiểu</th>
                <th className="text-left py-1 font-normal">Đủ kiểm tra</th>
              </tr>
            </thead>
            <tbody>
              {p.rows.map(r => (
                <tr key={r.key} className="border-b border-gray-50 last:border-0">
                  <td className="py-2 font-medium text-gray-700">{ROW_LABEL[r.key]}</td>
                  <td className="py-2 text-gray-900 whitespace-nowrap">
                    {formatMinutes(r.minutes)} / {r.key === 'cabin' ? '—' : `${r.km}km`}
                  </td>
                  <td className="py-2 whitespace-nowrap">
                    <span className={r.program ? 'text-success' : 'text-gray-500'}>
                      {formatMinutes(r.needMin)}{r.key !== 'cabin' ? ` / ${r.needKm}km` : ''} {r.program ? '✓' : '✗'}
                    </span>
                  </td>
                  <td className="py-2 whitespace-nowrap">
                    <span className={r.exam ? 'text-success' : 'text-gray-500'}>
                      {formatMinutes(r.key === 'duong' ? Math.ceil(r.needMin * 0.5) : r.needMin)}
                      {r.key !== 'cabin' ? ` / ${r.key === 'san' ? Math.ceil(r.needKm * 0.5) : r.needKm}km` : ''} {r.exam ? '✓' : '✗'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {p.zeroKmRows.length > 0 && (
        <p className="text-xs text-warning mt-2" role="status">
          Có {p.zeroKmCount} buổi sân/đường đã học nhưng ghi 0 km — kiểm tra lại nhật ký.
        </p>
      )}

      {/* Ô giờ/km đã học trước đó */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="text-xs text-primary mt-3"
        aria-expanded={open}
      >
        {open ? 'Ẩn' : 'Giờ/km đã học trước đó'}
      </button>
      {open && (
        <div className="mt-2 p-3 bg-gray-50 rounded-lg space-y-2">
          {['san', 'duong', 'cabin'].map(key => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-xs text-gray-600 w-12 flex-shrink-0">{ROW_LABEL[key]}</span>
              <input
                type="number" min="0" step="0.5"
                className="input-field py-1 min-h-0 flex-1 text-sm"
                value={draft[key].hours}
                onChange={e => setDraft(d => ({ ...d, [key]: { ...d[key], hours: e.target.value } }))}
                aria-label={`Giờ ${ROW_LABEL[key]} đã học trước đó`}
              />
              <span className="text-xs text-gray-400">giờ</span>
              {key !== 'cabin' && (
                <>
                  <input
                    type="number" min="0"
                    className="input-field py-1 min-h-0 flex-1 text-sm"
                    value={draft[key].km}
                    onChange={e => setDraft(d => ({ ...d, [key]: { ...d[key], km: e.target.value } }))}
                    aria-label={`Km ${ROW_LABEL[key]} đã học trước đó`}
                  />
                  <span className="text-xs text-gray-400">km</span>
                </>
              )}
            </div>
          ))}
          <button type="button" onClick={savePrior} className="btn-primary w-full text-sm py-2 min-h-0">Lưu</button>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-3">
        Chưa tính giờ lý thuyết. Tham khảo, số liệu chính thức theo DAT/cabin của trung tâm.
      </p>
    </div>
  )
}
