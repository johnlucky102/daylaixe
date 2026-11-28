import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

// Stub localStorage trước khi import storage.js
const store = new Map()
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
  clear: () => store.clear(),
}

const { loadData, migrate, saveData, CURRENT_VERSION } = await import('../src/lib/storage.js')

beforeEach(() => store.clear())

test('migrate v1 -> v2 đúng bảng khóa', () => {
  const data = {
    version: 1,
    students: [
      { id: '1', licenseClass: 'B1_AT', weeklySlots: [{ weekday: 1, startTime: '07:00' }] }, { id: '2', licenseClass: 'B1' },
      { id: '3', licenseClass: 'B2' }, { id: '4', licenseClass: 'A1' },
      { id: '5', licenseClass: 'A2' }, { id: '6', licenseClass: 'C' },
    ],
    lessons: [{ id: 'l1' }], payments: [],
  }
  const m = migrate(data)
  assert.equal(m.version, 2)
  assert.equal(CURRENT_VERSION, 2)
  assert.deepEqual(m.students.map(s => s.courseType), ['B_AT', 'B_MT', 'B_MT', 'A1', 'A', 'OTHER'])
  assert.equal(m.students[0].courseStartDate, '')
  assert.ok(m.students[0].weeklySlots[0].slotId)
  assert.equal(m.students[1].weeklySlots.length, 0)
  assert.equal(m.lessons[0].slotId, null)
  assert.equal(m.lessons[0].plannedDate, null)
  assert.equal(m.lessons[0].batchId, null)
})

test('migrate idempotent: giữ slotId và courseType đã có', () => {
  const first = migrate({ version: 1, students: [{ id: '1', licenseClass: 'B2', weeklySlots: [{ slotId: 'fixed', weekday: 1 }] }], lessons: [], payments: [] })
  const second = migrate(first)
  assert.equal(second.students[0].courseType, 'B_MT')
  assert.equal(second.students[0].weeklySlots[0].slotId, 'fixed')
})

test('loadData backup bản gốc trước migrate và lưu ngay v2', () => {
  const v1 = { version: 1, students: [{ id: '1', licenseClass: 'B2' }], lessons: [], payments: [] }
  localStorage.setItem('laixe_data_v1', JSON.stringify(v1))
  const out = loadData()
  assert.equal(out.version, 2)
  assert.ok(localStorage.getItem('laixe_pre_v2_backup'))
  assert.deepEqual(JSON.parse(localStorage.getItem('laixe_pre_v2_backup')), v1)
  assert.equal(JSON.parse(localStorage.getItem('laixe_data_v1')).version, 2)
})

test('loadData không ghi đè backup khi đã tồn tại', () => {
  localStorage.setItem('laixe_pre_v2_backup', 'ORIGINAL')
  localStorage.setItem('laixe_data_v1', JSON.stringify({ version: 1, students: [], lessons: [], payments: [] }))
  loadData()
  assert.equal(localStorage.getItem('laixe_pre_v2_backup'), 'ORIGINAL')
})

test('JSON hỏng: chép chuỗi gốc sang key backup', () => {
  const bad = '{bad json'
  localStorage.setItem('laixe_data_v1', bad)
  const out = loadData()
  assert.equal(out.version, 2)
  assert.equal(localStorage.getItem('laixe_backup_json_hong'), bad)
})

test('saveData ghi được dữ liệu', () => {
  assert.equal(saveData({ version: 2, students: [], lessons: [], payments: [] }), true)
  assert.equal(JSON.parse(localStorage.getItem('laixe_data_v1')).version, 2)
})
