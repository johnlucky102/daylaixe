import { useState, useEffect, useCallback, useRef } from 'react'
import { loadData, saveData } from '../lib/storage.js'
import { newId } from '../lib/id.js'
import { findConflict, checkLessonSlot } from '../lib/schedule.js'
import { sumCountedMinutes } from '../lib/lessonTime.js'
import { DataContext } from './context.js'

export function DataProvider({ children }) {
  const [data, setData] = useState(() => loadData())
  const [recentBatches, setRecentBatches] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('laixe_recent_batches') || '[]')
    } catch {
      return []
    }
  })
  useEffect(() => {
    try { sessionStorage.setItem('laixe_recent_batches', JSON.stringify(recentBatches)) } catch { /* bỏ qua */ }
  }, [recentBatches])
  const skipFirstSave = useRef(true)

  // Tự động lưu khi data thay đổi (bỏ qua lần mount đầu)
  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false
      return
    }
    saveData(data)
  }, [data])

  // ===== Helpers tính toán =====
  const totalPaid = useCallback((studentId) => {
    return data.payments
      .filter(p => p.studentId === studentId)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  }, [data.payments])

  const debt = useCallback((studentId) => {
    const student = data.students.find(s => s.id === studentId)
    if (!student) return 0
    return Number(student.totalFee || 0) - totalPaid(studentId)
  }, [data.students, totalPaid])

  const doneLessons = useCallback((studentId) => {
    return data.lessons.filter(l => l.studentId === studentId && l.status === 'done')
  }, [data.lessons])

  const studentStats = useCallback((studentId) => {
    const lessons = doneLessons(studentId)
    const totalKm = lessons.reduce((sum, l) => sum + Number(l.km || 0), 0)
    const totalMin = sumCountedMinutes(lessons)
    const totalHours = Math.round((totalMin / 60) * 10) / 10 // 1 chữ số thập phân
    const avgRating = lessons.length > 0
      ? lessons.reduce((sum, l) => sum + Number(l.rating || 0), 0) / lessons.length
      : 0
    return {
      doneCount: lessons.length,
      totalKm,
      totalHours,
      avgRating: Math.round(avgRating * 10) / 10,
    }
  }, [doneLessons])

  const getStudent = useCallback((id) => {
    return data.students.find(s => s.id === id)
  }, [data.students])

  // ===== CRUD Students =====
  const addStudent = useCallback((student) => {
    const newStudent = {
      id: newId(),
      fullName: '',
      phone: '',
      courseType: 'B_MT',
      startDate: '',
      courseStartDate: '',
      totalFee: 0,
      status: 'active',
      note: '',
      weeklySlots: [],
      createdAt: new Date().toISOString(),
      ...student,
    }
    if (!newStudent.courseStartDate) newStudent.courseStartDate = newStudent.startDate || ''
    setData(d => ({ ...d, students: [...d.students, newStudent] }))
    return newStudent
  }, [])

  const updateStudent = useCallback((id, updates) => {
    setData(d => ({
      ...d,
      students: d.students.map(s => s.id === id ? { ...s, ...updates } : s)
    }))
  }, [])

  const deleteStudent = useCallback((id) => {
    setData(d => ({
      ...d,
      students: d.students.filter(s => s.id !== id),
      lessons: d.lessons.filter(l => l.studentId !== id),
      payments: d.payments.filter(p => p.studentId !== id),
    }))
  }, [])

  // ===== CRUD Lessons =====
  const addLesson = useCallback((lesson) => {
    const newLesson = {
      id: newId(),
      studentId: '',
      date: '',
      startTime: '',
      durationMin: data.settings.defaultDurationMin || 60,
      location: data.settings.defaultLocation || '',
      type: 'sahinh',
      status: 'planned',
      km: 0,
      actualMin: 0,
      mistakes: [],
      rating: 0,
      note: '',
      slotId: null,
      plannedDate: null,
      batchId: null,
      ...lesson,
    }
    setData(d => ({ ...d, lessons: [...d.lessons, newLesson] }))
    return newLesson
  }, [data.settings])

  // Thêm nhiều buổi trong 1 lần (sinh lịch tự động). Gán id thật cho từng buổi.
  const addLessons = useCallback((list) => {
    const created = (Array.isArray(list) ? list : []).map(l => ({
      id: newId(),
      studentId: '',
      date: '',
      startTime: '',
      durationMin: data.settings.defaultDurationMin || 60,
      location: data.settings.defaultLocation || '',
      type: 'sahinh',
      status: 'planned',
      km: 0,
      actualMin: 0,
      mistakes: [],
      rating: 0,
      note: '',
      slotId: null,
      plannedDate: null,
      batchId: null,
      ...l,
    }))
    if (created.length > 0) {
      setData(d => ({ ...d, lessons: [...d.lessons, ...created] }))
    }
    return created
  }, [data.settings])

  const updateLesson = useCallback((id, updates) => {
    setData(d => ({
      ...d,
      lessons: d.lessons.map(l => l.id === id ? { ...l, ...updates } : l)
    }))
  }, [])

  const deleteLesson = useCallback((id) => {
    setData(d => ({
      ...d,
      lessons: d.lessons.filter(l => l.id !== id)
    }))
  }, [])

  // Hoàn tác 1 lô sinh lịch: chỉ xóa buổi còn 'planned', giữ buổi đã ghi nhận
  const deleteLessonsByBatch = useCallback((batchId) => {
    if (!batchId) return { deleted: 0, kept: 0 }
    const inBatch = data.lessons.filter(l => l.batchId === batchId)
    const deleted = inBatch.filter(l => l.status === 'planned').length
    const kept = inBatch.length - deleted
    setData(d => ({
      ...d,
      lessons: d.lessons.filter(l => l.batchId !== batchId || l.status !== 'planned')
    }))
    return { deleted, kept }
  }, [data.lessons])

  // ===== CRUD Payments =====
  const addPayment = useCallback((payment) => {
    const newPayment = {
      id: newId(),
      studentId: '',
      date: '',
      amount: 0,
      method: 'cash',
      note: '',
      ...payment,
    }
    setData(d => ({ ...d, payments: [...d.payments, newPayment] }))
    return newPayment
  }, [])

  const deletePayment = useCallback((id) => {
    setData(d => ({
      ...d,
      payments: d.payments.filter(p => p.id !== id)
    }))
  }, [])

  // ===== Lô sinh lịch gần đây (giữ qua các lần chuyển trang) =====
  const pushBatch = useCallback((batch) => {
    setRecentBatches(list => [batch, ...list].slice(0, 3))
  }, [])
  const removeBatch = useCallback((batchId) => {
    setRecentBatches(list => list.filter(b => b.batchId !== batchId))
  }, [])

  // ===== Settings =====
  const updateSettings = useCallback((settings) => {
    setData(d => ({ ...d, settings: { ...d.settings, ...settings } }))
  }, [])

  const replaceAll = useCallback((newData) => {
    setData(newData)
  }, [])

  // ===== Conflict check =====
  const checkConflict = useCallback((date, startTime, durationMin, excludeLessonId) => {
    return findConflict(data.lessons, date, startTime, durationMin, excludeLessonId)
  }, [data.lessons])

  const value = {
    students: data.students,
    lessons: data.lessons,
    payments: data.payments,
    settings: data.settings,
    recentBatches,
    pushBatch,
    removeBatch,
    // CRUD
    addStudent,
    updateStudent,
    deleteStudent,
    addLesson,
    addLessons,
    updateLesson,
    deleteLesson,
    deleteLessonsByBatch,
    addPayment,
    deletePayment,
    updateSettings,
    replaceAll,
    // Helpers
    getStudent,
    totalPaid,
    debt,
    doneLessons,
    studentStats,
    findConflict: checkConflict,
    checkLessonSlot: (candidate, excludeLessonId) =>
      checkLessonSlot(data.lessons, data.students, candidate, excludeLessonId),
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}