import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeProgress, courseDeadline, daysUntilDeadline, formatMinutes } from '../src/lib/courseProgress.js'

const student = {
  id: 's1', courseType: 'B_MT', courseStartDate: '2026-01-01',
  priorProgress: { san: { minutes: 0, km: 0 }, duong: { minutes: 0, km: 0 }, cabin: { minutes: 0, km: 0 } },
}
const lesson = (over) => ({ id: 'x', studentId: 's1', status: 'done', km: 0, actualMin: 0, durationMin: 60, ...over })

test('34h / 239km san: du kiem tra dung, chuong trinh toi thieu sai', () => {
  const p = computeProgress({
    student,
    lessons: [lesson({ type: 'sahinh', actualMin: 2040, km: 239 })],
  })
  const san = p.rows.find(r => r.key === 'san')
  assert.equal(san.exam, true)
  assert.equal(san.program, false)
  assert.equal(san.minutes, 2040)
  assert.equal(san.km, 239)
})

test('34h / 119km san: ca 2 chua dat; 34h / 240km: ca 2 dat', () => {
  const a = computeProgress({ student, lessons: [lesson({ type: 'sahinh', actualMin: 2040, km: 119 })] })
  assert.equal(a.rows[0].exam, false)
  assert.equal(a.rows[0].program, false)
  const b = computeProgress({ student, lessons: [lesson({ type: 'sahinh', actualMin: 2040, km: 240 })] })
  assert.equal(b.rows[0].exam, true)
  assert.equal(b.rows[0].program, true)
})

test('duong 1200p/810km dat kiem tra; 2400p/810km dat ca 2', () => {
  const a = computeProgress({ student, lessons: [lesson({ type: 'duongtruong', actualMin: 1200, km: 810 })] })
  const duong = a.rows.find(r => r.key === 'duong')
  assert.equal(duong.exam, true)
  assert.equal(duong.program, false)
  const b = computeProgress({ student, lessons: [lesson({ type: 'duongtruong', actualMin: 2400, km: 810 })] })
  assert.equal(b.rows.find(r => r.key === 'duong').program, true)
})

test('priorProgress duoc cong vao va nhac km=0', () => {
  const s = { ...student, priorProgress: { san: { minutes: 60, km: 50 }, duong: { minutes: 0, km: 0 }, cabin: { minutes: 0, km: 0 } } }
  const p = computeProgress({ student: s, lessons: [lesson({ type: 'sahinh', actualMin: 0, km: 0, durationMin: 0 })] })
  assert.equal(p.rows[0].minutes, 60)
  assert.equal(p.rows[0].km, 50)
  assert.equal(p.zeroKmRows.length, 0)
  const q = computeProgress({ student, lessons: [lesson({ type: 'sahinh', actualMin: 60, km: 0 })] })
  assert.ok(q.zeroKmRows.includes('san'))
  assert.equal(q.zeroKmCount, 1)
})

test('fallback actualMin = durationMin khi thieu', () => {
  const p = computeProgress({ student, lessons: [lesson({ type: 'cabin', actualMin: 0, durationMin: 120 })] })
  assert.equal(p.rows.find(r => r.key === 'cabin').minutes, 120)
})

test('san fallback actualMin = durationMin khi thieu (khop lessonTime)', () => {
  const p = computeProgress({ student, lessons: [lesson({ type: 'sahinh', actualMin: 0, durationMin: 60, km: 0 })] })
  assert.equal(p.rows.find(r => r.key === 'san').minutes, 60)
})

test('han khóa tinh ca ngay dau (90 ngay tu 01/11 -> 29/01)', () => {
  assert.equal(courseDeadline('2026-11-01', 'B_MT'), '2027-01-29')
  const r = daysUntilDeadline('2027-01-29', '2027-01-29')
  assert.deepEqual(r, { expired: false, days: 1 })
  assert.deepEqual(daysUntilDeadline('2027-01-29', '2027-01-30'), { expired: true, days: 1 })
})

test('formatMinutes', () => {
  assert.equal(formatMinutes(2040), '34h')
  assert.equal(formatMinutes(2010), '33h30')
})
