import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

/* ── Status badge ── */
const StatusBadge = ({ status }) => {
  const map = {
    pending:  { bg: '#fef3c7', color: '#92400e', label: 'Pending'  },
    success:  { bg: '#dcfce7', color: '#166534', label: 'Success'  },
    rejected: { bg: '#fee2e2', color: '#991b1b', label: 'Rejected' },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
    }}>{s.label}</span>
  );
};

/* ── Stat card ── */
const StatCard = ({ label, value, accent, icon }) => (
  <div className="col-6 col-md-3">
    <div style={{
      background: '#fff', borderRadius: 12,
      border: '1px solid #e5e7eb', borderLeft: `4px solid ${accent}`,
      padding: '14px 16px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.4px' }}>{label}</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>{value}</div>
        </div>
        <span style={{ fontSize: 26 }}>{icon}</span>
      </div>
    </div>
  </div>
);

/* ════════════════════════════════════════
   Payment Modal
════════════════════════════════════════ */
const PaymentModal = ({ payment, onClose, onSuccess }) => {
  const [newStatus, setNewStatus] = useState('');
  const [note,      setNote]      = useState('');
  const [updating,  setUpdating]  = useState(false);
  const fmt = (n) => Number(n || 0).toLocaleString('en-IN');

  const submit = async () => {
    if (!newStatus) { toast.error('Select a status'); return; }
    setUpdating(true);
    try {
      const { data } = await api.put(`/api/admin/payments/${payment.id}`, { status: newStatus, note });
      if (data.success) { toast.success(data.message); onSuccess(); onClose(); }
      else toast.error(data.message);
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setUpdating(false); }
  };

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 480, boxShadow: '0 24px 64px rgba(0,0,0,.2)', animation: 'modalIn .18s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px 14px', borderBottom: '1px solid #e5e7eb' }}>
          <h5 style={{ margin: 0, fontWeight: 700, fontSize: 16, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="bx bx-edit" style={{ color: '#3B82F6', fontSize: 18 }}></i>Update Payment Status
          </h5>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: '50%', background: '#f1f5f9', border: 'none', cursor: 'pointer', fontSize: 16, color: '#64748b' }}>×</button>
        </div>

        <div style={{ padding: '16px 20px' }}>
          <div style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 10, padding: '12px 14px', marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 13 }}>
              <div><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>User</div><div style={{ fontWeight: 600 }}>{payment.user_name || '—'}</div></div>
              <div><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>Phone</div><div style={{ fontWeight: 600 }}>{payment.phone}</div></div>
              <div><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>Amount</div><div style={{ fontWeight: 800, fontSize: 18, color: '#22C55E' }}>₹{fmt(payment.amount)}</div></div>
              <div><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>Current Status</div><div style={{ marginTop: 2 }}><StatusBadge status={payment.status} /></div></div>
              <div style={{ gridColumn: '1/-1' }}><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>Txn ID</div><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 8px', borderRadius: 6 }}>{payment.txn_id || '—'}</code></div>
              {payment.BANKTXNID && <div style={{ gridColumn: '1/-1' }}><div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>UTR</div><strong>{payment.BANKTXNID}</strong></div>}
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: '#374151' }}>Change Status To</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setNewStatus('success')} style={{ flex: 1, padding: '12px', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer', background: newStatus === 'success' ? '#22C55E' : '#fff', color: newStatus === 'success' ? '#fff' : '#16a34a', border: `2px solid ${newStatus === 'success' ? '#22C55E' : '#86efac'}` }}>✅ Mark Successful</button>
              <button onClick={() => setNewStatus('rejected')} style={{ flex: 1, padding: '12px', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer', background: newStatus === 'rejected' ? '#ef4444' : '#fff', color: newStatus === 'rejected' ? '#fff' : '#991b1b', border: `2px solid ${newStatus === 'rejected' ? '#ef4444' : '#fca5a5'}` }}>❌ Mark Rejected</button>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6, display: 'block' }}>Note <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
            <textarea className="form-control" rows={2} placeholder="e.g. Verified UTR matches payment" value={note} onChange={e => setNote(e.target.value)} style={{ resize: 'none' }} />
          </div>

          {newStatus === 'success' && <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#166534', marginBottom: 8 }}>ℹ️ This will <strong>credit ₹{fmt(payment.amount)}</strong> to the user's wallet automatically.</div>}
          {newStatus === 'rejected' && <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#991b1b', marginBottom: 8 }}>ℹ️ Payment will be marked as failed. Wallet will <strong>not</strong> be credited.</div>}
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', padding: '12px 20px 18px', borderTop: '1px solid #e5e7eb' }}>
          <button onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151' }}>Cancel</button>
          <button onClick={submit} disabled={updating || !newStatus} style={{ padding: '9px 24px', borderRadius: 8, border: 'none', background: !newStatus ? '#e5e7eb' : newStatus === 'success' ? '#22C55E' : '#ef4444', color: !newStatus ? '#94a3b8' : '#fff', cursor: !newStatus ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            {updating ? <><span className="spinner-border spinner-border-sm" />Updating…</> : 'Confirm Update'}
          </button>
        </div>
      </div>
      <style>{`@keyframes modalIn { from { opacity:0; transform:scale(.95) translateY(8px); } to { opacity:1; transform:scale(1) translateY(0); } }`}</style>
    </div>
  );
};

/* ════════════════════════════════════════
   PaymentsTable — shared by both tabs
   type: 'manupi' | 'ahk'
════════════════════════════════════════ */
const PaymentsTable = ({ type }) => {
  const [payments,   setPayments]   = useState([]);
  const [stats,      setStats]      = useState({});
  const [loading,    setLoading]    = useState(true);
  const [total,      setTotal]      = useState(0);
  const [page,       setPage]       = useState(1);
  const [selPayment, setSelPayment] = useState(null);
  const [filters,    setFilters]    = useState({ status: '', search: '', from: '', to: '' });
  const LIMIT = 25;

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/payments', {
        params: { ...filters, page, limit: LIMIT, type },
      });
      if (data.success) {
        setPayments(data.payments);
        setTotal(data.total);
        setStats(data.stats || {});
      }
    } catch { toast.error('Failed to load payments'); }
    finally { setLoading(false); }
  }, [filters, page, type]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const setFilter  = (key, val) => { setFilters(f => ({ ...f, [key]: val })); setPage(1); };
  const fmt        = (n) => Number(n || 0).toLocaleString('en-IN');
  const fmtDate    = (d) => d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  const totalPages = Math.ceil(total / LIMIT);
  const isReg      = type === 'manupi';
  const txnColor   = isReg ? { bg: '#eff6ff', color: '#1d4ed8' } : { bg: '#f0fdf4', color: '#166534' };

  return (
    <>
      {/* Stats */}
      <div className="row g-3 mb-4">
        <StatCard label="Total"      value={fmt(stats.total_count)}                accent="#3B82F6" icon="📋" />
        <StatCard label="Successful" value={fmt(stats.success_count)}              accent="#22C55E" icon="✅" />
        <StatCard label="Pending"    value={fmt(stats.pending_count)}              accent="#f59e0b" icon="⏳" />
        <StatCard label="Collected"  value={`₹${fmt(stats.total_success_amount)}`} accent="#8b5cf6" icon="💰" />
      </div>

      {/* Filters */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-3">
              <input className="form-control" placeholder="Search name, phone, txn ID…" value={filters.search} onChange={e => setFilter('search', e.target.value)} />
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="success">Success</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="col-md-2"><input type="date" className="form-control" value={filters.from} onChange={e => setFilter('from', e.target.value)} /></div>
            <div className="col-md-2"><input type="date" className="form-control" value={filters.to}   onChange={e => setFilter('to',   e.target.value)} /></div>
            <div className="col-md-1">
              <button className="btn btn-outline-secondary w-100" onClick={() => { setFilters({ status: '', search: '', from: '', to: '' }); setPage(1); }}>Clear</button>
            </div>
            <div className="col-md-2">
              <button className="btn btn-outline-primary w-100" onClick={fetchPayments}><i className="bx bx-refresh me-1" />Refresh</button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold">
              {isReg ? '🧾 Registration Fee Payments' : '💳 Wallet Recharge Payments'}
              <span style={{ marginLeft: 8, fontSize: 12, color: '#64748b', fontWeight: 400 }}>({total} total)</span>
            </h6>
            {stats.pending_count > 0 && (
              <span style={{ background: '#fef3c7', color: '#92400e', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                ⏳ {stats.pending_count} pending
              </span>
            )}
          </div>

          {loading ? (
            <div className="text-center py-5"><div className="spinner-border" style={{ color: '#3B82F6' }} /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th style={{ width: 50 }} className="text-center">SL.</th>
                    <th>User</th>
                    <th className="text-center">Amount</th>
                    <th>Transaction ID</th>
                    <th>UTR / Bank TXN</th>
                    <th className="text-center">Method</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Date</th>
                    <th className="text-center" style={{ width: 110 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '48px 0', color: '#94a3b8' }}>
                        <i className="bx bx-receipt" style={{ fontSize: 40, display: 'block', marginBottom: 8 }} />
                        No payment records found
                      </td>
                    </tr>
                  )}
                  {payments.map((p, i) => (
                    <tr key={p.id} style={{ background: p.status === 'pending' ? '#fffbf0' : 'transparent' }}>
                      <td className="text-center" style={{ color: '#94a3b8' }}>{(page - 1) * LIMIT + i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.user_name || '—'}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{p.phone}</div>
                        {p.user_email && <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.user_email}</div>}
                      </td>
                      <td className="text-center">
                        <span style={{ fontWeight: 800, fontSize: 15, color: '#22C55E' }}>₹{fmt(p.amount)}</span>
                      </td>
                      <td>
                        <code style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: txnColor.bg, color: txnColor.color }}>
                          {p.txn_id || '—'}
                        </code>
                      </td>
                      <td style={{ fontSize: 12, color: '#555' }}>
                        {p.BANKTXNID || <span style={{ color: '#94a3b8' }}>Not submitted</span>}
                      </td>
                      <td className="text-center">
                        <span style={{ background: '#f1f5f9', color: '#475569', padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid #e2e8f0' }}>
                          {p.PAYMENTMODE || 'UPI'}
                        </span>
                      </td>
                      <td className="text-center"><StatusBadge status={p.status} /></td>
                      <td className="text-center" style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>{fmtDate(p.txn_date)}</td>
                      <td className="text-center">
                        <button onClick={() => setSelPayment(p)} style={{
                          padding: '5px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600,
                          cursor: 'pointer', border: 'none',
                          background: p.status === 'pending' ? '#f59e0b' : '#e5e7eb',
                          color: p.status === 'pending' ? '#fff' : '#374151',
                        }}>
                          <i className="bx bx-edit me-1" />{p.status === 'pending' ? 'Verify' : 'Update'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderTop: '1px solid #e5e7eb' }}>
              <small style={{ color: '#64748b' }}>Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}</small>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}><i className="bx bx-chevron-left" /></button>
                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                  const pg = page <= 3 ? i + 1 : page - 2 + i;
                  if (pg < 1 || pg > totalPages) return null;
                  return (
                    <button key={pg} onClick={() => setPage(pg)} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 13, border: pg === page ? 'none' : '1px solid #e5e7eb', background: pg === page ? '#3B82F6' : '#fff', color: pg === page ? '#fff' : '#374151', cursor: 'pointer', fontWeight: pg === page ? 700 : 400 }}>{pg}</button>
                  );
                })}
                <button className="btn btn-sm btn-light" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><i className="bx bx-chevron-right" /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {selPayment && <PaymentModal payment={selPayment} onClose={() => setSelPayment(null)} onSuccess={fetchPayments} />}
    </>
  );
};

