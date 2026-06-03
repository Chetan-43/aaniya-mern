import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const LoginPage = () => {
  const [form, setForm]       = useState({ username: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const { login, loading }    = useAuth();
  const navigate              = useNavigate();
  const location              = useLocation();
  const from                  = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) {
      toast.error('Please enter phone/email and password');
      return;
    }
    try {
      const data = await login(form.username, form.password);
      if (data.success) {
        toast.success(`Welcome back, ${data.user.name}!`);
        const t = (data.user.type || '').toLowerCase();
        navigate(t === 'admin' ? '/admin/dashboard' : from, { replace: true });
      } else {
        toast.error(data.message || 'Login failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Logo */}
        <div className="text-center mb-4">
          <img
            src="../images/aayalogo.png"
            className="auth-logo"
            alt="logo"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <h4 className="fw-bold mb-1" style={{ color: '#14191e' }}>ANIYA ADHAR CENTER</h4>
          <p className="text-muted small">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Username */}
          <div className="mb-3">
            <label className="form-label">Phone or Email</label>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-person text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Enter phone or email"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                autoComplete="username"
                style={{ borderRadius: '0 8px 8px 0' }}
              />
            </div>
          </div>

          {/* Password */}
          <div className="mb-4">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label mb-0">Password</label>
              <Link to="/forgot-password" className="text-primary small">Forgot?</Link>
            </div>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-lock text-muted"></i>
              </span>
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-control border-start-0 border-end-0"
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
              />
              <span
                className="input-group-text bg-light border-start-0"
                style={{ cursor: 'pointer', borderRadius: '0 8px 8px 0' }}
                onClick={() => setShowPwd(!showPwd)}
              >
                <i className={`bi ${showPwd ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 fw-bold"
            disabled={loading}
            style={{ borderRadius: 10, fontSize: 15 }}
          >
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2"></span>Signing in...</>
              : <><i className="bi bi-box-arrow-in-right me-2"></i>Sign In</>
            }
          </button>
        </form>

        <div className="text-center mt-4 small">
          Don't have an account?{' '}
          <Link to="/registerprice" className="text-primary fw-bold">Register here</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
