// Trạng thái rỗng: icon lớn, tiêu đề, hướng dẫn
export default function EmptyState({
  icon = '📭',
  title = 'Chưa có dữ liệu',
  description = '',
  action,
  actionLabel = 'Thêm mới',
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="text-6xl mb-4" aria-hidden="true">{icon}</div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-gray-500 mb-6 max-w-xs">{description}</p>
      )}
      {action && (
        <button onClick={action} className="btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  )
}