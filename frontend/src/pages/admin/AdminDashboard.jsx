import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ── Stat Card ── */
const StatCard = ({ label, value, icon, bg, iconColor, link }) => (
  <div className="col-6 col-md-3 mb-4">
    <Link to={link || '#'} className="text-decoration-none">
      <div className="stat-card card">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="stat-icon" style={{ background: bg }}>
            <i className={`bx ${icon}`} style={{ color: iconColor, fontSize: 22 }}></i>
          </div>
        </div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </Link>
  </div>
);

/* ── Service Card (matches PHP index.php cards) ── */
const ServiceCard = ({ title, imgSrc, links }) => (
  <div className="col-6 col-md-4 col-lg-3 mb-4">
    <div className="service-card card">
      <img
        src={imgSrc}
        alt={title}
        onError={(e) => { e.target.src = 'https://via.placeholder.com/300x130?text=Service'; }}
      />
      <div className="card-body">
        <h6 className="card-title">{title}</h6>
        <div className="d-flex flex-wrap gap-1 justify-content-center">
          {links.map((l) => (
            <Link
              key={l.label}
              to={l.url}
              target={l.target}
              className="btn btn-dark btn-sm"
              style={{ fontSize: 11, borderRadius: 6 }}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const SERVICES = [
  {
    title: 'Aadhaar Advance Print',
    imgSrc: '/images/advanceadhaar.jpg',
    links: [
      { label: 'Print Now', url: '/services/aadhaar-advance' },
      { label: 'List',      url: '/services/aadhaar-advance/list' },
      { label: 'Training',  url: '/training', target: '_blank' },
    ],
  },
  {
    title: 'Aadhaar No → PAN Details',
    imgSrc: '/images/adhaartopandetails.jpg',
    links: [
      { label: 'Find Apply', url: '/services/pan-find' },
      { label: 'List',       url: '/services/pan-find/list' },
      { label: 'Training',   url: '/training', target: '_blank' },
    ],
  },
  {
    title: 'Instant DL PDF',
    imgSrc: '/images/dlpdf.jpg',
    links: [
      { label: 'DL Advance', url: '/services/dl-find' },
      { label: 'List',       url: '/services/dl-find/list' },
      { label: 'Training',   url: '/training', target: '_blank' },
    ],
  },
  {
    title: 'Voter ID Print',
    imgSrc: '/images/advancevoter.jpg',
    links: [
      { label: 'New Apply', url: '/services/voter-original' },
      { label: 'List',      url: '/services/voter-original/list' },
    ],
  },
  {
    title: 'Ration Card PDF',
    imgSrc: '/images/rationpdf.jpg',
    links: [
      { label: 'New Apply', url: '/services/ration-card' },
      { label: 'List',      url: '/services/ration-card/list' },
    ],
  },
  {
    title: 'Ayushman Card',
    imgSrc: '/images/ayushman.jpg',
    links: [
      { label: 'Find', url: '/services/ayushman-find' },
    ],
  },
  {
    title: 'RC Vehicle Check',
    imgSrc: '/images/dlfind.jpg',
    links: [
      { label: 'Check', url: '/services/vehicle-check' },
    ],
  },
  {
    title: 'Refer & Earn ₹99',
    imgSrc: '/images/referr.jpg',
    links: [
      { label: 'Refer Now', url: '/referral' },
    ],
  },
];

const AdminDashboard = () => {
  const { user, isAdmin }     = useAuth();
  const [stats, setStats]     = useState(null);
  const [recentU, setRecentU] = useState([]);
  const [recentT, setRecentT] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        if (isAdmin) {
          const { data } = await api.get('/api/admin/dashboard');
          if (data.success) {
            setStats(data.stats);
            setRecentU(data.recentUsers || []);
            setRecentT(data.recentTxns || []);
            setNotices(data.notifications || []);
          }
        }
      } catch { toast.error('Failed to load dashboard'); }
      finally { setLoading(false); }
    };
    load();
  }, [isAdmin]);

  const s = stats || {};

  return (
    <div>
      {/* Marquees — matches PHP template exactly */}
      <div className="marquee-bar mb-1">
        <marquee style={{ fontSize: 14 }}>
          Welcome to our website! Any issue WhatsApp 9997090779.
        </marquee>
      </div>
      <div className="marquee-bar mb-3" style={{ background: 'linear-gradient(90deg,#198754,#20c997)' }}>
        <marquee style={{ fontSize: 13 }}>
          ALL SERVICES ARE WORKING ALL THE TIME — SUPPORT 24/7
        </marquee>
      </div>

      {/* Notifications */}
      {notices.length > 0 && (
        <div className="mb-3">
          {notices.map((n) => (
            <div key={n.id} className="alert alert-success py-2 mb-1" style={{ fontSize: 13, borderRadius: 8 }}>
              <i className="bx bx-info-circle me-2"></i>{n.message}
            </div>
          ))}
        </div>
      )}

      {/* Admin Stats */}
      {isAdmin && (
        <>
          <h5 className="fw-bold mb-3">
            <i className="bx bx-tachometer me-2 text-primary"></i>Dashboard Overview
          </h5>

          {loading ? (
            <div className="page-loader">
              <div className="spinner-border text-primary"></div>
            </div>
          ) : (
            <div className="row">
              <StatCard label="Total Users"     value={s.totalUsers    ?? 0} icon="bx-group"          bg="#e7f1ff" iconColor="#0d6efd" link="/admin/users" />
              <StatCard label="Active Users"    value={s.activeUsers   ?? 0} icon="bx-user-check"     bg="#d1e7dd" iconColor="#198754" link="/admin/users" />
              <StatCard label="Retailers"       value={s.retailers     ?? 0} icon="bx-store"          bg="#fff3cd" iconColor="#856404" />
              <StatCard label="Distributors"    value={s.distributors  ?? 0} icon="bx-network-chart"  bg="#f8d7da" iconColor="#842029" />
              <StatCard label="Today Regs"      value={s.todayRegs     ?? 0} icon="bx-user-plus"      bg="#e2d9f3" iconColor="#6f42c1" />
              <StatCard label="Total Txns"      value={s.totalTxns     ?? 0} icon="bx-transfer"       bg="#d1ecf1" iconColor="#0c5460" link="/wallet/history" />
              <StatCard label="Total Credited"  value={`₹${Number(s.totalCredited || 0).toLocaleString('en-IN')}`} icon="bx-rupee" bg="#d4edda" iconColor="#155724" />
              <StatCard label="Total Balance"   value={`₹${Number(s.totalBalance || 0).toLocaleString('en-IN')}`}  icon="bx-wallet" bg="#fff3cd" iconColor="#856404" />
            </div>
          )}

          {/* Recent tables */}
          {!loading && (
            <div className="row g-3 mb-4">
              <div className="col-lg-6">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <span>Recent Registrations</span>
                    <Link to="/admin/users" className="btn btn-sm btn-outline-primary">View All</Link>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-hover mb-0">
                      <thead><tr><th>Name</th><th>Phone</th><th>Type</th><th>Date</th></tr></thead>
                      <tbody>
                        {recentU.length === 0 && (
                          <tr><td colSpan={4} className="text-center text-muted py-3">No data</td></tr>
                        )}
                        {recentU.map((u) => (
                          <tr key={u.id}>
                            <td className="fw-bold">{u.name}</td>
                            <td>{u.phone}</td>
                            <td><span className={`badge badge-${u.type?.toLowerCase()}`}>{u.type}</span></td>
                            <td className="text-muted small">{u.date}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <span>Recent Transactions</span>
                    <Link to="/wallet/history" className="btn btn-sm btn-outline-primary">View All</Link>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-hover mb-0">
                      <thead><tr><th>User</th><th>Amount</th><th>Purpose</th><th>Type</th></tr></thead>
                      <tbody>
                        {recentT.length === 0 && (
                          <tr><td colSpan={4} className="text-center text-muted py-3">No data</td></tr>
                        )}
                        {recentT.map((t) => (
                          <tr key={t.id}>
                            <td>{t.user_name || t.userid}</td>
                            <td className="fw-bold">₹{t.amount}</td>
                            <td className="text-muted small">{t.purpose}</td>
                            <td>
                              <span className={`badge ${t.type === 'credit' ? 'badge-active' : 'badge-inactive'}`}>
                                {t.type}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Service grid — shown to all users */}
      <h5 className="fw-bold mb-3">
        <i className="bx bx-grid-alt me-2 text-primary"></i>All Services
      </h5>
      <div className="row">
        {SERVICES.map((svc) => (
          <ServiceCard key={svc.title} {...svc} />
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
