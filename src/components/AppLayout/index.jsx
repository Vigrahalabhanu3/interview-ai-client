import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import Navbar from '../Navbar';
import './index.css';

function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const isInterview = pathname.startsWith('/interview/');

  useEffect(() => {
    document.querySelector('.app-content-area')?.scrollTo(0, 0);
  }, [pathname]);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="app-layout">
      {!isInterview && <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />}
      <div className={`app-main-viewport ${isInterview ? 'interview-main-viewport' : ''}`}>
        <Navbar onToggleSidebar={toggleSidebar} isInterview={isInterview} />
        <main className="app-content-area">{children}</main>
      </div>
    </div>
  );
}

export default AppLayout;
