const router  = require('express').Router();
const payment = require('../controllers/paymentController');

// Public QR endpoints (authenticated via order context — no JWT required for initiation)
router.post('/initiate',          payment.initiateQRPayment);
router.post('/verify',            payment.verifyQRPayment);
router.get('/status/:orderId',    payment.getQRPaymentStatus);

module.exports = router;
