import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ════════════════════════════
   PAN DETAILS PAGE
   Uses: /api/services/pan-details-verify
════════════════════════════ */
export const PanFindPage = () => {
  const { user, refreshUser } = useAuth();
  const [panNo, setPanNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [pricing, setPricing] = useState({});

  useEffect(() => {
    api.get('/api/services/pricing')
      .then(({ data }) => {
        if (data.success) {
          const m = {};
          data.pricing.forEach(p => { m[p.service_name] = p.price; });
          setPricing(m);
        }
      }).catch(() => { });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pan = panNo.trim().toUpperCase();
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!pan || !panRegex.test(pan)) {
      toast.error('Enter valid PAN number (e.g. ABCDE1234F)');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post('/api/services/pan-details-verify', { pan_no: pan });
      if (data.success) {
        setResult(data.data);
        toast.success(`PAN verified: ${pan}`);
        refreshUser();
      } else {
        toast.error(data.message || 'PAN not found');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error');
    } finally {
      setLoading(false);
    }
  };

  const fee = pricing['pan_details_verify'] || 35;

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">PAN Details Verify</div>
        <nav>
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
            <li className="breadcrumb-item active">PAN Details</li>
          </ol>
        </nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-8">
          <div className="card border-top border-4 border-primary">
            <div className="card-body p-4">

              <div className="card-title d-flex align-items-center gap-2 mb-3">
                <i className="bx bxs-id-card text-primary fs-4"></i>
                <h5 className="mb-0 text-primary">Enter PAN Number</h5>
              </div>
              <hr />

              <div className="alert alert-primary py-2 mb-3" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-info-circle me-2"></i>
                Application Fee: <strong>₹{fee}</strong> &nbsp;|&nbsp;
                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">PAN Number</label>
                  <input
                    className="form-control form-control-lg"
                    type="text"
                    placeholder="e.g. ABCDE1234F"
                    value={panNo}
                    maxLength={10}
                    onChange={(e) => setPanNo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    required
                  />
                  <div className="form-text text-muted">Enter 10-character PAN (5 letters + 4 digits + 1 letter)</div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary px-5 fw-bold"
                  disabled={loading}
                >
                  {loading
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>Verifying...</>
                    : <><i className="bx bx-search me-2"></i>Verify PAN</>
                  }
                </button>
              </form>

              {/* ── Result ── */}
              {result && (
                <div className="mt-4">
                  <hr />
                  <h6 className="fw-bold text-success mb-3">
                    <i className="bx bx-check-circle me-2"></i>PAN Verified Successfully
                  </h6>
                  <div className="row g-3">
                    {[
                      ['PAN Number', result.pan_no],
                      ['Full Name', result.name],
                      ['Date of Birth', result.dob],
                      ['Gender', result.gender],
                      ['Masked Aadhaar', result.masked_aadhaar],
                      ['Aadhaar Linked', result.aadhaar_linked !== undefined
                        ? (result.aadhaar_linked ? '✅ Yes' : '❌ No')
                        : undefined],
                    ].map(([label, value]) => value !== undefined && value !== null && value !== '' && (
                      <div className="col-md-4" key={label}>
                        <div className="p-3 rounded" style={{ background: '#f8f9fa' }}>
                          <div className="text-muted small mb-1">{label}</div>
                          <div className="fw-bold">{value || '—'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3">
                    <Link to="/services/pan-find/list" className="btn btn-outline-primary btn-sm">
                      <i className="bx bx-list-ul me-1"></i>View All Records
                    </Link>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ════════════════════════════
   PAN FIND LIST
════════════════════════════ */
export const PanFindListPage = () => {
  const { isAdmin } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const LIMIT = 25;

  useEffect(() => {
    setLoading(true);
    api.get('/api/services/pan-find/list', { params: { page, limit: LIMIT, search } })
      .then(({ data }) => {
        if (data.success) {
          setRecords(data.records || []);
          console.log('records:', data.records);
          setTotal(data.total || 0);
        }
      })
      .catch(() => toast.error('Failed to load records'))
      .finally(() => setLoading(false));
  }, [page, search]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">PAN Verify Records</div>
        <nav>
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
            <li className="breadcrumb-item"><Link to="/services/pan-find">PAN Details</Link></li>
            <li className="breadcrumb-item active">List</li>
          </ol>
        </nav>
      </div>

      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-6">
              <input
                className="form-control"
                placeholder="Search by PAN number or name…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <div className="col-md-3">
              <Link to="/services/pan-find" className="btn btn-primary">
                <i className="bx bx-plus me-1"></i>New Verify
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold">PAN Verify Records ({total})</h6>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary"></div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    {isAdmin && <th>Username</th>}
                    <th>PAN No</th>
                    {/* <th>Name</th>
                    <th>DOB</th>
                    <th>Gender</th> */}
                    <th>Aadhaar Linked</th>
                    <th>Status</th>
                    <th>Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 9 : 8} className="text-center py-5 text-muted">
                        No records found
                      </td>
                    </tr>
                  ) : records.map((r, i) => (
                    <tr key={r.id}>
                      <td className="text-muted small">{(page - 1) * LIMIT + i + 1}</td>
                      {isAdmin && <td>{r.username}</td>}
                      <td className="fw-bold text-primary">{r.pan_no || '—'}</td>
                      {/* <td>{r.name || '—'}</td>
                      <td>{r.dob || '—'}</td>
                      <td>{r.gender || '—'}</td> */}
                      <td>
                        {r.message === "linked" || r.aadhaar_linked === true
                          ? <span className="badge bg-success">Yes</span>
                          : <span className="badge bg-secondary">No</span>
                        }
                      </td>
                      <td>
                        <span className={`badge ${r.status === 'success' ? 'badge-active' : 'badge-inactive'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>₹{r.fee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
              <small className="text-muted">Page {page} of {totalPages}</small>
              <div className="d-flex gap-1">
                <button
                  className="btn btn-sm btn-light"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <i className="bx bx-chevron-left"></i>
                </button>
                <button
                  className="btn btn-sm btn-light"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  <i className="bx bx-chevron-right"></i>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};