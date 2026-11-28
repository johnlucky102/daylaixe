// Hằng số dùng chung trong ứng dụng

// Khóa học theo TT 14/2025/TT-BXD (sửa bởi TT 17/2026/TT-BXD)
export const COURSE_TYPES = [
  { id: 'B_AT', label: 'B số tự động' },
  { id: 'B_MT', label: 'B số sàn' },
  { id: 'C1', label: 'C1' },
  { id: 'A1', label: 'A1' },
  { id: 'A', label: 'A' },
  { id: 'B1', label: 'B1 (mô tô ba bánh)' },
  { id: 'OTHER', label: 'Khác / nâng hạng' },
]

// Quy định tối thiểu. minMin = số phút tối thiểu (so sánh bằng phút nguyên).
export const COURSE_RULES = {
  B_AT:  { maxDays: 90, groupMax: 5, minMin: { san: 2040, duong: 1440, cabin: 120 }, minKm: { san: 240, duong: 710 } },
  B_MT:  { maxDays: 90, groupMax: 5, minMin: { san: 2040, duong: 2400, cabin: 120 }, minKm: { san: 240, duong: 810 } },
  C1:    { maxDays: 90, groupMax: 8, minMin: { san: 2100, duong: 2880, cabin: 120 }, minKm: { san: 225, duong: 825 } },
  A1:    { maxDays: 10, groupMax: 1, minMin: null, minKm: null },
  A:     { maxDays: 10, groupMax: 1, minMin: null, minKm: null },
  B1:    { maxDays: 10, groupMax: 1, minMin: null, minKm: null },
  OTHER: { maxDays: 60, groupMax: 1, minMin: null, minKm: null },
}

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