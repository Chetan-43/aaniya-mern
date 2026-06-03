/**
 * SERVICE LIST PAGES
 * ─────────────────────────────────────────────────────────────
 * Six paginated list components — each has:
 *   • Admin view  → sees all users' records + "User" column
 *   • User view   → sees only their own records
 *   • Search bar  → filters by key fields
 *   • Pagination
 *   • Status badge / fee / date
 *   • Export-to-CSV button
 *
 * Routes to add in App.jsx / Routes.jsx:
 *   /services/pan-aadhaar-link/list     → <PanAadhaarLinkListPage />
 *   /services/mobile-to-rc/list         → <MobileToRCListPage />
 *   /services/mobile-to-pan/list        → <MobileToPANListPage />
 *   /services/vehicle-challan/list      → <VehicleChallanListPage />
 *   /services/voter-id-verify/list      → <VoterIdVerifyListPage />  (already exists in router)
 *   /rc-owner-history/list              → <RcOwnerHistoryListPage />  (already exists in router)
 *
 * Add to Sidebar.jsx (document index 14):
 *   Under "INSTANT PAN FIND":
 *     <MenuItem to="/services/pan-aadhaar-link/list">PAN–Aadhaar Link List</MenuItem>
 *   Under "INSTANT RC FIND":
 *     <MenuItem to="/services/mobile-to-rc/list">Mobile To RC List</MenuItem>
 *     <MenuItem to="/rc-owner-history/list">RC Owner List</MenuItem>
 *   Under "INSTANT CHALLAN FIND":
 *     <MenuItem to="/services/vehicle-challan/list">Challan List</MenuItem>
 *   Under "INSTANT PAN FIND":
 *     <MenuItem to="/services/mobile-to-pan/list">Mobile To PAN List</MenuItem>
 *   New section for Voter:
 *     <MenuItem to="/services/voter-id-verify/list">Voter ID List</MenuItem>
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, useAuth } from '../../context/AuthContext';

/* ─────────────────────────────────────────────────────────
   SHARED UTILITIES
───────────────────────────────────────────────────────── */

/** Status badge */
const StatusBadge = ({ status }) => {
  const ok = status === 'success';
  return (
    <span className={`badge ${ok ? 'badge-active' : 'badge-inactive'}`}>
      {status || '—'}
    </span>
  );
};

/** Linked / Not-linked badge */
const LinkedBadge = ({ linked }) =>
  linked
    ? <span className="badge bg-success">Linked</span>
    : <span className="badge bg-danger">Not Linked</span>;

/** Format date */
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN') : '—';

