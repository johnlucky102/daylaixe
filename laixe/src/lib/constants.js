// Hằng số dùng chung trong ứng dụng

export const LICENSE_CLASSES = [
  { id: 'B1_AT', label: 'B1 số tự động' },
  { id: 'B1', label: 'B1 số sàn' },
  { id: 'B2', label: 'B2' },
  { id: 'C', label: 'C' },
  { id: 'D', label: 'D' },
  { id: 'E', label: 'E' },
  { id: 'A1', label: 'A1' },
  { id: 'A2', label: 'A2' },
]

export const LESSON_TYPES = [
  { id: 'sahinh', label: 'Sa hình' },
  { id: 'duongtruong', label: 'Đường trường' },
  { id: 'cabin', label: 'Cabin' },
  { id: 'dat', label: 'DAT' },
  { id: 'khac', label: 'Khác' },
]

export const MISTAKES = [
  { id: 'chet_may', label: 'Chết máy' },
  { id: 'vao_cua', label: 'Vào cua sai' },
  { id: 'lui_chuong', label: 'Lùi chuồng' },
  { id: 'ghep_doc', label: 'Ghép xe dọc' },
  { id: 'ghep_ngang', label: 'Ghép xe ngang' },
  { id: 'doc_khoi_hanh', label: 'Dừng/khởi hành ngang dốc' },
  { id: 'guong', label: 'Không quan sát gương' },
  { id: 'danh_lai', label: 'Đánh lái chậm/sai' },
  { id: 'phanh_gap', label: 'Phanh gấp' },
  { id: 'toc_do', label: 'Sai tốc độ' },
  { id: 'xi_nhan', label: 'Quên xi nhan' },
  { id: 'so', label: 'Sang số sai' },
]

export const LESSON_STATUS = [
  { id: 'planned', label: 'Chưa học' },
  { id: 'done', label: 'Đã học' },
  { id: 'cancelled', label: 'Hủy' },
  { id: 'noshow', label: 'Học viên vắng' },
]

export const STUDENT_STATUS = [
  { id: 'active', label: 'Đang học' },
  { id: 'completed', label: 'Đã xong' },
  { id: 'dropped', label: 'Nghỉ' },
]

// Màu cho trạng thái buổi học
export const STATUS_COLORS = {
  planned: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-600',
  noshow: 'bg-orange-100 text-orange-800',
}

// Màu cho trạng thái học viên
export const STUDENT_STATUS_COLORS = {
  active: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  dropped: 'bg-gray-100 text-gray-600',
}