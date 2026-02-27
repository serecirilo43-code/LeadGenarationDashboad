import { Routes, Route } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import DeleteHistoryPage from './pages/DeleteHistoryPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/delete-history" element={<DeleteHistoryPage />} />
    </Routes>
  )
}
