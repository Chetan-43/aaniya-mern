import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../context/AuthContext';

const PLANS = [
  {
    key: 'retailer',
    name: 'Retailer',
    defaultPrice: 149,
    features: [
      'All CSC Related Services',
      'All Services Working',
      'Instant Service',
      'Instant ID Activate',
      'Biometric Aadhaar Download',
      'Refer & Earn',
      'Automatic Refund',
      'High Profit',
      'Low Service Price',
      'Free 24/7 WhatsApp Support',
      '24/7 Online Billing',
    ],
    color: '#0d6efd',
    bg: '#e7f1ff',
  },
  {
    key: 'distributor',
    name: 'Distributor',
    defaultPrice: 299,
    badge: 'Popular',
    features: [
      'Unlimited Retailer Create FREE',
      'All CSC Related Services',
      'All Services Working',
      'Instant Service',
      'Instant ID Activate',
      'Biometric Aadhaar Download',
      'Refer & Earn',
      'Automatic Refund',
      'High Profit',
      'Low Service Price',
      'Free 24/7 WhatsApp Support',
      '24/7 Online Billing',
    ],
    color: '#198754',
    bg: '#d1e7dd',
  },
  {
    key: 'whitelabel',
    name: 'White Label',
    defaultPrice: 999,
    features: [
      'Your Own Brand Name & Domain',
      'Your Logo & Company Name',
      'No Server Rental',
      'Low Investment',
      'Retailer Payment to Your Account',
      'Set Your Own Service Charges',
      'No Minimum Balance Required',
      'Free Lifetime Updates',
      'Unlimited Distributor & Retailer',
      'All CSC Related Services',
      'Biometric Aadhaar Download',
      'Refer & Earn',
      'Free 24/7 WhatsApp/Call Support',
    ],
    color: '#dc3545',
    bg: '#f8d7da',
  },
];

const RegisterPrice = () => {
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.get('/api/settings')
      .then(({ data }) => { if (data.success) setSettings(data.settings); })
      .catch(() => {});
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      {/* Header */}
      <header style={{ background: '#14191e', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ color: '#fff', fontWeight: 800, fontSize: 20 }}>
          ANIYA <span style={{ color: '#0d6efd' }}>ADHAR CENTER</span>
        </div>
        <Link to="/login" className="btn btn-outline-light btn-sm" style={{ borderRadius: 8 }}>
          <i className="bi bi-box-arrow-in-right me-1"></i>Login
        </Link>
      </header>

      {/* Hero */}
      <div className="text-center py-5" style={{ background: 'linear-gradient(135deg,#14191e,#1e2d3e)' }}>
        <h2 className="fw-bold text-white mb-2">Choose Your Plan</h2>
        {/* <p className="mb-3" style={{ color: '#8fa3bf' }}>
          Demo ID: <strong className="text-white">9876543210</strong>&nbsp;&nbsp;|&nbsp;&nbsp;
          Demo Password: <strong className="text-white">1234</strong>
        </p> */}
        <div className="d-inline-block px-4 py-2 rounded" style={{ background: 'rgba(255,255,255,.08)', color: '#8fa3bf', fontSize: 13 }}>
          <i className="bi bi-shield-check text-success me-1"></i>
          Registration fee is only for ID activation — NOT added to wallet
        </div>
      </div>

      {/* Plans */}
      <div className="container py-5">
        <div className="row g-4 justify-content-center">
          {PLANS.map((plan) => {
            const price = plan.key === 'retailer'    ? (settings.ret_reg_fee  || plan.defaultPrice)
                        : plan.key === 'distributor' ? (settings.dist_reg_fee || plan.defaultPrice)
                        : plan.defaultPrice;
            return (
              <div key={plan.key} className="col-md-4">
                <div className="price-box position-relative h-100">
                  {plan.badge && (
                    <span className="badge position-absolute top-0 end-0 m-3"
                      style={{ background: plan.color, color: '#fff', fontSize: 11, borderRadius: 8 }}>
                      {plan.badge}
                    </span>
                  )}

                  <div className="mb-3" style={{ background: plan.bg, borderRadius: 10, padding: '18px 12px' }}>
                    <h4 className="fw-bold mb-1" style={{ color: plan.color }}>{plan.name}</h4>
                    <div style={{ color: plan.color }}>
                      <span style={{ fontSize: 42, fontWeight: 900 }}>₹{price}</span>
                      <span className="text-muted small ms-1">/ID</span>
                    </div>
                  </div>

                  <ul className="list-unstyled mb-4 text-start">
                    {plan.features.map((f) => (
                      <li key={f} className="d-flex align-items-start gap-2 mb-2" style={{ fontSize: 13 }}>
                        <i className="bi bi-check-circle-fill mt-1" style={{ color: plan.color, flexShrink: 0 }}></i>
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/register"
                    state={{ planType: plan.key, price }}
                    className="btn w-100 fw-bold py-2"
                    style={{ background: plan.color, color: '#fff', border: 'none', borderRadius: 10 }}
                  >
                    Get Started — ₹{price}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Disclaimer */}
        <div className="alert mt-5 p-4" style={{ background: '#fff8e1', border: '1px solid #ffe082', borderRadius: 12 }}>
          <h6 className="fw-bold text-warning-emphasis">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>Disclaimer (अस्वीकरण)
          </h6>
          <p className="mb-0 text-muted" style={{ fontSize: 13 }}>
            हम अपने वेबसाइट ANIYA ADHAR CENTER पर केवल कार्ड प्रिंटिंग की सर्विस प्रदान करते है न की कोई दस्तावेज
            या कोई सर्टिफिकेट बनाने या सुधारने की। इस वेबसाइट का गवर्मेंट से कोई सम्बन्ध नहीं है और यह गवर्मेंट
            का ऑफिसियल वेबसाइट भी नहीं है।
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPrice;
