import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth, api } from '../../context/AuthContext';

const UpgradePage = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState('');

  const currentType = user?.type?.toLowerCase();

  // Determine which plans user can upgrade to
  const availablePlans = currentType === 'retailer'
    ? ['distributor', 'whitelabel']
    : currentType === 'distributor'
    ? ['whitelabel']
    : [];

  const defaultPlan = searchParams.get('plan') || availablePlans[0];
  const [selectedPlan, setSelectedPlan] = useState(defaultPlan);

  useEffect(() => {
    api.get('/api/settings')
      .then(({ data }) => { if (data.success) setSettings(data.settings); })
      .catch(() => {});
  }, []);

  const planInfo = {
    distributor: {
      name: 'Distributor',
      price: settings.dist_reg_fee || 299,
      color: '#198754',
      bg: '#d1e7dd',
      icon: 'bx-group',
      features: [
        'Unlimited Retailer Create FREE',
        'All CSC Related Services',
        'Instant Service & Instant ID Activate',
        'Biometric Aadhaar Download',
        'Refer & Earn',
        'Automatic Refund',
        'High Profit & Low Service Price',
        'Free 24/7 WhatsApp Support',
      ],
    },
    whitelabel: {
      name: 'White Label',
      price: 999,
      color: '#dc3545',
      bg: '#f8d7da',
      icon: 'bx-crown',
      features: [
        'Your Own Brand Name & Domain',
        'Your Logo & Company Name',
        'No Server Rental',
        'Set Your Own Service Charges',
        'Retailer Payment to Your Account',
        'Unlimited Distributor & Retailer',
        'Free Lifetime Updates',
        'Free 24/7 WhatsApp/Call Support',
      ],
    },
  };

  const plan = planInfo[selectedPlan];

  const handleUpgrade = async () => {
    setError(''); setSuccess(''); setLoading(true);
    try {
      const { data } = await api.post('/api/auth/upgrade', { newType: selectedPlan });
      if (data.success) {
        setSuccess(`Successfully upgraded to ${plan.name}! Redirecting...`);
        if (refreshUser) await refreshUser();
        setTimeout(() => navigate('/dashboard'), 2000);
      } else {
        setError(data.message || 'Upgrade failed');
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Server error');
    } finally {
      setLoading(false);
    }
  };

  if (!availablePlans.length) {
    return (
      <div className="page-content d-flex align-items-center justify-content-center" style={{ minHeight: 300 }}>
        <div className="text-center">
          <i className="bx bx-crown" style={{ fontSize: 48, color: '#f59e0b' }}></i>
          <h5 className="mt-3">You are already on the highest plan!</h5>
          <Link to="/dashboard" className="btn btn-primary mt-3">Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-breadcrumb">
        <span className="breadcrumb-title">Upgrade Plan</span>
      </div>

      <div className="row justify-content-center">
        <div className="col-lg-8">

          {/* Current plan badge */}
          <div className="card mb-4">
            <div className="card-body d-flex align-items-center gap-3">
              <i className="bx bx-user-circle" style={{ fontSize: 36, color: '#3B82F6' }}></i>
              <div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Current Plan</div>
                <div style={{ fontSize: 16, fontWeight: 700, textTransform: 'capitalize' }}>{currentType}</div>
              </div>
              <i className="bx bx-right-arrow-alt" style={{ fontSize: 28, color: '#94a3b8', margin: '0 8px' }}></i>
              <div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Upgrade To</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: plan?.color, textTransform: 'capitalize' }}>{plan?.name}</div>
              </div>
            </div>
          </div>

          {/* Plan selector if multiple options */}
          {availablePlans.length > 1 && (
            <div className="d-flex gap-3 mb-4">
              {availablePlans.map(p => (
                <button key={p} onClick={() => setSelectedPlan(p)}
                  style={{
                    flex: 1, padding: '12px', borderRadius: 10, cursor: 'pointer',
                    border: `2px solid ${selectedPlan === p ? planInfo[p].color : '#e5e7eb'}`,
                    background: selectedPlan === p ? planInfo[p].bg : '#fff',
                    fontWeight: 700, fontSize: 14, color: selectedPlan === p ? planInfo[p].color : '#64748b',
                    transition: 'all .2s',
                  }}>
                  <i className={`bx ${planInfo[p].icon} me-2`}></i>
                  {planInfo[p].name} — ₹{planInfo[p].price}
                </button>
              ))}
            </div>
          )}

          {/* Plan details card */}
          {plan && (
            <div className="card mb-4">
              <div className="card-body">
                <div style={{ background: plan.bg, borderRadius: 10, padding: '20px', marginBottom: 20, textAlign: 'center' }}>
                  <i className={`bx ${plan.icon}`} style={{ fontSize: 36, color: plan.color }}></i>
                  <h4 style={{ color: plan.color, fontWeight: 900, marginTop: 8 }}>{plan.name}</h4>
                  <div style={{ fontSize: 42, fontWeight: 900, color: plan.color, lineHeight: 1 }}>
                    ₹{plan.price}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>One-time upgrade fee</div>
                </div>

                <ul className="list-unstyled mb-0">
                  {plan.features.map(f => (
                    <li key={f} className="d-flex align-items-center gap-2 mb-2" style={{ fontSize: 13 }}>
                      <i className="bx bx-check-circle" style={{ color: plan.color, fontSize: 16 }}></i>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Wallet balance check */}
          <div className="card mb-4">
            <div className="card-body d-flex justify-content-between align-items-center">
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Your Wallet Balance</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  ₹{parseFloat(user?.balance || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Upgrade Cost</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: plan?.color }}>₹{plan?.price}</div>
              </div>
            </div>
            {parseFloat(user?.balance || 0) < (plan?.price || 0) && (
              <div style={{ background: '#fef2f2', borderTop: '1px solid #fee2e2', padding: '10px 16px', fontSize: 13, color: '#dc2626' }}>
                <i className="bx bx-error-circle me-1"></i>
                Insufficient balance.{' '}
                <Link to="/wallet" style={{ color: '#dc2626', fontWeight: 600 }}>Add Balance →</Link>
              </div>
            )}
          </div>

          {error   && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <div className="d-flex gap-3">
            <button onClick={() => navigate(-1)} className="btn btn-outline-secondary flex-grow-0" style={{ minWidth: 100 }}>
              Cancel
            </button>
            <button
              onClick={handleUpgrade}
              disabled={loading || parseFloat(user?.balance || 0) < (plan?.price || 0)}
              className="btn btn-success flex-grow-1 py-2"
              style={{ background: plan?.color, borderColor: plan?.color, fontSize: 15, fontWeight: 700 }}
            >
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2"></span>Processing...</>
                : <><i className="bx bx-up-arrow-circle me-2"></i>Upgrade to {plan?.name} — ₹{plan?.price}</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradePage;