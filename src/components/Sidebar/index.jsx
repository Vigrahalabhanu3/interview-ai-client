import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext.jsx';
import {
  BsSpeedometer2,
  BsPlayCircleFill,
  BsClockHistory,
  BsPersonCircle,
  BsChevronLeft,
  BsBoxArrowRight,
} from 'react-icons/bs';
import './index.css';

function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useContext(AuthContext);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: BsSpeedometer2 },
    { path: '/setup', label: 'Start Interview', icon: BsPlayCircleFill },
    { path: '/history', label: 'Interview History', icon: BsClockHistory },
    { path: '/profile', label: 'My Profile', icon: BsPersonCircle },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && <button type="button" className="sidebar-backdrop" onClick={onClose} aria-label="Close navigation" />}

      <aside id="candidate-navigation" className={`sidebar-container ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Sidebar Header / Brand */}
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand" onClick={onClose}>
            <div className="sidebar-brand-text">
              <span className="sidebar-title">AI Interview</span>
            </div>
          </Link>
          <button className="sidebar-mobile-close" onClick={onClose} aria-label="Close Sidebar">
            <BsChevronLeft />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          <div className="sidebar-menu-label">Main Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.path === '/'
              ? location.pathname === '/' || location.pathname === '/dashboard'
              : item.path === '/setup'
                ? location.pathname === '/setup' || location.pathname.startsWith('/interview/')
                : item.path === '/history'
                  ? location.pathname === '/history' || location.pathname.startsWith('/feedback/')
                  : location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'sidebar-nav-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={onClose}
              >
                <Icon className="sidebar-nav-icon" />
                <span className="sidebar-nav-label">{item.label}</span>
                {isActive && <div className="sidebar-active-indicator" />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-logout-btn" onClick={handleLogout}>
            <BsBoxArrowRight className="sidebar-logout-icon" />
            <span>Logout</span>
          </button>
        </div>

      </aside>
    </>
  );
}

export default Sidebar;
