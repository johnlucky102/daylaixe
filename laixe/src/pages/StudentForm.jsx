import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '../store/useData.js'
import { COURSE_TYPES, STUDENT_STATUS } from '../lib/constants.js'
import { todayStr } from '../lib/date.js'
import { formatVND, parseMoney } from '../lib/money.js'
import Field from '../components/Field.jsx'

export default function StudentForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getStudent, addStudent, updateStudent, students } = useData()
  const isEdit = !!id
  const existing = isEdit ? getStudent(id) : null

  const [form, setForm] = useState(() => existing || {
    fullName: '',
    phone: '',
    courseType: 'B_MT',
    startDate: todayStr(),
    courseStartDate: todayStr(),
    totalFee: 0,
    status: 'active',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [phoneWarn, setPhoneWarn] = useState('')

  const setField = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    if (errors[key]) setErrors(e => ({ ...e, [key]: '' }))
  }

  // Kiểm tra dữ liệu khi bấm Lưu
  function validate() {
    const e = {}
    const name = (form.fullName || '').trim()
    if (!name) e.fullName = 'Vui lòng nhập họ tên'
    const phone = (form.phone || '').replace(/\D/g, '')
    if (!phone) e.phone = 'Vui lòng nhập số điện thoại'
    else if (phone.length < 9 || phone.length > 11) e.phone = 'SĐT phải từ 9 đến 11 chữ số'
    setErrors(e)
    if (Object.keys(e).length === 0) {
      // Cảnh báo SĐT trùng (không chặn)
      const dup = students.find(s => s.id !== id && s.phone === phone)
      setPhoneWarn(dup ? `SĐT này đã có ở học viên "${dup.fullName}"` : '')
    }
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    const data = {
      ...form,
      fullName: form.fullName.trim(),
      phone: form.phone.replace(/\D/g, ''),
      totalFee: typeof form.totalFee === 'number' ? form.totalFee : parseMoney(form.totalFee),
    }
    if (!data.courseStartDate) data.courseStartDate = data.startDate || todayStr()
    if (isEdit) updateStudent(id, data)
    else addStudent(data)
    navigate(-1)
  }

  if (isEdit && !existing) {
    return <div className="py-8 text-center text-gray-500">Không tìm thấy học viên.</div>
  }

  return (
    <form onSubmit={handleSubmit} className="py-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">{isEdit ? 'Sửa học viên' : 'Thêm học viên'}</h1>

      <Field label="Họ tên" required value={form.fullName} onChange={v => setField('fullName', v)} error={errors.fullName} placeholder="Nguyễn Văn A" />

      <Field label="Số điện thoại" required type="tel" value={form.phone} onChange={v => setField('phone', v)} error={errors.phone} placeholder="0901234567" />
      {phoneWarn && <p className="text-sm text-warning -mt-2">{phoneWarn}</p>}

      <Field label="Khóa học" value={form.courseType} onChange={v => setField('courseType', v)}>
        {COURSE_TYPES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
      </Field>

      <Field label="Ngày bắt đầu" type="date" value={form.startDate} onChange={v => setField('startDate', v)} />

      <Field label="Ngày bắt đầu khóa" type="date" value={form.courseStartDate} onChange={v => setField('courseStartDate', v)} />

      <div>
        <label className="label">Tổng học phí</label>
        <input
          type="text"
          inputMode="numeric"
          value={typeof form.totalFee === 'number' ? formatVND(form.totalFee).replace(' đ', '') : form.totalFee}
          onChange={e => setField('totalFee', parseMoney(e.target.value))}
          className="input-field"
          placeholder="1.500.000"
        />
        <p className="text-xs text-gray-400 mt-1">{formatVND(typeof form.totalFee === 'number' ? form.totalFee : parseMoney(form.totalFee))}</p>
      </div>

      {isEdit && (
        <Field label="Trạng thái" value={form.status} onChange={v => setField('status', v)}>
          {STUDENT_STATUS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </Field>
      )}

      <Field label="Ghi chú" type="textarea" value={form.note} onChange={v => setField('note', v)} placeholder="Ghi chú thêm..." />

      {/* Nút cố định dưới cùng */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 safe-bottom z-40">
        <div className="max-w-[600px] mx-auto flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">Hủy</button>
          <button type="submit" className="btn-primary flex-1">Lưu</button>
        </div>
      </div>
    </form>
  )
}