import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <NavLink to="/" className="brand">
          🎬 CineList
        </NavLink>
        <nav className="nav-links">
          <NavLink to="/" end>
            Movies
          </NavLink>
          {user ? (
            <>
              <NavLink to="/watchlist">My watchlist</NavLink>
              <NavLink to="/movies/new">Add movie</NavLink>
              <NavLink to="/profile">👤 {user.username}</NavLink>
              <button className="btn btn-ghost btn-small" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-small">
                Sign up
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
