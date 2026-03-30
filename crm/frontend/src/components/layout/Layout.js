import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const icons = {
  dashboard: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/>
    </svg>
  ),
  leads: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6" cy="5" r="3"/><path d="M1 14c0-3 2-5 5-5h2c3 0 5 2 5 5"/>
      <path d="M11 8l2 2 3-3" strokeLinecap="round"/>
    </svg>
  ),
  kanban: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="4" height="10" rx="1"/><rect x="6" y="1" width="4" height="7" rx="1"/>
      <rect x="11" y="1" width="4" height="13" rx="1"/>
    </svg>
  ),
  pipeline: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1 4h14M3 8h10M5 12h6" strokeLinecap="round"/>
    </svg>
  ),
  analytics: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1 13L5 8l3 3 3-5 3 2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  meetings: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="3" width="14" height="12" rx="1.5"/>
      <path d="M5 1v4M11 1v4M1 7h14" strokeLinecap="round"/>
    </svg>
  ),
  users: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="5" cy="5" r="2.5"/><circle cx="11" cy="5" r="2.5"/>
      <path d="M1 14c0-2.5 1.8-4 4-4"/><path d="M9 14c0-2.5 1.8-4 4-4"/>
    </svg>
  ),
  logout: (
    <svg className="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M10 11l3-3-3-3M13 8H6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: icons.dashboard },
    { to: '/leads', label: 'Leads', icon: icons.leads },
    { to: '/kanban', label: 'Kanban Board', icon: icons.kanban },
    { to: '/pipeline', label: 'Pipeline', icon: icons.pipeline },
    { to: '/meetings', label: 'Meetings', icon: icons.meetings },
    { to: '/analytics', label: 'Analytics', icon: icons.analytics },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-text">SalesForge</div>
          <div className="logo-sub">CRM Platform</div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-label">Main</div>
            {navLinks.map(link => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {link.icon}{link.label}
              </NavLink>
            ))}
          </div>

          {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
            <div className="nav-section">
              <div className="nav-section-label">Admin</div>
              <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {icons.users}Team
              </NavLink>
            </div>
          )}
        </nav>

        <div className="sidebar-user">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-name truncate">{user?.name}</div>
              <div className="user-role">{user?.role?.replace('_', ' ')}</div>
            </div>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={handleLogout} title="Logout">
              {icons.logout}
            </button>
          </div>
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <header className="topbar">
          <div className="topbar-search">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="var(--text-dim)" strokeWidth="1.5">
              <circle cx="6.5" cy="6.5" r="4.5"/><path d="M10 10l3 3" strokeLinecap="round"/>
            </svg>
            <input placeholder="Search leads, contacts..." />
          </div>
          <div className="topbar-actions">
            <span className="badge badge-new" style={{ fontSize: 11 }}>
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
