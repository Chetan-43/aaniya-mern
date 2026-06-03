const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const upi = require('../controllers/upiController');

// User routes
router.get('/qr',            verifyToken, upi.generateQR);
router.post('/submit-utr',   verifyToken, upi.submitUTR);
router.get('/my-requests',   verifyToken, upi.getMyRequests);

// Admin routes
router.get('/requests',      verifyToken, requireAdmin, upi.getRequests);
router.post('/approve/:id',  verifyToken, requireAdmin, upi.approveRequest);
router.post('/reject/:id',   verifyToken, requireAdmin, upi.rejectRequest);

module.exports = router;