/** Format currency */
const fmtRs = (v) => `₹${parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

/** Simple CSV export */
const exportCSV = (rows, filename, columns) => {
  const header = columns.map(c => c.label).join(',');
  const body   = rows.map(r =>
    columns.map(c => {
      const val = typeof c.get === 'function' ? c.get(r) : r[c.key] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(',')
  ).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
};

/**
 * Generic list shell — renders breadcrumb, search bar, table, pagination.
 * Props:
 *   title, breadcrumbTitle, breadcrumbParentTo, breadcrumbParentLabel
 *   newHref (optional — "New" button link)
 *   columns: [{ label, render(row, i, page, limit) }]
 *   fetchUrl: string
 *   searchPlaceholder: string
 *   csvColumns: [{ label, key|get }]
 *   csvFilename: string
 */
const ListPage = ({
  title,
  breadcrumbTitle,
  breadcrumbParentTo,
  breadcrumbParentLabel,
  newHref,
  columns,
  fetchUrl,
  searchPlaceholder = 'Search…',
  csvColumns,
  csvFilename = 'export.csv',
  headerColor = 'primary',
  headerIcon  = 'bx-list-ul',
}) => {
  const [records, setRecords] = useState([]);
  const [total,   setTotal]   = useState(0);
  const [page,    setPage]    = useState(1);
  const [search,  setSearch]  = useState('');
  const [loading, setLoading] = useState(false);
  const LIMIT = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(fetchUrl, {
        params: { page, limit: LIMIT, search },
      });
      if (data.success) {
        setRecords(data.records || []);
        setTotal(data.total || 0);
      }
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [fetchUrl, page, search]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="page-breadcrumb">
        <div className="breadcrumb-title">{breadcrumbTitle}</div>
        <nav>
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/dashboard">Home</Link></li>
            {breadcrumbParentTo && (
              <li className="breadcrumb-item">
                <Link to={breadcrumbParentTo}>{breadcrumbParentLabel}</Link>
              </li>
            )}
            <li className="breadcrumb-item active">List</li>
          </ol>
        </nav>
      </div>

      {/* Search / actions bar */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bx bx-search text-muted"></i>
                </span>
                <input
                  className="form-control"
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
                {search && (
                  <button className="btn btn-outline-secondary" onClick={() => { setSearch(''); setPage(1); }}>
                    <i className="bx bx-x"></i>
                  </button>
                )}
              </div>
            </div>
            <div className="col-md-7 d-flex gap-2 justify-content-md-end flex-wrap">
              {newHref && (
                <Link to={newHref} className={`btn btn-${headerColor}`}>
                  <i className="bx bx-plus me-1"></i>New
                </Link>
              )}
              {csvColumns && records.length > 0 && (
                <button
                  className="btn btn-outline-success"
                  onClick={() => exportCSV(records, csvFilename, csvColumns)}
                >
                  <i className="bx bx-download me-1"></i>Export CSV
                </button>
              )}
              <button className="btn btn-outline-secondary" onClick={load}>
                <i className="bx bx-refresh"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table card */}
      <div className="card radius-10">
        <div className={`card-header d-flex align-items-center justify-content-between border-bottom border-${headerColor} border-top border-top-${headerColor} border-4`}>
          <div className="d-flex align-items-center gap-2">
            <i className={`bx ${headerIcon} text-${headerColor} fs-5`}></i>
            <h6 className="mb-0 fw-bold">{title}</h6>
            <span className={`badge bg-${headerColor} rounded-pill ms-1`}>{total}</span>
          </div>
          <small className="text-muted">
            {search ? `Filtered results` : `All records`}
          </small>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary"></div>
            <div className="text-muted small mt-2">Loading records…</div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
              <thead className="table-light">
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  {columns.map((col) => (
                    <th key={col.label}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="text-center py-5 text-muted">
                      <i className="bx bx-search-alt fs-1 d-block mb-2 opacity-25"></i>
                      {search ? 'No records match your search' : 'No records found'}
                    </td>
                  </tr>
                ) : records.map((r, i) => (
                  <tr key={r.id || i}>
                    <td className="text-muted small">{(page - 1) * LIMIT + i + 1}</td>
                    {columns.map((col) => (
                      <td key={col.label}>{col.render(r, i, page, LIMIT)}</td>
                    ))}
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
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              &nbsp;·&nbsp;{total} total records
            </small>
            <div className="d-flex gap-1">
              <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(1)}>
                <i className="bx bx-chevrons-left"></i>
              </button>
              <button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                <i className="bx bx-chevron-left"></i>
              </button>
              {/* Page numbers */}
              {Array.from({ length: Math.min(5, totalPages) }, (_, k) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const p     = start + k;
                return p <= totalPages ? (
                  <button
                    key={p}
                    className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-light'}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ) : null;
              })}
              <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <i className="bx bx-chevron-right"></i>
              </button>
              <button className="btn btn-sm btn-light" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
                <i className="bx bx-chevrons-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


/* ═══════════════════════════════════════════════════════════
   1. PAN–AADHAAR LINK LIST
   GET /api/services/pan-aadhaar-link/list  (add to controller)
═══════════════════════════════════════════════════════════ */
export const PanAadhaarLinkListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Aadhaar No',
      render: (r) => (
        <span className="fw-bold" style={{ letterSpacing: 1 }}>
          {r.aadhaar_no?.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3') || '—'}
        </span>
      ),
    },
    {
      label: 'PAN No',
      render: (r) => (
        <span className="fw-bold text-primary" style={{ letterSpacing: 1 }}>
          {r.pan_no || '—'}
        </span>
      ),
    },
    {
      label: 'Name',
      render: (r) => r.name || '—',
    },
    {
      label: 'Link Status',
      render: (r) => <LinkedBadge linked={r.linking_status} />,
    },
    {
      label: 'Reason',
      render: (r) => (
        <span style={{ fontSize: 11, color: '#64748b', maxWidth: 180, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {r.reason || '—'}
        </span>
      ),
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="PAN–Aadhaar Link Records"
      breadcrumbTitle="PAN–Aadhaar Link List"
      breadcrumbParentTo="/services/pan-aadhaar-link"
      breadcrumbParentLabel="PAN–Aadhaar Link"
      newHref="/services/pan-aadhaar-link"
      fetchUrl="/api/services/pan-aadhaar-link/list"
      searchPlaceholder="Search Aadhaar / PAN / name…"
      headerColor="primary"
      headerIcon="bx-link-alt"
      columns={columns}
      csvFilename="pan_aadhaar_link.csv"
      csvColumns={[
        { label: 'App No',      key: 'application_no' },
        { label: 'Username',    key: 'username' },
        { label: 'Aadhaar No',  key: 'aadhaar_no' },
        { label: 'PAN No',      key: 'pan_no' },
        { label: 'Name',        key: 'name' },
        { label: 'Link Status', get: r => r.linking_status ? 'Linked' : 'Not Linked' },
        { label: 'Reason',      key: 'reason' },
        { label: 'Fee',         key: 'fee' },
        { label: 'Status',      key: 'status' },
        { label: 'Date',        get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};


/* ═══════════════════════════════════════════════════════════
   2. MOBILE TO RC LIST
   GET /api/services/mobile-to-rc/list  (add to controller)
═══════════════════════════════════════════════════════════ */
export const MobileToRCListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Mobile No',
      render: (r) => <span className="fw-bold">{r.mobile_no}</span>,
    },
    {
      label: 'RC Count',
      render: (r) => (
        <span className={`badge ${r.rc_count > 0 ? 'bg-success' : 'bg-secondary'} px-2`}>
          {r.rc_count || 0} RC{r.rc_count !== 1 ? 's' : ''}
        </span>
      ),
    },
    {
      label: 'Result',
      render: (r) => {
        // raw_response stored as JSON string
        let rcNums = [];
        try {
          const parsed = JSON.parse(r.raw_response || '{}');
          rcNums = parsed?.rc_number || [];
        } catch {}
        return rcNums.length > 0
          ? (
            <div style={{ maxWidth: 200 }}>
              {rcNums.slice(0, 3).map((rc, i) => (
                <span key={i} className="badge bg-light text-dark border me-1 mb-1" style={{ fontSize: 10, letterSpacing: 1 }}>{rc}</span>
              ))}
              {rcNums.length > 3 && <span className="text-muted small">+{rcNums.length - 3} more</span>}
            </div>
          )
          : <span className="text-muted small">No RC found</span>;
      },
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="Mobile To RC Records"
      breadcrumbTitle="Mobile To RC List"
      breadcrumbParentTo="/services/mobile-to-rc"
      breadcrumbParentLabel="Mobile To RC"
      newHref="/services/mobile-to-rc"
      fetchUrl="/api/services/mobile-to-rc/list"
      searchPlaceholder="Search mobile number / app no…"
      headerColor="primary"
      headerIcon="bx-car"
      columns={columns}
      csvFilename="mobile_to_rc.csv"
      csvColumns={[
        { label: 'App No',    key: 'application_no' },
        { label: 'Username',  key: 'username' },
        { label: 'Mobile No', key: 'mobile_no' },
        { label: 'RC Count',  key: 'rc_count' },
        { label: 'Fee',       key: 'fee' },
        { label: 'Status',    key: 'status' },
        { label: 'Date',      get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};


/* ═══════════════════════════════════════════════════════════
   3. MOBILE TO PAN LIST
   GET /api/services/mobile-to-pan/list  (add to controller)
═══════════════════════════════════════════════════════════ */
export const MobileToPANListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Mobile No',
      render: (r) => <span className="fw-bold">{r.mobile_no}</span>,
    },
    {
      label: 'Name (Input)',
      render: (r) => r.name || '—',
    },
    {
      label: 'PAN Number',
      render: (r) => (
        <span className="fw-bold text-primary" style={{ letterSpacing: 1 }}>
          {r.pan_no || '—'}
        </span>
      ),
    },
    {
      label: 'Full Name',
      render: (r) => r.full_name || '—',
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="Mobile To PAN Records"
      breadcrumbTitle="Mobile To PAN List"
      breadcrumbParentTo="/services/mobile-to-pan"
      breadcrumbParentLabel="Mobile To PAN"
      newHref="/services/mobile-to-pan"
      fetchUrl="/api/services/mobile-to-pan/list"
      searchPlaceholder="Search mobile / PAN / name…"
      headerColor="primary"
      headerIcon="bxs-id-card"
      columns={columns}
      csvFilename="mobile_to_pan.csv"
      csvColumns={[
        { label: 'App No',       key: 'application_no' },
        { label: 'Username',     key: 'username' },
        { label: 'Mobile No',    key: 'mobile_no' },
        { label: 'Input Name',   key: 'name' },
        { label: 'PAN Number',   key: 'pan_no' },
        { label: 'Full Name',    key: 'full_name' },
        { label: 'Fee',          key: 'fee' },
        { label: 'Status',       key: 'status' },
        { label: 'Date',         get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};


/* ═══════════════════════════════════════════════════════════
   4. VEHICLE CHALLAN LIST
   GET /api/services/vehicle-challan/list  (add to controller)
═══════════════════════════════════════════════════════════ */
export const VehicleChallanListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#b8860b', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Vehicle No',
      render: (r) => (
        <span className="fw-bold" style={{ letterSpacing: 1.5, color: '#b8860b' }}>
          {r.vehicle_no}
        </span>
      ),
    },
    {
      label: 'Chassis No',
      render: (r) => <span style={{ fontSize: 11 }}>{r.chassis_no || '—'}</span>,
    },
    {
      label: 'Engine No',
      render: (r) => <span style={{ fontSize: 11 }}>{r.engine_no || '—'}</span>,
    },
    {
      label: 'Challans',
      render: (r) => (
        <span className={`badge ${r.total_challans > 0 ? 'bg-danger' : 'bg-success'} px-2`}>
          {r.total_challans || 0} challan{r.total_challans !== 1 ? 's' : ''}
        </span>
      ),
    },
    {
      label: 'Total Amount',
      render: (r) => (
        <span className={`fw-bold ${parseFloat(r.total_amount || 0) > 0 ? 'text-danger' : 'text-success'}`}>
          {fmtRs(r.total_amount)}
        </span>
      ),
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="Vehicle Challan Records"
      breadcrumbTitle="Vehicle Challan List"
      breadcrumbParentTo="/services/vehicle-challan"
      breadcrumbParentLabel="Vehicle Challan"
      newHref="/services/vehicle-challan"
      fetchUrl="/api/services/vehicle-challan/list"
      searchPlaceholder="Search vehicle no / app no…"
      headerColor="warning"
      headerIcon="bx-receipt"
      columns={columns}
      csvFilename="vehicle_challan.csv"
      csvColumns={[
        { label: 'App No',        key: 'application_no' },
        { label: 'Username',      key: 'username' },
        { label: 'Vehicle No',    key: 'vehicle_no' },
        { label: 'Chassis No',    key: 'chassis_no' },
        { label: 'Engine No',     key: 'engine_no' },
        { label: 'Total Challans',key: 'total_challans' },
        { label: 'Total Amount',  key: 'total_amount' },
        { label: 'Fee',           key: 'fee' },
        { label: 'Status',        key: 'status' },
        { label: 'Date',          get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};


/* ═══════════════════════════════════════════════════════════
   5. VOTER ID VERIFY LIST
   GET /api/services/voter-id-verify/list  ← already in routes
═══════════════════════════════════════════════════════════ */
export const VoterIdVerifyListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Voter ID',
      render: (r) => <span className="fw-bold text-primary" style={{ letterSpacing: 1 }}>{r.voter_id}</span>,
    },
    {
      label: 'Name',
      render: (r) => r.name || '—',
    },
    {
      label: 'Father / Husband',
      render: (r) => <span style={{ fontSize: 12 }}>{r.father_name || '—'}</span>,
    },
    {
      label: 'Gender',
      render: (r) => {
        const g = r.gender;
        if (!g) return '—';
        return <span className={`badge ${g === 'M' || g === 'Male' ? 'bg-primary' : 'bg-danger'}`}>{g === 'M' ? 'Male' : g === 'F' ? 'Female' : g}</span>;
      },
    },
    {
      label: 'District / State',
      render: (r) => (
        <span style={{ fontSize: 12 }}>
          {[r.district, r.state].filter(Boolean).join(', ') || '—'}
        </span>
      ),
    },
    {
      label: 'DOB',
      render: (r) => <span style={{ fontSize: 12 }}>{r.dob || '—'}</span>,
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="Voter ID Verification Records"
      breadcrumbTitle="Voter ID List"
      breadcrumbParentTo="/services/voter-id-verify"
      breadcrumbParentLabel="Voter ID Verify"
      newHref="/services/voter-id-verify"
      fetchUrl="/api/services/voter-id-verify/list"
      searchPlaceholder="Search voter ID / name / app no…"
      headerColor="success"
      headerIcon="bx-id-card"
      columns={columns}
      csvFilename="voter_id_verify.csv"
      csvColumns={[
        { label: 'App No',        key: 'application_no' },
        { label: 'Username',      key: 'username' },
        { label: 'Voter ID',      key: 'voter_id' },
        { label: 'Name',          key: 'name' },
        { label: 'Father Name',   key: 'father_name' },
        { label: 'Gender',        key: 'gender' },
        { label: 'DOB',           key: 'dob' },
        { label: 'District',      key: 'district' },
        { label: 'State',         key: 'state' },
        { label: 'AC Name',       key: 'ac_name' },
        { label: 'PC Name',       key: 'pc_name' },
        { label: 'Polling Station', key: 'ps_name' },
        { label: 'Address',       key: 'address' },
        { label: 'Fee',           key: 'fee' },
        { label: 'Status',        key: 'status' },
        { label: 'Date',          get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};


/* ═══════════════════════════════════════════════════════════
   6. RC OWNER HISTORY LIST
   GET /api/services/rc-owner-history/list  ← already in routes
═══════════════════════════════════════════════════════════ */
export const RcOwnerHistoryListPage = () => {
  const { isAdmin } = useAuth();

  const columns = [
    ...(isAdmin ? [{
      label: 'User',
      render: (r) => <span style={{ fontSize: 12 }}>{r.username}</span>,
    }] : []),
    {
      label: 'App No',
      render: (r) => <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600 }}>{r.application_no}</span>,
    },
    {
      label: 'Vehicle No',
      render: (r) => (
        <span className="fw-bold text-primary" style={{ letterSpacing: 1.5 }}>
          {r.vehicle_no}
        </span>
      ),
    },
    {
      label: 'Current Owner',
      render: (r) => r.owner_name || '—',
    },
    {
      label: 'Owner #',
      render: (r) => r.current_owner_number
        ? <span className="badge bg-info text-dark">#{r.current_owner_number}</span>
        : '—',
    },
    {
      label: 'Owner History',
      render: (r) => {
        let history = [];
        try { history = JSON.parse(r.owner_history || '[]'); } catch {}
        return history.length > 0
          ? (
            <div>
              {history.map((h, i) => (
                <div key={i} style={{ fontSize: 11, lineHeight: 1.5 }}>
                  <span className="badge bg-light text-dark border me-1">#{h.owner_number}</span>
                  {h.owner_name}
                </div>
              ))}
            </div>
          )
          : <span className="text-muted small">—</span>;
      },
    },
    {
      label: 'Fee',
      render: (r) => <span className="text-muted">{fmtRs(r.fee)}</span>,
    },
    {
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      label: 'Date',
      render: (r) => <span className="text-muted small">{fmtDate(r.apply_date)}</span>,
    },
  ];

  return (
    <ListPage
      title="RC Owner History Records"
      breadcrumbTitle="RC Owner History List"
      breadcrumbParentTo="/rc-owner-history"
      breadcrumbParentLabel="RC Owner History"
      newHref="/rc-owner-history"
      fetchUrl="/api/services/rc-owner-history/list"
      searchPlaceholder="Search vehicle no / owner / app no…"
      headerColor="primary"
      headerIcon="bx-car"
      columns={columns}
      csvFilename="rc_owner_history.csv"
      csvColumns={[
        { label: 'App No',          key: 'application_no' },
        { label: 'Username',        key: 'username' },
        { label: 'Vehicle No',      key: 'vehicle_no' },
        { label: 'Current Owner',   key: 'owner_name' },
        { label: 'Owner Number',    key: 'current_owner_number' },
        { label: 'Fee',             key: 'fee' },
        { label: 'Status',          key: 'status' },
        { label: 'Date',            get: r => fmtDate(r.apply_date) },
      ]}
    />
  );
};
