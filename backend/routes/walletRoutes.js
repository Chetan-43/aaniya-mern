const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { wallet } = require('../controllers/extraControllers');

// All wallet routes require login
router.use(verifyToken);

/* ── User routes ── */
router.get('/history',            wallet.getHistory);
router.post('/topup',             wallet.initiateTopup);

// UPI QR routes
router.get('/upi-info',           wallet.getUpiInfo);        // static QR (no amount)
router.get('/upi-qr',             wallet.getUpiQR);          // JSON with base64 QR + amount
router.get('/upi-qr.png',         wallet.getUpiQRImage);     // raw PNG image
router.post('/manual-topup',      wallet.manualTopupRequest); // user submits UTR after paying

/* ── Admin-only routes ── */
router.get('/list',               requireAdmin, wallet.getWalletList);
router.get('/pending-manual',     requireAdmin, wallet.getPendingManual);
router.post('/approve-manual/:id',requireAdmin, wallet.approveManualTopup);

module.exports = router;
