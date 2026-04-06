import { Routes, Route, Link } from 'react-router-dom'
import LaptimesAllTime from './pages/laptimes/AllTime'

function App() {
  return (
    <div>
      <nav>
        <Link to="/laptimes/all-time">Laptimes</Link>
      </nav>
      <Routes>
        <Route path="/laptimes/all-time" element={<LaptimesAllTime />} />
      </Routes>
    </div>
  )
}

export default App