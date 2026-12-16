import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import Navbar from '../Navbar';
import './index.css';

function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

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
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />
      <div className="app-main-viewport">
        <Navbar onToggleSidebar={toggleSidebar} />
        <main className="app-content-area">{children}</main>
      </div>
    </div>
  );
}

export default AppLayout;
