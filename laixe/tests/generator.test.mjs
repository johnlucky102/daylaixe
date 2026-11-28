import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateSchedule } from '../src/lib/schedule.js'
import { CURRENT_VERSION } from '../src/lib/storage.js'

const student = (id, over = {}) => ({
  id, fullName: `HS ${id}`, status: 'active', courseType: 'B_MT',
  courseStartDate: '2026-12-01', priorProgress: {},
  weeklySlots: [{ slotId: `slot-${id}`, weekday: 1, startTime: '07:00', durationMin: 60, type: 'sahinh', location: 'Sân A' }],
  ...over,
})

test('sinh 4 tuan tu hom nay, co plannedDate/slotId/batchId', () => {
  const out = generateSchedule({
    lessons: [], students: [student('s1')],
    fromDate: '2026-11-30', weeks: 4,
  })
  assert.equal(out.report.created, 4)
  assert.ok(out.lessons.every(l => l.plannedDate === l.date))
  assert.ok(out.lessons.every(l => l.slotId === 'slot-s1'))
  assert.ok(out.lessons.every(l => l.batchId === out.batchId))
  assert.ok(out.lessons.every(l => l.status === 'planned'))
})

test('khong sinh truoc fromDate (tuan dau)', () => {
  const out = generateSchedule({
    lessons: [], students: [student('s1')],
    fromDate: '2026-12-03', weeks: 4,
  })
  assert.equal(out.report.created, 3)
  assert.ok(out.lessons.every(l => l.date >= '2026-12-03'))
})

test('trung slotId|plannedDate: bam lai khong tao them (kể cả cancelled)', () => {
  const first = generateSchedule({ lessons: [], students: [student('s1')], fromDate: '2026-11-30', weeks: 2 })
  const existing = first.lessons.map((l, i) => ({ ...l, id: `e${i}`, status: i === 0 ? 'cancelled' : 'planned' }))
  const second = generateSchedule({ lessons: existing, students: [student('s1')], fromDate: '2026-11-30', weeks: 2 })
  assert.equal(second.report.created, 0)
  assert.equal(second.report.existing, 2)
})

test('qua han khong sinh, co ten trong bao cao', () => {
  const s = student('s1', { courseStartDate: '2026-01-01' }) // 90 ngay -> het han
  const out = generateSchedule({ lessons: [], students: [s], fromDate: '2026-11-30', weeks: 4 })
  assert.equal(out.report.created, 0)
  assert.equal(out.report.overdue, 4)
  assert.deepEqual(out.report.overdueNames, ['HS s1'])
})

test('mang lam viec: 2 slot cung khung khac hoc vien duoc tao (nhom)', () => {
  const s1 = student('s1')
  const s2 = student('s2', { weeklySlots: [{ ...s1.weeklySlots[0], slotId: 'slot-s2' }] })
  const out = generateSchedule({ lessons: [], students: [s1, s2], fromDate: '2026-11-30', weeks: 1 })
  assert.equal(out.report.created, 2)
})

test('duong truong vi pham van duoc tao va liet ke', () => {
  const s = student('s1', {
    weeklySlots: [{ slotId: 'road', weekday: 1, startTime: '07:00', durationMin: 300, type: 'duongtruong', location: '' }],
  })
  const out = generateSchedule({ lessons: [], students: [s], fromDate: '2026-11-30', weeks: 1 })
  assert.equal(out.report.created, 1)
  assert.equal(out.report.roadWarnings.length, 1)
  assert.ok(out.report.roadWarnings[0].warnings[0].includes('5–240'))
})

test('khong sinh cho hoc vien khong active', () => {
  const s = student('s1', { status: 'completed' })
  assert.equal(generateSchedule({ lessons: [], students: [s], fromDate: '2026-11-30', weeks: 4 }).report.created, 0)
})

test('CURRENT_VERSION la 2', () => {
  assert.equal(CURRENT_VERSION, 2)
})
