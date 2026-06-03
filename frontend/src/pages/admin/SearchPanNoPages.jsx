/**
 * ══════════════════════════════════════════════════════════════════
 *  SEARCH PAN NO — Frontend (React)
 *  Route: /services/pan-no          → SearchPanNoPage  (apply)
 *  Route: /services/pan-no/list     → SearchPanNoListPage (user list)
 *  Route: /admin/reports/pan-no     → AdminSearchPanNoList (admin update)
 * ══════════════════════════════════════════════════════════════════
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ───────────────────────────────────────────────
   SHARED: small info-row component
─────────────────────────────────────────────── */
const InfoRow = ({ label, value, highlight }) => (
  <div className="col-sm-6 col-md-4">
    <div
      className="p-3 h-100 rounded-3"
      style={{ background: highlight ? '#eff6ff' : '#f8fafc', border: '1px solid ' + (highlight ? '#bfdbfe' : '#e2e8f0') }}
    >
      <div className="text-muted small mb-1" style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.5px' }}>
        {label}
      </div>
      <div className="fw-bold" style={{ color: highlight ? '#1d4ed8' : '#1e293b', fontSize: 14 }}>
        {value || '—'}
      </div>
    </div>
  </div>
);

/* ───────────────────────────────────────────────
   SHARED: Status Badge
─────────────────────────────────────────────── */
const StatusBadge = ({ status }) => {
  const map = {
    success:  { cls: 'badge-active',      label: 'Success',  icon: 'bx-check-circle' },
    pending:  { cls: 'badge-distributor', label: 'Pending',  icon: 'bx-time-five' },
    failed:   { cls: 'badge-inactive',    label: 'Failed',   icon: 'bx-x-circle' },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`badge ${cfg.cls} d-inline-flex align-items-center gap-1 px-2 py-1`} style={{ borderRadius: 6, fontSize: 11 }}>
      <i className={`bx ${cfg.icon}`}></i>
      {cfg.label}
    </span>
  );
};