/* ════════════════════════════════════════
   AdminPaymentsPage — tabbed shell
════════════════════════════════════════ */
const AdminPaymentsPage = () => {
  const [activeTab, setActiveTab] = useState('manupi');

  const tabs = [
    { id: 'manupi', label: 'Registration Fees',  icon: '🧾', color: '#3B82F6', desc: 'MANUPI_ — collected at registration' },
    { id: 'ahk',    label: 'Wallet Recharges',    icon: '💳', color: '#22C55E', desc: 'AHK_ — post-registration top-ups'   },
  ];

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Payment Management</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Payments</li>
        </ol></nav>
      </div>

      {/* Tab switcher card */}
      <div className="card mb-4" style={{ borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb' }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              flex: 1, padding: '16px 20px', border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? '#fff' : '#f8fafc',
              borderBottom: `3px solid ${activeTab === tab.id ? tab.color : 'transparent'}`,
              transition: 'all .15s',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <span style={{ fontSize: 22 }}>{tab.icon}</span>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: activeTab === tab.id ? tab.color : '#374151' }}>
                    {tab.label}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>{tab.desc}</div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Info strip */}
        <div style={{
          padding: '9px 20px',
          background: activeTab === 'manupi' ? '#eff6ff' : '#f0fdf4',
          fontSize: 12, color: '#475569',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <i className={`bx ${activeTab === 'manupi' ? 'bx-info-circle text-primary' : 'bx-wallet text-success'}`} />
          {activeTab === 'manupi'
            ? 'One-time registration fee payments. Transaction IDs begin with MANUPI_'
            : 'Wallet recharge payments made after registration. Transaction IDs begin with AHK_'
          }
        </div>
      </div>

      {/* Each tab mounts independently with its own state */}
      {activeTab === 'manupi' && <PaymentsTable key="manupi" type="manupi" />}
      {activeTab === 'ahk'    && <PaymentsTable key="ahk"    type="ahk"    />}
    </div>
  );
};

export default AdminPaymentsPage;
