import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ═══════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════ */
const LANGUAGES = [
  { value: 'HI', label: 'Hindi'    },
  { value: 'PA', label: 'Punjabi'  },
  { value: 'GU', label: 'Gujarati' },
  { value: 'MR', label: 'Marathi'  },
  { value: 'TA', label: 'Tamil'    },
  { value: 'KN', label: 'Kannada'  },
  { value: 'BN', label: 'Bengali'  },
  { value: 'TE', label: 'Telugu'   },
  { value: 'OR', label: 'Oriya'    },
  { value: 'SD', label: 'Sindhi'   },
];

/* ─────────────────────────────────────────────────
   FIX BUG 2: Field MUST be defined OUTSIDE the
   parent component. Defining it inside causes React
   to treat it as a new component on every render,
   unmounting the input and losing focus on each
   keystroke.
───────────────────────────────────────────────── */
const Field = ({ label, children, col = 'col-md-4' }) => (
  <div className={col}>
    <label className="form-label fw-semibold" style={{ fontSize: 13, color: '#495057' }}>
      {label}
    </label>
    {children}
  </div>
);

/* ─────────────────────────────────────────────────
   Google Translate helper
───────────────────────────────────────────────── */
const translateText = async (text, targetLang) => {
  if (!text?.trim() || !targetLang) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=EN&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res  = await fetch(url);
    const data = await res.json();
    let result = '';
    for (let i = 0; i < 500; i++) {
      if (!data[0]?.[i]?.[0]) break;
      result += data[0][i][0];
    }
    if (result === 'नर')  result = 'पुरुष';
    if (result === 'ਨਰ') result = 'ਮਰਦ';
    return result;
  } catch {
    return '';
  }
};

