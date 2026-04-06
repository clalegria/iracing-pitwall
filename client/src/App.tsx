import { Routes, Route, Link } from 'react-router-dom'
import Laptimes from './pages/laptimes/Laptimes'

function App() {
  return (
    <div>
      <nav>
        <Link to="/laptimes">Laptimes</Link>
      </nav>
      <Routes>
        <Route path="/laptimes" element={<Laptimes />} />
      </Routes>
    </div>
  )
}

export default App