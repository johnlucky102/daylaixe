import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Students from './pages/Students.jsx'
import StudentDetail from './pages/StudentDetail.jsx'
import StudentForm from './pages/StudentForm.jsx'
import Schedule from './pages/Schedule.jsx'
import LessonForm from './pages/LessonForm.jsx'
import LessonLog from './pages/LessonLog.jsx'
import Payments from './pages/Payments.jsx'
import RemindTomorrow from './pages/RemindTomorrow.jsx'
import Settings from './pages/Settings.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="students" element={<Students />} />
        <Route path="students/new" element={<StudentForm />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="students/:id/edit" element={<StudentForm />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="lessons/new" element={<LessonForm />} />
        <Route path="lessons/:id/edit" element={<LessonForm />} />
        <Route path="lessons/:id/log" element={<LessonLog />} />
        <Route path="payments" element={<Payments />} />
        <Route path="remind-tomorrow" element={<RemindTomorrow />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
