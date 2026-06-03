import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const SettingsPage = () => {
  const [settings, setSettings] = useState({});
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    api.get('/api/settings')
      .then(({ data }) => { if (data.success) setSettings(data.settings || {}); })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(s => ({ ...s, [name]: type === 'checkbox' ? (checked ? '1' : '0') : value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/settings', settings);
      if (data.success) toast.success('Settings updated successfully');
      else toast.error(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ label, name, type = 'text', placeholder = '' }) => (
    <div className="col-md-3">
      <label className="form-label">{label}</label>
      <input
        name={name}
        type={type}
        className="form-control"
        placeholder={placeholder || label}
        value={settings[name] || ''}
        onChange={onChange}
      />
    </div>
  );

  if (loading) return (
    <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
  );

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Website Settings</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Settings</li>
        </ol></nav>
      </div>

      <form onSubmit={handleSave}>

        {/* ── Website Info ── */}
        <div className="card mb-4 border-top border-4 border-primary">
          <div className="card-body">
            <h6 className="fw-bold text-primary mb-3"><i className="bx bx-cog me-2"></i>Website Details</h6>
            <div className="row g-3">
              <Field label="Website Name"  name="webname" />
              <Field label="Phone"         name="phone"   type="tel" />
              <Field label="Email"         name="email"   type="email" />
              <Field label="Address"       name="address" />
            </div>
          </div>
        </div>

        {/* ── Payment Gateway ── */}
        <div className="card mb-4 border-top border-4 border-warning">
          <div className="card-body">
            <h6 className="fw-bold text-warning mb-3"><i className="bx bx-credit-card me-2"></i>UPI Gateway (Ansh)</h6>
            <div className="row g-3">
              <Field label="PG Type (PROD/TEST)" name="pgtype"       placeholder="PROD" />
              <Field label="MID"                  name="mid" />
              <Field label="M Key"                name="mkey" />
              <Field label="Callback URL"         name="callback_url" />
              <Field label="UPI ID"               name="upi_id" />
              <Field label="UPI Key"              name="upi_key" />
            </div>

            <hr className="my-3" />
            <h6 className="fw-bold text-info mb-3">PayU Gateway</h6>
            <div className="row g-3">
              <Field label="PayU M Key" name="payu_mkey" />
              <Field label="Salt"       name="salt" />
            </div>

            <hr className="my-3" />
            <h6 className="fw-bold mb-2">Payment Methods</h6>
            <div className="d-flex gap-4 flex-wrap">
              {['paytm', 'payu', 'upi', 'qr'].map((m) => (
                <div className="form-check" key={m}>
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id={`chk_${m}`}
                    name={m}
                    checked={settings[m] === '1'}
                    onChange={onChange}
                  />
                  <label className="form-check-label text-capitalize" htmlFor={`chk_${m}`}>
                    {m.toUpperCase()}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Registration Fees ── */}
        <div className="card mb-4 border-top border-4 border-success">
          <div className="card-body">
            <h6 className="fw-bold text-success mb-3"><i className="bx bx-rupee me-2"></i>Registration Fees</h6>
            <div className="row g-3">
              <Field label="Retailer Registration Fee (₹)"    name="ret_reg_fee"  type="number" />
              <Field label="Distributor Registration Fee (₹)" name="dist_reg_fee" type="number" />
              <Field label="Referral Balance (₹)"             name="ref_bal"       type="number" />
            </div>
          </div>
        </div>

        {/* ── WhatsApp / API ── */}
        <div className="card mb-4 border-top border-4 border-info">
          <div className="card-body">
            <h6 className="fw-bold text-info mb-3"><i className="bx bxl-whatsapp me-2"></i>WhatsApp & API Settings</h6>
            <div className="row g-3">
              <Field label="NSDL API Key"        name="nsdl_api_key" />
              <Field label="WhatsApp API Key"    name="wa_api_key" />
              <Field label="WhatsApp Sender No"  name="wa_sender"  type="tel" />
              <Field label="Home Template Name"  name="HomeTemplatename" />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary px-5 py-2 fw-bold"
          disabled={saving}
          style={{ borderRadius: 10 }}
        >
          {saving
            ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving...</>
            : <><i className="bx bx-save me-2"></i>Save Settings</>
          }
        </button>
      </form>
    </div>
  );
};

export default SettingsPage;
