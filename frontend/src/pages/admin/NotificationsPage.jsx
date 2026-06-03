import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const NotificationsPage = () => {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [newMsg,  setNewMsg]  = useState('');
  const [editing, setEditing] = useState(null);  // { id, message, status }

  const fetch = () => {
    setLoading(true);
    api.get('/api/notifications')
      .then(({ data }) => { if (data.success) setList(data.notifications || []); })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const createNotif = async () => {
    if (!newMsg.trim()) { toast.error('Message required'); return; }
    setSaving(true);
    try {
      const { data } = await api.post('/api/notifications', { message: newMsg });
      if (data.success) { toast.success('Notification created'); setNewMsg(''); fetch(); }
      else toast.error(data.message);
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const updateNotif = async () => {
    if (!editing?.message.trim()) { toast.error('Message required'); return; }
    setSaving(true);
    try {
      const { data } = await api.put(`/api/notifications/${editing.id}`, {
        message: editing.message, status: editing.status,
      });
      if (data.success) { toast.success('Updated'); setEditing(null); fetch(); }
      else toast.error(data.message);
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const deleteNotif = async (id) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      const { data } = await api.delete(`/api/notifications/${id}`);
      if (data.success) { toast.success('Deleted'); fetch(); }
    } catch { toast.error('Failed'); }
  };

  return (
    <div>
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Notifications</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Notifications</li>
        </ol></nav>
      </div>

      {/* Create new */}
      <div className="card mb-4 border-top border-4 border-primary">
        <div className="card-body">
          <h6 className="fw-bold text-primary mb-3">
            <i className="bx bx-plus-circle me-2"></i>Add New Notification
          </h6>
          <div className="row g-2 align-items-end">
            <div className="col-md-9">
              <label className="form-label">Message</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Enter notification message..."
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <button className="btn btn-primary w-100 h-100" onClick={createNotif} disabled={saving}>
                {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Add Notification'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="card">
        <div className="card-header fw-bold">
          <i className="bx bx-bell me-2"></i>All Notifications ({list.length})
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
          ) : list.length === 0 ? (
            <div className="text-center py-5 text-muted">No notifications yet</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>SL</th><th>Message</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((n, i) => (
                    <tr key={n.id}>
                      <td className="text-muted small">{i + 1}</td>
                      <td style={{ maxWidth: 500 }}>
                        {editing?.id === n.id ? (
                          <div className="d-flex gap-2">
                            <textarea
                              className="form-control form-control-sm"
                              rows={2}
                              value={editing.message}
                              onChange={(e) => setEditing(ed => ({ ...ed, message: e.target.value }))}
                            />
                            <select
                              className="form-select form-select-sm"
                              style={{ width: 100 }}
                              value={editing.status}
                              onChange={(e) => setEditing(ed => ({ ...ed, status: e.target.value }))}
                            >
                              <option value="1">Active</option>
                              <option value="0">Inactive</option>
                            </select>
                          </div>
                        ) : n.message}
                      </td>
                      <td>
                        <span className={`badge ${n.status === '1' ? 'badge-active' : 'badge-inactive'}`}>
                          {n.status === '1' ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        {editing?.id === n.id ? (
                          <div className="d-flex gap-1">
                            <button className="btn btn-sm btn-success" onClick={updateNotif} disabled={saving}>
                              {saving ? '...' : 'Save'}
                            </button>
                            <button className="btn btn-sm btn-secondary" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="d-flex gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => setEditing({ id: n.id, message: n.message, status: String(n.status) })}
                            >Edit</button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => deleteNotif(n.id)}
                            >Delete</button>
                          </div>
                        )}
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

export default NotificationsPage;
