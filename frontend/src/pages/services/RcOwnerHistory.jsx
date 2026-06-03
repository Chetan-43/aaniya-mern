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
   CHECK TAB — Input form + result card
═══════════════════════════════════════════════════════════ */
const CheckTab = () => {
  const [vehicleNo, setVehicleNo] = useState('');
  const [result, setResult]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [meta, setMeta]           = useState(null); // { fee, newBalance, appNo }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = vehicleNo.trim().toUpperCase().replace(/\s+/g, '');
    if (trimmed.length < 6) {
      toast.error('Enter valid vehicle registration number');
      return;
    }
    setLoading(true);
    setResult(null);
    setMeta(null);
    try {
      const { data } = await api.post('/api/services/rc-owner-history', { vehicle_no: trimmed });
      setMeta({
        fee:        data.fee,
        newBalance: data.newBalance,
        appNo:      data.application_no,
      });
      if (data.api_success && data.data) {
        setResult(data.data);
        toast.success(data.message || 'RC owner details found');
      } else {
        toast.error(data.message || 'No RC details found for this vehicle');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const d = result || {};

  /* Inline badge for quick-view chips */
  const Chip = ({ label, value }) =>
    value ? (
      <span className="me-2 mb-1 d-inline-block" style={{
        background: '#f1f5f9', border: '1px solid #e2e8f0',
        borderRadius: 6, padding: '3px 9px',
        fontSize: 11, fontWeight: 600, color: '#475569',
      }}>
        {label}: <span style={{ color: '#0f172a' }}>{value}</span>
      </span>
    ) : null;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7 col-xl-6">

        {/* ── Input Card ── */}
        <div className="card mb-4">
          <div className="card-header primary-header d-flex align-items-center gap-2">
            <i className="bx bx-car" style={{ fontSize: 20 }}></i>
            <span>RC Owner History</span>
          </div>
          <div className="card-body p-4">

            {/* Info banner */}
            <div className="d-flex align-items-start gap-3 p-3 mb-4"
              style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10 }}>
              <i className="bx bx-info-circle text-primary" style={{ fontSize: 20, marginTop: 1 }}></i>
              <div style={{ fontSize: 12.5, color: '#1e40af', lineHeight: 1.6 }}>
                Enter <strong>Vehicle Registration Number</strong> to retrieve owner name,
                address, insurance, engine &amp; chassis details.
                A small fee will be deducted from your wallet.
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">
                  Vehicle Number <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text"
                    style={{ background: '#f8fafc', border: '1px solid #d1d5db' }}>
                    <i className="bx bx-car text-primary" style={{ fontSize: 18 }}></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. MH12AB1234"
                    value={vehicleNo}
                    maxLength={15}
                    onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
                    style={{ textTransform: 'uppercase', letterSpacing: 2, fontWeight: 700, fontSize: 15 }}
                    required
                  />
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 5 }}>
                  {vehicleNo.trim().length} characters entered
                  {vehicleNo.trim().length >= 6 && (
                    <span className="text-success ms-2">
                      <i className="bx bx-check-circle"></i> Valid format
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={loading || vehicleNo.trim().length < 6}
                style={{ padding: '10px 0', fontSize: 14 }}
              >
                {loading ? (
                  <><span className="spinner-border spinner-border-sm me-2"></span>Fetching...</>
                ) : (
                  <><i className="bx bx-search-alt me-1"></i>Check RC Owner</>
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
                <span style={{ fontWeight: 700 }}>RC Owner Details</span>
              </div>
              <span className="badge"
                style={{ background: '#dcfce7', color: '#166534', fontSize: 11, padding: '4px 10px', borderRadius: 20 }}>
                <i className="bx bx-check-circle me-1"></i>Found
              </span>
            </div>

            <div className="card-body p-4">
              {/* Hero: icon + owner name + reg no */}
              <div className="d-flex align-items-center gap-3 p-3 mb-3"
                style={{ background: '#f8fafc', borderRadius: 10, border: '1px solid #e5e7eb' }}>
                <div style={{
                  width: 56, height: 56, borderRadius: 10, background: '#dbeafe',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <i className="bx bx-car" style={{ fontSize: 28, color: '#3B82F6' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                    {d.owner_name || d.owner || d.rc_owner_name || '—'}
                  </div>
                  <div style={{
                    fontSize: 14, color: '#475569', marginTop: 3,
                    fontWeight: 700, letterSpacing: 2,
                  }}>
                    {d.reg_no || d.rc_no || vehicleNo}
                  </div>
                </div>
              </div>

              {/* Quick-info chips */}
              <div className="mb-3" style={{ lineHeight: 2.4 }}>
                <Chip label="Fuel"    value={d.fuel_type} />
                <Chip label="Color"   value={d.color} />
                <Chip label="Class"   value={d.vehicle_class_desc || d.vehicle_class} />
                <Chip label="RTO"     value={d.office_name || d.rto_name} />
                <Chip label="State"   value={d.state} />
              </div>

              {/* Fields grid */}
              <div className="row">
                <Field label="Father / Husband"   value={d.father_name}                                   icon="bx-user-pin" />
                <Field label="Mobile"             value={d.mobile_no || d.mobile}                         icon="bx-phone" />
                <Field label="Date of Birth"      value={d.dob || d.DOB}                                  icon="bx-calendar" />
                <Field label="Maker / Model"      value={d.maker_model || d.maker_description || d.model} icon="bx-car-garage" />
                <Field label="Registration Date"  value={d.registration_date || d.reg_date}               icon="bx-calendar-check" />
                <Field label="Insurance Upto"     value={d.insurance_upto}                                icon="bx-shield-alt-2" />
                <Field label="Fitness Upto"       value={d.fitness_upto}                                  icon="bx-wrench" />
                <Field label="Chassis No"         value={d.chassis_no || d.chassis}                       icon="bx-hash" />
                <Field label="Engine No"          value={d.engine_no || d.engine}                         icon="bx-cog" />
                <Field label="Financer"           value={d.financer}                                      icon="bx-building" />
                <Field label="PUCC Upto"          value={d.pucc_upto}                                     icon="bx-cloud" />
                <Field label="Tax Upto"           value={d.tax_upto}                                      icon="bx-receipt" />
              </div>

              {/* Address block */}
              {(d.present_address || d.permanent_address || d.address) && (
                <div className="mt-2 p-3"
                  style={{ background: '#f8fafc', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 }}>
                  <span style={{
                    fontWeight: 700, color: '#64748b', fontSize: 11,
                    textTransform: 'uppercase', letterSpacing: '.5px',
                  }}>
                    <i className="bx bx-home me-1"></i>Address
                  </span>
                  <div style={{ marginTop: 4, color: '#1e293b', lineHeight: 1.6 }}>
                    {d.present_address || d.permanent_address || d.address}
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
   HISTORY TAB — Paginated list of past RC lookups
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
      const { data } = await api.get('/api/services/rc-owner-history/list', {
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
        <span>RC Owner History</span>
        <div className="d-flex gap-2">
          <input
            className="form-control form-control-sm"
            placeholder="Search vehicle / owner / app no..."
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
                <th>Vehicle No</th>
                <th>Owner Name</th>
                <th>Maker / Model</th>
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
                  <td style={{ fontWeight: 700, letterSpacing: 1 }}>{r.vehicle_no}</td>
                  <td>{r.owner_name || '—'}</td>
                  <td style={{ fontSize: 12 }}>{r.maker_model || '—'}</td>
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
const RcOwnerHistory = () => {
  const [tab, setTab] = useState('check');

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <span className="breadcrumb-title">Services</span>
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><a href="/dashboard">Home</a></li>
            <li className="breadcrumb-item active">RC Owner History</li>
          </ol>
        </nav>
      </div>

      {/* Tabs */}
      <div className="mb-4" style={{ borderBottom: '2px solid #e5e7eb' }}>
        <button style={makeTabStyle(tab === 'check')} onClick={() => setTab('check')}>
          <i className="bx bx-search-alt me-1"></i>Check RC
        </button>
        <button style={makeTabStyle(tab === 'history')} onClick={() => setTab('history')}>
          <i className="bx bx-list-ul me-1"></i>History
        </button>
      </div>

      {tab === 'check' ? <CheckTab /> : <HistoryTab />}
    </div>
  );
};

export default RcOwnerHistory;
