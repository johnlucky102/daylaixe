import TeacherInfoCard from '../components/settings/TeacherInfoCard.jsx'
import MessageTemplateCard from '../components/settings/MessageTemplateCard.jsx'
import BackupCard from '../components/settings/BackupCard.jsx'
import ExportCard from '../components/settings/ExportCard.jsx'
import DeleteDataCard from '../components/settings/DeleteDataCard.jsx'

export default function Settings() {
  return (
    <div className="py-4 space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>

      <TeacherInfoCard />
      <MessageTemplateCard />
      <BackupCard />
      <ExportCard />
      <DeleteDataCard />

      <footer className="text-center text-xs text-gray-400 pt-2 pb-4">
        <p>Phiên bản 1.0</p>
        <p className="mt-1">Dữ liệu của bạn không được gửi đi đâu cả.</p>
      </footer>
    </div>
  )
}
