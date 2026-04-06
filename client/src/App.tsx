import { Routes, Route, Link } from 'react-router-dom'
import Laptimes from './pages/laptimes/Laptimes'

function App() {
  return (
    <div>
      <nav className="app-nav">
        <span className="app-nav__brand">iRacing Pitwall</span>
        <div className="app-nav__links">
          <Link to="/laptimes">Laptimes</Link>
        </div>
      </nav>
      <Routes>
        <Route path="/laptimes" element={<Laptimes />} />
      </Routes>
    </div>
  )
}

export default App