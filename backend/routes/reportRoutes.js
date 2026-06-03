const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { reports } = require('../controllers/extraControllers');

router.use(verifyToken);
router.get('/pan-find',       reports.panFind);
router.get('/wallet-history', reports.walletHistory);
router.get('/contact',        requireAdmin, reports.contactMessages);

module.exports = router;