/* ═══════════════════════════════════════════════════
   AADHAAR MANUAL FORM PAGE
═══════════════════════════════════════════════════ */
export const AadharManualPage = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fee,         setFee]         = useState(0);
  const [loading,     setLoading]     = useState(false);
  const [translating, setTranslating] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const photoRef = useRef(null);

  const [form, setForm] = useState({
    aadharno: '', name: '', fathername: '', dobadhar: '',
    gender: '', genderlocal: '', birthtithilocal: '',
    language: '', namelocal: '', addresslocal: '', patalocal: '',
    houseno: '', street: '', vtcandpost: '', dist: '',
    statename: '', pincode: '',
  });

  /* auto-built address — derived value, not state */
  const autoAddress = [
    form.fathername ? `S/O ${form.fathername}` : '',
    form.houseno, form.street, form.vtcandpost,
    form.dist, form.statename, form.pincode,
  ].filter(Boolean).join(', ');

  /* fetch fee */
  useEffect(() => {
    api.get('/api/services/pricing')
      .then(({ data }) => {
        if (data.success) {
          const p = data.pricing.find(x => x.service_name === 'aadhar_manual_fee');
          if (p) setFee(p.price);
        }
      }).catch(() => {});
  }, []);

  /* generic field setter */
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  /* translate all fields when language changes */
  const handleLanguageChange = async (e) => {
    const lang = e.target.value;
    setForm(f => ({ ...f, language: lang }));
    if (!lang) return;
    setTranslating(true);
    try {
      const [nameLocal, addrLocal, genderLocal, pataLocal, birthLocal] = await Promise.all([
        translateText(form.name,     lang),
        translateText(autoAddress,   lang),
        translateText(form.gender,   lang),
        translateText('address',     lang),
        translateText('Birth Tithi', lang),
      ]);
      setForm(f => ({
        ...f,
        namelocal:       nameLocal,
        addresslocal:    addrLocal,
        genderlocal:     genderLocal,
        patalocal:       pataLocal,
        birthtithilocal: birthLocal,
      }));
    } finally {
      setTranslating(false);
    }
  };

  /* photo preview */
  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  /* submit */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (String(form.aadharno).replace(/\D/g, '').length !== 12)
      return toast.error('Enter valid 12-digit Aadhaar number');
    if (!form.name.trim())         return toast.error('Name is required');
    if (!form.fathername.trim())   return toast.error('Father name is required');
    if (!form.dobadhar.trim())     return toast.error('Date of birth is required');
    if (!form.gender)              return toast.error('Gender is required');
    if (!form.language)            return toast.error('Select local language');
    if (!form.namelocal.trim())    return toast.error('Name in local language is required');
    if (!form.addresslocal.trim()) return toast.error('Address in local language is required');
    if (!photoRef.current?.files[0]) return toast.error('Photo is required');

    if (Number(user?.balance) < Number(fee))
      return toast.error(`Insufficient balance. Need ₹${fee}, have ₹${user?.balance}`);

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries({ ...form, address: autoAddress }).forEach(([k, v]) => fd.append(k, v));
      fd.append('photo', photoRef.current.files[0]);

      const { data } = await api.post('/api/aadhar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success) {
        toast.success('Aadhaar record created successfully!');
        refreshUser?.();
        navigate('/services/aadhaar-manual/list');
      } else {
        toast.error(data.message || 'Failed to create record');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Aadhaar Manual</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">New Application</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-11">

          {/* Fee alert */}
          <div className="alert alert-primary d-flex align-items-center justify-content-between py-2 mb-3"
            style={{ borderRadius: 10, fontSize: 13 }}>
            <span>
              <i className="bx bx-info-circle me-2"></i>
              Application Fee: <strong>₹{fee}</strong>
              &nbsp;|&nbsp; Your Balance:{' '}
              <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
            </span>
            <Link to="/services/aadhar-manual/list" className="btn btn-sm btn-outline-primary"
              style={{ borderRadius: 20 }}>
              <i className="bx bx-list-ul me-1"></i>View List
            </Link>
          </div>

          <div className="card border-top border-4 border-primary">
            <div className="card-body p-4">
              <div className="card-title d-flex align-items-center gap-2 mb-3">
                <i className="bx bxs-id-card text-primary fs-4"></i>
                <h5 className="mb-0 text-primary">Enter Aadhaar Details</h5>
              </div>
              <hr />

              <form onSubmit={handleSubmit} encType="multipart/form-data">

                {/* ── Section 1: Basic Info ── */}
                <div className="p-3 mb-4 rounded" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                  <div className="text-uppercase fw-bold mb-3"
                    style={{ fontSize: 11, color: '#0d6efd', letterSpacing: 1 }}>
                    Basic Information
                  </div>
                  <div className="row g-3">
                    <Field label="Aadhaar Card No. *">
                      <input
                        className="form-control"
                        placeholder="12-digit Aadhaar number"
                        maxLength={12}
                        value={form.aadharno}
                        onChange={(e) => setForm(f => ({ ...f, aadharno: e.target.value.replace(/\D/g, '') }))}
                      />
                    </Field>
                    <Field label="Full Name *">
                      <input className="form-control" placeholder="e.g. Raju Kumar"
                        value={form.name} onChange={set('name')} />
                    </Field>
                    <Field label="Father Name *">
                      <input className="form-control" placeholder="e.g. Shyam Singh"
                        value={form.fathername} onChange={set('fathername')} />
                    </Field>
                    <Field label="Date of Birth *">
                      <input className="form-control" placeholder="DD/MM/YYYY"
                        value={form.dobadhar} onChange={set('dobadhar')} />
                    </Field>
                    <Field label="Gender *">
                      <select className="form-select" value={form.gender} onChange={set('gender')}>
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </Field>
                    <Field label="Gender (Local)">
                      <input className="form-control" placeholder="Auto-filled on translate"
                        value={form.genderlocal} onChange={set('genderlocal')} />
                    </Field>
                  </div>
                </div>

                {/* ── Section 2: Address ── */}
                <div className="p-3 mb-4 rounded" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                  <div className="text-uppercase fw-bold mb-3"
                    style={{ fontSize: 11, color: '#0d6efd', letterSpacing: 1 }}>
                    Address Details
                  </div>
                  <div className="row g-3">
                    <Field label="House No">
                      <input className="form-control" placeholder="House No"
                        value={form.houseno} onChange={set('houseno')} />
                    </Field>
                    <Field label="Gali / Locality">
                      <input className="form-control" placeholder="Gali, Locality, Panchayat"
                        value={form.street} onChange={set('street')} />
                    </Field>
                    <Field label="Post Office">
                      <input className="form-control" placeholder="Post Office / VTC"
                        value={form.vtcandpost} onChange={set('vtcandpost')} />
                    </Field>
                    <Field label="District">
                      <input className="form-control" placeholder="District"
                        value={form.dist} onChange={set('dist')} />
                    </Field>
                    <Field label="State">
                      <input className="form-control" placeholder="State"
                        value={form.statename} onChange={set('statename')} />
                    </Field>
                    <Field label="Pincode">
                      <input className="form-control" placeholder="Pincode" maxLength={6}
                        value={form.pincode} onChange={set('pincode')} />
                    </Field>

                    {autoAddress && (
                      <div className="col-12">
                        <label className="form-label fw-semibold" style={{ fontSize: 13 }}>
                          Full Address (Auto-generated)
                        </label>
                        <div className="p-2 rounded" style={{
                          background: '#e8f4fd', border: '1px solid #bee5eb',
                          fontSize: 13, color: '#0c5460',
                        }}>
                          {autoAddress}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Section 3: Photo + Local Language ── */}
                <div className="p-3 mb-4 rounded" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                  <div className="text-uppercase fw-bold mb-3"
                    style={{ fontSize: 11, color: '#0d6efd', letterSpacing: 1 }}>
                    Photo & Local Language
                  </div>
                  <div className="row g-3 align-items-start">

                    {/* Photo upload */}
                    <div className="col-md-3">
                      <label className="form-label fw-semibold" style={{ fontSize: 13 }}>
                        Applicant Photo *
                      </label>
                      <div
                        onClick={() => photoRef.current?.click()}
                        style={{
                          width: '100%', height: 140,
                          border: '2px dashed #0d6efd', borderRadius: 12,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          cursor: 'pointer', overflow: 'hidden',
                          background: '#f0f6ff',
                        }}
                      >
                        {photoPreview ? (
                          <img src={photoPreview} alt="preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ textAlign: 'center', color: '#0d6efd' }}>
                            <i className="bx bx-camera" style={{ fontSize: 32 }}></i>
                            <div style={{ fontSize: 11, marginTop: 4 }}>Click to upload</div>
                          </div>
                        )}
                      </div>
                      <input type="file" ref={photoRef} accept="image/jpeg,image/jpg,image/png"
                        style={{ display: 'none' }} onChange={handlePhoto} />
                    </div>

                    <div className="col-md-9">
                      <div className="row g-3">
                        <Field label="DOB in Local Language" col="col-md-4">
                          <input className="form-control" placeholder="Auto-filled"
                            value={form.birthtithilocal} onChange={set('birthtithilocal')} />
                        </Field>

                        <Field label="Select Local Language *" col="col-md-4">
                          <div style={{ position: 'relative' }}>
                            <select className="form-select" value={form.language}
                              onChange={handleLanguageChange} disabled={translating}>
                              <option value="">Select Language</option>
                              {LANGUAGES.map(l => (
                                <option key={l.value} value={l.value}>{l.label}</option>
                              ))}
                            </select>
                            {translating && (
                              <div style={{
                                position: 'absolute', right: 36, top: '50%',
                                transform: 'translateY(-50%)',
                              }}>
                                <span className="spinner-border spinner-border-sm text-primary"></span>
                              </div>
                            )}
                          </div>
                          {form.language && (
                            <a href="https://www.google.com/intl/sa/inputtools/try/"
                              target="_blank" rel="noreferrer"
                              style={{ fontSize: 11, color: '#0d6efd', marginTop: 4, display: 'block' }}>
                              <i className="bx bx-link-external me-1"></i>Open Google Input Tools
                            </a>
                          )}
                        </Field>

                        <Field label="Name in Local Language *" col="col-md-4">
                          <input className="form-control" placeholder="Local name"
                            value={form.namelocal} onChange={set('namelocal')} />
                        </Field>

                        <Field label="Address in Local Language *" col="col-12">
                          <textarea className="form-control" rows={3}
                            placeholder="Local language address"
                            value={form.addresslocal} onChange={set('addresslocal')}
                            style={{ resize: 'vertical' }} />
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit */}
                <div className="d-flex gap-3 align-items-center">
                  <button type="submit" className="btn btn-primary px-5 fw-bold" disabled={loading}>
                    {loading
                      ? <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</>
                      : <><i className="bx bx-save me-2"></i>Submit Application</>
                    }
                  </button>
                  <span style={{ fontSize: 13, color: '#6c757d' }}>
                    Fee: <strong className="text-danger">₹{fee}</strong> will be deducted
                  </span>
                </div>

              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


/* ═══════════════════════════════════════════════════
   AADHAAR MANUAL LIST PAGE
═══════════════════════════════════════════════════ */
export const AadharManualListPage = () => {
  const { isAdmin } = useAuth();
  const [records,  setRecords]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [total,    setTotal]    = useState(0);
  const [page,     setPage]     = useState(1);
  const [search,   setSearch]   = useState('');
  const [deleting, setDeleting] = useState(null);
  const LIMIT = 25;

  const load = () => {
    setLoading(true);
    const endpoint = isAdmin ? '/api/aadhar/admin/all' : '/api/aadhar';
    api.get(endpoint, { params: { page, limit: LIMIT, search } })
      .then(({ data }) => {
        if (data.success) {
          setRecords(data.records || []);
          setTotal(data.total || 0);
        }
      })
      .catch(() => toast.error('Failed to load records'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page, search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record permanently?')) return;
    setDeleting(id);
    try {
      const { data } = await api.delete(`/api/aadhar/${id}`);
      if (data.success) { toast.success('Record deleted'); load(); }
      else toast.error(data.message);
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Aadhaar Manual List</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item">
            <Link to="/services/aadhar-manual">Aadhaar Manual</Link>
          </li>
          <li className="breadcrumb-item active">List</li>
        </ol></nav>
      </div>

      {/* Search + New button */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text"><i className="bx bx-search"></i></span>
                <input className="form-control" placeholder="Search by name or Aadhaar no…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="col-md-6 text-md-end">
              <Link to="/services/aadhar-manual" className="btn btn-primary" style={{ borderRadius: 8 }}>
                <i className="bx bx-plus me-1"></i>New Application
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold">
              <i className="bx bxs-id-card me-2 text-primary"></i>
              Aadhaar Manual Records ({total})
            </h6>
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
                    <th className="text-center">SL.</th>
                    {isAdmin && <th>User</th>}
                    <th>Name</th>
                    <th className="text-center">Aadhaar No</th>
                    <th className="text-center">Language</th>
                    <th className="text-center">Date</th>
                    <th className="text-center">Print</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-5 text-muted">
                        No records found.&nbsp;
                        <Link to="/services/aadhar-manual">Create your first record →</Link>
                      </td>
                    </tr>
                  )}
                  {records.map((r, i) => (
                    <tr key={r.aadharmanualid}>
                      <td className="text-center text-muted small">
                        {(page - 1) * LIMIT + i + 1}
                      </td>
                      {isAdmin && (
                        <td style={{ fontSize: 12 }}>
                          <div className="fw-semibold">{r.user_name || '—'}</div>
                          <div className="text-muted" style={{ fontFamily: 'monospace' }}>{r.userid}</div>
                        </td>
                      )}
                      <td>
                        <div className="fw-bold">{r.aadharname?.toUpperCase()}</div>
                        <div className="text-muted small">S/O {r.fathername}</div>
                      </td>
                      <td className="text-center">
                        <span style={{
                          fontFamily: 'monospace', fontWeight: 700, fontSize: 13,
                          background: '#e8f4fd', padding: '2px 8px', borderRadius: 6,
                        }}>
                          {r.originalaadharno || r.aadharno}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge bg-secondary">
                          {LANGUAGES.find(l => l.value === r.locallanguage)?.label || r.locallanguage}
                        </span>
                      </td>
                      <td className="text-center text-muted small">
                        {r.createdatetime
                          ? new Date(r.createdatetime).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td className="text-center">
                        {/* FIX BUG 1: Use React Link — NOT a raw <a href> to /api/...
                            Raw href sends no JWT token → "No token provided" error */}
                        <Link
                          to={`/services/aadhar-manual/print/${r.aadharmanualid}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-success btn-sm"
                          style={{ borderRadius: 6, fontSize: 11, padding: '3px 10px' }}
                        >
                          <i className="bx bx-printer me-1"></i>Print
                        </Link>
                      </td>
                      <td className="text-center">
                        <button
                          onClick={() => handleDelete(r.aadharmanualid)}
                          disabled={deleting === r.aadharmanualid}
                          className="btn btn-danger btn-sm"
                          style={{ borderRadius: 6, fontSize: 11, padding: '3px 10px' }}
                        >
                          {deleting === r.aadharmanualid
                            ? <span className="spinner-border spinner-border-sm"></span>
                            : <><i className="bx bx-trash me-1"></i>Remove</>
                          }
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
              <small className="text-muted">Page {page} of {totalPages} · {total} records</small>
              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-light" disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}>
                  <i className="bx bx-chevron-left"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}>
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


/* ═══════════════════════════════════════════════════
   AADHAAR PRINT PAGE
   Route: /services/aadhar-manual/print/:id
   Opens in new tab — fetches data with JWT then
   triggers window.print(). No direct /api URL needed.
═══════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════
   AADHAAR PRINT PAGE — Pure CSS, no image assets
   Route: /services/aadhar-manual/print/:id
═══════════════════════════════════════════════════ */
export const AadharPrintPage = () => {
  const { id }  = useParams();
  const [record, setRecord] = useState(null);
  const [error,  setError]  = useState('');

  useEffect(() => {
    api.get(`/api/aadhar/${id}`)
      .then(({ data }) => {
        if (data.success) setRecord(data.record);
        else setError(data.message || 'Record not found');
      })
      .catch(() => setError('Failed to load record'));
  }, [id]);

  useEffect(() => {
    if (record) setTimeout(() => window.print(), 700);
  }, [record]);

  if (error) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
                  height:'100vh', flexDirection:'column', gap:12 }}>
      <div style={{ fontSize:48 }}>⚠️</div>
      <div style={{ fontWeight:700, color:'#dc3545' }}>{error}</div>
      <button onClick={() => window.close()} className="btn btn-secondary btn-sm">Close</button>
    </div>
  );

  if (!record) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <div className="spinner-border text-primary"></div>
      <span style={{ marginLeft:12 }}>Loading Aadhaar card...</span>
    </div>
  );

  const b = record;
  const sex    = b.gender?.toUpperCase() === 'MALE' ? 'M' : 'F';
  const qrData = `<?xml version="1.0" encoding="UTF-8"?><PrintLetterBarcodeData uid="${b.aadharno}" name="${b.aadharname}" gender="${sex}" dob="${b.dob}" co="${b.fathername}" po="${b.vtcandpost}" address="${b.fulladdress}" pc="${b.pincode}"/>`;
  const qrUrl  = `https://quickchart.io/qr?size=200&text=${encodeURIComponent(qrData)}`;
  const today  = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'2-digit', year:'numeric' });
  const issueDate = new Date(Date.now() - 30 * 86400000)
    .toLocaleDateString('en-IN', { day:'2-digit', month:'2-digit', year:'numeric' });

  /* ── format Aadhaar number as XXXX XXXX XXXX ── */
  const fmtAadhar = (n = '') => {
    const d = String(n).replace(/\D/g,'').padStart(12,'0');
    return `${d.slice(0,4)} ${d.slice(4,8)} ${d.slice(8,12)}`;
  };
  const aadhaarFormatted = fmtAadhar(b.originalaadharno || b.aadharno);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap');

        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:'Noto Sans', sans-serif; background:#e0e0e0; }

        /* ── page wrapper ── */
        .ac-page {
          width: 720px;
          margin: 24px auto;
          background:#fff;
          border: 2px solid #111;
          display: flex;
          position: relative;
        }

        /* ── columns ── */
        .ac-left  { width:49%; border-right:2px solid #111; display:flex; flex-direction:column; }
        .ac-sep   { width:14px; background:#fff; position:relative; overflow:hidden; }
        .ac-sep::after {
          content:'';
          position:absolute; top:0; left:50%; transform:translateX(-50%);
          width:2px; height:100%; background: repeating-linear-gradient(to bottom,#111 0,#111 6px,transparent 6px,transparent 12px);
        }
        .ac-right { width:49%; border-left:2px solid #111; display:flex; flex-direction:column; }

        /* ── shared header (emblem + logo row) ── */
        .hdr {
          display:flex; align-items:center; justify-content:space-between;
          padding:6px 10px 4px;
          border-bottom:3px solid #e8722a;
        }
        .emblem { width:36px; height:36px; }
        .hdr-mid { text-align:center; flex:1; }
        .hdr-mid .gov { font-size:9px; color:#555; }
        .hdr-mid .uidai { font-size:8px; color:#333; }
        .aadhar-logo {
          display:flex; flex-direction:column; align-items:flex-end;
        }
        .aadhar-logo .logo-text {
          font-size:22px; font-weight:900; letter-spacing:1px;
          background:linear-gradient(90deg,#e8722a,#c0392b);
          -webkit-background-clip:text; -webkit-text-fill-color:transparent;
          font-family:'Noto Sans Devanagari', sans-serif;
        }
        .aadhar-logo .logo-sub {
          font-size:11px; font-weight:800; letter-spacing:2px; color:#003580;
          margin-top:-2px;
        }
        .tricolor {
          height:4px;
          background:linear-gradient(to right,#ff9933 33.3%,#fff 33.3%,#fff 66.6%,#138808 66.6%);
          border-top:1px solid #ddd;
        }

        /* ── orange section header ── */
        .sec-hdr {
          background:#e8722a; color:#fff;
          text-align:center; padding:3px 6px;
          font-size:12px; font-weight:700;
          font-family:'Noto Sans Devanagari', sans-serif;
        }
        .sec-hdr-sub { font-size:10px; font-weight:400; color:#ffe8d0; }
        .green-bar {
          background:#138808; color:#fff;
          text-align:center; padding:3px 6px;
          font-size:10px; font-weight:600; letter-spacing:.5px;
        }

        /* ── LEFT TOP section ── */
        .lt-body { flex:1; padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
        .enroll-no { font-size:9.5px; color:#333; text-align:center; }

        .addr-block { display:flex; gap:6px; margin-top:4px; }
        .date-vert {
          writing-mode:vertical-rl; transform:rotate(180deg);
          font-size:7.5px; color:#555; white-space:nowrap; line-height:1.2;
          border-right:1px solid #ddd; padding-right:3px;
        }
        .to-block { flex:1; font-size:10px; line-height:15px; }
        .to-block .to-label { font-size:9px; color:#888; }
        .to-block .to-name { font-weight:700; font-size:11px; }

        .sig-qr { display:flex; align-items:flex-start; gap:10px; margin-top:6px; }
        .sig-box { flex:1; background:#f5f5f5; border:1px solid #ddd; padding:4px 6px; border-radius:3px; }
        .sig-box .sig-title { font-size:8.5px; font-weight:700; color:#138808; }
        .sig-box .sig-line { font-size:8px; color:#444; line-height:13px; }

        /* ── aadhaar number band ── */
        .aadhaar-band { border-top:1px dashed #999; border-bottom:1px dashed #999; padding:6px 4px; margin:4px 0; }
        .your-aadhaar { font-size:11px; color:#333; text-align:center; }
        .your-aadhaar span { font-weight:800; color:#e8722a; font-size:13px; }
        .aadhaar-num-big {
          font-size:22px; font-weight:900; text-align:center; letter-spacing:3px;
          color:#111; font-family:monospace;
        }
        .mera-aadhaar {
          font-size:11px; text-align:center; color:#555;
          font-family:'Noto Sans Devanagari', sans-serif;
        }
        .mera-aadhaar span { color:#e8722a; font-weight:700; }

        /* ── CARD section (bottom half) ── */
        .card-sec { border-top:3px solid #e70000; }

        /* card header mini */
        .card-hdr { display:flex; align-items:center; justify-content:space-between; padding:4px 8px; }
        .card-hdr-mid { text-align:center; flex:1; }
        .card-hdr-mid .ch-title { font-size:9px; font-weight:700; color:#e8722a; }
        .card-hdr-mid .ch-sub   { font-size:8px; color:#444; }

        .card-body { display:flex; gap:8px; padding:6px 8px; align-items:flex-start; }
        .photo-box {
          width:62px; height:72px; border:1px solid #bbb;
          overflow:hidden; flex-shrink:0; background:#f0f0f0;
          display:flex; align-items:center; justify-content:center;
        }
        .photo-box img { width:100%; height:100%; object-fit:cover; }
        .photo-box .no-photo { font-size:9px; color:#aaa; text-align:center; }

        .card-info { flex:1; }
        .card-info .ci-local { font-size:11px; color:#555; line-height:14px;
                                font-family:'Noto Sans Devanagari', sans-serif; }
        .card-info .ci-name  { font-size:12px; font-weight:800; color:#111; line-height:16px; }
        .card-info .ci-line  { font-size:10px; color:#333; line-height:14px; }

        .card-num { font-size:16px; font-weight:900; text-align:center; letter-spacing:3px;
                    color:#111; font-family:monospace; padding:2px 0; }

        .card-footer {
          background:#002f6c; color:#fff;
          font-size:8px; text-align:center; padding:2px;
          letter-spacing:.5px;
        }

        /* ── RIGHT PANEL ── */
        .rt-top { flex:1; padding:8px 10px; }
        .notice-box { border:1px solid #e8722a; border-radius:4px; padding:8px; margin-top:8px; }
        .notice-box .nb-title { font-size:11px; font-weight:700; color:#e70000; text-align:center;
                                 font-family:'Noto Sans Devanagari', sans-serif; margin-bottom:4px; }
        .notice-box .nb-line { font-size:9.5px; line-height:15px; color:#222; }
        .notice-box .nb-line::before { content:'■ '; color:#e8722a; }

        .notice-info { margin-top:8px; }
        .notice-info .ni-title { font-size:11px; font-weight:700; color:#e70000; text-align:center; margin-bottom:4px; }
        .notice-info .ni-line { font-size:9.5px; line-height:15px; color:#222; }
        .notice-info .ni-line.bold { font-weight:600; }
        .notice-info .ni-line::before { content:'■ '; color:#003580; }

        /* right card section */
        .rt-card { border-top:3px solid #e70000; }
        .rt-card-body { display:flex; gap:8px; padding:6px 8px; align-items:flex-start; }
        .addr-col { flex:1; }
        .addr-label { font-size:10px; font-weight:700; color:#333;
                       font-family:'Noto Sans Devanagari', sans-serif; }
        .addr-text  { font-size:10px; line-height:14px; color:#222; }

        .footer-bar {
          background:#002f6c; color:#fff; font-size:8px;
          display:flex; align-items:center; justify-content:center; gap:16px;
          padding:3px 8px;
        }
        .footer-bar span { display:flex; align-items:center; gap:3px; }

        /* ── print ── */
        @media print {
          body { background:#fff; margin:0; }
          .ac-page { margin:0 auto; }
          .no-print { display:none !important; }
        }
      `}</style>

      {/* Print / Close buttons */}
      <div className="no-print" style={{
        position:'fixed', top:12, right:12, zIndex:999, display:'flex', gap:8,
      }}>
        <button onClick={() => window.print()} style={{
          background:'#0d6efd', color:'#fff', border:'none',
          borderRadius:8, padding:'6px 18px', cursor:'pointer', fontWeight:700, fontSize:13,
        }}>🖨 Print</button>
        <button onClick={() => window.close()} style={{
          background:'#6c757d', color:'#fff', border:'none',
          borderRadius:8, padding:'6px 14px', cursor:'pointer',
        }}>✕ Close</button>
      </div>

      <div className="ac-page">

        {/* ════════════════════════════════
            LEFT PANEL
        ════════════════════════════════ */}
        <div className="ac-left">

          {/* ── Top Section: Letter ── */}
          {/* Header */}
          <div className="hdr">
            {/* Emblem SVG */}
            <svg className="emblem" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="48" fill="#fff" stroke="#c8a000" strokeWidth="2"/>
              <text x="50" y="58" textAnchor="middle" fontSize="38" fill="#c8a000">🪷</text>
            </svg>
            <div className="hdr-mid">
              <div className="gov" style={{ fontFamily:'Noto Sans Devanagari,sans-serif', fontWeight:600 }}>
                भारत सरकार
              </div>
              <div className="gov" style={{ fontWeight:700, fontSize:10 }}>Government of India</div>
            </div>
            <div className="aadhar-logo">
              <div className="logo-text">आधार</div>
              <div className="logo-sub">AADHAAR</div>
            </div>
          </div>
          <div className="tricolor"></div>

          {/* Orange + Green bars */}
          <div className="sec-hdr">
            भारत सरकार / Government of India
          </div>
          <div className="green-bar">
            भारतीय विशिष्ट पहचान प्राधिकरण &nbsp;|&nbsp; Unique Identification Authority of India
          </div>

          {/* Letter body */}
          <div className="lt-body">
            <div className="enroll-no">
              नामांकन क्रम / Enrollment No: 4892/89659/4127 &nbsp;{b.srno || ''}
            </div>

            <div className="addr-block">
              <div className="date-vert">Download Date: {today}</div>
              <div className="to-block">
                <div className="to-label">To</div>
                <div className="to-name">{b.localname}</div>
                <div style={{ fontWeight:600, fontSize:11 }}>{b.aadharname}</div>
                <div style={{ fontSize:10, lineHeight:'15px', color:'#444', marginTop:2 }}>
                  {b.fulladdress}
                </div>
              </div>
              <div className="date-vert" style={{ borderRight:'none', borderLeft:'1px solid #ddd', paddingLeft:3, paddingRight:0 }}>
                Issue Date: {issueDate}
              </div>
            </div>

            <div className="sig-qr">
              <div className="sig-box">
                <div className="sig-title">Signature Valid</div>
                <div className="sig-line">Digitally signed by DS</div>
                <div className="sig-line">UNIQUE IDENTIFICATION</div>
                <div className="sig-line">AUTHORITY OF INDIA 03</div>
                <div className="sig-line">Date: 2019.05.23 03:02:17 IST</div>
              </div>
              <img src={qrUrl} alt="QR Code" style={{ width:80, height:80, flexShrink:0 }} />
            </div>

            {/* Aadhaar number area */}
            <div className="aadhaar-band">
              <div className="your-aadhaar">
                आपका <span>आधार</span> क्रमांक / Your <span>Aadhaar</span> No. :
              </div>
              <div className="aadhaar-num-big">{aadhaarFormatted}</div>
              <div className="mera-aadhaar">मेरा <span>आधार</span>, मेरी पहचान</div>
            </div>
          </div>

          {/* ── Bottom Section: Card ── */}
          <div className="card-sec">
            {/* Card header */}
            <div className="hdr" style={{ borderBottom:'none', borderTop:'none' }}>
              <svg className="emblem" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="48" fill="#fff" stroke="#c8a000" strokeWidth="2"/>
                <text x="50" y="58" textAnchor="middle" fontSize="38" fill="#c8a000">🪷</text>
              </svg>
              <div className="hdr-mid">
                <div style={{ fontFamily:'Noto Sans Devanagari,sans-serif', fontSize:9, fontWeight:600 }}>
                  भारत सरकार
                </div>
                <div style={{ fontSize:9, fontWeight:700 }}>Government of India</div>
              </div>
              <div className="aadhar-logo">
                <div className="logo-text" style={{ fontSize:18 }}>आधार</div>
                <div className="logo-sub" style={{ fontSize:9 }}>AADHAAR</div>
              </div>
            </div>
            <div className="tricolor"></div>

            <div className="card-body">
              <div className="photo-box">
                {b.imagepathoriginal
                  ? <img src={`/${b.imagepathoriginal}`} alt="applicant" />
                  : <div className="no-photo">photo</div>
                }
              </div>
              <div className="card-info">
                <div className="ci-local">{b.localname}</div>
                <div className="ci-name">{b.aadharname}</div>
                <div className="ci-line">{b.birthtithilocal} / DOB: {b.dob}</div>
                <div className="ci-line">{b.sexinlocal} / {b.gender}</div>
              </div>
            </div>

            <div className="card-num">{aadhaarFormatted}</div>
            <div className="card-footer">मेरा आधार, मेरी पहचान</div>
          </div>
        </div>

        {/* ════════════════════════════════
            CENTER SEPARATOR (perforated)
        ════════════════════════════════ */}
        <div className="ac-sep"></div>

        {/* ════════════════════════════════
            RIGHT PANEL
        ════════════════════════════════ */}
        <div className="ac-right">

          {/* ── Top Section: Info ── */}
          <div className="hdr">
            <svg className="emblem" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="48" fill="#fff" stroke="#c8a000" strokeWidth="2"/>
              <text x="50" y="58" textAnchor="middle" fontSize="38" fill="#c8a000">🪷</text>
            </svg>
            <div className="hdr-mid">
              <div style={{ fontFamily:'Noto Sans Devanagari,sans-serif', fontSize:9, color:'#555' }}>
                भारत सरकार
              </div>
              <div style={{ fontSize:9, color:'#333', fontWeight:700 }}>Government of India</div>
            </div>
            <div className="aadhar-logo">
              <div className="logo-text">आधार</div>
              <div className="logo-sub">AADHAAR</div>
            </div>
          </div>
          <div className="tricolor"></div>

          <div className="rt-top">
            {/* Hindi notice */}
            <div className="notice-box">
              <div className="nb-title">सूचना</div>
              {[
                'आधार पहचान का प्रमाण है, नागरिकता का नहीं।',
                'स्मार्ट QR कोड / ऑफलाइन XML / ऑनलाइन ऑथेंटिकेशन से पहचान प्रमाणित करें।',
                'यह एक इलेक्ट्रॉनिक प्रक्रिया द्वारा बना हुआ पत्र है।',
              ].map((t, i) => (
                <div key={i} className="nb-line" style={{ fontFamily:'Noto Sans Devanagari,sans-serif', fontSize:9.5, lineHeight:'15px', color:'#222' }}>
                  ■ {t}
                </div>
              ))}
            </div>

            {/* English info */}
            <div className="notice-info">
              <div className="ni-title">INFORMATION</div>
              {[
                ['Aadhaar is a proof of identity, not of citizenship.', false],
                ['Verify identity using Secure QR Code / Offline XML / Online Authentication.', false],
                ['This is an electronically generated letter.', false],
              ].map(([t, b], i) => (
                <div key={i} style={{ fontSize:9.5, lineHeight:'15px', color:'#222', display:'flex', gap:4 }}>
                  <span style={{ color:'#003580' }}>■</span> <span>{t}</span>
                </div>
              ))}
            </div>

            {/* Benefits box */}
            <div style={{ border:'1px solid #ccc', padding:'7px 9px', marginTop:10, borderRadius:3 }}>
              {[
                ['आधार देश भर में मान्य है।', true],
                ['आधार कई सरकारी और गैर सरकारी सेवाओं को पाना आसान बनाता है।', true],
                ['आधार में मोबाइल नंबर और ईमेल ID अपडेट रखें।', true],
                ['आधार को अपने स्मार्ट फोन पर रखें, mAadhaar App के साथ।', true],
                ['Aadhaar is valid throughout the country.', false],
                ['Aadhaar helps you avail various Government and non-Government services easily.', false],
                ['Keep your mobile number & email ID updated in Aadhaar.', false],
                ['Carry Aadhaar in your smart phone – use mAadhaar App.', false],
              ].map(([t, isHindi], i) => (
                <div key={i} style={{
                  fontSize:9, lineHeight:'14px', color:'#222', display:'flex', gap:4,
                  fontFamily: isHindi ? 'Noto Sans Devanagari,sans-serif' : 'inherit',
                  fontWeight: isHindi ? 500 : 400,
                }}>
                  <span style={{ color:'#e8722a', flexShrink:0 }}>■</span>
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Bottom Section: Card back ── */}
          <div className="rt-card">
            {/* Card header */}
            <div className="hdr" style={{ borderBottom:'none' }}>
              <svg className="emblem" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="48" fill="#fff" stroke="#c8a000" strokeWidth="2"/>
                <text x="50" y="58" textAnchor="middle" fontSize="38" fill="#c8a000">🪷</text>
              </svg>
              <div className="hdr-mid">
                <div style={{ fontFamily:'Noto Sans Devanagari,sans-serif', fontSize:8, fontWeight:600 }}>
                  भारतीय विशिष्ट पहचान प्राधिकरण
                </div>
                <div style={{ fontSize:8 }}>Unique Identification Authority of India</div>
              </div>
              <div className="aadhar-logo">
                <div className="logo-text" style={{ fontSize:18 }}>आधार</div>
                <div className="logo-sub" style={{ fontSize:9 }}>AADHAAR</div>
              </div>
            </div>
            <div className="tricolor"></div>

            <div className="rt-card-body">
              <div className="addr-col">
                <div style={{ marginBottom:5 }}>
                  <div className="addr-label">पता:</div>
                  <div className="addr-text" style={{ fontFamily:'Noto Sans Devanagari,sans-serif' }}>
                    {b.localaddress}
                  </div>
                </div>
                <div>
                  <div className="addr-label">Address:</div>
                  <div className="addr-text">{b.fulladdress}</div>
                </div>
              </div>
              <img src={qrUrl} alt="QR" style={{ width:75, height:75, flexShrink:0 }} />
            </div>

            <div className="card-num" style={{ fontSize:15 }}>{aadhaarFormatted}</div>

            <div className="footer-bar">
              <span>📞 1947</span>
              <span>✉ help@uidai.gov.in</span>
              <span>🌐 www.uidai.gov.in</span>
            </div>
          </div>
        </div>

      </div>
    </>
  );
};

