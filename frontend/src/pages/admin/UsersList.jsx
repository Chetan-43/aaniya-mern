import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

/* ────────────────────────────────────────────────────────────────
   ImpersonationBanner
   Shown at top of every page when admin is currently logged in
   as a user (detected by adminToken in localStorage).
──────────────────────────────────────────────────────────────── */
export const ImpersonationBanner = () => {
  const [adminToken, setAdminToken] = React.useState(localStorage.getItem('adminToken'));
  const adminUser = (() => {
    try { return JSON.parse(localStorage.getItem('adminUser')); } catch { return null; }
  })();

  if (!adminToken) return null;

  const backToAdmin = () => {
    // Fully restore the admin session — token + user data
    const savedAdminToken = localStorage.getItem('adminToken');
    const savedAdminUser  = (() => {
      try { return JSON.parse(localStorage.getItem('adminUser')); } catch { return null; }
    })();

    if (savedAdminToken) localStorage.setItem('token', savedAdminToken);
    if (savedAdminUser)  localStorage.setItem('user', JSON.stringify(savedAdminUser));

    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');

    toast.success('Returned to Admin Panel');
    // Full reload ensures App re-reads auth state — admin header/sidebar shows correctly
    window.location.href = '/admin/users';
  };

  const impersonatedUser = (() => {
    try {
      const u = JSON.parse(localStorage.getItem('user'));
      return u?.name || 'User';
    } catch { return 'User'; }
  })();


return (
  <div className="impersonation-banner">
    <div className="impersonation-content">
      <button onClick={backToAdmin} className="back-admin-btn">
        <i className="bx bx-arrow-back"></i>
        Back to Admin Panel
      </button>
    </div>
  </div>
);
};

