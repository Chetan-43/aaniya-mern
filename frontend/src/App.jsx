import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout
import MainLayout from './components/common/MainLayout';

// Auth pages (no layout)
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';    // NEW
import RegisterPrice from './pages/auth/RegisterPrice';
import RegistrationPage from './pages/auth/RegistrationPage';     // UPDATED (QR payment)

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import UsersList from './pages/admin/UsersList';
import BalanceTransfer from './pages/admin/BalanceTransfer';
import SettingsPage from './pages/admin/SettingsPage';
import PricingPage from './pages/admin/PricingPage';
import NotificationsPage from './pages/admin/NotificationsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';   // NEW

// User pages
import { WalletPage, WalletHistoryPage } from './pages/user/WalletPages';
import ImbPaymentPage from './pages/user/ImbPaymentPage';
import ReferralPage from './pages/user/ReferralPage';
import ProfilePage from './pages/user/ProfilePage';

// Service pages
import { PanFindPage, PanFindListPage } from './pages/services/PanFindPages';
import {
  VehicleCheckPage,
  DLFindPage,
  RationCardPage,
  AyushmanFindPage,
  PanDetailsVerifyPage,
} from './pages/services/GenericServicePages';

import { PanAadhaarLinkPage } from './pages/services/PanAadhaarLinkPage';

import { SearchPanNoPage } from './pages/admin/SearchPanNoPages';
import { SearchPanNoListPage } from './pages/admin/SearchPanNoPages';
import { AdminSearchPanNoList } from './pages/admin/SearchPanNoPages';

import { AadharManualPage, AadharManualListPage, AadharPrintPage, } from './pages/services/AadharManualPages';
import { MobileToRCPage, MobileToPANPage, VehicleChallanPage } from './pages/services/MobileRCPanChallanPages';
import UpgradePage from './pages/user/UpgradePage';

import VoterIdVerify from './pages/services/VoterIdVerify';
import RcOwnerHistory from './pages/services/RcOwnerHistory';

import {
  PanAadhaarLinkListPage,
  MobileToRCListPage,
  MobileToPANListPage,
  VehicleChallanListPage,
  VoterIdVerifyListPage,
  RcOwnerHistoryListPage,
} from './pages/services/ServiceListPages';

// Add inside <Routes>:

import { PanByGstPage, PanByGstListPage } from './pages/services/PanByGstPage';



// Guards
import { ProtectedRoute, AdminRoute } from './utils/ProtectedRoute';

// Impersonation banner — shown whenever admin is logged in as a user
import HomePage from './pages/HomePage';

/* Redirect root based on auth + role */
const RootRedirect = () => {
  const { user } = useAuth();
  if (!user) return <HomePage />;
  return <Navigate to="/dashboard" replace />;
};

