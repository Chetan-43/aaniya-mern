import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

const ProfilePage = () => {
  const { user } = useAuth();
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [saving,  setSaving]  = useState(false);

  const handlePwd = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirm) { toast.error('Passwords do not match'); return; }
    if (pwdForm.newPassword.length < 4) { toast.error('Min 4 characters'); return; }
    setSaving(true);
    try {
      const { data } = await api.put('/api/auth/change-password', {
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword,
      });
      if (data.success) {
        toast.success('Password updated successfully');
        setPwdForm({ oldPassword: '', newPassword: '', confirm: '' });
      } else { toast.error(data.message); }
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  const infoRows = [
    ['Full Name',  user?.name],
    ['Phone',      user?.phone],
    ['Email',      user?.email || '—'],
    ['Account Type', (user?.type || '').toUpperCase()],
    ['Wallet Balance', `₹${Number(user?.balance || 0).toLocaleString('en-IN')}`],
    ['Account Status', user?.status === '1' ? 'Active ✅' : 'Inactive ❌'],
  ];

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">User Profile</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Profile</li>
        </ol></nav>
      </div>

      <div className="row g-4">
        {/* Left — avatar + info */}
        <div className="col-lg-4">
          <div className="card text-center">
            <div className="card-body py-4">
              <img
                src="https://aaniyapanfind.shop/template/ahkweb/assets/images/avatars/avatar-6.png"
                alt="avatar"
                className="rounded-circle border border-4 border-primary p-1"
                width={110}
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${user?.name}&background=0d6efd&color=fff&size=110`;
                }}
              />
              <h5 className="mt-3 mb-1 fw-bold">{user?.name}</h5>
              <p className="text-muted small mb-3">{user?.type?.toUpperCase()} Account</p>
              <div className="d-flex justify-content-center gap-2">
                <Link to="/wallet" className="btn btn-primary btn-sm">
                  <i className="bx bx-wallet me-1"></i>Wallet
                </Link>
                <Link to="/referral" className="btn btn-outline-primary btn-sm">
                  <i className="bx bx-gift me-1"></i>Refer
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right — details + change password */}
        <div className="col-lg-8">
          {/* Account info */}
          <div className="card mb-4">
            <div className="card-header fw-bold">Account Information</div>
            <div className="card-body">
              <div className="row g-3">
                {infoRows.map(([label, value]) => (
                  <div className="col-md-6" key={label}>
                    <div className="p-3 rounded" style={{ background: '#f8f9fa' }}>
                      <div className="text-muted small mb-1">{label}</div>
                      <div className="fw-bold">{value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Change password */}
          <div className="card border-top border-4 border-warning">
            <div className="card-header fw-bold">
              <i className="bx bx-lock me-2"></i>Change Password
            </div>
            <div className="card-body">
              <form onSubmit={handlePwd}>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Old Password</label>
                    <input type="password" className="form-control" value={pwdForm.oldPassword}
                      onChange={(e) => setPwdForm(f => ({ ...f, oldPassword: e.target.value }))} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">New Password</label>
                    <input type="password" className="form-control" value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm(f => ({ ...f, newPassword: e.target.value }))} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Confirm Password</label>
                    <input type="password" className="form-control" value={pwdForm.confirm}
                      onChange={(e) => setPwdForm(f => ({ ...f, confirm: e.target.value }))} required />
                  </div>
                  <div className="col-12">
                    <button type="submit" className="btn btn-warning fw-bold px-4" disabled={saving}>
                      {saving ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                      Update Password
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