/* ─────────────────────────────────────────────────────────────────
   1.  SEARCH PAN NO — APPLY PAGE
   Mirrors: searchpan_no.php (user apply form)
───────────────────────────────────────────────────────────────── */
export const SearchPanNoPage = () => {
  const { user, refreshUser } = useAuth();

  /* form state */
  const [form, setForm] = useState({
    name:      '',
    aadhaar_no: '',
    dob:       '',
    ret_wp_no: user?.phone || '',
  });
  const [loading, setLoading]   = useState(false);
  const [result,  setResult]    = useState(null);
  const [pricing, setPricing]   = useState({});
  const [errors,  setErrors]    = useState({});

  /* fetch pricing on mount */
  useEffect(() => {
    api.get('/api/services/pricing')
      .then(({ data }) => {
        if (data.success) {
          const m = {};
          data.pricing.forEach(p => { m[p.service_name] = p.price; });
          setPricing(m);
        }
      })
      .catch(() => {});
  }, []);

  const fee     = pricing['pan_no'];
  const balance = parseFloat(user?.balance || 0);

  /* field change handler */
  const handleChange = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'aadhaar_no') v = value.replace(/\D/g, '').slice(0, 12);
    if (name === 'dob')        v = formatDob(value);
    setForm(f => ({ ...f, [name]: v }));
    setErrors(er => ({ ...er, [name]: '' }));
  };

  /* auto-format DOB dd/mm/yyyy */
  const formatDob = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2)  return digits;
    if (digits.length <= 4)  return digits.slice(0, 2) + '/' + digits.slice(2);
    return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
  };

  /* validation */
  const validate = () => {
    const e = {};
    if (!form.name.trim())                        e.name       = 'Name is required';
    if (form.aadhaar_no.length !== 12)            e.aadhaar_no = 'Enter valid 12-digit Aadhaar number';
    if (!form.ret_wp_no || form.ret_wp_no.length < 10) e.ret_wp_no = 'Enter valid WhatsApp number';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    if (balance < fee) {
      toast.error('Wallet balance is low! Please recharge.', { icon: '💰' });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const { data } = await api.post('/api/services/pan-no/apply', form);
      if (data.success) {
        setResult(data.data);
        toast.success('Application submitted successfully!', { icon: '✅' });
        refreshUser();
        /* reset form except whatsapp */
        setForm(f => ({ ...f, name: '', aadhaar_no: '', dob: '' }));
      } else {
        toast.error(data.message || 'Submission failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── render ── */
  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb d-none d-sm-flex align-items-center mb-3">
        <div className="breadcrumb-title pe-3">Search PAN No</div>
        <div className="ps-3">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 p-0">
              <li className="breadcrumb-item">
                <Link to="/dashboard"><i className="bx bx-home-alt"></i></Link>
              </li>
              <li className="breadcrumb-item active">New Apply</li>
            </ol>
          </nav>
        </div>
        <div className="ms-auto">
          <Link to="/services/new-pan-apply/list" className="btn btn-outline-primary btn-sm me-2">
            <i className="bx bx-list-ul me-1"></i>My Records
          </Link>
          <a
            href="/services/pan-check"
            target="_blank"
            className="btn btn-success btn-sm"
          >
            <i className="bx bx-shield-check me-1"></i>Check PAN Before Apply
          </a>
        </div>
      </div>

      <div className="row">
        <div className="col-xl-10 mx-auto">

          {/* Page Title */}
          <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
            <h6 className="mb-0 text-uppercase fw-bold" style={{ color: '#1e293b', letterSpacing: '.5px' }}>
              Search PAN No
            </h6>
          </div>

          <hr className="mt-0 mb-4" />

          {/* Main Card */}
          <div
            className="card"
            style={{
              borderTop: '4px solid var(--secondary)',
              borderRadius: 'var(--card-radius)',
            }}
          >
            <div className="card-body p-4 p-md-5">

              {/* Card Title */}
              <div className="card-title d-flex align-items-center gap-2 mb-1">
                <div
                  style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: 'linear-gradient(135deg,#dbeafe,#eff6ff)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <i className="bx bxs-id-card text-primary" style={{ fontSize: 20 }}></i>
                </div>
                <h5 className="mb-0" style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                  Enter Aadhaar Details
                </h5>
              </div>
              <hr />

              {/* Balance / Fee Alert */}
              <div
                className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-4 p-3 rounded-3"
                style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}
              >
                <div className="d-flex align-items-center gap-2">
                  <i className="bx bx-rupee" style={{ fontSize: 22, color: 'var(--primary)' }}></i>
                  <div>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>APPLICATION FEE</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
                      ₹{fee}
                    </div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bx bx-wallet-alt" style={{ fontSize: 22, color: balance >= fee ? 'var(--success)' : 'var(--danger)' }}></i>
                  <div>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>YOUR BALANCE</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: balance >= fee ? 'var(--success)' : 'var(--danger)', fontFamily: 'var(--font-display)' }}>
                      ₹{balance.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
                {balance < fee && (
                  <Link to="/wallet" className="btn btn-danger btn-sm">
                    <i className="bx bx-plus-circle me-1"></i>Add Balance
                  </Link>
                )}
              </div>

              {/* FORM */}
              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">

                  {/* Name */}
                  <div className="col-md-3">
                    <label className="form-label">
                      Name <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0">
                        <i className="bx bx-user text-muted"></i>
                      </span>
                      <input
                        name="name"
                        type="text"
                        className={`form-control border-start-0 ${errors.name ? 'is-invalid' : ''}`}
                        placeholder="Name as per Aadhaar"
                        value={form.name}
                        onChange={handleChange}
                        autoComplete="off"
                      />
                      {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                    </div>
                  </div>

                  {/* Aadhaar No */}
                  <div className="col-md-3">
                    <label className="form-label">
                      Aadhaar No <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0">
                        <i className="bx bxs-id-card text-muted"></i>
                      </span>
                      <input
                        name="aadhaar_no"
                        type="text"
                        inputMode="numeric"
                        className={`form-control border-start-0 ${errors.aadhaar_no ? 'is-invalid' : ''}`}
                        placeholder="Enter 12-digit Aadhaar No"
                        value={form.aadhaar_no}
                        onChange={handleChange}
                        maxLength={12}
                      />
                      {errors.aadhaar_no && <div className="invalid-feedback">{errors.aadhaar_no}</div>}
                    </div>
                    {form.aadhaar_no.length > 0 && (
                      <small className="text-muted">{form.aadhaar_no.length}/12 digits</small>
                    )}
                  </div>

                  {/* DOB */}
                  <div className="col-md-3">
                    <label className="form-label">Date of Birth</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0">
                        <i className="bx bx-calendar text-muted"></i>
                      </span>
                      <input
                        name="dob"
                        type="text"
                        inputMode="numeric"
                        className="form-control border-start-0"
                        placeholder="DD/MM/YYYY"
                        value={form.dob}
                        onChange={handleChange}
                        maxLength={10}
                      />
                    </div>
                    <small className="text-muted" style={{ fontSize: 11 }}>Optional — helps accuracy</small>
                  </div>

                  {/* WhatsApp */}
                  <div className="col-md-3">
                    <label className="form-label">
                      Retailer WhatsApp No <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0" style={{ color: '#22C55E' }}>
                        <i className="bx bxl-whatsapp"></i>
                      </span>
                      <input
                        name="ret_wp_no"
                        type="tel"
                        inputMode="numeric"
                        className={`form-control border-start-0 ${errors.ret_wp_no ? 'is-invalid' : ''}`}
                        placeholder="WhatsApp Number"
                        value={form.ret_wp_no}
                        onChange={handleChange}
                        maxLength={10}
                      />
                      {errors.ret_wp_no && <div className="invalid-feedback">{errors.ret_wp_no}</div>}
                    </div>
                  </div>

                  {/* Warning if low balance */}
                  {balance < fee && (
                    <div className="col-12">
                      <div className="alert alert-danger py-2 mb-0 d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                        <i className="bx bx-error-circle fs-5"></i>
                        <span>
                          Insufficient balance. Need <strong>₹{fee}</strong>, available <strong>₹{balance}</strong>.
                          <Link to="/wallet" className="ms-2 fw-bold">Recharge Now →</Link>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Submit */}
                  <div className="col-12 mt-2">
                    <button
                      type="submit"
                      className="btn btn-primary px-5"
                      style={{ fontWeight: 700, fontSize: 14, padding: '10px 36px', borderRadius: 10 }}
                      disabled={loading || balance < fee}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Submitting…
                        </>
                      ) : (
                        <>
                          <i className="bx bx-send me-2"></i>Apply
                        </>
                      )}
                    </button>
                    <Link to="/services/new-pan-apply/list" className="btn btn-outline-secondary ms-2 px-4">
                      <i className="bx bx-list-ul me-1"></i>View My Records
                    </Link>
                  </div>

                </div>
              </form>

              {/* ── RESULT SECTION ── */}
              {result && (
                <div className="mt-4 animate__animated animate__fadeIn">
                  <hr />
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div
                      style={{
                        width: 36, height: 36, borderRadius: 8,
                        background: '#dcfce7', display: 'flex',
                        alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <i className="bx bx-check-circle text-success" style={{ fontSize: 20 }}></i>
                    </div>
                    <div>
                      <h6 className="mb-0 fw-bold text-success">Application Submitted Successfully!</h6>
                      <small className="text-muted">Application No: <strong>{result.application_no}</strong></small>
                    </div>
                  </div>

                  {/* Show result if instantly resolved */}
                  {result.status === 'success' && result.pan_no && (
                    <>
                      <div
                        className="p-3 rounded-3 mb-3 d-flex align-items-center gap-3"
                        style={{ background: 'linear-gradient(135deg,#1E3A8A,#3B82F6)', color: '#fff' }}
                      >
                        <i className="bx bxs-id-card" style={{ fontSize: 32 }}></i>
                        <div>
                          <div style={{ fontSize: 12, opacity: .8, fontWeight: 600 }}>PAN NUMBER FOUND</div>
                          <div style={{ fontSize: 28, fontWeight: 900, fontFamily: 'var(--font-display)', letterSpacing: 2 }}>
                            {result.pan_no}
                          </div>
                        </div>
                      </div>
                      <div className="row g-2">
                        {[
                          ['Name',         result.name,        true],
                          ['Father Name',  result.father_name, false],
                          ['Date of Birth',result.dob,         false],
                          ['Gender',       result.gender,      false],
                          ['Aadhaar No',   form.aadhaar_no,    false],
                          ['Fee Charged',  `₹${result.fee}`,   false],
                        ].filter(([, v]) => v).map(([label, value, highlight]) => (
                          <InfoRow key={label} label={label} value={value} highlight={highlight} />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Pending state */}
                  {result.status === 'pending' && (
                    <div
                      className="p-3 rounded-3 d-flex align-items-center gap-3"
                      style={{ background: '#fef3c7', border: '1px solid #fde68a' }}
                    >
                      <i className="bx bx-time-five" style={{ fontSize: 28, color: '#b45309' }}></i>
                      <div>
                        <div style={{ fontWeight: 700, color: '#92400e' }}>Application Under Review</div>
                        <div style={{ fontSize: 13, color: '#b45309' }}>
                          Your application <strong>{result.application_no}</strong> has been submitted. PAN result will be sent to your WhatsApp once processed.
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 d-flex gap-2 flex-wrap">
                    <Link to="/services/new-pan-apply/list" className="btn btn-outline-primary btn-sm">
                      <i className="bx bx-list-ul me-1"></i>View All My Records
                    </Link>
                    <button
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => { setResult(null); setForm(f => ({ ...f, name: '', aadhaar_no: '', dob: '' })); }}
                    >
                      <i className="bx bx-refresh me-1"></i>New Application
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
          {/* end card */}

        </div>
      </div>
    </div>
  );
};


/* ─────────────────────────────────────────────────────────────────
   2.  USER LIST PAGE
   Mirrors: searchpan_no_list.php
───────────────────────────────────────────────────────────────── */
export const SearchPanNoListPage = () => {
  const { user } = useAuth();

  const [records, setRecords]  = useState([]);
  const [loading, setLoading]  = useState(true);
  const [total,   setTotal]    = useState(0);
  const [page,    setPage]     = useState(1);
  const [search,  setSearch]   = useState('');
  const [filter,  setFilter]   = useState('');  // status filter
  const LIMIT = 25;

  const fetchRecords = useCallback(() => {
    setLoading(true);
    api.get('/api/services/pan-no/list', {
      params: { page, limit: LIMIT, search, status: filter },
    })
      .then(({ data }) => {
        if (data.success) {
          setRecords(data.records || []);
          setTotal(data.total || 0);
        }
      })
      .catch(() => toast.error('Failed to load records'))
      .finally(() => setLoading(false));
  }, [page, search, filter]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb d-none d-sm-flex align-items-center mb-3">
        <div className="breadcrumb-title pe-3">PAN No Records</div>
        <div className="ps-3">
          <nav><ol className="breadcrumb mb-0 p-0">
            <li className="breadcrumb-item"><Link to="/dashboard"><i className="bx bx-home-alt"></i></Link></li>
            <li className="breadcrumb-item"><Link to="/services/new-pan-apply">Search PAN No</Link></li>
            <li className="breadcrumb-item active">My Records</li>
          </ol></nav>
        </div>
        <div className="ms-auto">
          <Link to="/services/new-pan-apply" className="btn btn-primary btn-sm">
            <i className="bx bx-plus me-1"></i>New Application
          </Link>
        </div>
      </div>

      {/* Summary stats */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Applied', value: total,                   icon: 'bx-file', bg: '#dbeafe', ic: '#1d4ed8' },
          { label: 'Success',       value: records.filter(r => r.status === 'success').length, icon: 'bx-check-circle', bg: '#dcfce7', ic: '#15803d' },
          { label: 'Pending',       value: records.filter(r => r.status === 'pending').length, icon: 'bx-time-five',    bg: '#fef3c7', ic: '#b45309' },
          { label: 'Total Spent',   value: `₹${records.reduce((s, r) => s + Number(r.fee || 0), 0)}`, icon: 'bx-rupee', bg: '#fce7f3', ic: '#be185d' },
        ].map((s, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="card p-3 h-100" style={{ border: 'none', boxShadow: 'var(--card-shadow)' }}>
              <div className="d-flex align-items-center gap-3">
                <div style={{ width: 42, height: 42, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`bx ${s.icon}`} style={{ fontSize: 20, color: s.ic }}></i>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px' }}>{s.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1e293b', fontFamily: 'var(--font-display)' }}>{s.value}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-light"><i className="bx bx-search text-muted"></i></span>
                <input
                  className="form-control"
                  placeholder="Search by Aadhaar No or Application No…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filter}
                onChange={(e) => { setFilter(e.target.value); setPage(1); }}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            <div className="col-md-auto ms-auto">
              <button className="btn btn-outline-secondary btn-sm" onClick={fetchRecords}>
                <i className="bx bx-refresh me-1"></i>Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold" style={{ fontFamily: 'var(--font-display)' }}>
              <i className="bx bxs-id-card me-2 text-primary"></i>
              My PAN No Records
              <span className="badge ms-2" style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: 12 }}>{total}</span>
            </h6>
          </div>

          {loading ? (
            <div className="page-loader py-5">
              <div className="spinner-border" style={{ color: 'var(--secondary)' }}></div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Application No</th>
                    <th>Name</th>
                    <th>Aadhaar No</th>
                    <th>PAN No</th>
                    <th>WhatsApp</th>
                    <th>Status</th>
                    <th>Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-5">
                        <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
                        <div className="text-muted fw-bold">No records found</div>
                        <Link to="/services/new-pan-apply" className="btn btn-primary btn-sm mt-2">
                          <i className="bx bx-plus me-1"></i>New Application
                        </Link>
                      </td>
                    </tr>
                  )}
                  {records.map((r, i) => (
                    <tr key={r.id}>
                      <td className="text-muted small">{(page - 1) * LIMIT + i + 1}</td>
                      <td>
                        <span className="badge" style={{ background: '#f1f5f9', color: '#475569', fontSize: 11, fontWeight: 600, letterSpacing: '.3px' }}>
                          {r.application_no}
                        </span>
                      </td>
                      <td className="fw-bold" style={{ color: '#1e293b' }}>{r.name || '—'}</td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1, fontSize: 13 }}>
                          {r.aadhaar_no}
                        </span>
                      </td>
                      <td>
                        {r.pan_no ? (
                          <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#1d4ed8', fontSize: 13, letterSpacing: 1 }}>
                            {r.pan_no}
                          </span>
                        ) : (
                          <span className="text-muted small">—</span>
                        )}
                      </td>
                      <td className="small">{r.ret_wp_no || '—'}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>
                        <span className="fw-bold" style={{ color: 'var(--primary)' }}>₹{r.fee}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex align-items-center justify-content-between px-3 py-2 border-top flex-wrap gap-2">
              <small className="text-muted">
                Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {total}
              </small>
              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(1)}>
                  <i className="bx bx-chevrons-left"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="bx bx-chevron-left"></i>
                </button>
                {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                  const p = Math.max(1, page - 2) + idx;
                  if (p > totalPages) return null;
                  return (
                    <button
                      key={p}
                      className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-light'}`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  );
                })}
                <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <i className="bx bx-chevron-right"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
                  <i className="bx bx-chevrons-right"></i>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};


/* ─────────────────────────────────────────────────────────────────
   3.  ADMIN LIST + UPDATE PAGE
   Mirrors: saerchpan_no_admin_list.php (admin can update PAN result)
───────────────────────────────────────────────────────────────── */
export const AdminSearchPanNoList = () => {
  const [records,   setRecords]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('pending');  // default: show pending
  const [updating,  setUpdating]  = useState(null);       // id being updated
  const [panInputs, setPanInputs] = useState({});         // { [id]: panValue }
  const LIMIT = 25;

  const fetchRecords = useCallback(() => {
    setLoading(true);
    api.get('/api/services/admin/pan-no/list', {
      params: { page, limit: LIMIT, search, status: filter },
    })
      .then(({ data }) => {
        if (data.success) {
          setRecords(data.records || []);
          setTotal(data.total || 0);
        }
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [page, search, filter]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  /* Update PAN number for a record */
  const handleUpdatePan = async (id) => {
    const pan = panInputs[id]?.trim().toUpperCase();
    if (!pan || pan.length < 10) {
      toast.error('Enter valid PAN number (10 chars)');
      return;
    }
    // Basic PAN format: AAAAA0000A
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pan)) {
      toast.error('Invalid PAN format (e.g. ABCDE1234F)');
      return;
    }

    setUpdating(id);
    try {
      const { data } = await api.put(`/api/services/admin/pan-no/update/${id}`, { pan_no: pan });
      if (data.success) {
        toast.success('PAN Number Updated Successfully!', { icon: '✅' });
        setPanInputs(p => ({ ...p, [id]: '' }));
        fetchRecords();
      } else {
        toast.error(data.message || 'Update failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Server error');
    } finally {
      setUpdating(null);
    }
  };

  /* Mark as failed */
  const handleMarkFailed = async (id) => {
    if (!window.confirm('Mark this application as failed?')) return;
    setUpdating(id);
    try {
      const { data } = await api.put(`/api/services/admin/pan-no/update/${id}`, { status: 'failed' });
      if (data.success) {
        toast.success('Marked as failed');
        fetchRecords();
      }
    } catch {
      toast.error('Failed to update');
    } finally {
      setUpdating(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  /* ── render ── */
  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb d-none d-sm-flex align-items-center mb-3">
        <div className="breadcrumb-title pe-3">Admin — PAN No Records</div>
        <div className="ps-3">
          <nav><ol className="breadcrumb mb-0 p-0">
            <li className="breadcrumb-item"><Link to="/dashboard"><i className="bx bx-home-alt"></i></Link></li>
            <li className="breadcrumb-item"><Link to="/admin/dashboard">Admin</Link></li>
            <li className="breadcrumb-item active">PAN No Update</li>
          </ol></nav>
        </div>
        <div className="ms-auto">
          <button className="btn btn-outline-secondary btn-sm" onClick={fetchRecords}>
            <i className="bx bx-refresh me-1"></i>Refresh
          </button>
        </div>
      </div>

      {/* Admin Summary Stats */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Records', icon: 'bx-file',        bg: '#dbeafe', ic: '#1d4ed8', val: total },
          { label: 'Pending',       icon: 'bx-time-five',   bg: '#fef3c7', ic: '#b45309', val: records.filter(r => r.status === 'pending').length },
          { label: 'Completed',     icon: 'bx-check-circle',bg: '#dcfce7', ic: '#15803d', val: records.filter(r => r.status === 'success').length },
          { label: 'Revenue',       icon: 'bx-rupee',       bg: '#fce7f3', ic: '#be185d', val: `₹${records.reduce((s, r) => s + Number(r.fee || 0), 0)}` },
        ].map((s, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="card p-3" style={{ border: 'none', boxShadow: 'var(--card-shadow)' }}>
              <div className="d-flex align-items-center gap-3">
                <div style={{ width: 44, height: 44, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`bx ${s.icon}`} style={{ fontSize: 22, color: s.ic }}></i>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>{s.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b', fontFamily: 'var(--font-display)' }}>{s.val}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-light"><i className="bx bx-search text-muted"></i></span>
                <input
                  className="form-control"
                  placeholder="Search by name, Aadhaar, App No…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filter}
                onChange={(e) => { setFilter(e.target.value); setPage(1); }}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            {filter === 'pending' && (
              <div className="col-md-auto">
                <span className="badge py-2 px-3" style={{ background: '#fef3c7', color: '#b45309', fontSize: 12 }}>
                  <i className="bx bx-info-circle me-1"></i>
                  {records.filter(r => r.status === 'pending').length} pending entries need PAN update
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold" style={{ fontFamily: 'var(--font-display)' }}>
              <i className="bx bxs-id-card me-2 text-primary"></i>
              All PAN No Applications
              <span className="badge ms-2" style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: 12 }}>{total}</span>
            </h6>
            <div className="d-flex gap-2">
              <small className="text-muted d-none d-md-block align-self-center">
                Enter PAN and click ✅ to update
              </small>
            </div>
          </div>

          {loading ? (
            <div className="page-loader py-5">
              <div className="spinner-border" style={{ color: 'var(--secondary)' }}></div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>App No</th>
                    <th>Applied By</th>
                    <th>Name</th>
                    <th>Aadhaar No</th>
                    <th>WhatsApp</th>
                    <th>Fee</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style={{ minWidth: 260 }}>Update PAN No</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-5">
                        <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
                        <div className="text-muted fw-bold">No records found</div>
                      </td>
                    </tr>
                  )}
                  {records.map((r, i) => (
                    <tr key={r.id} style={{ background: r.status === 'pending' ? '#fffbeb' : 'transparent' }}>
                      <td className="text-muted small">{(page - 1) * LIMIT + i + 1}</td>
                      <td>
                        <span style={{ fontSize: 11, fontWeight: 700, background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, color: '#475569', letterSpacing: '.3px' }}>
                          {r.application_no}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{r.username || r.appliedby}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{r.appliedby}</div>
                      </td>
                      <td className="fw-bold" style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.name || '—'}
                      </td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1, fontSize: 13 }}>
                          {r.aadhaar_no}
                        </span>
                      </td>
                      <td className="small">{r.ret_wp_no || '—'}</td>
                      <td>
                        <span className="fw-bold" style={{ color: 'var(--primary)' }}>₹{r.fee}</span>
                      </td>
                      <td className="text-muted small" style={{ whiteSpace: 'nowrap' }}>
                        {r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'}
                      </td>
                      <td><StatusBadge status={r.status} /></td>

                      {/* Update Column */}
                      <td>
                        {r.status === 'success' ? (
                          <div className="d-flex align-items-center gap-1">
                            <span
                              style={{
                                fontFamily: 'monospace', fontWeight: 800,
                                color: '#1d4ed8', fontSize: 13, letterSpacing: 1,
                                background: '#dbeafe', padding: '3px 8px', borderRadius: 6,
                              }}
                            >
                              {r.pan_no}
                            </span>
                            {/* Allow re-edit */}
                            <button
                              className="btn btn-link btn-sm p-0 ms-1"
                              title="Re-edit"
                              onClick={() => setPanInputs(p => ({ ...p, [r.id]: r.pan_no || '' }))}
                            >
                              <i className="bx bx-edit text-muted" style={{ fontSize: 14 }}></i>
                            </button>
                          </div>
                        ) : (
                          <div className="d-flex gap-1 align-items-center">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              style={{
                                fontFamily: 'monospace', fontWeight: 700,
                                letterSpacing: 1, textTransform: 'uppercase',
                                minWidth: 130, fontSize: 13,
                              }}
                              placeholder="e.g. ABCDE1234F"
                              maxLength={10}
                              value={panInputs[r.id] || ''}
                              onChange={(e) => setPanInputs(p => ({ ...p, [r.id]: e.target.value.toUpperCase() }))}
                              onKeyDown={(e) => { if (e.key === 'Enter') handleUpdatePan(r.id); }}
                            />
                            <button
                              className="btn btn-success btn-sm"
                              style={{ flexShrink: 0, fontWeight: 700, fontSize: 12 }}
                              onClick={() => handleUpdatePan(r.id)}
                              disabled={updating === r.id}
                              title="Save PAN"
                            >
                              {updating === r.id
                                ? <span className="spinner-border spinner-border-sm"></span>
                                : <i className="bx bx-check"></i>
                              }
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              style={{ flexShrink: 0, fontSize: 12 }}
                              onClick={() => handleMarkFailed(r.id)}
                              disabled={updating === r.id}
                              title="Mark Failed"
                            >
                              <i className="bx bx-x"></i>
                            </button>
                          </div>
                        )}
                        {/* Allow re-editing success */}
                        {r.status === 'success' && panInputs[r.id] !== undefined && panInputs[r.id] !== r.pan_no && (
                          <div className="d-flex gap-1 mt-1">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 }}
                              placeholder="New PAN"
                              maxLength={10}
                              value={panInputs[r.id] || ''}
                              onChange={(e) => setPanInputs(p => ({ ...p, [r.id]: e.target.value.toUpperCase() }))}
                            />
                            <button className="btn btn-success btn-sm" onClick={() => handleUpdatePan(r.id)} disabled={updating === r.id}>
                              <i className="bx bx-check"></i>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex align-items-center justify-content-between px-3 py-2 border-top flex-wrap gap-2">
              <small className="text-muted">
                Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {total} records
              </small>
              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(1)}>
                  <i className="bx bx-chevrons-left"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="bx bx-chevron-left"></i>
                </button>
                {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                  const p = Math.max(1, page - 2) + idx;
                  if (p > totalPages) return null;
                  return (
                    <button
                      key={p}
                      className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-light'}`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  );
                })}
                <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <i className="bx bx-chevron-right"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
                  <i className="bx bx-chevrons-right"></i>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
