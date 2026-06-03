import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../context/AuthContext';
import { ImpersonationBanner } from '../../pages/admin/UsersList';

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);       // mobile open/close
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false); // desktop collapsed
  const { isAdmin } = useAuth();

  // When admin is impersonating, we still use the correct user-based layout
  // The ImpersonationBanner in App.jsx sits outside this layout, so topbar/sidebar
  // always reflects the current active session's role — no leakage.

  const toggleMobile  = () => setSidebarOpen(p => !p);
  const toggleDesktop = () => setSidebarCollapsed(p => !p);
  const closeMobile   = () => setSidebarOpen(false);

  return (
    <div className="wrapper">
      {/* Sidebar overlay for mobile */}
      <div
        className={`sidebar-overlay${sidebarOpen ? ' active' : ''}`}
        onClick={closeMobile}
      />

      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={closeMobile}
        onToggleCollapse={toggleDesktop}
      />

      <div className={`page-wrapper${sidebarCollapsed ? ' sidebar-collapsed-layout' : ''}`}>
  <Topbar
  onMenuToggle={toggleMobile}
  onDesktopToggle={toggleDesktop}
  sidebarCollapsed={sidebarCollapsed}
/>

<ImpersonationBanner />   {/* 👈 yellow bar here */}

<div className="page-content">
  <Outlet />
</div>
      </div>
    </div>
  );
};

export default MainLayout;
