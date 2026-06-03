import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';

const SERVICE_LABELS = {
  ayushman_price:            'Ayushman Card Price',
  dl_gf_instant:             'DL GF Instant',
  ration_pdf_hkb_print_fee:  'Ration PDF Print Fee',
  aadhaaar_advance_fee:      'Aadhaar Advance Fee',
  pan_details_verify:        'PAN Details Verify',
  voter_advance:             'Voter Advance',
  pan_no:                    'PAN No Find',
  v_mobile_link:             'Voter Mobile Link',
  voter_org_fee:             'Voter Original Fee',
  generated_eid_fee:         'Generated EID Fee',
  rc_vehical_fee:            'RC Vehicle Fee',
  Aadhar_pdf_fee:            'Aadhaar PDF Fee',
  aadhar_manual_fee:         'Aadhaar Manual Fee',
  instant_pan_manual_fee:    'Instant PAN Manual Fee',
  voter_manual_fee:          'Voter Manual Fee',
  pan_manual:                'PAN Manual Fee',
  dlFindfee:                 'DL Find Fee',
  aadhaarpdf:                'Aadhaar PDF Fee (Alt)',
  panfindapi:                'PAN Find API Fee',
};

const PricingPage = () => {
  const [prices,  setPrices]  = useState({});
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    api.get('/api/pricing')
      .then(({ data }) => {
        if (data.success) {
          const map = {};
          data.pricing.forEach((p) => { map[p.service_name] = p.price; });
          setPrices(map);
        }
      })
      .catch(() => toast.error('Failed to load pricing'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/pricing', prices);
      if (data.success) toast.success('Prices updated successfully!');
      else toast.error(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="page-loader py-5"><div className="spinner-border text-primary"></div></div>
  );

  const entries = Object.keys(prices);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">Service Pricing</div>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
          <li className="breadcrumb-item active">Pricing</li>
        </ol></nav>
      </div>

      <div className="card border-top border-4 border-primary">
        <div className="card-header">
          <h6 className="mb-0 fw-bold"><i className="bx bx-rupee me-2"></i>Update Service Prices (₹)</h6>
        </div>
        <div className="card-body">
          <form onSubmit={handleSave}>
            <div className="row g-3">
              {entries.map((key) => (
                <div className="col-md-3" key={key}>
                  <label className="form-label" style={{ fontSize: 12 }}>
                    {SERVICE_LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">₹</span>
                    <input
                      type="number"
                      className="form-control"
                      min="0"
                      step="0.5"
                      value={prices[key] || ''}
                      onChange={(e) => setPrices(p => ({ ...p, [key]: e.target.value }))}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <button type="submit" className="btn btn-primary px-5 fw-bold" disabled={saving}>
                {saving
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving...</>
                  : <><i className="bx bx-save me-2"></i>Update Prices</>
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
