import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/* ── Accordion Menu Group ── */
const MenuGroup = ({ icon, title, children, imgSrc }) => {
  const location = useLocation();
  const isChildActive = React.Children.toArray(children).some(
    (child) => child?.props?.to && location.pathname.startsWith(child.props.to)
  );
  const [open, setOpen] = useState(isChildActive);

  return (
    <li className={open ? 'open' : ''} data-title={title}>
      <a onClick={() => setOpen(!open)} style={{ cursor: 'pointer' }}>
        <div className="parent-icon">
          {imgSrc
            ? <img src={imgSrc} width={20} height={20} style={{ borderRadius: 4 }} alt="" onError={e => e.target.style.display = 'none'} />
            : <i className={`bx ${icon}`}></i>
          }
        </div>
        <div className="menu-title">{title}</div>
        <i className="bx bx-chevron-right arrow-icon"></i>
      </a>
      <ul>{children}</ul>
    </li>
  );
};

/* ── Single SubMenu Link ── */
const MenuItem = ({ to, children, badge }) => (
  <li>
    <NavLink to={to} className={({ isActive }) => isActive ? 'active' : ''}>
      <i className="bx bx-right-arrow-alt"></i>
      {children}
      {badge && <span className="menu-badge" style={{ marginLeft: 4 }}>{badge}</span>}
    </NavLink>
  </li>
);

/* ── Top-level Direct Link ── */
const DirectLink = ({ to, imgSrc, icon, title, badge, external }) => {
  const location = useLocation();
  const isActive = !external && location.pathname === to;

  const content = (
    <>
      <div className="parent-icon">
        {imgSrc
          ? <img src={imgSrc} width={20} height={20} style={{ borderRadius: 4 }} alt="" onError={e => e.target.style.display = 'none'} />
          : <i className={`bx ${icon || 'bx-link'}`}></i>
        }
      </div>
      <div className="menu-title">{title}</div>
      {badge && <span className="menu-badge">NEW</span>}
    </>
  );

  return (
    <li data-title={title}>
      {external
        ? <a href={to} target="_blank" rel="noopener noreferrer">{content}</a>
        : <NavLink to={to} className={({ isActive }) => isActive ? 'active' : ''}>{content}</NavLink>
      }
    </li>
  );
};

