import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/* ════════════════════════════════════════════════
   WALLET TOP-UP PAGE  (mirrors wallet.php)
   Now includes:
   1. Current balance card
   2. UPI QR Code section (scan & pay)
   3. Manual UTR submission form
   4. Payment gateway option (MyShopGateway)
════════════════════════════════════════════════ */
export const WalletPage = () => {
  const { user, refreshUser } = useAuth();

  // QR state
  const [upiInfo,   setUpiInfo]   = useState(null);
  const [qrData,    setQrData]    = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  // Amount input
  const [amount,    setAmount]    = useState('');

  // Manual UTR form
  const [utr,       setUtr]       = useState('');
  const [note,      setNote]      = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  // Gateway
  const [gwLoading, setGwLoading] = useState(false);

  // Active tab: 'qr' | 'gateway'
  const [tab, setTab] = useState('qr');

  /* Load static UPI info on mount */
  useEffect(() => {
    api.get('/api/wallet/upi-info')
      .then(({ data }) => { if (data.success) setUpiInfo(data); })
      .catch(() => {});
  }, []);

  /* Generate QR with amount */
  const generateQR = useCallback(async () => {
    const minAmt = upiInfo?.minAmount || 10;
    if (!amount || Number(amount) < minAmt) {
      toast.error(`Minimum amount is ₹${minAmt}`);
      return;
    }
    setQrLoading(true);
    try {
      const orderId = `${user.phone}${Date.now()}`;
      const { data } = await api.get('/api/wallet/upi-qr', {
        params: { amount, order_id: orderId },
      });
      if (data.success) {
        setQrData(data);
        toast.success('QR generated — scan to pay!');
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error('Failed to generate QR');
    } finally {
      setQrLoading(false);
    }
  }, [amount, upiInfo, user]);

  /* Submit manual UTR after paying */
  const submitUTR = async (e) => {
    e.preventDefault();
    const minAmt = upiInfo?.minAmount || 10;
    if (!amount || Number(amount) < minAmt) { toast.error(`Minimum ₹${minAmt}`); return; }
    if (!utr.trim() || utr.trim().length < 6) { toast.error('Enter valid UTR / transaction ID'); return; }

    setManualLoading(true);
    try {
      const { data } = await api.post('/api/wallet/manual-topup', {
        amount:          Number(amount),
        utr:             utr.trim(),
        screenshot_note: note,
      });
      if (data.success) {
        toast.success(data.message);
        setAmount('');
        setUtr('');
        setNote('');
        setQrData(null);
        refreshUser();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setManualLoading(false);
    }
  };

  /* MyShopGateway payment */
  const initiateGateway = async (e) => {
    e.preventDefault();
    const minAmt = upiInfo?.minAmount || 10;
    if (!amount || Number(amount) < minAmt) { toast.error(`Minimum ₹${minAmt}`); return; }
    setGwLoading(true);
    try {
      const { data } = await api.post('/api/wallet/topup', { amount });
      if (data.success && data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        toast.error(data.message || 'Payment gateway unavailable');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment initiation failed');
    } finally {
      setGwLoading(false);
    }
  };

  const balance = Number(user?.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 });

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Wallet</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Add Balance</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-9">

          {/* ── Balance card ── */}
          <div className="card mb-4" style={{
            background: 'linear-gradient(135deg,#0d6efd,#6610f2)',
            border: 'none',
          }}>
            <div className="card-body text-white text-center py-4">
              <div style={{ fontSize: 13, opacity: .8 }}>Current Balance</div>
              <div style={{ fontSize: 48, fontWeight: 900, lineHeight: 1.1 }}>₹{balance}</div>
              <div className="mt-2 opacity-75" style={{ fontSize: 13 }}>
                <i className="bx bx-user me-1"></i>{user?.name} &nbsp;|&nbsp;
                <i className="bx bx-phone me-1"></i>{user?.phone}
              </div>
              <Link to="/wallet/history" className="btn btn-outline-light btn-sm mt-3">
                <i className="bx bx-history me-1"></i>View History
              </Link>
            </div>
          </div>

          {/* ── Warning ── */}
          <div className="alert alert-warning py-2 mb-3" style={{ fontSize: 12, borderRadius: 8 }}>
            <i className="bx bx-info-circle me-1"></i>
            <strong>Note:</strong> If payment is deducted but wallet not credited, contact WhatsApp{' '}
            <strong>{upiInfo?.support || '9997090779'}</strong> within 24 hours.
          </div>

          {/* ── Amount input (shared) ── */}
          <div className="card mb-3">
            <div className="card-body pb-2">
              <label className="form-label fw-bold">Enter Recharge Amount (₹)</label>
              <div className="input-group input-group-lg">
                <span className="input-group-text fw-bold fs-5">₹</span>
                <input
                  type="number"
                  className="form-control fs-5 fw-bold"
                  placeholder={`Min ₹${upiInfo?.minAmount || 10}`}
                  min={upiInfo?.minAmount || 10}
                  value={amount}
                  onChange={(e) => { setAmount(e.target.value); setQrData(null); }}
                  style={{ maxWidth: 240 }}
                />
              </div>
            </div>
          </div>

          {/* ── Tabs ── */}
          <ul className="nav nav-tabs mb-0" style={{ borderBottom: 'none' }}>
            <li className="nav-item">
              <button
                className={`nav-link fw-bold ${tab === 'qr' ? 'active' : ''}`}
                onClick={() => setTab('qr')}
              >
                <i className="bx bx-qr-scan me-2"></i>UPI QR Code
              </button>
            </li>
            <li className="nav-item">
              <button
                className={`nav-link fw-bold ${tab === 'gateway' ? 'active' : ''}`}
                onClick={() => setTab('gateway')}
              >
                <i className="bx bx-credit-card me-2"></i>Payment Gateway
              </button>
            </li>
          </ul>

          {/* ══════════════════════════════
              TAB 1: UPI QR CODE
          ══════════════════════════════ */}
          {tab === 'qr' && (
            <div className="card border-top-0" style={{ borderRadius: '0 8px 8px 8px' }}>
              <div className="card-body p-4">
                <div className="row g-4 align-items-start">

                  {/* Left: QR display */}
                  <div className="col-md-5 text-center">
                    <h6 className="fw-bold text-info mb-3">
                      <i className="bx bx-qr me-2"></i>
                      {qrData ? `QR for ₹${amount}` : 'UPI QR Code'}
                    </h6>

                    {/* Show amount-specific QR or static QR */}
                    {qrData ? (
                      <img
                        src={qrData.qrImage}
                        alt="UPI QR"
                        style={{ width: 220, height: 220, border: '3px solid #0d6efd', borderRadius: 12 }}
                      />
                    ) : upiInfo?.qrImage ? (
                      <img
                        src={upiInfo.qrImage}
                        alt="UPI QR"
                        style={{ width: 220, height: 220, border: '2px solid #dee2e6', borderRadius: 12, opacity: .85 }}
                      />
                    ) : (
                      <div style={{
                        width: 220, height: 220, margin: '0 auto',
                        border: '2px dashed #dee2e6', borderRadius: 12,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#adb5bd', fontSize: 13,
                      }}>
                        Enter amount → Generate QR
                      </div>
                    )}

                    {/* UPI ID label */}
                    <div className="mt-2 p-2 rounded" style={{ background: '#f8f9fa', fontSize: 12 }}>
                      <div className="text-muted">UPI ID</div>
                      <div className="fw-bold text-primary">{upiInfo?.upiId || '—'}</div>
                      <div className="text-muted">{upiInfo?.payeeName}</div>
                    </div>

                    {/* Generate / Deep-link button */}
                    <div className="d-flex gap-2 justify-content-center mt-2 flex-wrap">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={generateQR}
                        disabled={qrLoading || !amount}
                      >
                        {qrLoading
                          ? <span className="spinner-border spinner-border-sm me-1"></span>
                          : <i className="bx bx-refresh me-1"></i>
                        }
                        {qrData ? 'Regenerate' : 'Generate QR'}
                      </button>
                      {qrData?.upiLink && (
                        <a
                          href={qrData.upiLink}
                          className="btn btn-outline-success btn-sm"
                          title="Open in UPI app (mobile)"
                        >
                          <i className="bx bx-link-external me-1"></i>Open App
                        </a>
                      )}
                    </div>
                    <div className="text-muted mt-1" style={{ fontSize: 11 }}>
                      Works with PhonePe, GPay, Paytm, BHIM & all UPI apps
                    </div>
                  </div>

                  {/* Right: Instructions + UTR form */}
                  <div className="col-md-7">
                    <h6 className="fw-bold mb-3">How to Pay</h6>
                    <ol style={{ fontSize: 13, lineHeight: 1.8 }}>
                      <li>Enter amount above and click <strong>Generate QR</strong></li>
                      <li>Open any UPI app (PhonePe, GPay, Paytm, BHIM)</li>
                      <li>Scan the QR code OR tap <strong>Open App</strong> (on mobile)</li>
                      <li>Complete payment in your UPI app</li>
                      <li>Note your <strong>UTR / Transaction ID</strong> from the UPI app</li>
                      <li>Enter UTR below and click <strong>Submit</strong></li>
                    </ol>

                    <div className="alert alert-info py-2 mb-3" style={{ fontSize: 12, borderRadius: 8 }}>
                      <i className="bx bx-info-circle me-1"></i>
                      Admin will verify your payment and credit your wallet within a few minutes.
                    </div>

                    <form onSubmit={submitUTR}>
                      <div className="mb-3">
                        <label className="form-label fw-bold">UTR / Transaction ID *</label>
                        <input
                          className="form-control"
                          placeholder="Enter UTR from your UPI app (e.g. 426748123456)"
                          value={utr}
                          onChange={(e) => setUtr(e.target.value)}
                          required
                        />
                        <small className="text-muted">
                          Find UTR in your UPI app under payment history / transaction details
                        </small>
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Note (optional)</label>
                        <input
                          className="form-control"
                          placeholder="Any note for admin"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn btn-success px-4 fw-bold"
                        disabled={manualLoading || !utr || !amount}
                      >
                        {manualLoading
                          ? <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</>
                          : <><i className="bx bx-check me-2"></i>Submit Payment</>
                        }
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════
              TAB 2: PAYMENT GATEWAY
          ══════════════════════════════ */}
          {tab === 'gateway' && (
            <div className="card border-top-0" style={{ borderRadius: '0 8px 8px 8px' }}>
              <div className="card-body p-4">
                <h6 className="fw-bold text-primary mb-3">
                  <i className="bx bx-credit-card me-2"></i>Instant Payment via Gateway
                </h6>
                <p className="text-muted" style={{ fontSize: 13 }}>
                  Click Pay Now to be redirected to the secure payment gateway.
                  Your wallet will be credited automatically after payment.
                </p>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Email</label>
                    <input className="form-control" value={user?.email || ''} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={user?.phone || ''} readOnly />
                  </div>
                  <div className="col-12">
                    <button
                      className="btn btn-primary px-5 fw-bold"
                      onClick={initiateGateway}
                      disabled={gwLoading || !amount}
                    >
                      {gwLoading
                        ? <><span className="spinner-border spinner-border-sm me-2"></span>Redirecting...</>
                        : <><i className="bx bx-rupee me-2"></i>Pay ₹{amount || '0'} Now</>
                      }
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

/* ════════════════════════════
   WALLET HISTORY PAGE
════════════════════════════ */
export const WalletHistoryPage = () => {
  const { isAdmin } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total,   setTotal]   = useState(0);
  const [page,    setPage]    = useState(1);
  const LIMIT = 30;

  useEffect(() => {
    setLoading(true);
    api.get('/api/wallet/history', { params: { page, limit: LIMIT } })
      .then(({ data }) => { if (data.success) { setHistory(data.history || []); setTotal(data.total || 0); } })
      .catch(() => toast.error('Failed to load history'))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Wallet History</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item"><Link to="/wallet">Wallet</Link></li>
          <li className="breadcrumb-item active">History</li>
        </ol></nav>
      </div>

      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold"><i className="bx bx-history me-2"></i>All Wallet History ({total})</h6>
          </div>
          {loading ? (
            <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="text-center">SL.</th>
                    {isAdmin && <th className="text-center">User</th>}
                    <th className="text-center">Amount</th>
                    <th className="text-center">Balance</th>
                    <th className="text-center">Purpose</th>
                    <th className="text-center">Type</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 && (
                    <tr><td colSpan={7} className="text-center py-5 text-muted">No transactions found</td></tr>
                  )}
                  {history.map((h, i) => (
                    <tr key={h.id}>
                      <td className="text-center text-muted small">{(page - 1) * LIMIT + i + 1}</td>
                      {isAdmin && <td className="text-center">{h.user_name || h.userid}</td>}
                      <td className="text-center fw-bold">₹{Number(h.amount).toLocaleString('en-IN')}</td>
                      <td className="text-center">₹{Number(h.balance || 0).toLocaleString('en-IN')}</td>
                      <td className="text-center text-muted small">{h.purpose || '—'}</td>
                      <td className="text-center">
                        <span className={`badge ${h.type === 'credit' ? 'badge-active' : 'badge-inactive'}`}>
                          {(h.type || '').toUpperCase()}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className={`badge ${h.status === '1' ? 'badge-active' : 'badge-inactive'}`}>
                          {h.status === '1' ? 'Success' : 'Pending'}
                        </span>
                      </td>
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
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="bx bx-chevron-left"></i>
                </button>
                <button className="btn btn-sm btn-light" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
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

/* ════════════════════════════
   ADMIN PENDING MANUAL TOPUP
════════════════════════════ */
export const PendingManualTopupPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [approving,setApproving]= useState(null);

  const load = () => {
    setLoading(true);
    api.get('/api/wallet/pending-manual')
      .then(({ data }) => { if (data.success) setRequests(data.requests || []); })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const approve = async (id) => {
    if (!window.confirm('Credit this payment to user wallet?')) return;
    setApproving(id);
    try {
      const { data } = await api.post(`/api/wallet/approve-manual/${id}`);
      if (data.success) { toast.success(data.message); load(); }
      else toast.error(data.message);
    } catch (err) { toast.error('Approval failed'); }
    finally { setApproving(null); }
  };

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Pending UPI Payments</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Pending Payments</li>
        </ol></nav>
      </div>

      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold">
              <i className="bx bx-time me-2 text-warning"></i>
              Pending UPI Manual Payments ({requests.length})
            </h6>
            <button className="btn btn-sm btn-outline-secondary" onClick={load}>
              <i className="bx bx-refresh me-1"></i>Refresh
            </button>
          </div>

          {loading ? (
            <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
          ) : requests.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bx bx-check-circle fs-2 d-block mb-2 text-success"></i>
              No pending payments
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>SL</th><th>User</th><th>Phone</th>
                    <th>Amount</th><th>UTR</th><th>Note</th><th>Date</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r, i) => (
                    <tr key={r.id}>
                      <td className="text-muted small">{i + 1}</td>
                      <td className="fw-bold">{r.user_name || '—'}</td>
                      <td>{r.phone}</td>
                      <td className="fw-bold text-success">₹{Number(r.amount).toLocaleString('en-IN')}</td>
                      <td>
                        <code style={{ fontSize: 12 }}>{r.BANKTXNID}</code>
                      </td>
                      <td className="text-muted small">{r.RESPMSG || '—'}</td>
                      <td className="text-muted small">
                        {r.date ? new Date(r.date).toLocaleString('en-IN') : '—'}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-success fw-bold"
                          onClick={() => approve(r.id)}
                          disabled={approving === r.id}
                        >
                          {approving === r.id
                            ? <span className="spinner-border spinner-border-sm"></span>
                            : <><i className="bx bx-check me-1"></i>Approve</>
                          }
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
