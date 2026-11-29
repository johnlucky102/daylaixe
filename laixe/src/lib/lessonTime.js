// Số phút tính cho một buổi học: ưu tiên actualMin, thiếu thì dùng durationMin

export function lessonCountedMinutes(lesson) {
  const actual = Number(lesson?.actualMin)
  if (actual > 0) return actual
  const planned = Number(lesson?.durationMin)
  return planned > 0 ? planned : 0
}

export function sumCountedMinutes(lessons) {
  if (!Array.isArray(lessons)) return 0
  return lessons.reduce((sum, l) => sum + lessonCountedMinutes(l), 0)
}
