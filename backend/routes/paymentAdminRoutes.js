const router  = require('express').Router();
const payment = require('../controllers/paymentController');
const { verifyToken, requireAdmin } = require('../middleware/auth');

router.use(verifyToken);

// Admin payment management
router.get('/',      requireAdmin, payment.getAllPayments);
router.put('/:id',   requireAdmin, payment.updatePaymentStatus);

module.exports = router;
