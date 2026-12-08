import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, ClipboardList, LogOut, Stethoscope, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/book') : '/'} className="brand">
          <span className="brand-icon">
            <Activity size={20} strokeWidth={2.5} />
          </span>
          <span className="brand-text">
            Medi<strong>Slot</strong>
          </span>
        </Link>

        {token ? (
          <nav className="nav-links" aria-label="Primary navigation">
            {role === 'doctor' ? (
              <Link to="/doctor" className={isActive('/doctor')}>
                <Stethoscope size={17} />
                <span>Doctor Panel</span>
              </Link>
            ) : (
              <>
                <Link to="/book" className={isActive('/book')}>
                  <CalendarPlus size={17} />
                  <span>Book Appointment</span>
                </Link>
                <Link to="/my-appointments" className={isActive('/my-appointments')}>
                  <ClipboardList size={17} />
                  <span>My Appointments</span>
                </Link>
              </>
            )}
          </nav>
        ) : (
          <nav className="nav-links" aria-label="Authentication navigation">
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
            <Link to="/register" className={isActive('/register')}>
              Create Account
            </Link>
          </nav>
        )}

        {token && (
          <div className="nav-user">
            <div className="user-pill">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-role-tag">{role}</span>
            </div>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
