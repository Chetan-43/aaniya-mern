import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

/**
 * Reusable service page component
 * Used for: Vehicle Check, DL Find, Ration Card, Ayushman Find, PAN Details Verify
 */
const GenericServicePage = ({
  title,
  breadcrumb,
  endpoint,
  pricingKey,
  fields = [],        // [{ name, label, type, maxLength, placeholder }]
  resultFields = [],  // [{ key, label }] — maps API response keys to display labels
  backLink,
  infoText,
}) => {
  const { user, refreshUser } = useAuth();
  const [formData, setFormData] = useState({});
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [fee,      setFee]      = useState('—');

  useEffect(() => {
    if (pricingKey) {
      api.get('/api/services/pricing')
        .then(({ data }) => {
          if (data.success) {
            const p = data.pricing.find(x => x.service_name === pricingKey);
            if (p) setFee(p.price);
          }
        }).catch(() => {});
    }
    // init form
    const init = {};
    fields.forEach(f => { init[f.name] = ''; });
    setFormData(init);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validate required
    const missing = fields.filter(f => f.required && !formData[f.name]?.trim());
    if (missing.length) { toast.error(`${missing[0].label} is required`); return; }

    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post(endpoint, formData);
      if (data.success) {
        setResult(data.data);
        toast.success('Data found successfully!');
        refreshUser();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Service error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">{title}</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          {backLink && <li className="breadcrumb-item"><Link to={backLink.url}>{backLink.label}</Link></li>}
          <li className="breadcrumb-item active">{breadcrumb || title}</li>
        </ol></nav>
      </div>

      <div className="row justify-content-center">
        <div className="col-xl-8">
          <div className="card border-top border-4 border-primary">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="bx bxs-data text-primary fs-4"></i>
                <h5 className="mb-0 text-primary">Enter Details</h5>
              </div>
              <hr />

              {/* Fee + balance info */}
              <div className="alert alert-primary py-2 mb-3" style={{ fontSize: 13, borderRadius: 8 }}>
                <i className="bx bx-info-circle me-2"></i>
                Application Fee: <strong>₹{fee}</strong>
                &nbsp;|&nbsp;
                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
              </div>

              {infoText && (
                <div className="alert alert-success py-2 mb-3" style={{ fontSize: 13, borderRadius: 8 }}>
                  <i className="bx bx-check-circle me-2"></i>{infoText}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  {fields.map((f) => (
                    <div className={`col-md-${f.col || 6}`} key={f.name}>
                      <label className="form-label">{f.label}{f.required && <span className="text-danger ms-1">*</span>}</label>
                      {f.type === 'select' ? (
                        <select
                          className="form-select"
                          value={formData[f.name] || ''}
                          onChange={(e) => setFormData(d => ({ ...d, [f.name]: e.target.value }))}
                          required={f.required}
                        >
                          <option value="">Select…</option>
                          {f.options?.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          className="form-control"
                          type={f.type || 'text'}
                          placeholder={f.placeholder || f.label}
                          maxLength={f.maxLength}
                          value={formData[f.name] || ''}
                          onChange={(e) => setFormData(d => ({
                            ...d,
                            [f.name]: f.numericOnly
                              ? e.target.value.replace(/\D/g, '')
                              : e.target.value,
                          }))}
                          required={f.required}
                        />
                      )}
                    </div>
                  ))}

                  <div className="col-12">
                    <button type="submit" className="btn btn-primary px-5 fw-bold" disabled={loading}>
                      {loading
                        ? <><span className="spinner-border spinner-border-sm me-2"></span>Processing...</>
                        : <><i className="bx bx-search me-2"></i>Submit</>
                      }
                    </button>
                  </div>
                </div>
              </form>

              {/* Result display */}
              {result && (
                <div className="mt-4">
                  <hr />
                  <h6 className="fw-bold text-success mb-3">
                    <i className="bx bx-check-circle me-2"></i>Result Found
                  </h6>
                  <div className="row g-3">
                    {resultFields.map(({ key, label }) => {
                      const val = typeof key === 'function' ? key(result) : result[key];
                      if (!val) return null;
                      return (
                        <div className="col-md-4" key={label}>
                          <div className="p-3 rounded" style={{ background: '#f8f9fa' }}>
                            <div className="text-muted small mb-1">{label}</div>
                            <div className="fw-bold">{String(val)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Pre-configured pages using GenericServicePage ── */

export const VehicleCheckPage = () => (
  <GenericServicePage
    title="Vehicle Details Check"
    endpoint="/api/services/vehicle-check"
    pricingKey="rc_vehical_fee"
    fields={[
      { name: 'vehicle_no', label: 'Vehicle Number', required: true, col: 8, placeholder: 'e.g. MH12AB1234' },
    ]}
    resultFields={[
      { key: 'owner_name',   label: 'Owner Name' },
      { key: 'vehicle_no',   label: 'Vehicle No' },
      { key: 'model',        label: 'Model' },
      { key: 'fuel_type',    label: 'Fuel Type' },
      { key: 'rto',          label: 'RTO' },
      { key: 'insurance',    label: 'Insurance' },
      { key: 'fitness',      label: 'Fitness' },
      { key: 'registration', label: 'Registration Date' },
    ]}
  />
);

export const DLFindPage = () => (
  <GenericServicePage
    title="DL PDF Find"
    endpoint="/api/services/dl-find"
    pricingKey="dlFindfee"
    fields={[
      { name: 'dl_no', label: 'Driving Licence Number', required: true, placeholder: 'e.g. MH0120190012345' },
      { name: 'dob',   label: 'Date of Birth',          required: true, type: 'date' },
    ]}
    resultFields={[
      { key: 'name',          label: 'Name' },
      { key: 'dl_no',         label: 'DL Number' },
      { key: 'dob',           label: 'Date of Birth' },
      { key: 'expiry',        label: 'Expiry Date' },
      { key: 'vehicle_class', label: 'Vehicle Class' },
      { key: 'rto',           label: 'RTO' },
    ]}
  />
);

export const RationCardPage = () => (
  <GenericServicePage
    title="Ration Card PDF"
    endpoint="/api/services/ration-card"
    pricingKey="ration_pdf_hkb_print_fee"
    fields={[
      { name: 'aadhaar_no', label: 'Aadhaar Number', required: true, maxLength: 12, numericOnly: true, placeholder: '12-digit Aadhaar' },
    ]}
    resultFields={[
      { key: 'name',        label: 'Name' },
      { key: 'ration_no',   label: 'Ration Card No' },
      { key: 'address',     label: 'Address' },
      { key: 'members',     label: 'Members' },
      { key: 'category',    label: 'Category' },
    ]}
  />
);

export const AyushmanFindPage = () => (
  <GenericServicePage
    title="Ayushman Card Find"
    endpoint="/api/services/ayushman-find"
    pricingKey="ayushman_price"
    fields={[
      { name: 'aadhaar_no', label: 'Aadhaar Number', required: true, maxLength: 12, numericOnly: true, placeholder: '12-digit Aadhaar' },
    ]}
    resultFields={[
      { key: 'name',      label: 'Name' },
      { key: 'card_no',   label: 'Card Number' },
      { key: 'status',    label: 'Status' },
      { key: 'scheme',    label: 'Scheme' },
    ]}
    infoText="Ayushman Bharat — PM-JAY Card Lookup"
  />
);

export const PanDetailsVerifyPage = () => (
  <GenericServicePage
    title="PAN Details Verify"
    endpoint="/api/services/pan-details-verify"
    pricingKey="pan_details_verify"
    fields={[
      { name: 'pan_no', label: 'PAN Number', required: true, col: 8, placeholder: 'ABCDE1234F' },
    ]}
    resultFields={[
      { key: 'name',     label: 'Name' },
      { key: 'pan',      label: 'PAN' },
      { key: 'type',     label: 'Type' },
      { key: 'status',   label: 'Status' },
    ]}
  />
);

export default GenericServicePage;
