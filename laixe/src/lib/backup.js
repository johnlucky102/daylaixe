// Tải/khôi phục bản sao lưu JSON

import { todayStr } from './date.js'

export function backupFilename() {
  return `laixe-backup-${todayStr()}.json`
}

export function downloadBackup(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFilename()
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Kiểm tra file trước khi thay thế dữ liệu hiện tại
export function parseBackupFile(text) {
  try {
    const obj = JSON.parse(text)
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, error: 'File không đúng định dạng dữ liệu.' }
    }
    const thieu = ['students', 'lessons', 'payments'].filter(k => !Array.isArray(obj[k]))
    if (thieu.length > 0) {
      return { ok: false, error: `File thiếu các phần: ${thieu.join(', ')}.` }
    }
    return { ok: true, data: obj }
  } catch {
    return { ok: false, error: 'Không đọc được file JSON. Hãy chọn đúng file sao lưu.' }
  }
}
