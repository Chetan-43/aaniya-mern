import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const ResetPasswordPage = () => {
  const [searchParams]            = useSearchParams();
  const navigate                  = useNavigate();

  const token  = searchParams.get('token')  || '';
  const userId = searchParams.get('id')     || '';

  const [form, setForm]       = useState({ newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const [tokenOk, setTokenOk] = useState(true);

  /* Validate that URL params exist */
  useEffect(() => {
    if (!token || !userId) {
      setTokenOk(false);
    }
  }, [token, userId]);

  const strength = (pwd) => {
    if (!pwd) return 0;
    let s = 0;
    if (pwd.length >= 6) s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[^A-Za-z0-9]/.test(pwd)) s++;
    return s;
  };
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColor = ['', '#dc3545', '#fd7e14', '#0d6efd', '#198754'];
  const s = strength(form.newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.newPassword) { toast.error('Enter a new password'); return; }
    if (form.newPassword.length < 4) { toast.error('Password must be at least 4 characters'); return; }
    if (form.newPassword !== form.confirmPassword) { toast.error('Passwords do not match'); return; }

    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/reset-password', {
        token,
        userId,
        newPassword:     form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      if (data.success) {
        setDone(true);
        toast.success(data.message);
        setTimeout(() => navigate('/login'), 3000);
      } else {
        toast.error(data.message);
        if (data.message.toLowerCase().includes('invalid') || data.message.toLowerCase().includes('expired')) {
          setTokenOk(false);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  /* ── Invalid / expired token screen ── */
  if (!tokenOk) {
    return (
      <div className="auth-page">
        <div className="auth-card text-center">
          <div style={{ fontSize: 56, marginBottom: 12 }}>⏰</div>
          <h5 className="fw-bold text-danger mb-2">Link Invalid or Expired</h5>
          <p className="text-muted small mb-4">
            This password reset link is no longer valid.<br />
            Reset links expire after <strong>1 hour</strong>.
          </p>
          <Link to="/forgot-password" className="btn btn-warning w-100 fw-bold py-2" style={{ borderRadius: 10 }}>
            <i className="bi bi-envelope me-2" />Request New Reset Link
          </Link>
          <div className="mt-3">
            <Link to="/login" className="text-primary small">
              <i className="bi bi-arrow-left me-1" />Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── Success screen ── */
  if (done) {
    return (
      <div className="auth-page">
        <div className="auth-card text-center">
          <div style={{ fontSize: 64, marginBottom: 12 }}>✅</div>
          <h5 className="fw-bold text-success mb-2">Password Reset!</h5>
          <p className="text-muted small mb-1">Your password has been updated successfully.</p>
          <p className="text-muted small mb-4">Redirecting to login in 3 seconds…</p>
          <Link to="/login" className="btn btn-primary w-100 fw-bold py-2" style={{ borderRadius: 10 }}>
            <i className="bi bi-box-arrow-in-right me-2" />Go to Login
          </Link>
        </div>
      </div>
    );
  }

  /* ── Main form ── */
  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Header */}
        <div className="text-center mb-4">
          <div style={{
            width: 60, height: 60, borderRadius: 14,
            background: 'linear-gradient(135deg,#0d6efd22,#0d6efd44)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 14px', fontSize: 26,
          }}>🔐</div>
          <h5 className="fw-bold mb-1">Set New Password</h5>
          <p className="text-muted small">
            Choose a strong password for your account.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* New password */}
          <div className="mb-3">
            <label className="form-label fw-semibold">New Password</label>
            <div className="input-group">
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-control border-end-0"
                placeholder="Enter new password"
                value={form.newPassword}
                onChange={(e) => setForm(f => ({ ...f, newPassword: e.target.value }))}
                required
                minLength={4}
              />
              <span
                className="input-group-text bg-white"
                style={{ cursor: 'pointer' }}
                onClick={() => setShowPwd(s => !s)}
              >
                <i className={`bi ${showPwd ? 'bi-eye-slash' : 'bi-eye'} text-muted`} />
              </span>
            </div>

            {/* Strength bar */}
            {form.newPassword && (
              <div className="mt-2">
                <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{
                      flex: 1, height: 4, borderRadius: 4,
                      background: i <= s ? strengthColor[s] : '#e9ecef',
                      transition: 'background 0.3s',
                    }} />
                  ))}
                </div>
                <small style={{ color: strengthColor[s] }}>
                  {strengthLabel[s]} password
                </small>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div className="mb-4">
            <label className="form-label fw-semibold">Confirm Password</label>
            <input
              type="password"
              className={`form-control ${form.confirmPassword && form.newPassword !== form.confirmPassword ? 'is-invalid' : ''}`}
              placeholder="Re-enter new password"
              value={form.confirmPassword}
              onChange={(e) => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
              required
            />
            {form.confirmPassword && form.newPassword !== form.confirmPassword && (
              <div className="invalid-feedback">Passwords do not match</div>
            )}
            {form.confirmPassword && form.newPassword === form.confirmPassword && form.confirmPassword.length >= 4 && (
              <div className="valid-feedback d-block text-success" style={{ fontSize: 12 }}>
                <i className="bi bi-check-circle me-1" />Passwords match
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 fw-bold"
            disabled={loading || form.newPassword !== form.confirmPassword || form.newPassword.length < 4}
            style={{ borderRadius: 10 }}
          >
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" />Updating...</>
              : <><i className="bi bi-lock-fill me-2" />Reset Password</>
            }
          </button>
        </form>

        <div className="text-center mt-3 small">
          <Link to="/login" className="text-muted">
            <i className="bi bi-arrow-left me-1" />Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
