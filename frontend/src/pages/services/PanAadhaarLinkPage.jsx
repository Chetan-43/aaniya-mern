import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

export const PanAadhaarLinkPage = () => {
    const { user, refreshUser } = useAuth();
    const [aadhaar, setAadhaar] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [pricing, setPricing] = useState({});

    useEffect(() => {
        api.get('/api/services/pricing')
            .then(({ data }) => {
                if (data.success) {
                    const m = {};
                    data.pricing.forEach(p => { m[p.service_name] = p.price; });
                    setPricing(m);
                }
            }).catch(() => { });
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!aadhaar || aadhaar.length !== 12) {
            toast.error('Enter valid 12-digit Aadhaar number');
            return;
        }
        setLoading(true);
        setResult(null);
        try {
            const { data } = await api.post('/api/services/pan-aadhaar-link', { aadhaar_no: aadhaar });
            if (data.success) {
                setResult(data.data);
                console.log(data.data);
                if (data.data.linking_status) {
                    toast.success('PAN is linked with Aadhaar!');
                } else {
                    toast.error('PAN is NOT linked with Aadhaar');
                }
                refreshUser();
            } else {
                toast.error(data.message || 'Check failed');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Service error');
        } finally {
            setLoading(false);
        }
    };

    const fee = pricing['pan_aadhaar_link'] || 55;
    const linked = result?.linking_status;

    return (
        <div>
            {/* Breadcrumb */}
            <div className="page-breadcrumb">
                <div className="breadcrumb-title">PAN–Aadhaar Link Check</div>
                <nav>
                    <ol className="breadcrumb mb-0">
                        <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
                        <li className="breadcrumb-item active">PAN–Aadhaar Link</li>
                    </ol>
                </nav>
            </div>

            <div className="row justify-content-center">
                <div className="col-xl-7">

                    {/* Info banner */}
                    <div className="alert d-flex align-items-start gap-3 mb-4"
                        style={{ background: '#e8f4fd', border: '1px solid #b6d9f7', borderRadius: 10 }}>
                        <i className="bx bx-shield-quarter text-primary fs-3 mt-1"></i>
                        <div>
                            <div className="fw-bold text-primary mb-1" style={{ fontSize: 14 }}>What does this check?</div>
                            <div style={{ fontSize: 13, color: '#444', lineHeight: 1.6 }}>
                                Verifies whether your PAN card is linked to your Aadhaar number as mandated by the Income Tax Department.
                                Unlinked PAN cards are treated as inoperative.
                            </div>
                        </div>
                    </div>

                    {/* Form card */}
                    <div className="card border-top border-4 border-primary">
                        <div className="card-body p-4">
                            <div className="d-flex align-items-center gap-2 mb-3">
                                <i className="bx bxs-id-card text-primary fs-4"></i>
                                <h5 className="mb-0 text-primary">Enter Aadhaar Number</h5>
                            </div>
                            <hr />

                            {/* Fee / Balance */}
                            <div className="alert alert-primary py-2 mb-4" style={{ fontSize: 13, borderRadius: 8 }}>
                                <i className="bx bx-info-circle me-2"></i>
                                Service Fee: <strong>₹{fee}</strong>
                                &nbsp;|&nbsp;
                                Your Balance: <strong>₹{Number(user?.balance || 0).toLocaleString('en-IN')}</strong>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="mb-4">
                                    <label className="form-label fw-semibold">Aadhaar Number</label>
                                    <input
                                        className="form-control form-control-lg"
                                        type="text"
                                        placeholder="Enter 12-digit Aadhaar number"
                                        value={aadhaar}
                                        maxLength={12}
                                        onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ''))}
                                        required
                                    />
                                    <div className="form-text">Your Aadhaar number will be used only to check link status</div>
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary px-5 fw-bold"
                                    disabled={loading || aadhaar.length !== 12}
                                >
                                    {loading
                                        ? <><span className="spinner-border spinner-border-sm me-2"></span>Checking...</>
                                        : <><i className="bx bx-link me-2"></i>Check PAN–Aadhaar Link</>
                                    }
                                </button>
                            </form>

                            {/* Result */}
                            {result && (
                                <div className="mt-4">
                                    <hr />

                                    {/* Status banner */}
                                    <div
                                        className="d-flex align-items-center gap-3 p-3 rounded mb-4"
                                        style={{
                                            background: linked ? '#e6f9f0' : '#fff3f3',
                                            border: `1.5px solid ${linked ? '#4caf87' : '#e57373'}`,
                                        }}
                                    >
                                        <i className={`bx fs-2 ${linked ? 'bxs-check-shield text-success' : 'bxs-x-circle text-danger'}`}></i>
                                        <div>
                                            <div className={`fw-bold fs-6 ${linked ? 'text-success' : 'text-danger'}`}>
                                                {linked ? 'PAN is Linked with Aadhaar' : 'PAN is NOT Linked with Aadhaar'}
                                            </div>
                                            <div style={{ fontSize: 13, color: '#666' }}>
                                                {result.reason
                                                    ? result.reason.charAt(0).toUpperCase() + result.reason.slice(1)
                                                    : linked ? 'Your PAN and Aadhaar are successfully linked.' : 'Please link your PAN and Aadhaar on the Income Tax portal.'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Detail cards */}
                                    {/* Detail cards */}
                                    <div className="row g-3">

                                        <div className="col-md-6">
                                            <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                <div className="text-muted small mb-1">
                                                    <i className="bx bx-fingerprint me-1"></i>Aadhaar Number
                                                </div>
                                                <div className="fw-bold" style={{ fontSize: 15, letterSpacing: 1 }}>
                                                    {aadhaar.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-md-6">
                                            <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                <div className="text-muted small mb-1">
                                                    <i className="bx bxs-id-card me-1"></i>PAN Number
                                                </div>
                                                <div className="fw-bold text-primary" style={{ fontSize: 15, letterSpacing: 1 }}>
                                                    {/* Show full PAN if available, else masked */}
                                                    {result.full_pan || result.masked_pan || '—'}
                                                </div>
                                                {result.full_pan && result.masked_pan && result.full_pan !== result.masked_pan && (
                                                    <div className="text-muted" style={{ fontSize: 11 }}>Masked: {result.masked_pan}</div>
                                                )}
                                            </div>
                                        </div>

                                        {result.full_name && (
                                            <div className="col-md-6">
                                                <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-user me-1"></i>Full Name
                                                    </div>
                                                    <div className="fw-bold" style={{ fontSize: 15 }}>{result.full_name}</div>
                                                </div>
                                            </div>
                                        )}

                                        {result.dob && (
                                            <div className="col-md-6">
                                                <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-calendar me-1"></i>Date of Birth
                                                    </div>
                                                    <div className="fw-bold" style={{ fontSize: 15 }}>{result.dob}</div>
                                                </div>
                                            </div>
                                        )}

                                        {result.gender && (
                                            <div className="col-md-4">
                                                <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-male-female me-1"></i>Gender
                                                    </div>
                                                    <div className="fw-bold" style={{ fontSize: 15 }}>
                                                        {result.gender === 'M' ? 'Male' : result.gender === 'F' ? 'Female' : result.gender}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div className="col-md-4">
                                            <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                <div className="text-muted small mb-1">
                                                    <i className="bx bx-link-alt me-1"></i>Link Status
                                                </div>
                                                <span className={`badge ${linked ? 'bg-success' : 'bg-danger'} px-3 py-2`} style={{ fontSize: 13 }}>
                                                    {linked ? 'Linked' : 'Not Linked'}
                                                </span>
                                            </div>
                                        </div>

                                        {result.aadhaar_linked !== null && result.aadhaar_linked !== undefined && (
                                            <div className="col-md-4">
                                                <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-check-shield me-1"></i>Aadhaar Linked (PAN record)
                                                    </div>
                                                    <span className={`badge ${result.aadhaar_linked ? 'bg-success' : 'bg-secondary'} px-3 py-2`} style={{ fontSize: 13 }}>
                                                        {result.aadhaar_linked ? 'Yes' : 'No'}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {result.detailed_reason && (
                                            <div className="col-12">
                                                <div className="p-3 rounded" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-info-circle me-1"></i>Additional Details
                                                    </div>
                                                    <div className="fw-bold" style={{ fontSize: 14 }}>{result.detailed_reason}</div>
                                                </div>
                                            </div>
                                        )}

                                        {result.father_name && (
                                            <div className="col-md-6">
                                                <div className="p-3 rounded h-100" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
                                                    <div className="text-muted small mb-1">
                                                        <i className="bx bx-user me-1"></i>Father's Name
                                                    </div>
                                                    <div className="fw-bold" style={{ fontSize: 15 }}>{result.father_name}</div>
                                                </div>
                                            </div>
                                        )}

                                    </div>

                                    {/* Not linked guide */}
                                    {!linked && (
                                        <div className="alert alert-warning mt-3 py-2" style={{ fontSize: 13, borderRadius: 8 }}>
                                            <i className="bx bx-error-circle me-2"></i>
                                            <strong>Action required:</strong> Visit{' '}
                                            <a href="https://www.incometax.gov.in/iec/foportal/help/how-to-link-aadhaar" target="_blank" rel="noreferrer">
                                                incometax.gov.in
                                            </a>{' '}
                                            to link your PAN with Aadhaar. Unlinked PAN cards become inoperative.
                                        </div>
                                    )}

                                    <div className="mt-3">
                                        <Link to="/services/pan-find/list" className="btn btn-outline-primary btn-sm">
                                            <i className="bx bx-list-ul me-1"></i>View All Records
                                        </Link>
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