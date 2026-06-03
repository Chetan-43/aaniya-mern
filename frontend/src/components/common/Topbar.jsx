import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../context/AuthContext';

const Topbar = ({ onMenuToggle, onDesktopToggle }) => {
  const { user, logout, isAdmin } = useAuth();
  const [time, setTime]          = useState('');
  const [notifications, setNots] = useState([]);
  const navigate                 = useNavigate();

  const currentType = user?.type?.toLowerCase();

  /* Live IST clock */
  useEffect(() => {
    const tick = () => {
      const s = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      setTime(s.replace(', ', ' | '));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  /* Fetch notifications */
  useEffect(() => {
    api.get('/api/notifications/active')
      .then(({ data }) => { if (data.success) setNots(data.notifications || []); })
      .catch(() => {});
  }, []);

  const balance = parseFloat(user?.balance || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  });

  /* Role badge */
  const roleBadgeColor = {
    admin: '#fee2e2',
    distributor: '#fef3c7',
    retailer: '#dbeafe',
  }[currentType] || '#dbeafe';
  const roleTextColor = {
    admin: '#991b1b',
    distributor: '#92400e',
    retailer: '#1d4ed8',
  }[currentType] || '#1d4ed8';

  return (
    <header>
      <div className="topbar d-flex align-items-center gap-2">

        {/* Mobile hamburger */}
        <div className="mobile-toggle-menu" onClick={onMenuToggle}>
          <i className="bx bx-menu"></i>
        </div>

        {/* Desktop collapse toggle */}
        <div className="desktop-toggle-menu" onClick={onDesktopToggle} title="Toggle Sidebar">
          <i className="bx bx-menu"></i>
        </div>

        {/* Search */}
        <div className="search-bar d-none d-md-block">
          <input
            type="text"
            className="search-control"
            placeholder="Search services..."
          />
        </div>

        {/* IST Clock */}
        <span className="ist-clock d-none d-lg-block ms-2">{time}</span>

        {/* Wallet balance */}
        <Link to="/wallet" className="btn-wallet ms-2 text-decoration-none">
          <i className="bx bx-wallet"></i>
          ₹{balance}
        </Link>

        {/* ✅ Upgrade Plan button — inline next to wallet, only for retailer/distributor */}
        {(currentType === 'retailer' || currentType === 'distributor') && (
          <div className="d-none d-md-flex align-items-center gap-1 ms-1">
            {currentType === 'retailer' && (
              <Link
                to="/upgrade?plan=distributor"
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  background: '#dcfce7', color: '#15803d',
                  border: '1px solid #bbf7d0', borderRadius: 8,
                  padding: '4px 10px', fontSize: 12, fontWeight: 700,
                  textDecoration: 'none', whiteSpace: 'nowrap',
                }}
              >
                <i className="bx bx-up-arrow-circle" style={{ fontSize: 14 }}></i>
                Distributor <span style={{ fontSize: 10, opacity: .8 }}>₹299</span>
              </Link>
            )}
            <Link
              to="/upgrade?plan=whitelabel"
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: '#fef3c7', color: '#92400e',
                border: '1px solid #fde68a', borderRadius: 8,
                padding: '4px 10px', fontSize: 12, fontWeight: 700,
                textDecoration: 'none', whiteSpace: 'nowrap',
              }}
            >
              <i className="bx bx-crown" style={{ fontSize: 14 }}></i>
              White Label <span style={{ fontSize: 10, opacity: .8 }}>₹999</span>
            </Link>
          </div>
        )}

        {/* Right side */}
        <div className="top-menu ms-auto">
          <ul className="navbar-nav align-items-center d-flex flex-row gap-1" style={{ listStyle: 'none', margin: 0, padding: 0 }}>

            {/* Notifications */}
            <li className="nav-item dropdown">
              <a className="nav-link position-relative" href="#" data-bs-toggle="dropdown" style={{ fontSize: 20 }}>
                {notifications.length > 0 && (
                  <span className="alert-count">{notifications.length}</span>
                )}
                <i className="bx bx-bell"></i>
              </a>
              <div className="dropdown-menu dropdown-menu-end shadow"
                style={{ minWidth: 320, borderRadius: 12, padding: 0, overflow: 'hidden' }}>
                <div className="d-flex align-items-center justify-content-between px-3 py-2"
                  style={{ borderBottom: '1px solid #e5e7eb', background: '#f8fafc' }}>
                  <strong style={{ fontSize: 13, color: '#0f172a' }}>
                    <i className="bx bx-bell me-2" style={{ color: '#3B82F6' }}></i>
                    Notifications
                  </strong>
                  {isAdmin && (
                    <Link to="/admin/notifications" style={{ fontSize: 12, color: '#3B82F6' }}>Manage</Link>
                  )}
                </div>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div className="text-center py-4" style={{ fontSize: 13, color: '#94a3b8' }}>
                      <i className="bx bx-check-circle" style={{ fontSize: 28, display: 'block', marginBottom: 6, color: '#22C55E' }}></i>
                      No new notifications
                    </div>
                  ) : notifications.map((n) => (
                    <div key={n.id} style={{
                      padding: '10px 14px', fontSize: 13, borderBottom: '1px solid #f1f5f9',
                      color: '#374151', display: 'flex', gap: 10, alignItems: 'flex-start'
                    }}>
                      <i className="bx bx-info-circle" style={{ color: '#3B82F6', fontSize: 16, marginTop: 1, flexShrink: 0 }}></i>
                      <span>{n.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </li>

            {/* User avatar dropdown */}
            <li className="nav-item dropdown">
              <a
                className="d-flex align-items-center nav-link dropdown-toggle dropdown-toggle-nocaret gap-2 px-2"
                href="#"
                data-bs-toggle="dropdown"
                style={{ cursor: 'pointer' }}
              >
                <img
                  src={`/images/aayalogo.png`}
                  className="user-img"
                  alt="avatar"
                />
                <div className="user-info d-none d-sm-block">
                  <p className="user-name mb-0">{user?.name}</p>
                  <p className="designattion mb-0">{user?.type}</p>
                </div>
                <i className="bx bx-chevron-down" style={{ color: 'rgba(255,255,255,.6)', fontSize: 14 }}></i>
              </a>
              <ul className="dropdown-menu dropdown-menu-end shadow border-0"
                style={{ borderRadius: 12, minWidth: 210, padding: 8 }}>
                {/* User info header */}
                <li>
                  <div style={{
                    padding: '10px 12px 12px', borderBottom: '1px solid #e5e7eb',
                    marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10
                  }}>
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=1E3A8A&color=fff&size=40`}
                      style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid #e5e7eb' }}
                      alt="avatar"
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{user?.name}</div>
                      <span style={{
                        background: roleBadgeColor, color: roleTextColor,
                        fontSize: 10, padding: '1px 7px', borderRadius: 10, fontWeight: 600,
                        textTransform: 'uppercase', letterSpacing: '.5px'
                      }}>{user?.type}</span>
                    </div>
                  </div>
                </li>
                <li>
                  <Link className="dropdown-item" to="/profile">
                    <i className="bx bx-user" style={{ color: '#3B82F6' }}></i>My Profile
                  </Link>
                </li>
                <li>
                  <Link className="dropdown-item" to="/wallet">
                    <i className="bx bx-wallet" style={{ color: '#22C55E' }}></i>Wallet
                  </Link>
                </li>
                <li>
                  <Link className="dropdown-item" to="/referral">
                    <i className="bx bx-gift" style={{ color: '#f59e0b' }}></i>Refer & Earn
                  </Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link className="dropdown-item" to="/admin/settings">
                      <i className="bx bx-cog" style={{ color: '#8b5cf6' }}></i>Settings
                    </Link>
                  </li>
                )}

                {/* ✅ Upgrade Plan in dropdown — mobile only (hidden on md+) */}
                {(currentType === 'retailer' || currentType === 'distributor') && (
                  <>
                    <li><hr style={{ margin: '6px 0', borderColor: '#e5e7eb' }} /></li>
                    <li>
                      <div style={{
                        padding: '4px 12px 6px', fontSize: 10, fontWeight: 700,
                        color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.8px',
                      }} className="d-md-none">
                        Upgrade Plan
                      </div>
                    </li>
                    {currentType === 'retailer' && (
                      <li className="d-md-none">
                        <Link className="dropdown-item" to="/upgrade?plan=distributor"
                          style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <i className="bx bx-up-arrow-circle" style={{ color: '#198754', fontSize: 16 }}></i>
                          <span style={{ flex: 1, fontSize: 13 }}>Distributor</span>
                          <span style={{
                            background: '#dcfce7', color: '#15803d',
                            fontSize: 9, padding: '2px 7px', borderRadius: 10,
                            fontWeight: 700, textTransform: 'uppercase',
                          }}>₹299</span>
                        </Link>
                      </li>
                    )}
                    <li className="d-md-none">
                      <Link className="dropdown-item" to="/upgrade?plan=whitelabel"
                        style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="bx bx-crown" style={{ color: '#f59e0b', fontSize: 16 }}></i>
                        <span style={{ flex: 1, fontSize: 13 }}>White Label</span>
                        <span style={{
                          background: '#fef3c7', color: '#92400e',
                          fontSize: 9, padding: '2px 7px', borderRadius: 10,
                          fontWeight: 700, textTransform: 'uppercase',
                        }}>₹999</span>
                      </Link>
                    </li>
                  </>
                )}

                <li><hr style={{ margin: '6px 0', borderColor: '#e5e7eb' }} /></li>
                <li>
                  <button className="dropdown-item" onClick={logout}
                    style={{ color: '#ef4444', width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}>
                    <i className="bx bx-log-out-circle"></i>Logout
                  </button>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
};

export default Topbar;