/* 404 */
const NotFound = () => (
  <div style={{ minHeight: '100vh', background: '#14191e', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
    <div style={{ fontSize: 100, fontWeight: 900, lineHeight: 1, color: '#0d6efd' }}>404</div>
    <h4 className="mt-3 mb-2">Page Not Found</h4>
    <p style={{ color: '#8fa3bf' }}>The page you're looking for doesn't exist.</p>
    <a href="/dashboard" className="btn btn-primary mt-3" style={{ borderRadius: 10 }}>
      Go to Dashboard
    </a>
  </div>
);

/* Placeholder for pages not yet built */
const ComingSoon = ({ title = 'Coming Soon' }) => (
  <div className="text-center py-5">
    <i className="bx bx-time-five" style={{ fontSize: 60, color: '#0d6efd' }} />
    <h4 className="mt-3 fw-bold">{title}</h4>
    <p className="text-muted">This service page is under development.</p>
    <a href="/home" className="btn btn-outline-primary">← Back to home</a>
  </div>
);

export default function App() {
  return (
    <>

      <Routes>
        {/* ── Root redirect ── */}
        <Route path="/" element={<RootRedirect />} />

        {/* ── Public (no sidebar layout) ── */}
        <Route path="/home" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />   {/* NEW */}
        <Route path="/registerprice" element={<RegisterPrice />} />
        <Route path="/register" element={<RegistrationPage />} />

        {/* ── Authenticated (all roles — sidebar layout) ── */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>

          {/* Dashboard */}
          <Route path="/dashboard" element={<AdminDashboard />} />

          {/* Profile / common */}
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/referral" element={<ReferralPage />} />
          <Route path="/training" element={<ComingSoon title="Training Videos" />} />

          {/* Wallet */}
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/wallet/pay" element={<ImbPaymentPage />} />
          <Route path="/wallet/history" element={<WalletHistoryPage />} />

          {/* ── Admin routes ── */}
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><UsersList /></AdminRoute>} />
          <Route path="/admin/users/add" element={<AdminRoute><UsersList /></AdminRoute>} />
          <Route path="/admin/users/pending" element={<AdminRoute><UsersList /></AdminRoute>} />
          <Route path="/admin/balance-transfer" element={<AdminRoute><BalanceTransfer /></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><SettingsPage /></AdminRoute>} />
          <Route path="/admin/pricing" element={<AdminRoute><PricingPage /></AdminRoute>} />
          <Route path="/admin/notifications" element={<AdminRoute><NotificationsPage /></AdminRoute>} />
          <Route path="/admin/payments" element={<AdminRoute><AdminPaymentsPage /></AdminRoute>} />  {/* NEW */}
          <Route path="/admin/commission" element={<AdminRoute><ComingSoon title="Set Commission" /></AdminRoute>} />
          <Route path="/admin/logo-update" element={<AdminRoute><ComingSoon title="Logo Update" /></AdminRoute>} />
          <Route path="admin/reports/new-pan" element={<AdminRoute><AdminSearchPanNoList /></AdminRoute>} />

          {/* Admin reports */}
          <Route path="/admin/reports/pan-find" element={<AdminRoute><PanFindListPage /></AdminRoute>} />
          <Route path="/admin/reports/*" element={<AdminRoute><ComingSoon title="Admin Report" /></AdminRoute>} />

          {/* ── Service pages ── */}
          <Route path="/services/pan-find" element={<PanFindPage />} />
          <Route path="/services/pan-find/list" element={<PanFindListPage />} />
          <Route path="/services/pan-details-verify" element={<PanDetailsVerifyPage />} />
          <Route path="/services/pan-manual" element={<ComingSoon title="PAN Manual PDF" />} />
          <Route path="/services/pan-manual/list" element={<ComingSoon title="PAN Manual List" />} />
          <Route path="/services/pan-to-uid" element={<ComingSoon title="PAN to UID Aadhaar" />} />
          <Route path="/services/pan-to-uid/list" element={<ComingSoon title="PAN to UID List" />} />
          <Route path="/services/new-pan-apply" element={<SearchPanNoPage />} />
          <Route path="/services/new-pan-apply/list" element={<SearchPanNoListPage />} />
          <Route path="/services/aadhaar-advance" element={<ComingSoon title="Aadhaar Advance Biometric" />} />
          <Route path="/services/aadhaar-advance/list" element={<ComingSoon title="Aadhaar Advance List" />} />
          <Route path="/services/aadhaar-pdf" element={<ComingSoon title="Aadhaar No to PDF" />} />
          <Route path="/services/aadhaar-pdf/list" element={<ComingSoon title="Aadhaar PDF List" />} />
          <Route path="/services/aadhaar-manual" element={<AadharManualPage />} />
          <Route path="/services/aadhaar-manual/list" element={<AadharManualListPage />} />
          <Route path="/services/aadhaar-otp-download" element={<ComingSoon title="Aadhaar OTP Download" />} />
          <Route path="/services/eid-to-aadhaar" element={<ComingSoon title="EID to Aadhaar" />} />
          <Route path="/services/eid-to-aadhaar/list" element={<ComingSoon title="EID to Aadhaar List" />} />
          <Route path="/services/dl-find" element={<DLFindPage />} />
          <Route path="/services/dl-find/list" element={<ComingSoon title="DL Find List" />} />
          <Route path="/services/new-dl-apply" element={<ComingSoon title="New DL Apply" />} />
          <Route path="/services/challan-find" element={<ComingSoon title="Challan Find" />} />
          <Route path="/services/vehicle-check" element={<VehicleCheckPage />} />
          <Route path="/services/rc-find" element={<ComingSoon title="RC Find" />} />
          <Route path="/services/rc-find/list" element={<ComingSoon title="RC Find List" />} />
          <Route path="/services/voter-original" element={<ComingSoon title="Voter Original PDF" />} />
          <Route path="/services/voter-original/list" element={<ComingSoon title="Voter Original List" />} />
          <Route path="/services/new-voter" element={<ComingSoon title="New Voter Apply" />} />
          <Route path="/services/new-voter/list" element={<ComingSoon title="New Voter List" />} />
          <Route path="/services/voter-basic" element={<VoterIdVerify />} />
          <Route path="/services/voter-basic/list" element={<ComingSoon title="Voter Advance List" />} />
          <Route path="/services/voter-manual" element={<ComingSoon title="Voter Manual PDF" />} />
          <Route path="/services/voter-manual/list" element={<ComingSoon title="Voter Manual List" />} />
          <Route path="/services/voter-mobile-link" element={<ComingSoon title="Voter Mobile Link" />} />
          <Route path="/services/voter-mobile-link/list" element={<ComingSoon title="Voter Mobile Link List" />} />
          <Route path="/services/ration-card" element={<RationCardPage />} />
          <Route path="/services/ration-card/list" element={<ComingSoon title="Ration Card List" />} />
          <Route path="/services/uid-ration" element={<ComingSoon title="Aadhaar to Ration" />} />
          <Route path="/services/uid-ration/list" element={<ComingSoon title="Aadhaar Ration List" />} />
          <Route path="/services/aadhaar-ration-manual" element={<ComingSoon title="Aadhaar Ration Manual" />} />
          <Route path="/services/ration-to-aadhaar" element={<ComingSoon title="Ration to Aadhaar" />} />
          <Route path="/services/ration-to-aadhaar/list" element={<ComingSoon title="Ration to Aadhaar List" />} />
          <Route path="/services/ayushman-find" element={<AyushmanFindPage />} />
          <Route path="/services/job-card" element={<ComingSoon title="Job Card Find" />} />
          <Route path="/services/job-card/list" element={<ComingSoon title="Job Card List" />} />
          <Route path="/services/pan-aadhaar-link" element={<PanAadhaarLinkPage />} />
          <Route path="/services/mobile-to-rc" element={<MobileToRCPage />} />
          <Route path="/services/mobile-to-pan" element={<MobileToPANPage />} />
          <Route path="/services/vehicle-challan" element={<VehicleChallanPage />} />
          <Route path="/upgrade" element={<UpgradePage />} />
          <Route path="/rc-owner-history" element={<RcOwnerHistory />} />
          <Route path="/services/rc-owner-history" element={<RcOwnerHistory />} />

          <Route path="/services/pan-aadhaar-link/list" element={<PanAadhaarLinkListPage />} />
          <Route path="/services/mobile-to-rc/list" element={<MobileToRCListPage />} />
          <Route path="/services/mobile-to-pan/list" element={<MobileToPANListPage />} />
          <Route path="/services/vehicle-challan/list" element={<VehicleChallanListPage />} />
          <Route path="/services/voter-id-verify/list" element={<VoterIdVerifyListPage />} />
          <Route path="/rc-owner-history/list" element={<RcOwnerHistoryListPage />} />
          <Route path="/services/pan-by-gst" element={<PanByGstPage />} />
          <Route path="/services/pan-by-gst/list" element={<PanByGstListPage />} />


        </Route>
        <Route path="/services/aadhar-manual/print/:id" element={<AadharPrintPage />} />


        {/* ── 404 ── */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
