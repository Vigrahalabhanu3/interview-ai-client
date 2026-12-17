import { useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import { getHistory } from '../../services/historyService.js';
import { calculateStreak } from '../../utils/streakUtils.js';
import { MdMenu } from 'react-icons/md';
import { FaUserCircle } from 'react-icons/fa';
import { BsFire } from 'react-icons/bs';
import { BsMoon, BsSun } from 'react-icons/bs';
import './index.css';

function Navbar({ onToggleSidebar, isInterview = false }) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [streakInfo, setStreakInfo] = useState(() => {
    try { return JSON.parse(localStorage.getItem('interview-streak')) || { currentStreak: 0, practicedToday: false }; }
    catch { return { currentStreak: 0, practicedToday: false }; }
  });
  const [theme, setTheme] = useState(() => localStorage.getItem('interview-theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('interview-theme', theme);
  }, [theme]);

  useEffect(() => {
    // The navbar is mounted on every protected route, but history is not a
    // global dependency. Only pages that actually display streak/history
    // data may request it; setup, live interview, and feedback stay quiet.
    const historyPages = ['/history', '/profile'];
    if (!user || !historyPages.includes(location.pathname)) return;
    const fetchStreak = async () => {
      try {
        const historyData = await getHistory(1, 100);
        const calculated = calculateStreak(historyData.entries || []);
        setStreakInfo(calculated);
        localStorage.setItem('interview-streak', JSON.stringify(calculated));
      } catch (err) {
        // Silent catch
      }
    };
    fetchStreak();
  }, [user, location.pathname]);

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
      case '/dashboard':
        return 'Dashboard Overview';
      case '/setup':
        return 'Configure Mock Interview';
      case '/history':
        return 'Interview Session History';
      case '/profile':
        return 'Candidate Profile & Preferences';
      default:
        if (location.pathname.startsWith('/interview/')) return 'Live Interview Room';
        if (location.pathname.startsWith('/feedback/')) return 'Performance Evaluation';
        return 'AI Mock Interview';
    }
  };

  const getMobilePageTitle = () => {
    switch (location.pathname) {
      case '/':
      case '/dashboard':
        return 'Dashboard';
      case '/setup':
        return 'Start Interview';
      case '/history':
        return 'Interview History';
      case '/profile':
        return 'My Profile';
      default:
        if (location.pathname.startsWith('/interview/')) return 'Live Interview';
        if (location.pathname.startsWith('/feedback/')) return 'Interview Results';
        return 'AI Interview';
    }
  };

  return (
    <header className="top-navbar">
      <div className="top-navbar-left">
        {!isInterview && <button
          className="sidebar-toggle-btn"
          onClick={onToggleSidebar}
          aria-controls="candidate-navigation"
          aria-label="Toggle Navigation Sidebar"
        >
          <MdMenu className="toggle-icon" />
        </button>}

        <div className="top-page-title-group">
          <span className="page-title page-title-desktop">{getPageTitle()}</span>
          <span className="page-title page-title-mobile">{getMobilePageTitle()}</span>
        </div>
      </div>

      <div className="top-navbar-right">
        <button type="button" className="theme-toggle-btn" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
          {theme === 'light' ? <BsMoon /> : <BsSun />}
          <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
        </button>
        {user && !isInterview && (
          <div className="user-profile-widget">
            <div
              className={`navbar-streak-badge ${streakInfo.currentStreak > 0 ? 'active' : ''}`}
              onClick={() => navigate('/profile')}
              title={`Daily Practice Streak: ${streakInfo.currentStreak} Day(s)`}
            >
              <BsFire className="streak-flame-icon" />
              <span>{streakInfo.currentStreak}d Streak</span>
            </div>

            <div
              className="user-avatar-badge"
              onClick={() => navigate('/profile')}
              title="View Candidate Profile & Preferences"
              style={{ cursor: 'pointer' }}
            >
              <FaUserCircle className="user-avatar-icon" />
              <span className="user-display-name">{user.name}</span>
            </div>

          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
