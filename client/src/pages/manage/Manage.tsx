import { NavLink, Outlet } from "react-router-dom";
import styles from "./Manage.module.css";

export default function Manage() {
  return (
    <div className="page">
      <h1>Manage</h1>
      <nav className={styles.subnav}>
        <NavLink to="laps" className={({ isActive }) => (isActive ? styles.active : "")}>
          Laps
        </NavLink>
        <NavLink to="cars" className={({ isActive }) => (isActive ? styles.active : "")}>
          Cars
        </NavLink>
        <NavLink to="tracks" className={({ isActive }) => (isActive ? styles.active : "")}>
          Tracks
        </NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
