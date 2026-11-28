import { useState } from 'react'
import { useData } from '../store/useData.js'
import { todayStr } from '../lib/date.js'
import { formatVND, parseMoney } from '../lib/money.js'
import Modal from './Modal.jsx'
import Field from './Field.jsx'

// Form thu tiền dùng Modal, tái sử dụng ở Payments và StudentDetail
// Props: open, onClose, studentId (khóa sẵn nếu có), onSaved
export default function PaymentForm({ open, onClose, studentId = null, onSaved }) {
  const { students, addPayment, debt } = useData()

  const [form, setForm] = useState(() => ({
    studentId: studentId || '',
    amount: '',
    date: todayStr(),
    method: 'cash',
    note: '',
  }))
  const [error, setError] = useState('')

  const setField = (key, val) => setForm(f => ({ ...f, [key]: val }))

  // Học viên đang được chọn
  const selectedStudent = students.find(s => s.id === form.studentId)
  const currentDebt = form.studentId ? debt(form.studentId) : 0
  const amountNum = parseMoney(form.amount)
  // Cảnh báo đóng dư khi số tiền > nợ (kể cả học viên đã đóng dư từ trước)
  const overDebt = !!selectedStudent && amountNum > currentDebt

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!form.studentId) { setError('Vui lòng chọn học viên'); return }
    if (amountNum <= 0) { setError('Số tiền phải lớn hơn 0'); return }
    if (!form.date) { setError('Vui lòng chọn ngày thu'); return }
    addPayment({
      studentId: form.studentId,
      amount: amountNum,
      date: form.date,
      method: form.method,
      note: form.note,
    })
    onSaved?.()
    handleClose()
  }

  function handleClose() {
    setForm({ studentId: studentId || '', amount: '', date: todayStr(), method: 'cash', note: '' })
    setError('')
    onClose?.()
  }

  // Chip gợi ý nhanh
  const quickAmounts = [200000, 500000, 1000000]

  return (
    <Modal isOpen={open} onClose={handleClose} title="Thu tiền">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Học viên: khóa nếu mở từ trang học viên */}
        <Field label="Học viên" value={form.studentId} onChange={v => setField('studentId', v)} disabled={!!studentId}>
          <option value="">— Chọn học viên —</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
        </Field>

        {/* Hiện nợ hiện tại nếu đã chọn HV */}
        {selectedStudent && (
          <p className="text-sm text-gray-500">Còn nợ: <span className={currentDebt > 0 ? 'text-danger font-medium' : 'text-success'}>{formatVND(Math.abs(currentDebt))}{currentDebt < 0 ? ' (đóng dư)' : ''}</span></p>
        )}

        {/* Số tiền + chip gợi ý */}
        <div>
          <label className="label">Số tiền</label>
          <input
            type="text"
            inputMode="numeric"
            value={form.amount}
            onChange={e => setField('amount', e.target.value)}
            className="input-field"
            placeholder="1.500.000"
          />
          {form.amount && <p className="text-xs text-gray-400 mt-1">{formatVND(amountNum)}</p>}
          <div className="flex gap-2 mt-2 flex-wrap">
            {currentDebt > 0 && (
              <button type="button" onClick={() => setField('amount', String(currentDebt))} className="px-3 py-1.5 rounded-full text-sm bg-primary text-white">
                Trả hết nợ
              </button>
            )}
            {quickAmounts.map(a => (
              <button key={a} type="button" onClick={() => setField('amount', String(a))} className="px-3 py-1.5 rounded-full text-sm bg-gray-200 text-gray-700">
                {formatVND(a).replace(' đ', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Cảnh báo đóng dư */}
        {overDebt && (
          <p className="text-sm text-warning p-2 rounded-lg bg-yellow-50 border border-yellow-200">
            ⚠️ Số tiền lớn hơn số nợ, sẽ thành đóng dư
          </p>
        )}

        <Field label="Ngày" type="date" value={form.date} onChange={v => setField('date', v)} />

        <Field label="Hình thức" value={form.method} onChange={v => setField('method', v)}>
          <option value="cash">Tiền mặt</option>
          <option value="transfer">Chuyển khoản</option>
        </Field>

        <Field label="Ghi chú" type="textarea" value={form.note} onChange={v => setField('note', v)} />

        {error && <p className="error-text">{error}</p>}

        <div className="flex gap-3">
          <button type="button" onClick={handleClose} className="btn-secondary flex-1">Hủy</button>
          <button type="submit" className="btn-primary flex-1">Lưu</button>
        </div>
      </form>
    </Modal>
  )
}