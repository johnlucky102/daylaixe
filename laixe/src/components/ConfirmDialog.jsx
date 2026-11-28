import Modal from './Modal.jsx'

// Hộp thoại xác nhận xóa - 2 nút Hủy và Xóa (màu đỏ)
export default function ConfirmDialog({
  open,
  title = 'Xác nhận',
  message = 'Bạn có chắc chắn muốn xóa?',
  onConfirm,
  onCancel,
  confirmText = 'Xóa',
  cancelText = 'Hủy',
  variant = 'danger', // 'danger' | 'warning'
}) {
  const handleConfirm = () => {
    onConfirm?.()
    onCancel?.() // đóng dialog
  }

  const handleCancel = () => {
    onCancel?.()
  }

  return (
    <Modal
      isOpen={open}
      onClose={handleCancel}
      title={title}
    >
      <p className="text-gray-600 mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <button
          onClick={handleCancel}
          className="btn-secondary flex-1"
        >
          {cancelText}
        </button>
        <button
          onClick={handleConfirm}
          className={variant === 'danger' ? 'btn-danger flex-1' : 'btn-primary flex-1'}
        >
          {confirmText}
        </button>
      </div>
    </Modal>
  )
}