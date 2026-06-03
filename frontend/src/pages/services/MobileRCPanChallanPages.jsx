import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ── Shared hook ── */
const usePricing = () => {
  const [pricing, setPricing] = useState({});
  useEffect(() => {
    api.get('/api/services/pricing')
      .then(({ data }) => {
        if (data.success) {
          const m = {};
          data.pricing.forEach(p => { m[p.service_name] = p.price; });
          setPricing(m);
        }
      }).catch(() => {});
  }, []);
  return pricing;
};

/* ── Shared result card ── */
const InfoCard = ({ icon, label, value, color }) => (
  <div className="col-md-4 col-6">
    <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
      <div className="text-muted small mb-1"><i className={`bx ${icon} me-1`}></i>{label}</div>
      <div className={`fw-bold ${color || ''}`} style={{ fontSize: 14 }}>{value || '—'}</div>
    </div>
  </div>
);

/* ════════════════════════════════════════
   PAGE 1 — MOBILE TO RC
════════════════════════════════════════ */
export const MobileToRCPage = () => {
  const { user, refreshUser } = useAuth();
  const pricing = usePricing();
  const [mobile, setMobile]   = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const fee = pricing['mobile_to_rc'] || 8.15;

  const handleSubmit = async (e) => {
  e.preventDefault();
  if (!mobile || mobile.length !== 10) { toast.error('Enter valid 10-digit mobile number'); return; }
  setLoading(true); setResult(null);
  try {
    const { data } = await api.post('/api/services/mobile-to-rc', { mobile_no: mobile });
    if (data.success) {
      setResult(data.data);
      if (data.not_found || !data.data?.rc_number?.length) {
        toast.error('No RC found for this mobile number');
      } else {
        const count = data.data.rc_number.length;
        toast.success(`${count} RC number${count !== 1 ? 's' : ''} found!`);
      }
      refreshUser();
    } else {
      toast.error(data.message || 'Not found');
    }
  } catch (err) {
    toast.error(err.response?.data?.message || 'Service error');
  } finally {
    setLoading(false);
  }
};

  // rc_number is an array of strings e.g. ["RJ14XJ1234", "MH12AB5678"]
  const rcNumbers = result?.rc_number || [];

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Mobile To RC</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Mobile To RC</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-7">

          <div className="alert d-flex align-items-start gap-3 mb-4"
            style={{ background: '#e8f4fd', border: '1px solid #b6d9f7', borderRadius: 10 }}>
            <i className="bx bx-car text-primary fs-3 mt-1"></i>
            <div>
              <div className="fw-bold text-primary mb-1" style={{ fontSize: 14 }}>Mobile To RC Lookup</div>
              <div style={{ fontSize: 13, color: '#444', lineHeight: 1.6 }}>
                Find all vehicle registration numbers linked to a mobile number from the government database.
              </div>
            </div>
          </div>

          <div className="card border-top border-4 border-primary">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="bx bx-mobile text-primary fs-4"></i>
                <h5 className="mb-0 text-primary">Enter Mobile Number</h5>
              </div>
              <hr />
              <div className="alert alert-primary py-2 mb-4" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-info-circle me-2"></i>
                Service Fee: <strong>₹{fee}</strong> &nbsp;|&nbsp;
                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="form-label fw-semibold">Mobile Number</label>
                  <input className="form-control form-control-lg" type="text"
                    placeholder="Enter 10-digit mobile number"
                    value={mobile} maxLength={10}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} required />
                </div>
                <button type="submit" className="btn btn-primary px-5 fw-bold"
                  disabled={loading || mobile.length !== 10}>
                  {loading
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>Searching...</>
                    : <><i className="bx bx-search me-2"></i>Find RC Numbers</>}
                </button>
              </form>

              {/* Result */}
              {result && (
                <div className="mt-4">
                  <hr />
                  <h6 className="fw-bold text-success mb-3">
                    <i className="bx bx-check-circle me-2"></i>
                    {rcNumbers.length} RC Number{rcNumbers.length !== 1 ? 's' : ''} Found
                  </h6>

                  {/* Mobile number confirmation */}
                  <div className="p-3 rounded mb-3"
                    style={{ background: '#f0f7ff', border: '1px solid #cce0ff' }}>
                    <div className="text-muted small mb-1">
                      <i className="bx bx-phone me-1"></i>Mobile Number
                    </div>
                    <div className="fw-bold" style={{ fontSize: 15 }}>
                      {result.mobile_number || mobile}
                    </div>
                  </div>

                  {/* RC numbers list */}
                  {rcNumbers.length === 0 ? (
                    <div className="alert alert-warning py-2" style={{ fontSize: 13 }}>
                      <i className="bx bx-info-circle me-2"></i>
                      No RC numbers found for this mobile number.
                    </div>
                  ) : (
                    <div className="row g-3">
                      {rcNumbers.map((rc, idx) => (
                        <div className="col-md-6" key={idx}>
                          <div className="p-3 rounded d-flex align-items-center gap-3"
                            style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                            <div className="d-flex align-items-center justify-content-center rounded"
                              style={{ width: 40, height: 40, background: '#e8f4fd', minWidth: 40 }}>
                              <i className="bx bxs-car text-primary"></i>
                            </div>
                            <div>
                              <div className="text-muted small mb-1">RC Number {idx + 1}</div>
                              <div className="fw-bold text-primary" style={{ fontSize: 15, letterSpacing: 1 }}>
                                {rc}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="alert alert-info mt-3 py-2" style={{ fontSize: 12, borderRadius: 8 }}>
                    <i className="bx bx-info-circle me-1"></i>
                    Use the RC number above in the <strong>RC Verification</strong> service to get full vehicle details.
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

/* ════════════════════════════════════════
   PAGE 2 — MOBILE TO PAN
════════════════════════════════════════ */
export const MobileToPANPage = () => {
  const { user, refreshUser } = useAuth();
  const pricing = usePricing();
  const [mobile, setMobile]   = useState('');
  const [name,   setName]     = useState('');   // ← add
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const fee = pricing['mobile_to_pan'] || 2;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!mobile || mobile.length !== 10) { toast.error('Enter valid 10-digit mobile number'); return; }
    if (!name || name.trim().length < 2)  { toast.error('Enter the name linked to PAN'); return; }
    setLoading(true); setResult(null);
    try {
      const { data } = await api.post('/api/services/mobile-to-pan', {
        mobile_no: mobile,
        name:      name.trim(),   // ← send name
      });
      if (data.success) {
        setResult(data.data);
        toast.success('PAN details found!');
        refreshUser();
      } else { toast.error(data.message || 'Not found'); }
    } catch (err) { toast.error(err.response?.data?.message || 'Service error'); }
    finally { setLoading(false); }
  };

  const panList = result ? (Array.isArray(result) ? result : [result]) : [];

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Mobile To PAN</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Mobile To PAN</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-7">
          <div className="alert d-flex align-items-start gap-3 mb-4"
            style={{ background: '#e8f4fd', border: '1px solid #b6d9f7', borderRadius: 10 }}>
            <i className="bx bxs-id-card text-primary fs-3 mt-1"></i>
            <div>
              <div className="fw-bold text-primary mb-1" style={{ fontSize: 14 }}>Mobile To PAN Lookup</div>
              <div style={{ fontSize: 13, color: '#444', lineHeight: 1.6 }}>
                Find PAN card details by entering the mobile number and the name linked to the PAN.
              </div>
            </div>
          </div>

          <div className="card border-top border-4 border-primary">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="bx bx-mobile text-primary fs-4"></i>
                <h5 className="mb-0 text-primary">Enter Details</h5>
              </div>
              <hr />
              <div className="alert alert-primary py-2 mb-4" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-info-circle me-2"></i>
                Service Fee: <strong>₹{fee}</strong> &nbsp;|&nbsp;
                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Mobile Number <span className="text-danger">*</span></label>
                    <input className="form-control form-control-lg" type="text"
                      placeholder="Enter 10-digit mobile number"
                      value={mobile} maxLength={10}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Name (as on PAN) <span className="text-danger">*</span></label>
                    <input className="form-control form-control-lg" type="text"
                      placeholder="Enter name linked to PAN"
                      value={name}
                      onChange={(e) => setName(e.target.value)} required />
                    <div className="form-text">Enter the name exactly as registered on PAN card</div>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary px-5 fw-bold"
                  disabled={loading || mobile.length !== 10 || name.trim().length < 2}>
                  {loading
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>Searching...</>
                    : <><i className="bx bx-search me-2"></i>Find PAN Details</>}
                </button>
              </form>

              {panList.length > 0 && (
                <div className="mt-4">
                  <hr />
                  <h6 className="fw-bold text-success mb-3">
                    <i className="bx bx-check-circle me-2"></i>
                    {panList.length} PAN Record{panList.length > 1 ? 's' : ''} Found
                  </h6>
                  {panList.map((pan, idx) => (
                    <div key={idx} className="mb-3 p-3 rounded"
                      style={{ background: '#f0fff4', border: '1px solid #b2dfdb' }}>
                      <div className="fw-bold text-success mb-2" style={{ fontSize: 15 }}>
                        <i className="bx bxs-id-card me-2"></i>
                        {pan.Pan_Number || pan.pan_number || pan.PanNumber || `PAN Record ${idx + 1}`}
                      </div>
                      <div className="row g-2">
                        {[
                          ['bxs-id-card',  'PAN Number', pan.Pan_Number || pan.pan_number || pan.PanNumber, 'text-primary'],
                          ['bx-user',      'Name',       pan.Name       || pan.full_name  || pan.name],
                          ['bx-phone',     'Mobile No',  pan.Mobile_No  || pan.mobile_no  || mobile],
                        ].filter(([,,v]) => v).map(([icon, label, value, color]) => (
                          <InfoCard key={label} icon={icon} label={label} value={value} color={color} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};  

/* ════════════════════════════════════════
   PAGE 3 — VEHICLE CHALLAN
════════════════════════════════════════ */
export const VehicleChallanPage = () => {
  const { user, refreshUser } = useAuth();
  const pricing = usePricing();
  const [form, setForm]       = useState({ vehicle_no: '', chassis_no: '', engine_no: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const fee = pricing['vehicle_challan'] || 2.50;

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value.toUpperCase() }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vehicle_no || !form.chassis_no || !form.engine_no) {
      toast.error('All fields are required'); return;
    }
    setLoading(true); setResult(null);
    try {
      const { data } = await api.post('/api/services/vehicle-challan', {
        vehicle_no: form.vehicle_no,
        chassis_no: form.chassis_no,
        engine_no:  form.engine_no,
      });
      if (data.success) {
        setResult(data.data);
        const count = Array.isArray(data.data?.Challans) ? data.data.Challans.length : 0;
        if (count > 0) toast.error(`${count} pending challan(s) found!`);
        else toast.success('No pending challans found!');
        refreshUser();
      } else { toast.error(data.message || 'Not found'); }
    } catch (err) { toast.error(err.response?.data?.message || 'Service error'); }
    finally { setLoading(false); }
  };

  const challans = result?.Challans || [];
  const totalAmount = challans.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Vehicle Challan Check</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Vehicle Challan</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-8">

          <div className="alert d-flex align-items-start gap-3 mb-4"
            style={{ background: '#fff8e1', border: '1px solid #ffe082', borderRadius: 10 }}>
            <i className="bx bx-receipt text-warning fs-3 mt-1"></i>
            <div>
              <div className="fw-bold mb-1" style={{ fontSize: 14, color: '#b8860b' }}>Vehicle Challan Lookup</div>
              <div style={{ fontSize: 13, color: '#555', lineHeight: 1.6 }}>
                Check pending traffic challans for any vehicle using vehicle number, chassis number and engine number.
              </div>
            </div>
          </div>

          <div className="card border-top border-4 border-warning">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="bx bx-car text-warning fs-4"></i>
                <h5 className="mb-0" style={{ color: '#b8860b' }}>Enter Vehicle Details</h5>
              </div>
              <hr />
              <div className="alert alert-warning py-2 mb-4" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-info-circle me-2"></i>
                Service Fee: <strong>₹{fee}</strong> &nbsp;|&nbsp;
                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="row g-3 mb-4">
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Vehicle Number <span className="text-danger">*</span></label>
                    <input className="form-control" name="vehicle_no" placeholder="e.g. MH12AB1234"
                      value={form.vehicle_no} onChange={onChange} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Chassis Number <span className="text-danger">*</span></label>
                    <input className="form-control" name="chassis_no" placeholder="e.g. MA1AB2CD3EF456789"
                      value={form.chassis_no} onChange={onChange} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Engine Number <span className="text-danger">*</span></label>
                    <input className="form-control" name="engine_no" placeholder="e.g. ABCD9876543"
                      value={form.engine_no} onChange={onChange} required />
                  </div>
                </div>
                <button type="submit" className="btn btn-warning px-5 fw-bold text-white" disabled={loading}>
                  {loading ? <><span className="spinner-border spinner-border-sm me-2"></span>Checking...</>
                    : <><i className="bx bx-search me-2"></i>Check Challans</>}
                </button>
              </form>

              {result && (
                <div className="mt-4">
                  <hr />
                  {/* Summary */}
                  <div className="row g-3 mb-3">
                    <div className="col-md-4">
                      <div className="p-3 rounded text-center" style={{ background: challans.length > 0 ? '#fff3f3' : '#f0fff4', border: `1px solid ${challans.length > 0 ? '#e57373' : '#b2dfdb'}` }}>
                        <div className="text-muted small mb-1">Total Challans</div>
                        <div className={`fw-bold fs-4 ${challans.length > 0 ? 'text-danger' : 'text-success'}`}>
                          {result.total || challans.length}
                        </div>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="p-3 rounded text-center" style={{ background: '#fff8e1', border: '1px solid #ffe082' }}>
                        <div className="text-muted small mb-1">Total Amount</div>
                        <div className="fw-bold fs-4 text-warning">₹{totalAmount.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="p-3 rounded text-center" style={{ background: '#f0f7ff', border: '1px solid #cce0ff' }}>
                        <div className="text-muted small mb-1">Vehicle ID</div>
                        <div className="fw-bold text-primary" style={{ fontSize: 14 }}>{result.vehicleId || form.vehicle_no}</div>
                      </div>
                    </div>
                  </div>

                  {challans.length === 0 ? (
                    <div className="alert alert-success py-2" style={{ fontSize: 13 }}>
                      <i className="bx bx-check-circle me-2"></i>
                      No pending challans found for this vehicle.
                    </div>
                  ) : (
                    <div>
                      <h6 className="fw-bold text-danger mb-3">
                        <i className="bx bx-error-circle me-2"></i>Pending Challans
                      </h6>
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                          <thead className="table-light">
                            <tr>
                              <th>#</th>
                              <th>Challan No</th>
                              <th>Date</th>
                              <th>Offence</th>
                              <th>Area</th>
                              <th>Status</th>
                              <th>Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {challans.map((c, i) => (
                              <tr key={i}>
                                <td className="text-muted">{i + 1}</td>
                                <td className="fw-bold text-primary">{c.challan_no}</td>
                                <td>{c.date ? new Date(c.date).toLocaleDateString('en-IN') : '—'}</td>
                                <td>{c.offence || '—'}</td>
                                <td>{c.area || c.state || '—'}</td>
                                <td>
                                  <span className={`badge ${c.challan_status === 'Paid' ? 'bg-success' : 'bg-danger'}`}>
                                    {c.challan_status || 'Pending'}
                                  </span>
                                </td>
                                <td className="fw-bold text-danger">₹{c.amount}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="table-light">
                            <tr>
                              <td colSpan={6} className="fw-bold text-end">Total</td>
                              <td className="fw-bold text-danger">₹{totalAmount.toLocaleString('en-IN')}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};