/* ────────────────────────────────────────────────────────────────
   UsersList — Main Component
──────────────────────────────────────────────────────────────── */
const UsersList = () => {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [total,   setTotal]   = useState(0);
  const [page,    setPage]    = useState(1);
  const [filters, setFilters] = useState({ search: '', type: '', status: '' });
  const LIMIT = 20;

  const [selId,  setSelId]  = useState(null);
  const [newPwd, setNewPwd] = useState('');
  const [isEdit, setIsEdit] = useState(false);
  const emptyForm = { name: '', phone: '', email: '', type: 'retailer', balance: 0, password: '', status: '1' };
  const [form, setForm]     = useState(emptyForm);

  const [loginLoading, setLoginLoading] = useState(null); // userId being processed

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/users', {
        params: { ...filters, page, limit: LIMIT },
      });
      if (data.success) { setUsers(data.users); setTotal(data.total); }
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const closeModal = (id) => {
    const el = document.getElementById(id);
    if (el) window.bootstrap?.Modal?.getInstance(el)?.hide();
  };

  /* ── Create / Update user ── */
  const saveUser = async () => {
    if (!form.name || !form.phone || !form.type) {
      toast.error('Name, phone and type required'); return;
    }
    setSaving(true);
    try {
      const endpoint = isEdit
        ? api.put(`/api/admin/users/${selId}`, form)
        : api.post('/api/admin/users', form);
      const { data } = await endpoint;
      if (data.success) {
        toast.success(data.message);
        fetchUsers();
        closeModal('userModal');
        setForm(emptyForm);
      } else { toast.error(data.message); }
    } catch (err) { toast.error(err.response?.data?.message || 'Operation failed'); }
    finally { setSaving(false); }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user permanently?')) return;
    try {
      const { data } = await api.delete(`/api/admin/users/${id}`);
      if (data.success) { toast.success('User deleted'); fetchUsers(); }
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const toggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/api/admin/users/${id}/status`);
      if (data.success) { toast.success(data.message); fetchUsers(); }
    } catch { toast.error('Failed'); }
  };

  /* ── Login as user (impersonation) ── */
  const loginAsUser = async (id) => {
    if (!window.confirm('Log in as this user? You can return to admin panel anytime.')) return;
    setLoginLoading(id);
    try {
      const { data } = await api.post(`/api/admin/users/${id}/login-as`);
      if (data.success) {
        // Save current admin credentials so we can restore them
        const currentToken = localStorage.getItem('token');
        const currentUser  = localStorage.getItem('user');
        localStorage.setItem('adminToken', currentToken);
        localStorage.setItem('adminUser',  currentUser);

        // Switch to user session
        localStorage.setItem('token', data.token);
        localStorage.setItem('user',  JSON.stringify(data.user));

        toast.success(`Now viewing as: ${data.user.name}`);
        // Navigate to dashboard — ImpersonationBanner will appear
        window.location.href = '/dashboard';
      }
    } catch { toast.error('Failed to switch user'); }
    finally { setLoginLoading(null); }
  };

  /* ── Reset password ── */
  const changePwd = async () => {
    if (!newPwd || newPwd.length < 4) { toast.error('Min 4 chars'); return; }
    try {
      const { data } = await api.put(`/api/admin/users/${selId}/password`, { password: newPwd });
      if (data.success) {
        toast.success('Password updated');
        setNewPwd('');
        closeModal('pwdModal');
      }
    } catch { toast.error('Failed'); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">User Management</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">All Users</li>
        </ol></nav>
      </div>

      {/* Filters + Add */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <input
                className="form-control"
                placeholder="Search name, phone, email…"
                value={filters.search}
                onChange={(e) => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }}
              />
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filters.type}
                onChange={(e) => { setFilters(f => ({ ...f, type: e.target.value })); setPage(1); }}>
                <option value="">All Types</option>
                <option value="retailer">Retailer</option>
                <option value="distributor">Distributor</option>
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filters.status}
                onChange={(e) => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}>
                <option value="">All Status</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>
            <div className="col-md-2">
              <button className="btn btn-outline-secondary w-100"
                onClick={() => { setFilters({ search: '', type: '', status: '' }); setPage(1); }}>
                Clear
              </button>
            </div>
            <div className="col-md-2">
              <button
                className="btn btn-primary w-100"
                data-bs-toggle="modal" data-bs-target="#userModal"
                onClick={() => { setIsEdit(false); setForm(emptyForm); }}
              >
                <i className="bx bx-user-plus me-1" />Add User
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card radius-10">
        <div className="card-body p-0">
          <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
            <h6 className="mb-0 fw-bold">All Users ({total})</h6>
          </div>

          {loading ? (
            <div className="page-loader py-5 text-center">
              <div className="spinner-border text-primary" />
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                <thead className="table-light">
                  <tr>
                    <th className="text-center" style={{ width: 50 }}>SL.</th>
                    <th>Phone</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th className="text-center">Type</th>
                    <th className="text-center">Balance</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr><td colSpan={8} className="text-center py-5 text-muted">
                      <i className="bx bx-inbox" style={{ fontSize: 40, display: 'block', marginBottom: 8 }} />
                      No users found
                    </td></tr>
                  )}
                  {users.map((u, i) => (
                    <tr key={u.id}>
                      <td className="text-center text-muted">{(page - 1) * LIMIT + i + 1}</td>
                      <td className="fw-bold">{u.phone}</td>
                      <td>{u.name}</td>
                      <td className="text-muted" style={{ fontSize: 12 }}>{u.email || '—'}</td>
                      <td className="text-center">
                        <span className={`badge badge-${(u.type || '').toLowerCase()}`}>
                          {(u.type || '').toUpperCase()}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="fw-bold text-success">₹{Number(u.balance || 0).toLocaleString('en-IN')}</div>
                        <Link
                          to="/admin/balance-transfer"
                          state={{ username: u.phone, name: u.name, balance: u.balance }}
                          className="btn btn-sm btn-outline-success mt-1"
                          style={{ fontSize: 10, padding: '1px 8px' }}
                        >
                          Transfer
                        </Link>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge ${u.status === '1' || u.status === 1 ? 'badge-active' : 'badge-inactive'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => toggleStatus(u.id)}
                          title="Click to toggle status"
                        >
                          {u.status === '1' || u.status === 1 ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center flex-wrap gap-1">
                          {/* Edit */}
                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="Edit User"
                            data-bs-toggle="modal" data-bs-target="#userModal"
                            onClick={() => {
                              setIsEdit(true); setSelId(u.id);
                              setForm({ name: u.name, phone: u.phone, email: u.email || '', type: u.type, balance: u.balance || 0, password: '', status: String(u.status) });
                            }}
                          >
                            <i className="bx bx-edit" />
                          </button>

                          {/* Reset Password */}
                          <button
                            className="btn btn-sm btn-outline-warning"
                            title="Reset Password"
                            data-bs-toggle="modal" data-bs-target="#pwdModal"
                            onClick={() => { setSelId(u.id); setNewPwd(''); }}
                          >
                            <i className="bx bx-key" />
                          </button>

                          {/* Login as user — the KEY feature */}
                          <button
                            className="btn btn-sm btn-outline-success"
                            title="Login as this user"
                            onClick={() => loginAsUser(u.id)}
                            disabled={loginLoading === u.id}
                            style={{ position: 'relative' }}
                          >
                            {loginLoading === u.id
                              ? <span className="spinner-border spinner-border-sm" />
                              : <><i className="bx bx-log-in" /> <span style={{ fontSize: 11 }}>Login</span></>
                            }
                          </button>

                          {/* Delete */}
                          <button
                            className="btn btn-sm btn-outline-danger"
                            title="Delete User"
                            onClick={() => deleteUser(u.id)}
                          >
                            <i className="bx bx-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
              <small className="text-muted">
                Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}
              </small>
              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="bx bx-chevron-left" />
                </button>
                {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                  const pg = page <= 3 ? idx + 1 : page - 2 + idx;
                  if (pg < 1 || pg > totalPages) return null;
                  return (
                    <button key={pg} className={`btn btn-sm ${pg === page ? 'btn-primary' : 'btn-light'}`} onClick={() => setPage(pg)}>
                      {pg}
                    </button>
                  );
                })}
                <button className="btn btn-sm btn-light" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  <i className="bx bx-chevron-right" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── ADD / EDIT MODAL ── */}
      <div className="modal fade" id="userModal" tabIndex="-1">
        <div className="modal-dialog">
          <div className="modal-content" style={{ borderRadius: 12 }}>
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title fw-bold">{isEdit ? 'Edit User' : 'Add New User'}</h5>
              <button className="btn-close" data-bs-dismiss="modal" />
            </div>
            <div className="modal-body">
              <div className="row g-3">
                {[
                  { label: 'Full Name', name: 'name', type: 'text',  placeholder: 'Full name' },
                  { label: 'Phone',     name: 'phone', type: 'text', placeholder: 'Phone number' },
                  { label: 'Email',     name: 'email', type: 'email', placeholder: 'Email (optional)' },
                ].map(({ label, name, type, placeholder }) => (
                  <div className="col-md-6" key={name}>
                    <label className="form-label">{label}</label>
                    <input
                      className="form-control" type={type} name={name}
                      value={form[name]}
                      onChange={(e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))}
                      placeholder={placeholder}
                    />
                  </div>
                ))}
                <div className="col-md-6">
                  <label className="form-label">Type</label>
                  <select className="form-select" name="type" value={form.type}
                    onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="retailer">Retailer</option>
                    <option value="distributor">Distributor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Balance (₹)</label>
                  <input className="form-control" type="number" name="balance" value={form.balance}
                    onChange={(e) => setForm(f => ({ ...f, balance: Number(e.target.value) }))} />
                </div>
                {!isEdit && (
                  <div className="col-12">
                    <label className="form-label">Password</label>
                    <input className="form-control" type="password" name  ="password" value={form.password}
                      onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                      placeholder="Set password" />
                  </div>
                )}
                {isEdit && (
                  <div className="col-md-6">
                    <label className="form-label">Status</label>
                    <select className="form-select" name="status" value={form.status}
                      onChange={(e) => setForm(f => ({ ...f, status: e.target.value }))}>
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer border-0 pt-0">
              <button className="btn btn-light" data-bs-dismiss="modal">Cancel</button>
              <button className="btn btn-primary" onClick={saveUser} disabled={saving}>
                {saving
                  ? <span className="spinner-border spinner-border-sm" />
                  : isEdit ? 'Update' : 'Create'
                }
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── PASSWORD MODAL ── */}
      <div className="modal fade" id="pwdModal" tabIndex="-1">
        <div className="modal-dialog modal-sm modal-dialog-centered">
          <div className="modal-content" style={{ borderRadius: 12 }}>
            <div className="modal-header border-0 pb-0">
              <h6 className="modal-title fw-bold">Reset Password</h6>
              <button className="btn-close" data-bs-dismiss="modal" />
            </div>
            <div className="modal-body">
              <input className="form-control" type="text" placeholder="New password (min 4 chars)"
                value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
              <small className="text-muted d-block mt-1">User will receive this password.</small>
            </div>
            <div className="modal-footer border-0 pt-0">
              <button className="btn btn-light" data-bs-dismiss="modal">Cancel</button>
              <button className="btn btn-warning" onClick={changePwd}>Update</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UsersList;
