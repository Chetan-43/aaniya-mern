const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const {
  createPayment,
  pollStatus,
  imbCallback,
  checkStatus,
} = require('../controllers/imbPaymentController');

/* ── User: create and poll ── */
router.post('/create',           verifyToken, createPayment);
router.get('/poll',              verifyToken, pollStatus);

/* ── Callback: PUBLIC (called by IMB gateway server) ── */
router.post('/callback',         imbCallback);
router.get('/callback',          imbCallback);

/* ── Admin: force-check any order ── */
router.get('/status/:orderId',   verifyToken, requireAdmin, checkStatus);

module.exports = router;
