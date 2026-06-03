import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { api, useAuth } from '../../context/AuthContext';

/* ─────────────────────────────────────────────────────────
   SHARED: Field display component
───────────────────────────────────────────────────────── */
const Field = ({ label, value, icon }) =>
  value ? (
    <div className="col-6 col-md-4 mb-3">
      <div className="d-flex align-items-start gap-2">
        <span style={{ fontSize: 18, color: '#3B82F6', marginTop: 1 }}>
          <i className={`bx ${icon}`}></i>
        </span>
        <div>
          <div style={{
            fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '.6px', color: '#94a3b8',
          }}>
            {label}
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a', marginTop: 1 }}>
            {value}
          </div>
        </div>
      </div>
    </div>
  ) : null;

/* ─────────────────────────────────────────────────────────
   TAB STYLES HELPER
───────────────────────────────────────────────────────── */
const makeTabStyle = (active) => ({
  fontWeight: 600,
  fontSize: 13,
  border: 'none',
  borderBottom: active ? '2px solid #3B82F6' : '2px solid transparent',
  color: active ? '#3B82F6' : '#64748b',
  background: 'none',
  marginBottom: -2,
  padding: '8px 16px',
  cursor: 'pointer',
});

/* ═══════════════════════════════════════════════════════════
   VERIFY TAB — Input form + result card
═══════════════════════════════════════════════════════════ */
const VerifyTab = () => {
  const [voterId, setVoterId] = useState('');
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta]       = useState(null); // { fee, newBalance, appNo }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = voterId.trim().toUpperCase();
    if (trimmed.length < 8) {
      toast.error('Enter valid Voter ID (EPIC number)');
      return;
    }
    setLoading(true);
    setResult(null);
    setMeta(null);
    try {
      const { data } = await api.post('/api/services/voter-id-verify', { voter_id: trimmed });
      setMeta({
        fee:        data.fee,
        newBalance: data.newBalance,
        appNo:      data.application_no,
      });
      if (data.api_success && data.data) {
        setResult(data.data);
        toast.success(data.message || 'Voter ID details found');
      } else {
        toast.error(data.message || 'No details found for this Voter ID');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const d = result || {};

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7 col-xl-6">

        {/* ── Input Card ── */}
        <div className="card mb-4">
          <div className="card-header primary-header d-flex align-items-center gap-2">
            <i className="bx bx-id-card" style={{ fontSize: 20 }}></i>
            <span>Voter ID Verification</span>
          </div>
          <div className="card-body p-4">

            {/* Info banner */}
            <div className="d-flex align-items-start gap-3 p-3 mb-4"
              style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10 }}>
              <i className="bx bx-info-circle text-primary" style={{ fontSize: 20, marginTop: 1 }}></i>
              <div style={{ fontSize: 12.5, color: '#1e40af', lineHeight: 1.6 }}>
                Enter your <strong>Voter ID (EPIC number)</strong> to instantly retrieve
                name, DOB, constituency &amp; polling station details.
                A small fee will be deducted from your wallet.
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">
                  Voter ID (EPIC Number) <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text"
                    style={{ background: '#f8fafc', border: '1px solid #d1d5db' }}>
                    <i className="bx bx-card text-primary" style={{ fontSize: 18 }}></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. ABC1234567"
                    value={voterId}
                    maxLength={12}
                    onChange={(e) => setVoterId(e.target.value.toUpperCase())}
                    style={{ textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 600 }}
                    required
                  />
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 5 }}>
                  {voterId.length} characters entered
                  {voterId.trim().length >= 8 && (
                    <span className="text-success ms-2">
                      <i className="bx bx-check-circle"></i> Valid length
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={loading || voterId.trim().length < 8}
                style={{ padding: '10px 0', fontSize: 14 }}
              >
                {loading ? (
                  <><span className="spinner-border spinner-border-sm me-2"></span>Verifying...</>
                ) : (
                  <><i className="bx bx-search-alt me-1"></i>Verify Voter ID</>
                )}
              </button>
            </form>

            {/* Fee / balance / app no row */}
            {meta && (
              <div className="d-flex justify-content-between mt-3 px-1 flex-wrap gap-1">
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Fee: <strong>₹{meta.fee}</strong>
                </span>
                <span style={{ fontSize: 12, color: '#3B82F6', fontWeight: 600 }}>
                  {meta.appNo}
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Balance: <strong>₹{Number(meta.newBalance).toFixed(2)}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ── Result Card ── */}
        {result && (
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between"
              style={{ background: '#f0fdf4', borderBottom: '1px solid #bbf7d0' }}>
              <div className="d-flex align-items-center gap-2" style={{ color: '#166534' }}>
                <i className="bx bx-check-shield" style={{ fontSize: 20 }}></i>
                <span style={{ fontWeight: 700 }}>Voter ID Details</span>
              </div>
              <span className="badge"
                style={{ background: '#dcfce7', color: '#166534', fontSize: 11, padding: '4px 10px', borderRadius: 20 }}>
                <i className="bx bx-check-circle me-1"></i>Verified
              </span>
            </div>

            <div className="card-body p-4">
              {/* Hero: photo + name */}
              <div className="d-flex align-items-center gap-3 p-3 mb-4"
                style={{ background: '#f8fafc', borderRadius: 10, border: '1px solid #e5e7eb' }}>
                {d.photo ? (
                  <img
                    src={`data:image/jpeg;base64,${d.photo}`}
                    alt="Voter"
                    style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '2px solid #3B82F6' }}
                  />
                ) : (
                  <div style={{
                    width: 64, height: 64, borderRadius: 10, background: '#dbeafe',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <i className="bx bx-user" style={{ fontSize: 30, color: '#3B82F6' }}></i>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                    {d.name || d.Name || d.full_name || '—'}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                    EPIC: <strong>{d.epic_no || d.voter_id || voterId}</strong>
                  </div>
                </div>
              </div>

              {/* Fields grid */}
              <div className="row">
                <Field label="Father / Husband"         value={d.relation_name || d.father_name}      icon="bx-user-pin" />
                <Field label="Date of Birth"            value={d.dob || d.DOB}                         icon="bx-calendar" />
                <Field label="Gender"                   value={d.gender || d.Gender}                   icon="bx-male-female" />
                <Field label="Age"                      value={d.age}                                  icon="bx-time-five" />
                <Field label="State"                    value={d.state || d.State}                     icon="bx-map" />
                <Field label="District"                 value={d.district || d.District}               icon="bx-buildings" />
                <Field label="Assembly Constituency"    value={d.ac_name || d.assembly_name}           icon="bx-building-house" />
                <Field label="Parliament Constituency"  value={d.pc_name || d.parliament_name}         icon="bx-institution" />
                <Field label="Part Number"              value={d.part_no}                              icon="bx-list-ol" />
                <Field label="Serial Number"            value={d.serial_no}                            icon="bx-hash" />
                <Field label="Polling Station"          value={d.ps_name || d.polling_station}         icon="bx-map-pin" />
                <Field label="PS Address"               value={d.ps_lat_long || d.ps_address}          icon="bx-current-location" />
              </div>

              {/* Address block */}
              {(d.address || d.Address) && (
                <div className="mt-2 p-3"
                  style={{ background: '#f8fafc', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 }}>
                  <span style={{
                    fontWeight: 700, color: '#64748b', fontSize: 11,
                    textTransform: 'uppercase', letterSpacing: '.5px',
                  }}>
                    <i className="bx bx-home me-1"></i>Address
                  </span>
                  <div style={{ marginTop: 4, color: '#1e293b', lineHeight: 1.6 }}>
                    {d.address || d.Address}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   HISTORY TAB — Paginated list of past verifications
═══════════════════════════════════════════════════════════ */
const HistoryTab = () => {
  const { isAdmin }           = useAuth();
  const [records, setRecords] = useState([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(false);
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/services/voter-id-verify/list', {
        params: { page, limit, search },
      });
      if (data.success) {
        setRecords(data.records);
        setTotal(data.total);
      }
    } catch {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="card">
      <div className="card-header d-flex align-items-center justify-content-between flex-wrap gap-2">
        <span>Voter ID Verification History</span>
        <div className="d-flex gap-2">
          <input
            className="form-control form-control-sm"
            placeholder="Search voter ID / name / app no..."
            style={{ width: 260 }}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <button className="btn btn-sm btn-outline-primary" onClick={load}>
            <i className="bx bx-refresh"></i>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="page-loader">
          <div className="spinner-border text-primary"></div>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>#</th>
                {isAdmin && <th>User</th>}
                <th>App No</th>
                <th>Voter ID</th>
                <th>Name</th>
                <th>District / State</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="text-center text-muted py-4">
                    No records found
                  </td>
                </tr>
              )}
              {records.map((r, i) => (
                <tr key={r.id}>
                  <td className="text-muted small">{(page - 1) * limit + i + 1}</td>
                  {isAdmin && <td style={{ fontSize: 12 }}>{r.username}</td>}
                  <td style={{ fontSize: 11, color: '#3B82F6' }}>{r.application_no}</td>
                  <td style={{ fontWeight: 700 }}>{r.voter_id}</td>
                  <td>{r.name || '—'}</td>
                  <td style={{ fontSize: 12 }}>
                    {[r.district, r.state].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td>₹{r.fee}</td>
                  <td>
                    <span className={`badge ${r.status === 'success' ? 'badge-active' : 'badge-inactive'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="text-muted small">
                    {new Date(r.apply_date).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="card-header d-flex justify-content-between align-items-center">
          <span style={{ fontSize: 12, color: '#64748b' }}>
            Total: <strong>{total}</strong> records
          </span>
          <div className="d-flex gap-1 align-items-center">
            <button
              className="btn btn-sm btn-outline-primary"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
            >
              <i className="bx bx-chevron-left"></i>
            </button>
            <span className="btn btn-sm btn-light" style={{ cursor: 'default' }}>
              {page} / {totalPages}
            </span>
            <button
              className="btn btn-sm btn-outline-primary"
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              <i className="bx bx-chevron-right"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE — Tab switcher
═══════════════════════════════════════════════════════════ */
const VoterIdVerify = () => {
  const [tab, setTab] = useState('verify');

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <span className="breadcrumb-title">Services</span>
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><a href="/dashboard">Home</a></li>
            <li className="breadcrumb-item active">Voter ID Verification</li>
          </ol>
        </nav>
      </div>

      {/* Tabs */}
      <div className="mb-4" style={{ borderBottom: '2px solid #e5e7eb' }}>
        <button style={makeTabStyle(tab === 'verify')} onClick={() => setTab('verify')}>
          <i className="bx bx-search-alt me-1"></i>Verify
        </button>
        <button style={makeTabStyle(tab === 'history')} onClick={() => setTab('history')}>
          <i className="bx bx-list-ul me-1"></i>History
        </button>
      </div>

      {tab === 'verify' ? <VerifyTab /> : <HistoryTab />}
    </div>
  );
};

export default VoterIdVerify;
