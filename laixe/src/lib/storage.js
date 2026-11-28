// Đọc/ghi localStorage, migrate dữ liệu

const STORAGE_KEY = 'laixe_data_v1'
const DEFAULT_SETTINGS = {
  teacherName: '',
  defaultLocation: '',
  defaultDurationMin: 60,
  reminderTemplate: 'Chào {ten}, mai {gio} ngày {ngay} có buổi tập lái tại {diadiem}. Thầy/cô {giaovien} nhắc em nhé.',
  lastBackupAt: null,
}

const DEFAULT_DATA = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  students: [],
  lessons: [],
  payments: [],
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const data = JSON.parse(raw)
    return migrate(data)
  } catch (e) {
    console.error('Lỗi đọc localStorage:', e)
    return DEFAULT_DATA
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch (e) {
    console.error('Lỗi ghi localStorage:', e)
    return false
  }
}

// Đảm bảo dữ liệu có đủ trường, version
export function migrate(data) {
  if (!data) return DEFAULT_DATA
  const migrated = { ...DEFAULT_DATA, ...data }
  migrated.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) }
  migrated.students = Array.isArray(data.students) ? data.students : []
  migrated.lessons = Array.isArray(data.lessons) ? data.lessons : []
  migrated.payments = Array.isArray(data.payments) ? data.payments : []
  migrated.version = data.version || 1
  return migrated
}