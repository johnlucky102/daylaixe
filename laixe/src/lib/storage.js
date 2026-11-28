// Đọc/ghi localStorage, migrate dữ liệu

import { newId } from './id.js'
import { COURSE_TYPES } from './constants.js'

export const CURRENT_VERSION = 2

const STORAGE_KEY = 'laixe_data_v1'
const PRE_V2_KEY = 'laixe_pre_v2_backup'
const CORRUPT_KEY = 'laixe_backup_json_hong'

export const DEFAULT_REMINDER_TEMPLATE = 'Chào {ten}, mai {gio} ngày {ngay} có buổi tập lái tại {diadiem}. Thầy/cô {giaovien} nhắc em nhé.'

export const DEFAULT_SETTINGS = {
  teacherName: '',
  defaultLocation: '',
  defaultDurationMin: 60,
  reminderTemplate: DEFAULT_REMINDER_TEMPLATE,
  lastBackupAt: null,
}

const DEFAULT_DATA = {
  version: CURRENT_VERSION,
  settings: DEFAULT_SETTINGS,
  students: [],
  lessons: [],
  payments: [],
}

// Hạng cũ -> khóa mới (TT 14/2025, sửa bởi TT 17/2026)
const OLD_COURSE_MAP = {
  B1_AT: 'B_AT',
  B1: 'B_MT',
  B2: 'B_MT',
  A1: 'A1',
  A2: 'A',
}

function mapOldCourse(licenseClass) {
  if (!licenseClass) return 'OTHER'
  return OLD_COURSE_MAP[licenseClass] || 'OTHER'
}

function emptyProgress() {
  return {
    san: { minutes: 0, km: 0 },
    duong: { minutes: 0, km: 0 },
    cabin: { minutes: 0, km: 0 },
  }
}

export function loadData() {
  let raw = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const parsed = JSON.parse(raw)
    if ((parsed.version || 1) < CURRENT_VERSION && !localStorage.getItem(PRE_V2_KEY)) {
      localStorage.setItem(PRE_V2_KEY, JSON.stringify(parsed))
    }
    const migrated = migrate(parsed)
    saveData(migrated) // lưu NGAY sau migrate, không đợi effect của React
    return migrated
  } catch (e) {
    if (raw) {
      try { localStorage.setItem(CORRUPT_KEY, raw) } catch { /* bỏ qua nếu hết dung lượng */ }
    }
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

// Đảm bảo dữ liệu có đủ trường, version. Idempotent.
export function migrate(data) {
  if (!data) return DEFAULT_DATA
  const migrated = { ...DEFAULT_DATA, ...data }
  migrated.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) }
  migrated.students = Array.isArray(data.students) ? data.students.map(s => {
    const courseType = COURSE_TYPES.some(c => c.id === s.courseType)
      ? s.courseType
      : mapOldCourse(s.licenseClass)
    const old = (s.priorProgress && typeof s.priorProgress === 'object') ? s.priorProgress : {}
    const priorProgress = emptyProgress()
    for (const key of Object.keys(priorProgress)) {
      if (old[key] && typeof old[key] === 'object') {
        priorProgress[key] = {
          minutes: Number(old[key].minutes) || 0,
          km: Number(old[key].km) || 0,
        }
      }
    }
    return {
      ...s,
      courseType,
      courseStartDate: s.courseStartDate || s.startDate || '',
      priorProgress,
      weeklySlots: (Array.isArray(s.weeklySlots) ? s.weeklySlots : []).map(w => ({
        ...w,
        slotId: w.slotId || newId(),
      })),
    }
  }) : []
  migrated.lessons = Array.isArray(data.lessons) ? data.lessons.map(l => ({
    ...l,
    slotId: l.slotId || null,
    plannedDate: l.plannedDate || null,
    batchId: l.batchId || null,
  })) : []
  migrated.payments = Array.isArray(data.payments) ? data.payments : []
  migrated.version = CURRENT_VERSION
  return migrated
}
