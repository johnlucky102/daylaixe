import { useState, useMemo } from 'react'
import { useData } from '../store/DataContext.jsx'
import { todayStr } from '../lib/date.js'
import { formatVND } from '../lib/money.js'
import EmptyState from '../components/EmptyState.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import PaymentForm from '../components/PaymentForm.jsx'

export default function Payments() {
  const { students, payments, debt, totalPaid, deletePayment } = useData()
  const [tab, setTab] = useState('debt') // 'debt' | 'history'
  const [payOpen, setPayOpen] = useState(false)
  const [payStudentId, setPayStudentId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  // Tổng còn nợ (chỉ học viên đang học, debt > 0)
  const totalDebt = useMemo(() => {
    return students
      .filter(s => s.status === 'active')
      .reduce((sum, s) => sum + Math.max(0, debt(s.id)), 0)
  }, [students, debt])

  // Đã thu tháng này
  const monthPaid = useMemo(() => {
    const now = new Date()
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    return payments
      .filter(p => p.date.startsWith(ym))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  }, [payments])

  // Danh sách công nợ (debt > 0, đang học), sắp xếp nợ nhiều nhất lên đầu
  const debtList = useMemo(() => {
    return students
      .filter(s => s.status === 'active')
      .map(s => ({ ...s, paid: totalPaid(s.id), d: debt(s.id) }))
      .filter(s => s.d > 0)
      .sort((a, b) => b.d - a.d)
  }, [students, debt, totalPaid])

  // Lịch sử thu: mới nhất trước
  const history = useMemo(() => {
    return [...payments].sort((a, b) => b.date.localeCompare(a.date))
  }, [payments])

  function openPay(studentId = null) {
    setPayStudentId(studentId)
    setPayOpen(true)
  }

  function handleDelete() {
    if (confirmDelete) {
      deletePayment(confirmDelete.id)
      setConfirmDelete(null)
    }
  }

  return (
    <div className="py-4">
      {/* 2 ô số liệu lớn */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="card bg-red-50 border-red-200">
          <p className="text-2xl font-bold text-danger">{formatVND(totalDebt)}</p>
          <p className="text-sm text-gray-600">Tổng còn nợ</p>
        </div>
        <div className="card bg-green-50 border-green-200">
          <p className="text-2xl font-bold text-success">{formatVND(monthPaid)}</p>
          <p className="text-sm text-gray-600">Đã thu tháng này</p>
        </div>
      </div>

      {/* 2 tab */}
      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab('debt')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${tab === 'debt' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700'}`}>
          Công nợ ({debtList.length})
        </button>
        <button onClick={() => setTab('history')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${tab === 'history' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700'}`}>
          Lịch sử thu ({history.length})
        </button>
      </div>

      {/* Tab công nợ */}
      {tab === 'debt' && (
        debtList.length === 0 ? (
          <EmptyState icon="✅" title="Không ai còn nợ" description="Tất cả học viên đã đóng đủ học phí." />
        ) : (
          <div className="space-y-2">
            {debtList.map(s => (
              <div key={s.id} className="card p-3">
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{s.fullName}</p>
                    <p className="text-xs text-gray-500">{formatVND(s.paid)} / {formatVND(s.totalFee)}</p>
                  </div>
                  <span className="text-danger font-medium flex-shrink-0">{formatVND(s.d)}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openPay(s.id)} className="btn-primary flex-1 text-sm py-2">Thu tiền</button>
                  <button className="btn-secondary px-3 py-2 text-sm" disabled>Nhắc nợ</button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Tab lịch sử thu */}
      {tab === 'history' && (
        history.length === 0 ? (
          <EmptyState icon="💰" title="Chưa có khoản thu nào" description="Thu tiền lần đầu để xem lịch sử." />
        ) : (
          <div className="space-y-2">
            {history.map(p => {
              const student = students.find(s => s.id === p.studentId)
              return (
                <div key={p.id} className="card p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{student?.fullName || '—'}</p>
                    <p className="text-xs text-gray-500">
                      {p.date} • {p.method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'}{p.note ? ` • ${p.note}` : ''}
                    </p>
                  </div>
                  <span className="text-success font-medium flex-shrink-0">{formatVND(p.amount)}</span>
                  <button onClick={() => setConfirmDelete(p)} className="text-danger text-sm p-1" aria-label="Xóa khoản thu">✕</button>
                </div>
              )
            })}
          </div>
        )
      )}

      {/* Form thu tiền */}
      <PaymentForm open={payOpen} onClose={() => setPayOpen(false)} studentId={payStudentId} />

      {/* Xác nhận xóa */}
      <ConfirmDialog
        open={!!confirmDelete}
        title="Xóa khoản thu"
        message={`Xóa khoản thu ${confirmDelete ? formatVND(confirmDelete.amount) : ''}? Nợ sẽ tăng lại.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}