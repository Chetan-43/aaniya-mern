import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const ForgotPasswordPage = () => {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { toast.error('Please enter your email address'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { toast.error('Enter a valid email address'); return; }

    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email });
      if (data.success) { setSent(true); toast.success(data.message); }
      else { toast.error(data.message); }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="text-center mb-4">
          <div style={{
            width: 60, height: 60, borderRadius: 14,
            background: '#fff3cd',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 14px', fontSize: 26,
          }}>📧</div>
          <h5 className="fw-bold">Forgot Password</h5>
          <p className="text-muted small">
            Enter your registered email address and we'll send you a secure password reset link.
          </p>
        </div>

        {sent ? (
          <div className="text-center">
            <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
            <h6 className="fw-bold text-success">Email Sent!</h6>
            <p className="text-muted small">
              We've sent a password reset link to <strong>{email}</strong>.<br />
              Please check your inbox (and spam folder).
            </p>
            <p className="text-muted" style={{ fontSize: 12 }}>
              The link will expire in <strong>1 hour</strong>.
            </p>
            <button
              className="btn btn-outline-primary btn-sm mt-2"
              onClick={() => { setSent(false); setEmail(''); }}
            >
              Try a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Email Address</label>
              <input
                type="email"
                className="form-control"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <div className="form-text">We'll send a secure link to this email.</div>
            </div>
            <button
              type="submit"
              className="btn btn-warning w-100 py-2 fw-bold"
              disabled={loading}
              style={{ borderRadius: 10 }}
            >
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2" />Sending Reset Link...</>
                : <><i className="bi bi-envelope-fill me-2" />Send Reset Link</>
              }
            </button>
          </form>
        )}

        <div className="text-center mt-3 small">
          <Link to="/login" className="text-primary">
            <i className="bi bi-arrow-left me-1" />Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
