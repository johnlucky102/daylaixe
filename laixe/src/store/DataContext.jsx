import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { loadData, saveData } from '../lib/storage.js'
import { newId } from '../lib/id.js'
import { timeToMinutes } from '../lib/date.js'

const DataContext = createContext(null)

// Helper: tìm lesson trùng giờ
function findConflict(lessons, date, startTime, durationMin, excludeLessonId = null) {
  const newStart = timeToMinutes(startTime)
  const newEnd = newStart + durationMin
  return lessons.find(l => {
    if (excludeLessonId && l.id === excludeLessonId) return false
    if (l.status === 'cancelled') return false
    if (l.date !== date) return false
    const lStart = timeToMinutes(l.startTime)
    const lEnd = lStart + l.durationMin
    return newStart < lEnd && lStart < newEnd
  }) || null
}

export function DataProvider({ children }) {
  const [data, setData] = useState(() => loadData())
  const [ready, setReady] = useState(false)

  // Khởi tạo xong thì set ready
  useEffect(() => {
    setReady(true)
  }, [])

  // Tự động lưu khi data thay đổi
  useEffect(() => {
    if (ready) {
      saveData(data)
    }
  }, [data, ready])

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
    const totalMin = lessons.reduce((sum, l) => sum + Number(l.actualMin || 0), 0)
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
      licenseClass: 'B2',
      startDate: '',
      totalFee: 0,
      status: 'active',
      note: '',
      createdAt: new Date().toISOString(),
      ...student,
    }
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
      ...lesson,
    }
    setData(d => ({ ...d, lessons: [...d.lessons, newLesson] }))
    return newLesson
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
    ready,
    // CRUD
    addStudent,
    updateStudent,
    deleteStudent,
    addLesson,
    updateLesson,
    deleteLesson,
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
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) {
    throw new Error('useData phải dùng trong DataProvider')
  }
  return ctx
}