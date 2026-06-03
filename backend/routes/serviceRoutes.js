const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const svc = require('../controllers/serviceController');

router.use(verifyToken);

// ── Core eKYC services ────────────────────────────────────
router.post('/pan-find',            svc.panFind);
router.get('/pan-find/list',        svc.panFindList);
router.post('/pan-details-verify',  svc.panDetailsVerify);
router.post('/vehicle-check',       svc.vehicleCheck);
router.post('/dl-find',             svc.dlFind);
router.post('/ration-card',         svc.rationCardFind);
router.post('/ayushman-find',       svc.ayushmanFind);
router.get('/download-history',     svc.downloadHistory);
router.get('/pricing',              svc.getPricing);

// ── PAN–Aadhaar link check ────────────────────────────────
router.post('/pan-aadhaar-link',    svc.panAadhaarLink);

// ── PAN application (user) ────────────────────────────────
router.post('/pan-no/apply',        svc.applyPan);
router.get('/pan-no/list',          svc.userPanList);

// ── PAN application (admin) ───────────────────────────────
router.get('/admin/pan-no/list',        svc.adminPanList);
router.put('/admin/pan-no/update/:id',  svc.updatePan);

// ── Mobile lookups ────────────────────────────────────────
router.post('/mobile-to-rc',        svc.mobileToRC);
router.get('/mobile-to-rc/list',        svc.mobileToRCList);        // ← NEW


router.post('/mobile-to-pan',       svc.mobileToPAN);
router.get('/mobile-to-pan/list',       svc.mobileToPANList);       // ← NEW


// ── Vehicle Challan ───────────────────────────────────────
router.post('/vehicle-challan',     svc.vehicleChallan);
router.get('/vehicle-challan/list',     svc.vehicleChallanList);    // ← NEW


// ── Voter ID ──────────────────────────────────────────────
router.post('/voter-id-verify',         svc.voterIdVerify);
router.get('/voter-id-verify/list',     svc.voterIdVerifyList);

// ── RC Owner History ──────────────────────────────────────
router.post('/rc-owner-history',        svc.rcOwnerHistory);
router.get('/rc-owner-history/list',    svc.rcOwnerHistoryList);

// ── GST → PAN lookup ──────────────────────────────────────
router.post('/pan-by-gst',          svc.panByGST);
router.get('/pan-by-gst/list',      svc.panByGSTList);

// ── PAN–Aadhaar link check ────────────────────────────────
router.post('/pan-aadhaar-link',       svc.panAadhaarLink);
router.get('/pan-aadhaar-link/list',   svc.panAadhaarLinkList);   // ← ADD THIS

module.exports = router;
