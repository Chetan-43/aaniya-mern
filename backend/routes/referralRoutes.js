const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const { referral } = require('../controllers/extraControllers');

router.get('/my-referrals', verifyToken, referral.getMyReferrals);

module.exports = router;
