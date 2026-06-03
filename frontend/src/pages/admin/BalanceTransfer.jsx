import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const BalanceTransfer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill  = location.state || {};

  const [search,     setSearch]     = useState(prefill.username || '');
  const [userData,   setUserData]   = useState(prefill.name ? prefill : null);
  const [fetching,   setFetching]   = useState(false);
  const [form,       setForm]       = useState({ txn_type: '', purpose: '', amount: '' });
  const [submitting, setSubmitting] = useState(false);
  const [history,    setHistory]    = useState([]);

  /* Auto-fetch if navigated here with a pre-filled username */
  useEffect(() => {
    if (prefill.username && !userData?.phone) fetchUser();
  }, []);

  /* ── FIXED: removed the broken fetch_only POST call ──
     We only use GET /api/admin/users which is the correct lookup endpoint */
  const fetchUser = async () => {
    if (!search.trim()) { toast.error('Enter phone or email'); return; }
    setFetching(true);
    setUserData(null);
    try {
      const { data } = await api.get('/api/admin/users', {
        params: { search: search.trim(), limit: 1 },
      });
      if (data.success && data.users?.length > 0) {
        const u = data.users[0];
        setUserData({ name: u.name, phone: u.phone, balance: u.balance });
        setSearch(u.phone);
        toast.success('User found!');
      } else {
        toast.error('No user found with this email or phone');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'User lookup failed');
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.txn_type || !form.purpose || !form.amount)
      { toast.error('All fields required'); return; }
    if (Number(form.amount) <= 0) { toast.error('Invalid amount'); return; }

    setSubmitting(true);
    try {
      const { data } = await api.post('/api/admin/balance-transfer', {
        username: search,
        txn_type: form.txn_type,
        purpose:  form.purpose,
        amount:   form.amount,
      });
      if (data.success) {
        toast.success(data.message);
        setHistory(h => [{
          txn_type: form.txn_type, purpose: form.purpose,
          amount: form.amount, balance: data.newBalance,
          time: new Date().toLocaleTimeString('en-IN'),
        }, ...h.slice(0, 9)]);
        setUserData(u => ({ ...u, balance: data.newBalance }));
        setForm({ txn_type: '', purpose: '', amount: '' });
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  const previewBalance =
    form.txn_type && Number(form.amount) > 0
      ? Number(userData?.balance || 0) + (form.txn_type === 'credit' ? 1 : -1) * Number(form.amount)
      : null;

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Transfer Balance</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item"><Link to="/admin/users">Users</Link></li>
          <li className="breadcrumb-item active">Balance Transfer</li>
        </ol></nav>
      </div>

      <div className="row g-4">
        {/* ── Left column ── */}
        <div className="col-lg-8">

          {/* Search user */}
          <div className="card mb-4" style={{ borderTop: '4px solid var(--secondary)' }}>
            <div className="card-body">
              <h6 className="fw-bold mb-3" style={{ color: 'var(--secondary)' }}>
                <i className="bx bxs-user me-2"></i>Beneficiary Details
              </h6>
              <div className="row g-2 align-items-end">
                <div className="col-md-8">
                  <label className="form-label">Email or Phone Number</label>
                  <input
                    className="form-control"
                    placeholder="Enter registered email or phone"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && fetchUser()}
                  />
                </div>
                <div className="col-md-4">
                  <button className="btn btn-primary w-100" onClick={fetchUser} disabled={fetching}>
                    {fetching
                      ? <span className="spinner-border spinner-border-sm me-1" />
                      : <i className="bx bx-search me-1"></i>
                    }
                    {fetching ? 'Searching…' : 'Fetch Details'}
                  </button>
                </div>
              </div>

              {/* User info card */}
              {userData && (
                <div className="row g-3 mt-3 pt-3" style={{ borderTop: '1px dashed #e5e7eb' }}>
                  <div className="col-md-4">
                    <label className="form-label">Phone / Email</label>
                    <input className="form-control" value={search} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Customer Name</label>
                    <input className="form-control" value={userData.name || ''} readOnly />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Current Balance</label>
                    <input
                      className="form-control fw-bold"
                      style={{ color: 'var(--success)', background: '#f0fdf4' }}
                      value={`₹${Number(userData.balance || 0).toLocaleString('en-IN')}`}
                      readOnly
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Transfer form — only visible after user is found */}
          {userData && (
            <div className="card" style={{ borderTop: '4px solid var(--success)' }}>
              <div className="card-body">
                <h6 className="fw-bold mb-3" style={{ color: 'var(--success-dark)' }}>
                  <i className="bx bx-transfer me-2"></i>Transfer Details
                </h6>
                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label">Transaction Type *</label>
                      <select
                        className="form-select"
                        value={form.txn_type}
                        onChange={e => setForm(f => ({ ...f, txn_type: e.target.value }))}
                        required
                      >
                        <option value="">Please Select</option>
                        <option value="credit">Credit ➕</option>
                        <option value="debit">Debit ➖</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Payment Purpose *</label>
                      <select
                        className="form-select"
                        value={form.purpose}
                        onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))}
                        required
                      >
                        <option value="">Please Select</option>
                        <option value="deposit">Deposit</option>
                        <option value="refund">Refund</option>
                        <option value="penalty">Penalty (Debit)</option>
                        <option value="bonus">Bonus</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Amount (₹) *</label>
                      <input
                        className="form-control"
                        type="number"
                        min="1"
                        placeholder="Enter amount"
                        value={form.amount}
                        onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                        required
                      />
                    </div>

                    {/* Balance preview */}
                    {previewBalance !== null && (
                      <div className="col-12">
                        <div
                          className={previewBalance < 0 ? 'alert alert-danger py-2' : form.txn_type === 'credit' ? 'alert alert-success py-2' : 'alert alert-warning py-2'}
                          style={{ fontSize: 13, borderRadius: 8 }}
                        >
                          {previewBalance < 0
                            ? '⚠️ Insufficient balance — this debit would result in a negative balance.'
                            : <>New balance after transfer: <strong>₹{previewBalance.toLocaleString('en-IN')}</strong></>
                          }
                        </div>
                      </div>
                    )}

                    <div className="col-12 d-flex gap-2">
                      <button
                        className="btn btn-primary px-5"
                        type="submit"
                        disabled={submitting || previewBalance < 0}
                      >
                        {submitting
                          ? <><span className="spinner-border spinner-border-sm me-2" />Processing…</>
                          : <><i className="bx bx-check me-1"></i>Submit Transfer</>
                        }
                      </button>
                      <button
                        className="btn btn-outline-secondary px-4"
                        type="button"
                        onClick={() => navigate('/admin/users')}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* ── Right — session history ── */}
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header d-flex align-items-center justify-content-between">
              <span><i className="bx bx-history me-2"></i>Session History</span>
              <span className="badge" style={{ background: 'var(--secondary)', color: '#fff' }}>
                {history.length}
              </span>
            </div>
            <div className="card-body p-0">
              {history.length === 0 ? (
                <div className="text-center py-5" style={{ fontSize: 13, color: '#94a3b8' }}>
                  <i className="bx bx-history" style={{ fontSize: 32, display: 'block', marginBottom: 8 }}></i>
                  No transactions this session
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {history.map((h, i) => (
                    <li key={i} className="list-group-item py-2 px-3">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <span
                            className="badge me-2"
                            style={{
                              background: h.txn_type === 'credit' ? '#dcfce7' : '#fee2e2',
                              color: h.txn_type === 'credit' ? '#166534' : '#991b1b',
                            }}
                          >
                            {h.txn_type === 'credit' ? '+' : '-'}₹{Number(h.amount).toLocaleString('en-IN')}
                          </span>
                          <small style={{ color: '#64748b' }}>{h.purpose}</small>
                          <br />
                          <small style={{ color: '#94a3b8', fontSize: 11 }}>{h.time}</small>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--secondary)' }}>
                          ₹{Number(h.balance).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BalanceTransfer;
