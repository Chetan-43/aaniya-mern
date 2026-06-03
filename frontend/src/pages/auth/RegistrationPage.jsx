import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

/* ── Registration fees by plan ── */
const PLAN_FEES = { retailer: 149, distributor: 299, whitelabel: 999 };

/* ════════════════════════════════════════════════════════════════
   QR Payment Modal
   Shows a UPI QR code, lets user submit UTR, polls for approval
════════════════════════════════════════════════════════════════ */
const QRPaymentModal = ({ orderId, amount, phone, email, onVerified, onClose }) => {
  const [qrCode,     setQrCode]     = useState('');
  const [upiId,      setUpiId]      = useState('');
  const [utr,        setUtr]        = useState('');
  const [step,       setStep]       = useState('loading');   // loading | scan | submitted | success
  const [submitting, setSubmitting] = useState(false);
  const [polling,    setPolling]    = useState(false);
  const [countdown,  setCountdown]  = useState(900);         // 15-min countdown

  /* Fetch QR code from backend */
  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await api.post('/api/payment/qr/initiate', { orderId, amount, phone, email });
        if (data.success) {
          setQrCode(data.qrCode);
          setUpiId(data.upiId);
          setStep('scan');
        } else {
          toast.error(data.message || 'Failed to generate QR code');
          setStep('scan');
        }
      } catch {
        toast.error('Could not load QR code. Try again.');
        setStep('scan');
      }
    };
    init();
  }, [orderId, amount, phone, email]);

  /* 15-minute countdown */
  useEffect(() => {
    if (step !== 'scan') return;
    const t = setInterval(() => setCountdown(c => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const mmss = `${String(Math.floor(countdown / 60)).padStart(2, '0')}:${String(countdown % 60).padStart(2, '0')}`;

  /* Submit UTR */
  const submitUTR = async () => {
    if (!utr.trim() || utr.trim().length < 6) { toast.error('Enter a valid UTR / Reference number'); return; }
    setSubmitting(true);
    try {
      const { data } = await api.post('/api/payment/qr/verify', { orderId, utr: utr.trim(), phone });
      if (data.success) {
        setStep('submitted');
        toast.success('UTR submitted! Awaiting admin verification.');
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  /* Poll payment status every 5 s */
  useEffect(() => {
    if (step !== 'submitted') return;
    setPolling(true);
    const t = setInterval(async () => {
      try {
        const { data } = await api.get(`/api/payment/qr/status/${orderId}`);
        if (data.payment?.status === 'success') {
          clearInterval(t);
          setStep('success');
          setPolling(false);
          setTimeout(() => onVerified(), 1200);
        }
      } catch { /* silent */ }
    }, 5000);
    return () => clearInterval(t);
  }, [step, orderId, onVerified]);

  const modalStyle = {
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.65)',
    zIndex: 9999,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 16,
  };
  const cardStyle = {
    background: '#fff', borderRadius: 16,
    width: '100%', maxWidth: 440,
    maxHeight: '90vh', overflowY: 'auto',
    padding: '28px 24px',
    boxShadow: '0 20px 60px rgba(0,0,0,.25)',
    position: 'relative',
  };

  return (
    <div style={modalStyle} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={cardStyle}>
        {/* Close */}
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', fontSize: 22, color: '#666', cursor: 'pointer' }}
        >×</button>

        {/* Header */}
        <div className="text-center mb-3">
          <div style={{ fontSize: 36, marginBottom: 6 }}>💳</div>
          <h5 className="fw-bold mb-1">UPI Payment</h5>
          <p className="text-muted small mb-0">
            Pay <strong className="text-success" style={{ fontSize: 20 }}>₹{amount}</strong> to complete registration
          </p>
        </div>

        {/* ── LOADING ── */}
        {step === 'loading' && (
          <div className="text-center py-4">
            <div className="spinner-border text-primary mb-3" />
            <p className="text-muted small">Generating secure QR code…</p>
          </div>
        )}

        {/* ── SCAN ── */}
        {step === 'scan' && (
          <>
            {/* Countdown */}
            <div className="text-center mb-3">
              <span className={`badge ${countdown < 60 ? 'bg-danger' : 'bg-warning text-dark'}`} style={{ fontSize: 13 }}>
                ⏱ Expires in {mmss}
              </span>
            </div>

            {/* QR Code */}
            <div className="text-center mb-3">
              {qrCode ? (
                <div style={{ display: 'inline-block', padding: 12, border: '2px solid #e9ecef', borderRadius: 12, background: '#fff' }}>
                  <img src={qrCode} alt="UPI QR Code" style={{ width: 200, height: 200, display: 'block' }} />
                </div>
              ) : (
                <div style={{ width: 200, height: 200, background: '#f8f9fa', borderRadius: 12, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="text-muted small">QR Unavailable</span>
                </div>
              )}
              <p className="text-muted mt-2 mb-0" style={{ fontSize: 12 }}>
                UPI ID: <strong>{upiId || 'aaniyapanfind@ybl'}</strong>
              </p>
            </div>

            {/* Steps */}
            <div className="alert alert-info py-2 px-3 mb-3" style={{ fontSize: 12, borderRadius: 10 }}>
              <strong>How to pay:</strong><br />
              1. Open any UPI app (PhonePe / GPay / Paytm)<br />
              2. Scan the QR code above<br />
              3. Pay exactly <strong>₹{amount}</strong><br />
              4. Note the UTR / Reference number<br />
              5. Enter it below and submit
            </div>

            {/* UTR input */}
            <div className="mb-3">
              <label className="form-label fw-semibold">UTR / Reference Number <span className="text-danger">*</span></label>
              <input
                className="form-control"
                placeholder="e.g. 407812345678"
                value={utr}
                onChange={(e) => setUtr(e.target.value.replace(/\s/g, ''))}
                maxLength={30}
              />
              <div className="form-text">Found in your UPI app payment receipt.</div>
            </div>

            <button
              className="btn btn-success w-100 fw-bold py-2"
              style={{ borderRadius: 10 }}
              onClick={submitUTR}
              disabled={submitting || !utr.trim()}
            >
              {submitting
                ? <><span className="spinner-border spinner-border-sm me-2" />Submitting…</>
                : <><i className="bi bi-check2-circle me-2" />Submit Payment Proof</>
              }
            </button>

            <p className="text-center mt-3 mb-0" style={{ fontSize: 12, color: '#888' }}>
              Payment verified by admin within minutes.<br />
              Your account will be activated automatically.
            </p>
          </>
        )}

        {/* ── SUBMITTED ── */}
        {step === 'submitted' && (
          <div className="text-center py-2">
            <div style={{ fontSize: 56, marginBottom: 10 }}>⏳</div>
            <h6 className="fw-bold mb-1">Waiting for Verification</h6>
            <p className="text-muted small mb-3">
              Your UTR <strong>{utr}</strong> has been submitted.<br />
              Admin will verify your payment shortly.
            </p>
            {polling && (
              <div className="d-flex align-items-center justify-content-center gap-2 text-primary small">
                <span className="spinner-border spinner-border-sm" />
                Checking payment status…
              </div>
            )}
            <hr className="my-3" />
            <p className="text-muted" style={{ fontSize: 11 }}>
              You can close this window and check back later.<br />
              You'll receive an email once verified.
            </p>
          </div>
        )}

        {/* ── SUCCESS ── */}
        {step === 'success' && (
          <div className="text-center py-2">
            <div style={{ fontSize: 64, marginBottom: 10 }}>🎉</div>
            <h6 className="fw-bold text-success mb-1">Payment Verified!</h6>
            <p className="text-muted small">Completing your registration…</p>
            <div className="spinner-border text-success mt-2" />
          </div>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   Main Registration Page
════════════════════════════════════════════════════════════════ */
const RegistrationPage = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const planState = location.state || {};

  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', cpassword: '',
    usertype: planState.planType || 'retailer',
    ref: new URLSearchParams(window.location.search).get('ref') || '',
  });
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);

  /* QR modal state */
  const [showQR,   setShowQR]   = useState(false);
  const [orderId,  setOrderId]  = useState('');
  const [regDone,  setRegDone]  = useState(false);     // registration API called, waiting for payment

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  /* Validate form fields before showing QR */
  const validate = () => {
    if (!form.name.trim())    { toast.error('Full name is required'); return false; }
    if (!form.phone.trim())   { toast.error('Phone number is required'); return false; }
    if (!/^\d{10}$/.test(form.phone)) { toast.error('Enter valid 10-digit phone'); return false; }
    if (!form.password)       { toast.error('Password is required'); return false; }
    if (form.password.length < 4) { toast.error('Password must be at least 4 characters'); return false; }
    if (form.password !== form.cpassword) { toast.error('Passwords do not match'); return false; }
    return true;
  };

  /* Step 1 — call register API which returns orderId + amount */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/register', form);
      if (data.success) {
        setOrderId(data.orderId);
        setRegDone(true);
        setShowQR(true);
        toast.success('Account created! Complete payment to activate.');
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  /* Step 2 — called when admin verifies payment (polling) */
  const handlePaymentVerified = useCallback(() => {
    setShowQR(false);
    toast.success('Payment verified! Your account is now active. Please login.');
    setTimeout(() => navigate('/login'), 1500);
  }, [navigate]);

  /* Manual skip — user already paid but wants to check later */
  const handlePayLater = () => {
    setShowQR(false);
    toast('Payment pending. Login once admin verifies.', { icon: '⏳' });
    navigate('/login');
  };

  const fee = PLAN_FEES[form.usertype] || 49;

  return (
    <>
      {/* QR Modal overlay */}
      {showQR && (
        <QRPaymentModal
          orderId={orderId}
          amount={fee}
          phone={form.phone}
          email={form.email}
          onVerified={handlePaymentVerified}
          onClose={handlePayLater}
        />
      )}

      <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
        {/* Header */}
        <header style={{ background: '#14191e', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ color: '#fff', fontWeight: 800, fontSize: 20 }}>
            ANIYA <span style={{ color: '#0d6efd' }}>ADHAR CENTER</span>
          </div>
          <Link to="/login" className="btn btn-outline-light btn-sm" style={{ borderRadius: 8 }}>
            <i className="bi bi-box-arrow-in-right me-1" />Login
          </Link>
        </header>

        <div className="d-flex align-items-center justify-content-center py-5 px-3">
          <div style={{ width: '100%', maxWidth: 560 }}>
            <div className="card p-4 p-md-5" style={{ borderRadius: 16 }}>
              <h4 className="fw-bold mb-1">Create Account</h4>
              <p className="text-muted small mb-4">
                Registering as <strong className="text-primary">{form.usertype}</strong>
              </p>

              {/* Payment info banner */}
              <div style={{ background: 'linear-gradient(135deg,#0d6efd18,#0d6efd08)', border: '1px solid #0d6efd33', borderRadius: 10, padding: '10px 14px', marginBottom: 20, fontSize: 13 }}>
                <div className="d-flex align-items-center gap-2">
                  <span style={{ fontSize: 22 }}>📱</span>
                  <div>
                    <strong>Registration Fee: ₹{fee}</strong>
                    <div className="text-muted" style={{ fontSize: 12 }}>Pay via UPI QR code after filling this form.</div>
                  </div>
                </div>
              </div>

              {/* Warning */}
              <div className="alert alert-warning py-2 mb-4" style={{ fontSize: 12, borderRadius: 8 }}>
                <i className="bi bi-exclamation-triangle me-1" />
                Registration fee activates your ID — it is NOT added to wallet.
              </div>

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" name="name" value={form.name} onChange={onChange} placeholder="Your full name" required />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Phone Number *</label>
                    <div className="input-group">
                      <span className="input-group-text">+91</span>
                      <input
                        className="form-control"
                        name="phone" value={form.phone} onChange={onChange}
                        placeholder="10-digit number" maxLength={10} required
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Email <span className="text-danger">*</span></label>
                    <input type="email" className="form-control" name="email" value={form.email} onChange={onChange} placeholder="email@example.com" required />
                    <div className="form-text">Required — reset link & receipts sent here.</div>
                  </div>

                  <div className="col-12">
                    <label className="form-label">Account Type *</label>
                    <select className="form-select" name="usertype" value={form.usertype} onChange={onChange}>
                      <option value="retailer">Retailer — ₹149</option>
                      <option value="distributor">Distributor — ₹299</option>
                      <option value="whitelabel">White Label — ₹999</option>
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Password *</label>
                    <div className="input-group">
                      <input
                        type={showPwd ? 'text' : 'password'}
                        className="form-control border-end-0"
                        name="password" value={form.password} onChange={onChange}
                        placeholder="Min 4 chars" required
                      />
                      <span className="input-group-text bg-white" style={{ cursor: 'pointer' }} onClick={() => setShowPwd(s => !s)}>
                        <i className={`bi ${showPwd ? 'bi-eye-slash' : 'bi-eye'} text-muted`} />
                      </span>
                    </div>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Confirm Password *</label>
                    <input
                      type="password"
                      className={`form-control ${form.cpassword && form.password !== form.cpassword ? 'is-invalid' : ''}`}
                      name="cpassword" value={form.cpassword} onChange={onChange}
                      placeholder="Re-enter password" required
                    />
                    {form.cpassword && form.password !== form.cpassword && (
                      <div className="invalid-feedback">Passwords do not match</div>
                    )}
                  </div>

                  <div className="col-12">
                    <label className="form-label">Referral Code (optional)</label>
                    <input className="form-control" name="ref" value={form.ref} onChange={onChange} placeholder="Referral code" />
                  </div>

                  <div className="col-12 mt-2">
                    <button
                      type="submit"
                      className="btn btn-primary w-100 py-2 fw-bold"
                      disabled={loading}
                      style={{ borderRadius: 10, fontSize: 15 }}
                    >
                      {loading
                        ? <><span className="spinner-border spinner-border-sm me-2" />Creating Account…</>
                        : <><i className="bi bi-qr-code me-2" />Register &amp; Pay via QR</>
                      }
                    </button>
                  </div>

                  {/* Payment methods icons */}
                  <div className="col-12 text-center">
                    <p className="text-muted mb-2" style={{ fontSize: 12 }}>Accepted payment methods</p>
                    <div className="d-flex justify-content-center gap-3">
                      {['PhonePe', 'GPay', 'Paytm', 'BHIM'].map(app => (
                        <span key={app} style={{ fontSize: 11, background: '#f8f9fa', padding: '3px 10px', borderRadius: 20, color: '#555' }}>
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </form>

              <div className="text-center mt-3 small">
                Already have an account?{' '}
                <Link to="/login" className="text-primary fw-bold">Sign in</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default RegistrationPage;
