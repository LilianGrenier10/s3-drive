import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import SettingsPage from './pages/SettingsPage'
import BucketListPage from './pages/BucketListPage'
import FileBrowserPage from './pages/FileBrowserPage'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/buckets" replace />} />
          <Route path="/buckets" element={<BucketListPage />} />
          <Route path="/buckets/:bucketName" element={<FileBrowserPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
