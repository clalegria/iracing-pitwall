import { Link, Navigate, Route, Routes } from "react-router-dom";
import Laptimes from "./pages/laptimes/Laptimes";
import Manage from "./pages/manage/Manage";
import ManageCars from "./pages/manage/ManageCars";
import ManageLaps from "./pages/manage/ManageLaps";
import ManageTracks from "./pages/manage/ManageTracks";

function App() {
  return (
    <div>
      <nav className="app-nav">
        <span className="app-nav__brand">iRacing Pitwall</span>
        <div className="app-nav__links">
          <Link to="/laptimes">Laptimes</Link>
          <Link to="/manage">Manage</Link>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/laptimes" replace />} />
        <Route path="/laptimes" element={<Laptimes />} />
        <Route path="/manage" element={<Manage />}>
          <Route index element={<Navigate to="laps" replace />} />
          <Route path="laps" element={<ManageLaps />} />
          <Route path="cars" element={<ManageCars />} />
          <Route path="tracks" element={<ManageTracks />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;
