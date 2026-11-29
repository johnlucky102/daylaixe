// Tính tiến độ so với chương trình tối thiểu (theo TT 14/2025)

import { COURSE_RULES } from './constants.js'
import { addDays, todayStr } from './date.js'
import { lessonCountedMinutes } from './lessonTime.js'

const KEYS = ['san', 'duong', 'cabin']

export function courseDeadline(courseStartDate, courseType) {
  const rules = COURSE_RULES[courseType]
  if (!courseStartDate || !rules) return null
  return addDays(courseStartDate, rules.maxDays - 1) // hạn khóa tính cả ngày đầu
}

// Số ngày còn lại, tính cả hôm nay lẫn ngày hạn.
// Trả { expired:false, days:N } hoặc { expired:true, days:M } (M = số ngày quá hạn)
export function daysUntilDeadline(deadline, today = todayStr()) {
  if (!deadline) return null
  const diff = Math.round((new Date(deadline + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000)
  if (diff < 0) return { expired: true, days: -diff }
  return { expired: false, days: diff + 1 }
}

function emptyTotals() {
  return { san: { minutes: 0, km: 0 }, duong: { minutes: 0, km: 0 }, cabin: { minutes: 0, km: 0 } }
}

export function formatMinutes(minutes) {
  const h = Math.floor((Number(minutes) || 0) / 60)
  const m = (Number(minutes) || 0) % 60
  return m ? `${h}h${m}` : `${h}h`
}

// Tính tiến độ. Chỉ buổi 'done' thuộc sân/đường/cabin được tính.
export function computeProgress({ lessons, student }) {
  const actual = emptyTotals()
  let zeroKmCount = 0
  for (const l of (Array.isArray(lessons) ? lessons : [])) {
    if (l.studentId !== student.id || l.status !== 'done') continue
    const key = l.type === 'sahinh' ? 'san' : l.type === 'duongtruong' ? 'duong' : l.type === 'cabin' ? 'cabin' : null
    if (!key) continue
    actual[key].minutes += lessonCountedMinutes(l)
    actual[key].km += Number(l.km) || 0
    if (key !== 'cabin' && (Number(l.km) || 0) === 0) zeroKmCount++
  }

  const prior = student.priorProgress || emptyTotals()
  const total = emptyTotals()
  for (const key of KEYS) {
    total[key] = {
      minutes: actual[key].minutes + (Number(prior[key]?.minutes) || 0),
      km: actual[key].km + (Number(prior[key]?.km) || 0),
    }
  }

  const rules = COURSE_RULES[student.courseType]
  const minMin = rules?.minMin || null
  const minKm = rules?.minKm || null

  const rows = KEYS.map(key => {
    const m = total[key].minutes
    const km = total[key].km
    const needMin = minMin ? minMin[key] : null
    const needKm = minKm ? (minKm[key] ?? null) : null

    let program = false
    let exam = false
    if (minMin) {
      if (key === 'cabin') {
        program = m >= needMin
        exam = m >= needMin
      } else if (key === 'san') {
        program = m >= needMin && km >= needKm
        exam = m >= needMin && km >= Math.ceil(needKm * 0.5)
      } else {
        program = m >= needMin && km >= needKm
        exam = m >= Math.ceil(needMin * 0.5) && km >= needKm
      }
    }
    return {
      key,
      minutes: m,
      km,
      needMin,
      needKm,
      program,
      exam,
      zeroKm: key !== 'cabin' && m > 0 && km === 0,
    }
  })

  const deadline = courseDeadline(student.courseStartDate, student.courseType)
  const remaining = daysUntilDeadline(deadline)

  return {
    rows,
    total,
    actual,
    deadline,
    remaining,
    zeroKmCount,
    zeroKmRows: rows.filter(r => r.zeroKm).map(r => r.key),
    applicable: !!minMin,
  }
}
