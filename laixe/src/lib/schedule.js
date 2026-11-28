// Kiểm tra slot buổi học & sinh lịch tự động (logic thuần, test được bằng node --test)

import { COURSE_RULES } from './constants.js'
import { timeToMinutes, addDays } from './date.js'
import { checkRoadWarnings } from './lessonRules.js'
import { newId } from './id.js'

const INACTIVE = new Set(['cancelled', 'noshow'])

// Chuẩn hóa địa điểm để so sánh: trim, gộp khoảng trắng, không phân biệt hoa thường
export function normalizeLocation(loc) {
  return String(loc || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

// Kiểm tra một slot có xếp được không.
// Trả { conflict, group, reason, warning, needsConfirm }
export function checkLessonSlot(lessons, students, candidate, excludeLessonId = null) {
  const studentOf = new Map((Array.isArray(students) ? students : []).map(s => [s.id, s]))
  const courseOf = (l) => studentOf.get(l.studentId)?.courseType || null
  const active = (Array.isArray(lessons) ? lessons : []).filter(l =>
    !INACTIVE.has(l.status) && (!excludeLessonId || l.id !== excludeLessonId))

  // 1. Phân rả mates / rest
  const isMate = (l) =>
    candidate.type === 'sahinh' && l.type === 'sahinh' &&
    l.date === candidate.date && l.startTime === candidate.startTime &&
    normalizeLocation(l.location) === normalizeLocation(candidate.location) &&
    courseOf(l) === candidate.courseType
  const mates = active.filter(isMate)
  const rest = active.filter(l => !isMate(l))

  // 2. Kiểm tra REST trước (chặn cứng)
  for (const l of rest) {
    if (l.date === candidate.date && l.startTime === candidate.startTime &&
        l.studentId === candidate.studentId) {
      return { conflict: l, group: null, reason: 'same-student', warning: null, needsConfirm: false }
    }
  }
  const s = timeToMinutes(candidate.startTime)
  const e = s + Number(candidate.durationMin || 0)
  for (const l of rest) {
    if (l.date !== candidate.date) continue
    const ls = timeToMinutes(l.startTime)
    const le = ls + Number(l.durationMin || 0)
    if (s < le && ls < e) {
      return { conflict: l, group: null, reason: 'overlap', warning: null, needsConfirm: false }
    }
  }

  // 3. Xét MATES
  for (const m of mates) {
    if (m.studentId === candidate.studentId) {
      return { conflict: m, group: null, reason: 'same-student', warning: null, needsConfirm: false }
    }
  }
  const max = COURSE_RULES[candidate.courseType]?.groupMax ?? 1
  const count = mates.length
  if (count >= max) {
    return {
      conflict: null,
      group: { count, max, full: true },
      reason: 'group-full',
      warning: `Nhóm sa hình đã đầy (${count}/${max}). Vẫn xếp buổi này?`,
      needsConfirm: true,
    }
  }
  return {
    conflict: null,
    group: { count: count + 1, max, full: false },
    reason: null,
    warning: null,
    needsConfirm: false,
  }
}

// Wrapper tương thích: trả lesson|null như logic cũ (không ghép nhóm)
export function findConflict(lessons, date, startTime, durationMin, excludeLessonId = null) {
  return checkLessonSlot(lessons, [], { date, startTime, durationMin }, excludeLessonId).conflict
}

function mondayOf(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  const day = d.getDay()
  return addDays(dateStr, day === 0 ? -6 : 1 - day)
}

// Sinh lịch. Thuần logic: KHÔNG ghi vào store. Trả danh sách buổi + báo cáo.
export function generateSchedule({ lessons, students, fromDate, weeks }) {
  const batchId = newId()
  const working = Array.isArray(lessons) ? [...lessons] : []
  const newOnes = []
  const report = {
    created: 0, conflict: 0, overdue: 0, existing: 0, groupFull: 0,
    roadWarnings: [], overdueNames: [], items: [],
  }
  const base = mondayOf(fromDate)

  for (const student of students) {
    if (student.status !== 'active') continue
    const slots = Array.isArray(student.weeklySlots) ? student.weeklySlots : []
    if (slots.length === 0) continue
    const rules = COURSE_RULES[student.courseType]
    const deadline = student.courseStartDate && rules
      ? addDays(student.courseStartDate, rules.maxDays - 1)
      : null

    for (const slot of slots) {
      for (let i = 0; i < weeks; i++) {
        const date = addDays(base, i * 7 + ((Number(slot.weekday) + 6) % 7))
        if (date < fromDate) continue

        if (deadline && date > deadline) {
          report.overdue++
          if (!report.overdueNames.includes(student.fullName)) report.overdueNames.push(student.fullName)
          continue
        }
        const key = `${slot.slotId}|${date}`
        if (working.some(l => l.slotId && l.plannedDate && `${l.slotId}|${l.plannedDate}` === key)) {
          report.existing++
          continue
        }
        const candidate = {
          date,
          startTime: slot.startTime,
          durationMin: Number(slot.durationMin) || 60,
          studentId: student.id,
          courseType: student.courseType,
          location: slot.location || '',
          type: slot.type || 'sahinh',
        }
        const check = checkLessonSlot(working, students, candidate)
        if (check.reason === 'same-student' || check.reason === 'overlap') {
          report.conflict++
          continue
        }
        if (check.needsConfirm) report.groupFull++

        const warnings = checkRoadWarnings({
          lessons: working,
          studentId: student.id,
          date,
          startTime: candidate.startTime,
          durationMin: candidate.durationMin,
        })
        if (warnings.length > 0) {
          report.roadWarnings.push({ date, student: student.fullName, startTime: candidate.startTime, warnings })
        }

        const item = {
          id: `__tmp_${newOnes.length}`,
          studentId: student.id,
          date,
          plannedDate: date,
          startTime: candidate.startTime,
          durationMin: candidate.durationMin,
          location: candidate.location,
          type: candidate.type,
          slotId: slot.slotId,
          batchId,
          status: 'planned',
          km: 0,
          actualMin: 0,
          mistakes: [],
          rating: 0,
          note: '',
        }
        working.push(item)
        newOnes.push(item)
        report.created++
        if (report.items.length < 8) {
          report.items.push({ date, startTime: item.startTime, student: student.fullName, slotId: slot.slotId })
        }
      }
    }
  }
  return {
    batchId,
    lessons: newOnes.map(l => {
      const copy = { ...l }
      delete copy.id
      return copy
    }),
    report,
  }
}
