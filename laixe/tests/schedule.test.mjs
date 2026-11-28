import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkLessonSlot, findConflict, normalizeLocation } from '../src/lib/schedule.js'

const students = [
  { id: 's1', courseType: 'B_MT', fullName: 'A' },
  { id: 's2', courseType: 'B_MT', fullName: 'B' },
  { id: 's3', courseType: 'C1', fullName: 'C' },
]
const base = { date: '2026-12-01', startTime: '07:00', durationMin: 60, type: 'sahinh', location: 'Sân A' }

function lesson(id, studentId, over = {}) {
  return { id, studentId, date: '2026-12-01', startTime: '07:00', durationMin: 60, type: 'sahinh', location: 'Sân A', status: 'planned', ...over }
}

test('normalizeLocation chuẩn hóa địa điểm', () => {
  assert.equal(normalizeLocation('  Sân   A '), normalizeLocation('sân a'))
})

test('rest: cùng học viên cùng giờ -> chặn', () => {
  const r = checkLessonSlot([lesson('l1', 's1')], students, { ...base, studentId: 's1', courseType: 'B_MT' })
  assert.equal(r.reason, 'same-student')
  assert.equal(r.conflict.id, 'l1')
})

test('rest: khác học viên khác khóa cùng giờ -> overlap chặn', () => {
  const r = checkLessonSlot([lesson('l1', 's3')], students, { ...base, studentId: 's1', courseType: 'B_MT' })
  assert.equal(r.reason, 'overlap')
})

test('mates: nhóm sa hình cùng khóa, địa điểm chuẩn hóa -> ghép nhóm', () => {
  const existing = [lesson('l1', 's1'), lesson('l2', 's2', { location: '  sân   a  ' })]
  const r = checkLessonSlot(existing, students, { ...base, studentId: 's1', courseType: 'B_MT' })
  // cùng s1 với l1 -> vẫn chặn
  assert.equal(r.reason, 'same-student')
  const r2 = checkLessonSlot([lesson('l1', 's1')], students, { ...base, studentId: 's2', courseType: 'B_MT' })
  assert.equal(r2.conflict, null)
  assert.equal(r2.group.count, 2)
  assert.equal(r2.group.max, 5)
  assert.equal(r2.needsConfirm, false)
})

test('cùng học viên trong nhóm (khác địa điểm) -> chặn', () => {
  const r = checkLessonSlot([lesson('l1', 's1')], students, {
    ...base, studentId: 's1', courseType: 'B_MT', location: 'Sân B',
  })
  assert.equal(r.reason, 'same-student')
})

test('nhóm đầy -> cảnh báo + cần xác nhận, không chặn cứng', () => {
  const existing = [1, 2, 3, 4, 5].map(i => lesson(`l${i}`, `x${i}`))
  const moreStudents = [...students, ...existing.map((l, i) => ({ id: l.studentId, courseType: 'B_MT', fullName: `X${i}` }))]
  const r = checkLessonSlot(existing, moreStudents, { ...base, studentId: 's1', courseType: 'B_MT' })
  assert.equal(r.reason, 'group-full')
  assert.equal(r.conflict, null)
  assert.equal(r.needsConfirm, true)
  assert.equal(r.group.max, 5)
})

test('cancelled / noshow bị bỏ qua', () => {
  const existing = [lesson('l1', 's1', { status: 'cancelled' }), lesson('l2', 's1', { status: 'noshow' })]
  const r = checkLessonSlot(existing, students, { ...base, studentId: 's1', courseType: 'B_MT' })
  assert.equal(r.conflict, null)
})

test('findConflict wrapper vẫn trả lesson|null', () => {
  assert.ok(findConflict([lesson('l1', 's1')], '2026-12-01', '07:00', 60))
  assert.equal(findConflict([lesson('l1', 's1', { status: 'cancelled' })], '2026-12-01', '07:00', 60), null)
})
