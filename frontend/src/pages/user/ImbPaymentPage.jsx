import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/**
 * IMB UPI Gateway Payment Page
 * Mirrors the PHP payment.php page from the uploaded ZIP.
 *
 * Flow:
 * 1. User enters amount → clicks Pay
 * 2. Frontend calls POST /api/payment/imb/create
 * 3. Gateway returns QR image + UPI deep links + payment_url
 * 4. Frontend shows QR + countdown timer (5 min like PHP)
 * 5. Frontend polls GET /api/payment/imb/poll?order_id=...
 *    every 3 seconds (mirrors PHP check_payment_status())
 * 6. On SUCCESS → show green tick + credit wallet
 * 7. On FAILED  → show red cross
 * 8. On TIMEOUT → redirect back
 */

const POLL_INTERVAL_MS = 3000;   // 3 seconds between polls
const TIMEOUT_MINUTES  = 5;       // 5 minutes before timeout (matches PHP countdown)

const ImbPaymentPage = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  /* ── Steps: 'form' | 'paying' | 'success' | 'failed' | 'timeout' ── */
  const [step,    setStep]    = useState('form');
  const [amount,  setAmount]  = useState('');
  const [loading, setLoading] = useState(false);

  /* ── Order data from gateway ── */
  const [order,   setOrder]   = useState(null);

  /* ── Poll state ── */
  const [pollMsg,  setPollMsg]  = useState('Waiting for payment…');
  const [txnResult,setTxnResult] = useState(null);

  /* ── Countdown: seconds remaining ── */
  const [timeLeft, setTimeLeft] = useState(TIMEOUT_MINUTES * 60);

  /* Refs for cleanup */
  const pollRef    = useRef(null);
  const timerRef   = useRef(null);

  const stopPolling = useCallback(() => {
    clearInterval(pollRef.current);
    clearInterval(timerRef.current);
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  /* ─────────────────────────────────────────────────────────────
     STEP 1 — Submit: create order on IMB gateway
  ───────────────────────────────────────────────────────────── */
  const handlePay = async (e) => {
    e.preventDefault();
    const min = Number(process.env.VITE_UPI_MIN || 10);
    if (!amount || Number(amount) < min) {
      toast.error(`Minimum recharge is ₹${min}`);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/api/payment/imb/create', { amount: Number(amount) });

      if (data.success) {
        setOrder(data);
        setStep('paying');
        startCountdown();
        startPolling(data.orderId);
        toast.success('Payment window opened — scan the QR!');
      } else {
        toast.error(data.message || 'Gateway unavailable');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create payment');
    } finally {
      setLoading(false);
    }
  };

  /* ─────────────────────────────────────────────────────────────
     COUNTDOWN TIMER (5 minutes like PHP countdown())
  ───────────────────────────────────────────────────────────── */
  const startCountdown = () => {
    setTimeLeft(TIMEOUT_MINUTES * 60);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          clearInterval(pollRef.current);
          setStep('timeout');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  /* ─────────────────────────────────────────────────────────────
     POLLING — mirrors PHP check_payment_status() polling every 3s
  ───────────────────────────────────────────────────────────── */
  const startPolling = (orderId) => {
    pollRef.current = setInterval(async () => {
      try {
        const { data } = await api.get('/api/payment/imb/poll', {
          params: { order_id: orderId },
        });

        if (data.status === 'credited') {
          stopPolling();
          setTxnResult(data);
          setStep('success');
          refreshUser();
          toast.success(`₹${data.amount} credited to your wallet!`);

        } else if (data.status === 'failed') {
          stopPolling();
          setStep('failed');
          toast.error('Payment failed. Please try again.');

        } else if (data.status === 'pending') {
          setPollMsg('Payment pending… waiting for bank confirmation');

        } else if (data.status === 'not_found') {
          stopPolling();
          setStep('failed');
        }
      } catch {
        // Network glitch — keep polling silently
      }
    }, POLL_INTERVAL_MS);
  };

  /* ── UPI app deep links (mirrors PHP $phonepe, $paytm, $gpay) ── */
  const upiApps = order?.upiIntent ? [
    { name: 'PhonePe',  logo: 'https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/phonepe.png', href: order.upiIntent.phonepe },
    { name: 'GPay',     logo: 'https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/gpay.png',    href: order.upiIntent.gpay   },
    { name: 'Paytm',    logo: 'https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/paytm.png',   href: order.upiIntent.paytm  },
    { name: 'BHIM',     logo: 'https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/bhim.png',    href: order.upiIntent.bhim   },
  ].filter(a => a.href) : [];

  /* ════════════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════════════ */
  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">UPI Payment</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item"><Link to="/wallet">Wallet</Link></li>
          <li className="breadcrumb-item active">Pay Now</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">

          {/* ════ STEP 1: AMOUNT FORM ════ */}
          {step === 'form' && (
            <div className="card border-top border-4 border-primary">
              <div className="card-body p-4">
                <div className="text-center mb-4">
                  <img
                    src="https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/upi.png"
                    alt="UPI" width={60}
                    onError={(e) => { e.target.style.display='none'; }}
                  />
                  <h5 className="fw-bold mt-2">Pay via UPI QR</h5>
                  <p className="text-muted" style={{ fontSize: 13 }}>
                    Balance: <strong>₹{Number(user?.balance||0).toLocaleString('en-IN')}</strong>
                  </p>
                </div>

                <form onSubmit={handlePay}>
                  <div className="mb-3">
                    <label className="form-label fw-bold">Amount to Add (₹)</label>
                    <div className="input-group input-group-lg">
                      <span className="input-group-text fw-bold fs-5">₹</span>
                      <input
                        type="number"
                        className="form-control fs-5 fw-bold"
                        placeholder="Enter amount"
                        min="10"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                    </div>
                    <small className="text-muted">Minimum ₹10</small>
                  </div>

                  <div className="d-grid">
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg fw-bold"
                      disabled={loading}
                    >
                      {loading
                        ? <><span className="spinner-border spinner-border-sm me-2"></span>Creating Order…</>
                        : <><i className="bx bx-qr me-2"></i>Generate QR & Pay</>
                      }
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ════ STEP 2: PAYMENT PAGE (QR + polling) ════ */}
          {step === 'paying' && order && (
            <div className="card" style={{ boxShadow: '0 3px 14px rgba(214,223,230,1)' }}>
              {/* Header — matches PHP .checkout-bg */}
              <div className="card-header text-white d-flex align-items-center justify-content-between"
                style={{ background: 'linear-gradient(135deg,#1976d2,#0d47a1)', minHeight: 80 }}>
                <div>
                  <div style={{ fontSize: 12, opacity: .8 }}>Amount Payable</div>
                  <div style={{ fontSize: 28, fontWeight: 900 }}>
                    INR <span>{order.amount}.00</span>
                  </div>
                </div>
                <div className="text-center">
                  <div style={{ fontSize: 12, opacity: .8 }}>Time Left</div>
                  <div style={{
                    fontSize: 24,
                    fontWeight: 800,
                    color: timeLeft < 60 ? '#ff6b6b' : '#fff',
                  }}>
                    {formatTime(timeLeft)}
                  </div>
                </div>
              </div>

              <div className="card-body p-3">
                {/* QR Code */}
                <div className="text-center mb-3">
                  <h6 className="fw-bold">QR Save, Scan & Pay With Any App</h6>

                  {order.qrImage ? (
                    <img
                      src={order.qrImage}
                      alt="UPI QR"
                      width={280}
                      style={{ maxWidth: '100%', borderRadius: 8 }}
                    />
                  ) : (
                    <div className="py-5 text-muted">
                      <a
                        href={order.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                      >
                        <i className="bx bx-link-external me-2"></i>Open Payment Page
                      </a>
                    </div>
                  )}

                  {order.qrImage && (
                    <a
                      href={order.qrImage}
                      download="upi_qr.png"
                      className="btn btn-outline-primary btn-sm mt-2"
                    >
                      <i className="bx bx-download me-1"></i>Save QR
                    </a>
                  )}
                </div>

                {/* Instructions */}
                <div className="mb-3">
                  <div className="fw-bold text-warning small mb-1">1. Screenshot or Save QR</div>
                  <div className="fw-bold text-warning small mb-1">2. Open any Payment App</div>
                  <div className="fw-bold text-warning small">3. Select Screenshot / Scan QR to Pay!</div>
                </div>

                {/* UPI App deep links */}
                {upiApps.length > 0 && (
                  <div className="d-flex justify-content-center gap-3 mb-3 flex-wrap">
                    {upiApps.map((app) => (
                      <a
                        key={app.name}
                        href={app.href}
                        className="text-center text-decoration-none"
                        style={{ fontSize: 11, color: '#555' }}
                      >
                        <img
                          src={app.logo}
                          alt={app.name}
                          width={42}
                          style={{ borderRadius: 10, display: 'block', margin: '0 auto 3px' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        {app.name}
                      </a>
                    ))}
                  </div>
                )}

                {/* Polling status */}
                <div className="alert alert-info py-2 text-center" style={{ fontSize: 13, borderRadius: 8 }}>
                  <span className="spinner-border spinner-border-sm me-2 text-primary"></span>
                  {pollMsg}
                </div>

                {/* Cancel */}
                <div className="text-center">
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => { stopPolling(); setStep('form'); }}
                  >
                    Cancel
                  </button>
                </div>

                {/* Powered by */}
                <div className="text-center mt-3" style={{ opacity: .6, fontSize: 11 }}>
                  <small>Powered by</small><br />
                  <img
                    src="https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/bhimupi.png"
                    alt="BHIM UPI"
                    height={18}
                    style={{ maxWidth: '100%' }}
                    onError={(e) => { e.target.innerText = 'BHIM UPI'; }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ════ STEP 3: SUCCESS ════ */}
          {step === 'success' && txnResult && (
            <div className="card text-center">
              <div className="card-body py-5">
                <div style={{ fontSize: 70 }}>✅</div>
                <h4 className="fw-bold text-success mt-3">Payment Successful!</h4>
                <p className="text-muted">Your wallet has been recharged.</p>

                <div className="row g-2 my-3 text-start">
                  {[
                    ['Amount Added',  `₹${txnResult.amount}`],
                    ['New Balance',   `₹${Number(txnResult.balance).toLocaleString('en-IN')}`],
                    ['UTR Number',    txnResult.utr],
                    ['Payment Mode',  txnResult.paymentMode],
                    ['Customer VPA',  txnResult.customerVpa],
                  ].map(([label, val]) => (
                    <div className="col-6" key={label}>
                      <div className="p-2 rounded" style={{ background: '#f8f9fa', fontSize: 12 }}>
                        <div className="text-muted">{label}</div>
                        <div className="fw-bold">{val || '—'}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="d-flex gap-2 justify-content-center mt-3">
                  <Link to="/wallet/history" className="btn btn-outline-primary">
                    <i className="bx bx-history me-1"></i>View History
                  </Link>
                  <Link to="/dashboard" className="btn btn-primary">
                    <i className="bx bx-home me-1"></i>Dashboard
                  </Link>
                </div>

                <div className="mt-3 opacity-50 small">
                  Powered by BHIM UPI
                </div>
              </div>
            </div>
          )}

          {/* ════ STEP 4: FAILED ════ */}
          {step === 'failed' && (
            <div className="card text-center">
              <div className="card-body py-5">
                <div style={{ fontSize: 70 }}>❌</div>
                <h4 className="fw-bold text-danger mt-3">Payment Failed</h4>
                <p className="text-muted">Your payment could not be processed.</p>
                <div className="d-flex gap-2 justify-content-center mt-3">
                  <button className="btn btn-primary" onClick={() => setStep('form')}>
                    Try Again
                  </button>
                  <Link to="/wallet" className="btn btn-outline-secondary">
                    Back to Wallet
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* ════ STEP 5: TIMEOUT ════ */}
          {step === 'timeout' && (
            <div className="card text-center">
              <div className="card-body py-5">
                <div style={{ fontSize: 70 }}>⏰</div>
                <h4 className="fw-bold text-warning mt-3">Payment Timeout</h4>
                <p className="text-muted">
                  The payment window expired. If you already paid, contact support with your UTR.
                </p>
                <div className="alert alert-warning py-2 small">
                  WhatsApp support: <strong>{process.env.VITE_SUPPORT_WA || '9997090779'}</strong>
                </div>
                <div className="d-flex gap-2 justify-content-center mt-3">
                  <button className="btn btn-primary" onClick={() => { setOrder(null); setStep('form'); }}>
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ImbPaymentPage;
