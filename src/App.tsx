import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import RepoDetail from './pages/RepoDetail'

export default function App() {
  return (
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/repo/:owner/:name' element={<RepoDetail />} />
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  )
}