/* ════════════════════════════════════════
   MAIN SIDEBAR
════════════════════════════════════════ */
const Sidebar = ({ isOpen, isCollapsed, onClose, onToggleCollapse }) => {
  const { user, isAdmin, isDistributor } = useAuth();

  const balance = parseFloat(user?.balance || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  });

  const classNames = [
    'sidebar-wrapper',
    isOpen ? 'sidebar-open' : '',
    isCollapsed ? 'sidebar-collapsed' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={classNames}>
      {/* ── Header ── */}
      <div className="sidebar-header">
        <img
          src="/images/aayalogo.png"
          className="logo-icon"
          alt="logo"
          onError={e => { e.target.src = 'https://ui-avatars.com/api/?name=AC&background=1E3A8A&color=fff'; }}
        />
        <h4 className="logo-text">
          ANIYA ADHAR CENTER
          <span>Services Portal</span>
        </h4>
        {/* Desktop collapse button */}
        <button className="sidebar-toggle-btn" onClick={onToggleCollapse} title={isCollapsed ? 'Expand' : 'Collapse'}>
          <i className={`bx ${isCollapsed ? 'bx-menu' : 'bx-arrow-to-left'}`}></i>
        </button>
      </div>

      {/* ── User Profile Strip ── */}
      {user && (
        <div className="sidebar-user">
          <img
            src={`/images/aayalogo.png`}
            className="sidebar-user-avatar"
            alt="avatar"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sidebar-user-name">{user.name}</div>
            <div className="sidebar-user-role">{user.type || 'User'}</div>
          </div>
        </div>
      )}

      {/* ── Scrollable Nav ── */}
      <div className="sidebar-nav-wrapper">

        {/* MAIN MENU */}
        <div className="sidebar-section-label">Main Menu</div>
        <ul className="metismenu" id="menu">

          <DirectLink to="/dashboard" icon="bx-home-alt" title="Dashboard" />

          {/* Admin Only */}
          {isAdmin && (
            <>
              <div className="sidebar-section-label">Admin Panel</div>
              <MenuGroup icon="bx-group" title="User Management">
                <MenuItem to="/admin/users">All Users</MenuItem>
                <MenuItem to="/admin/users/add">Add New User</MenuItem>
                <MenuItem to="/admin/users/pending" badge="NEW">Manual Pending</MenuItem>
                <MenuItem to="/admin/balance-transfer">Balance Transfer</MenuItem>
                <MenuItem to="/admin/payments" badge="NEW">Payments</MenuItem>
              </MenuGroup>
              <MenuGroup icon="bx-bar-chart-alt-2" title="Admin Reports">
                <MenuItem to="/admin/reports/pan-find">PAN Find</MenuItem>
                <MenuItem to="/admin/reports/dl-find">Co</MenuItem>
                {/* <MenuItem to="/admin/reports/voter-pdf">Voter PDF</MenuItem>
                <MenuItem to="/admin/reports/new-voter">New Voter</MenuItem>
                <MenuItem to="/admin/reports/aadhaar-ration">Aadhaar Ration</MenuItem>
                <MenuItem to="/admin/reports/aadhaar-pdf">Aadhaar PDF</MenuItem> */}
              </MenuGroup>
              <MenuGroup icon="bx-cog" title="Website Settings">
                <MenuItem to="/admin/settings">Website Details</MenuItem>
                <MenuItem to="/admin/pricing">Pricing Plans</MenuItem>
                {/* <MenuItem to="/admin/commission">Set Commission</MenuItem> */}
                {/* <MenuItem to="/admin/notifications">Notifications</MenuItem> */}
                <MenuItem to="/admin/logo-update">Update Logo</MenuItem>
              </MenuGroup>
            </>
          )}

          {/* Distributor */}
          {isDistributor && (
            <MenuGroup icon="bx-group" title="User Management">
              <MenuItem to="/admin/users/add">Add New User</MenuItem>
              <MenuItem to="/admin/users">My User List</MenuItem>
            </MenuGroup>
          )}

          <div className="sidebar-section-label">Services</div>

          <DirectLink
            to="/training"
            imgSrc="/images/traning.png"
            title="Training Video"
          />
          <DirectLink
            to="https://wa.me/919997090779"
            imgSrc="/images/wa.jpg"
            title="WhatsApp Support"
            external
          />

          {/* PAN Services */}
          <MenuGroup title="PAN CARD SERVICES" imgSrc="/images/panlogoimage.png">
            <MenuItem to="/services/new-pan-apply">Apply</MenuItem>
            <MenuItem to="/services/new-pan-apply/list">List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/new-pan">Admin List</MenuItem>}
          </MenuGroup>
          <MenuGroup title="INSTANT PAN FIND" imgSrc="/images/panlogoimage.png">
            <MenuItem to="/services/pan-aadhaar-link">ADHAR TO PAN FIND</MenuItem>
            <MenuItem to="/services/pan-aadhaar-link/list">PAN–Aadhaar Link List</MenuItem>
            <MenuItem to="/services/mobile-to-pan">Mobile To PAN</MenuItem>
            <MenuItem to="/services/mobile-to-pan/list">Mobile To PAN List</MenuItem>
            <MenuItem to="/services/pan-find/list">PAN Details List</MenuItem>
            <MenuItem to="/services/pan-by-gst">PAN by GST Number</MenuItem>
            <MenuItem to="/services/pan-by-gst/list">GST PAN List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/pan-find">Admin List</MenuItem>}
          </MenuGroup>
          <MenuGroup title="PAN MANUAL PDF" imgSrc="/images/panlogoimage.png">
            <MenuItem to="/services/pan-manual">New Apply</MenuItem>
            <MenuItem to="/services/pan-manual/list">List</MenuItem>
          </MenuGroup>
          <MenuGroup title="PAN TO AADHAAR FIND" imgSrc="/images/panlogoimage.png">
            <MenuItem to="/services/pan-to-uid">New Apply</MenuItem>
            <MenuItem to="/services/pan-to-uid/list">List</MenuItem>
          </MenuGroup>
          <DirectLink to="/services/pan-find" icon="bx-id-card" title="PAN DETAILS VERIFY" />

          {/* Aadhaar */}
          <MenuGroup title="AADHAAR ADVANCE BIO-METRIC" imgSrc="/images/aadharlogo.png">
            <MenuItem to="/services/aadhaar-advance">Biometric Scan</MenuItem>
            <MenuItem to="/services/aadhaar-advance/list">List</MenuItem>
          </MenuGroup>
          <MenuGroup title="AADHAAR NO. TO PDF" imgSrc="/images/aadharlogo.png">
            <MenuItem to="/services/aadhaar-pdf">Instant</MenuItem>
            <MenuItem to="/services/aadhaar-pdf/list">List</MenuItem>
          </MenuGroup>
          <MenuGroup title="MANUAL AADHAAR PDF" imgSrc="/images/aadharlogo.png">
            <MenuItem to="/services/aadhaar-manual">New Apply</MenuItem>
            <MenuItem to="/services/aadhaar-manual/list">List</MenuItem>
          </MenuGroup>
          <MenuGroup title="EID TO AADHAAR NO." imgSrc="/images/aadharlogo.png">
            <MenuItem to="/services/eid-to-aadhaar">New Apply</MenuItem>
            <MenuItem to="/services/eid-to-aadhaar/list">List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/eid-aadhaar">Admin List</MenuItem>}
          </MenuGroup>
          <DirectLink to="https://myaadhaar.uidai.gov.in/genricDownloadAadhaar/en" imgSrc="/images/aadharlogo.png" title="Aadhaar Download by OTP" />

          {/* Driving Licence */}
          <MenuGroup title="INSTANT DL PDF FIND" imgSrc="/images/chnallogo.png">
            <MenuItem to="/services/dl-find">New Apply</MenuItem>
            <MenuItem to="/services/dl-find/list">List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/dl-pdf">Admin List</MenuItem>}
          </MenuGroup>
          <DirectLink to="https://sarathi.parivahan.gov.in/sarathiservice/stateSelection.do" icon="bx-id-card" title="New DL Apply" />
          <MenuGroup title="INSTANT CHALLAN FIND" imgSrc="/images/chnallogo.png">
            <MenuItem to="/services/vehicle-challan">Challan Find</MenuItem>
            <MenuItem to="/services/vehicle-challan/list">Challan History</MenuItem>            </MenuGroup>

          {/* Vehicle */}
          <DirectLink to="https://echallan.parivahan.gov.in/index/accused-challan" imgSrc="/images/rtovihical.png" title="Vehicle Details Check" />
          <MenuGroup title="INSTANT RC FIND" imgSrc="/images/rtovihical.png">
            <MenuItem to="/services/rc-find">New Apply</MenuItem>
            <MenuItem to="/services/rc-find/list">List</MenuItem>
            <MenuItem to="/services/mobile-to-rc">Mobile To RC</MenuItem>
            <MenuItem to="/services/mobile-to-rc/list">Mobile To RC List</MenuItem>            
            <MenuItem to="/rc-owner-history">RC Owner History</MenuItem>
            <MenuItem to="/rc-owner-history/list">RC Owner List</MenuItem>


          </MenuGroup>

          {/* Voter */}
          <MenuGroup title="ORIGINAL VOTER PDF" imgSrc="/images/voterlogoimage.png">
            <MenuItem to="/services/voter-basic">Basic Voter Details find</MenuItem>
            <MenuItem to="/services/voter-original/list">List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/voter">Admin List</MenuItem>}
          </MenuGroup>
          <MenuGroup title="VOTER ID VERIFICATION" imgSrc="/images/voterlogoimage.png">
            <MenuItem to="/services/voter-id-verify">Verify Voter ID</MenuItem>              
            <MenuItem to="/services/voter-id-verify/list">Voter ID History</MenuItem>         
          </MenuGroup>
          <MenuGroup title="VOTER MOBILE NO. LINK" imgSrc="/images/voterlogoimage.png">
            <MenuItem to="/services/voter-mobile-link">Apply</MenuItem>
            <MenuItem to="/services/voter-mobile-link/list">List</MenuItem>
          </MenuGroup>
          {/* <MenuGroup title="ADVANCE VOTER PDF" imgSrc="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRjax-0Odetd3hVSacJU-iuIJn0s-t8i4o4V1EkQw0Izlz8-2ZO6PSxshbQJQ2gyqdCjHk&usqp=CAU">
            <MenuItem to="/services/voter-advance">Apply</MenuItem>
            <MenuItem to="/services/voter-advance/list">List</MenuItem>
          </MenuGroup> */}
          {/* <MenuGroup title="VOTER MANUAL PDF" imgSrc="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRjax-0Odetd3hVSacJU-iuIJn0s-t8i4o4V1EkQw0Izlz8-2ZO6PSxshbQJQ2gyqdCjHk&usqp=CAU">
            <MenuItem to="/services/voter-manual">New Apply</MenuItem>
            <MenuItem to="/services/voter-manual/list">List</MenuItem>
          </MenuGroup> */}

          {/* Ration */}
          <MenuGroup title="AADHAAR TO RATION PDF" imgSrc="/images/aadharlogo.png">
            <MenuItem to="/services/uid-ration">Instant</MenuItem>
            <MenuItem to="/services/uid-ration/list">List</MenuItem>
            <MenuItem to="/services/aadhaar-ration-manual">Manual</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/aadhaar-ration">Admin List</MenuItem>}
          </MenuGroup>
          <MenuGroup title="RATION CARD PDF" imgSrc="/images/rationpdf1.jpg">
            <MenuItem to="/services/ration-card">New Apply</MenuItem>
            <MenuItem to="/services/ration-card/list">List</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/ration">Admin List</MenuItem>}
          </MenuGroup>
          <MenuGroup title="RATION TO AADHAAR NO." imgSrc="/images/rationtoadhaar.jpg">
            <MenuItem to="/services/ration-to-aadhaar">New Apply</MenuItem>
            <MenuItem to="/services/ration-to-aadhaar/list">List</MenuItem>
          </MenuGroup>

          {/* Ayushman */}
          <MenuGroup title="INSTANT AYUSHMAN CARD" imgSrc="/images/ayushman.jpg">
            <MenuItem to="/services/ayushman-find">New Apply</MenuItem>
            {isAdmin && <MenuItem to="/admin/reports/ayushman">Admin List</MenuItem>}
          </MenuGroup>

          {/* Job Card */}
          <MenuGroup title="INSTANT JOB CARD FIND" imgSrc="/images/jobcard.png">
            <MenuItem to="/services/job-card" badge="NEW">New Apply</MenuItem>
            <MenuItem to="/services/job-card/list">List</MenuItem>
          </MenuGroup>

          <div className="sidebar-section-label">Account</div>

          {/* Wallet */}
          <MenuGroup title="Wallet Management" imgSrc="/images/wallet.png">
            <MenuItem to="/wallet">Add Balance</MenuItem>
            <MenuItem to="/wallet/history">Wallet History</MenuItem>
          </MenuGroup>

          {/* Refer & Earn */}
          <DirectLink to="/referral" imgSrc="/images/referlogo.png" title="Refer and Earn" />
        </ul>
      </div>

      {/* ── Footer Balance ── */}
      <div className="sidebar-footer">
        <div className="sidebar-footer-balance">
          <i className="bx bx-wallet" style={{ color: '#60a5fa', fontSize: 18 }}></i>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sf-bal-label">Wallet Balance</div>
            <div className="sf-bal-amount">₹{balance}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
