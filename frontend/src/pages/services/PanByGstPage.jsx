/**
 * PAN BY GST NUMBER — Frontend Page
 * ─────────────────────────────────────────────────────────────
 * File: src/pages/services/PanByGstPage.jsx
 *
 * Routes to add in App.jsx / Routes.jsx:
 *   /services/pan-by-gst        → <PanByGstPage />
 *   /services/pan-by-gst/list   → <PanByGstListPage />
 *
 * Add to Sidebar.jsx under "INSTANT PAN FIND":
 *   <MenuItem to="/services/pan-by-gst">PAN by GST Number</MenuItem>
 *   <MenuItem to="/services/pan-by-gst/list">GST PAN List</MenuItem>
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, useAuth } from '../../context/AuthContext';

/* ─── GST format validator (matches backend) ───────────────
   Format: 22ABCDE1234F1Z5  (15 characters)
──────────────────────────────────────────────────────────── */
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const isValidGST = (v) => GST_REGEX.test(v);

/* ─── Shared helpers ─────────────────────────────────────── */
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '—');
const fmtRs   = (v) =>
  `₹${parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const exportCSV = (rows) => {
  const cols = [
    { label: 'App No',      key: 'application_no' },
    { label: 'Username',    key: 'username' },
    { label: 'GST Number',  key: 'gst_number' },
    { label: 'PAN Number',  key: 'pan_number' },
    { label: 'Status',      key: 'status' },
    { label: 'Fee',         key: 'fee' },
    { label: 'Date',        get: (r) => fmtDate(r.apply_date) },
  ];
  const header = cols.map((c) => c.label).join(',');
  const body = rows
    .map((r) =>
      cols
        .map((c) => {
          const val = typeof c.get === 'function' ? c.get(r) : (r[c.key] ?? '');
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'pan_by_gst.csv';
  a.click();
};

/* ═══════════════════════════════════════════════════════════
   1.  PAN BY GST — INPUT FORM PAGE
   Route: /services/pan-by-gst
═══════════════════════════════════════════════════════════ */
export const PanByGstPage = () => {
  const { user, refreshUser } = useAuth();

  const [gstNo,   setGstNo]   = useState('');
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState(null);
  const [pricing, setPricing] = useState({});

  /* fetch service price */
  useEffect(() => {
    api
      .get('/api/services/pricing')
      .then(({ data }) => {
        if (data.success) {
          const m = {};
          data.pricing.forEach((p) => { m[p.service_name] = p.price; });
          setPricing(m);
        }
      })
      .catch(() => {});
  }, []);

  const handleInput = (e) => {
    // Allow only uppercase alphanumeric, max 15 chars
    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    setGstNo(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!gstNo || !isValidGST(gstNo)) {
      toast.error('Enter a valid 15-character GST number (e.g. 22ABCDE1234F1Z5)');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post('/api/services/pan-by-gst', { gst_number: gstNo });
      if (data.success && data.api_success) {
        setResult(data.data);
        toast.success(`PAN found for GST: ${gstNo}`);
        refreshUser();
      } else if (data.success && !data.api_success) {
        // Fee deducted but API returned no result
        toast.error(data.message || 'PAN not found for this GST number');
        refreshUser();
      } else {
        toast.error(data.message || 'Service error');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error');
    } finally {
      setLoading(false);
    }
  };

  const fee = pricing['pan_by_gst'] ?? 5;

  /* ── GST format hint: bold each segment ── */
  const GSTFormatHint = () => (
    <div className="d-flex align-items-center gap-1 flex-wrap mt-1" style={{ fontSize: 11 }}>
      <span className="badge bg-secondary">00</span>
      <span className="text-muted">State</span>
      <span className="text-muted">+</span>
      <span className="badge bg-primary">AAAAA0000A</span>
      <span className="text-muted">PAN</span>
      <span className="text-muted">+</span>
      <span className="badge bg-success">1</span>
      <span className="text-muted">Entity</span>
      <span className="text-muted">+</span>
      <span className="badge bg-warning text-dark">Z</span>
      <span className="text-muted">+</span>
      <span className="badge bg-danger">5</span>
      <span className="text-muted">Check</span>
      <span className="ms-1 text-muted">→ e.g. 22ABCDE1234F1Z5</span>
    </div>
  );

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">PAN by GST Number</div>
        <nav>
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
            <li className="breadcrumb-item active">PAN by GST</li>
          </ol>
        </nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-8">
          <div className="card border-top border-4 border-success">
            <div className="card-body p-4">

              {/* Header */}
              <div className="d-flex align-items-center gap-2 mb-3">
                <div className="d-flex align-items-center justify-content-center rounded-circle bg-success bg-opacity-10"
                     style={{ width: 44, height: 44 }}>
                  <i className="bx bx-search-alt text-success fs-4"></i>
                </div>
                <div>
                  <h5 className="mb-0 text-success fw-bold">PAN by GST Number</h5>
                  <div className="text-muted small">Fetch PAN number linked to a GST registration</div>
                </div>
                <Link
                  to="/services/pan-by-gst/list"
                  className="btn btn-outline-success btn-sm ms-auto"
                >
                  <i className="bx bx-list-ul me-1"></i>View History
                </Link>
              </div>
              <hr />

              {/* Balance / Fee alert */}
              <div className="alert alert-success py-2 mb-4 d-flex align-items-center gap-3" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-rupee fs-5"></i>
                <div>
                  Service fee: <strong>₹{fee}</strong>
                  &nbsp;&nbsp;|&nbsp;&nbsp;
                  Your balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="form-label fw-semibold">
                    GST Number <span className="text-danger">*</span>
                  </label>
                  <div className="input-group input-group-lg">
                    <span className="input-group-text bg-white">
                      <i className="bx bx-barcode text-success"></i>
                    </span>
                    <input
                      className={`form-control form-control-lg ${
                        gstNo && !isValidGST(gstNo) ? 'is-invalid' : gstNo && isValidGST(gstNo) ? 'is-valid' : ''
                      }`}
                      type="text"
                      placeholder="22ABCDE1234F1Z5"
                      value={gstNo}
                      onChange={handleInput}
                      required
                      autoComplete="off"
                      style={{ letterSpacing: '0.08em', fontFamily: 'monospace', fontSize: 16 }}
                    />
                    {gstNo && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => { setGstNo(''); setResult(null); }}
                      >
                        <i className="bx bx-x"></i>
                      </button>
                    )}
                  </div>
                  <GSTFormatHint />
                  {gstNo && !isValidGST(gstNo) && (
                    <div className="text-danger small mt-1">
                      <i className="bx bx-error-circle me-1"></i>
                      Invalid GST format. Must be 15 characters (e.g. 22ABCDE1234F1Z5)
                    </div>
                  )}
                  {gstNo && isValidGST(gstNo) && (
                    <div className="text-success small mt-1">
                      <i className="bx bx-check-circle me-1"></i>
                      Valid GST format
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-success px-5 fw-bold"
                  disabled={loading || !gstNo || !isValidGST(gstNo)}
                >
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2"></span>Fetching PAN…</>
                  ) : (
                    <><i className="bx bx-search me-2"></i>Get PAN Number</>
                  )}
                </button>
              </form>

              {/* ── Result card ── */}
              {result && (
                <div className="mt-4">
                  <hr />
                  <div className="alert alert-success d-flex align-items-center gap-2 py-2 mb-3">
                    <i className="bx bx-check-circle fs-5"></i>
                    <strong>PAN Found Successfully!</strong>
                  </div>

                  <div className="row g-3">
                    {/* GST Number */}
                    <div className="col-md-6">
                      <div className="p-3 rounded border" style={{ background: '#f0fdf4' }}>
                        <div className="text-muted small mb-1">
                          <i className="bx bx-barcode me-1"></i>GST Number
                        </div>
                        <div className="fw-bold" style={{ letterSpacing: '0.08em', fontFamily: 'monospace', fontSize: 15 }}>
                          {result.gst_number || gstNo}
                        </div>
                      </div>
                    </div>

                    {/* PAN Number */}
                    <div className="col-md-6">
                      <div className="p-3 rounded border border-success" style={{ background: '#f0fdf4' }}>
                        <div className="text-muted small mb-1">
                          <i className="bx bxs-id-card me-1"></i>PAN Number
                        </div>
                        <div
                          className="fw-bold text-success"
                          style={{ letterSpacing: '0.12em', fontFamily: 'monospace', fontSize: 18 }}
                        >
                          {result.pan_number || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Copy button */}
                  {result.pan_number && (
                    <div className="mt-3 d-flex gap-2 flex-wrap">
                      <button
                        className="btn btn-outline-success btn-sm"
                        onClick={() => {
                          navigator.clipboard.writeText(result.pan_number);
                          toast.success('PAN number copied!');
                        }}
                      >
                        <i className="bx bx-copy me-1"></i>Copy PAN
                      </button>
                      <Link to="/services/pan-by-gst/list" className="btn btn-outline-secondary btn-sm">
                        <i className="bx bx-list-ul me-1"></i>View All Records
                      </Link>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Info card */}
        <div className="col-xl-4">
          <div className="card border-0" style={{ background: '#f8fafc' }}>
            <div className="card-body p-4">
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bx bx-info-circle text-success"></i>
                About this service
              </h6>
              <ul className="list-unstyled mb-0" style={{ fontSize: 13 }}>
                <li className="mb-2 d-flex gap-2">
                  <i className="bx bx-check text-success mt-1 flex-shrink-0"></i>
                  <span>Instantly fetches the PAN number linked to any valid GST registration</span>
                </li>
                <li className="mb-2 d-flex gap-2">
                  <i className="bx bx-check text-success mt-1 flex-shrink-0"></i>
                  <span>GST number must be in the correct 15-character GSTIN format</span>
                </li>
                <li className="mb-2 d-flex gap-2">
                  <i className="bx bx-check text-success mt-1 flex-shrink-0"></i>
                  <span>Fee is charged on every lookup. Results are saved in history</span>
                </li>
                <li className="d-flex gap-2">
                  <i className="bx bx-check text-success mt-1 flex-shrink-0"></i>
                  <span>Use PAN Details Verify to get full PAN holder information</span>
                </li>
              </ul>

              <hr />
              <div className="text-muted small">
                <strong>GST Format:</strong><br />
                <code>SS PPPPPDDDDP E Z C</code><br />
                <span>SS=State, P=PAN chars, E=Entity, Z=fixed, C=checksum</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


/* ═══════════════════════════════════════════════════════════
   2.  PAN BY GST — HISTORY LIST PAGE
   Route: /services/pan-by-gst/list
═══════════════════════════════════════════════════════════ */
export const PanByGstListPage = () => {
  const { isAdmin } = useAuth();

  const [records, setRecords] = useState([]);
  const [total,   setTotal]   = useState(0);
  const [page,    setPage]    = useState(1);
  const [search,  setSearch]  = useState('');
  const [loading, setLoading] = useState(false);
  const LIMIT = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/services/pan-by-gst/list', {
        params: { page, limit: LIMIT, search },
      });
      if (data.success) {
        setRecords(data.records || []);
        setTotal(data.total || 0);
      }
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">PAN by GST List</div>
        <nav>
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
            <li className="breadcrumb-item"><Link to="/services/pan-by-gst">PAN by GST</Link></li>
            <li className="breadcrumb-item active">List</li>
          </ol>
        </nav>
      </div>

      {/* Search / actions bar */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bx bx-search text-muted"></i>
                </span>
                <input
                  className="form-control"
                  placeholder="Search GST / PAN / app no…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
                {search && (
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => { setSearch(''); setPage(1); }}
                  >
                    <i className="bx bx-x"></i>
                  </button>
                )}
              </div>
            </div>
            <div className="col-md-7 d-flex gap-2 justify-content-md-end flex-wrap">
              <Link to="/services/pan-by-gst" className="btn btn-success">
                <i className="bx bx-plus me-1"></i>New Lookup
              </Link>
              {records.length > 0 && (
                <button
                  className="btn btn-outline-success"
                  onClick={() => exportCSV(records)}
                >
                  <i className="bx bx-download me-1"></i>Export CSV
                </button>
              )}
              <button className="btn btn-outline-secondary" onClick={load}>
                <i className="bx bx-refresh"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table card */}
      <div className="card radius-10">
        <div className="card-header d-flex align-items-center justify-content-between border-bottom border-success border-top border-top-success border-4">
          <div className="d-flex align-items-center gap-2">
            <i className="bx bx-search-alt text-success fs-5"></i>
            <h6 className="mb-0 fw-bold">PAN by GST Records</h6>
            <span className="badge bg-success rounded-pill ms-1">{total}</span>
          </div>
          <small className="text-muted">{search ? 'Filtered results' : 'All records'}</small>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success"></div>
            <div className="text-muted small mt-2">Loading records…</div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
              <thead className="table-light">
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  {isAdmin && <th>User</th>}
                  <th>App No</th>
                  <th>GST Number</th>
                  <th>PAN Number</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 8 : 7} className="text-center py-5 text-muted">
                      <i className="bx bx-search-alt fs-1 d-block mb-2 opacity-25"></i>
                      {search ? 'No records match your search' : 'No records found'}
                    </td>
                  </tr>
                ) : (
                  records.map((r, i) => (
                    <tr key={r.id || i}>
                      <td className="text-muted small">{(page - 1) * LIMIT + i + 1}</td>

                      {isAdmin && (
                        <td>
                          <span style={{ fontSize: 12 }}>{r.username}</span>
                        </td>
                      )}

                      <td>
                        <span style={{ fontSize: 11, color: '#16a34a', fontWeight: 600 }}>
                          {r.application_no}
                        </span>
                      </td>

                      <td>
                        <span
                          className="fw-bold"
                          style={{ letterSpacing: '0.08em', fontFamily: 'monospace' }}
                        >
                          {r.gst_number}
                        </span>
                      </td>

                      <td>
                        {r.pan_number ? (
                          <span
                            className="fw-bold text-success"
                            style={{ letterSpacing: '0.1em', fontFamily: 'monospace', fontSize: 14 }}
                          >
                            {r.pan_number}
                          </span>
                        ) : (
                          <span className="text-muted small">—</span>
                        )}
                      </td>

                      <td>
                        <span className="text-muted">{fmtRs(r.fee)}</span>
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            r.status === 'success' ? 'badge-active' : 'badge-inactive'
                          }`}
                        >
                          {r.status || '—'}
                        </span>
                      </td>

                      <td>
                        <span className="text-muted small">{fmtDate(r.apply_date)}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
            <small className="text-muted">
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              &nbsp;·&nbsp;{total} total records
            </small>
            <div className="d-flex gap-1">
              <button
                className="btn btn-sm btn-light"
                disabled={page === 1}
                onClick={() => setPage(1)}
              >
                <i className="bx bx-chevrons-left"></i>
              </button>
              <button
                className="btn btn-sm btn-light"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <i className="bx bx-chevron-left"></i>
              </button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, k) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const p = start + k;
                return p <= totalPages ? (
                  <button
                    key={p}
                    className={`btn btn-sm ${p === page ? 'btn-success' : 'btn-light'}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ) : null;
              })}

              <button
                className="btn btn-sm btn-light"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <i className="bx bx-chevron-right"></i>
              </button>
              <button
                className="btn btn-sm btn-light"
                disabled={page >= totalPages}
                onClick={() => setPage(totalPages)}
              >
                <i className="bx bx-chevrons-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
