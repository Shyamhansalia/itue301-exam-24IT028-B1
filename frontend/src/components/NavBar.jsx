import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath } from '../utils/roleRoutes.js';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={user ? dashboardPath(user.role) : '/'} className="brand">Swift<span>Parcel</span></NavLink>
        <nav className="nav-links">
          {user?.role === 'customer' && <NavLink to="/customer">Overview</NavLink>}
          {user?.role === 'customer' && <NavLink to="/book">Book parcel</NavLink>}
          {user?.role === 'customer' && <NavLink to="/my-parcels">My parcels</NavLink>}
          {user?.role === 'agent' && <NavLink to="/agent">Operations</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin dashboard</NavLink>}
        </nav>
        {user && (
          <div className="nav-user">
            <span className="hello">{user.name} ({user.role})</span>
            <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}
