import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const ReferralPage = () => {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied,  setCopied]  = useState(false);

  useEffect(() => {
    api.get('/api/referral/my-referrals')
      .then(({ data: d }) => { if (d.success) setData(d); })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const copyLink = () => {
    if (!data?.refLink) return;
    navigator.clipboard.writeText(data.refLink).then(() => {
      setCopied(true);
      toast.success('Link copied!');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) return (
    <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
  );

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Refer & Earn</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Referral</li>
        </ol></nav>
      </div>

      {/* Referral link card */}
      <div className="row g-3 mb-4">
        <div className="col-md-8">
          <div className="card h-100" style={{ background: 'linear-gradient(135deg,#6610f2,#0d6efd)', border: 'none' }}>
            <div className="card-body text-white py-4">
              <h6 className="mb-2 opacity-75">Your Referral Link</h6>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <code className="text-white flex-grow-1" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {data?.refLink || '—'}
                </code>
                <button
                  className="btn btn-light btn-sm"
                  onClick={copyLink}
                  style={{ borderRadius: 8, fontSize: 12 }}
                >
                  <i className={`bx ${copied ? 'bx-check' : 'bx-copy'} me-1`}></i>
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100 text-center">
            <div className="card-body py-4">
              <div style={{ fontSize: 13, color: '#6c757d' }}>Total Earned</div>
              <div style={{ fontSize: 36, fontWeight: 900, color: '#198754' }}>
                ₹{Number(data?.totalEarned || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-muted small">{(data?.referrals || []).length} referrals</div>
            </div>
          </div>
        </div>
      </div>

      {/* Referral table */}
      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="p-3 border-bottom fw-bold">
            <i className="bx bx-group me-2"></i>My Referrals ({(data?.referrals || []).length})
          </div>
          {(data?.referrals || []).length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bx bx-user-plus fs-2 d-block mb-2"></i>
              No referrals yet. Share your link to start earning!
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>SL</th><th>Phone</th><th>Name</th>
                    <th>Ref. Balance</th><th>TXN No</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.referrals || []).map((r, i) => (
                    <tr key={r.id}>
                      <td className="text-muted small">{i + 1}</td>
                      <td className="fw-bold">{r.phone}</td>
                      <td>{r.referred_name || '—'}</td>
                      <td className="fw-bold text-success">₹{r.referral_balance || 0}</td>
                      <td className="text-muted small">{r.txn_no}</td>
                      <td>
                        <span className={`badge ${r.status === '1' ? 'badge-active' : 'badge-inactive'}`}>
                          {r.status === '1' ? 'Active' : 'Pending'}
                        </span>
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

export default ReferralPage;
