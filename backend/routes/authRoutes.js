const router = require('express').Router();
const auth   = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

router.post('/login',           auth.login);
router.post('/register',        auth.register);
router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password',  auth.resetPassword);   // NEW — secure email link reset
router.get('/profile',          verifyToken, auth.getProfile);
router.put('/change-password',  verifyToken, auth.changePassword);
router.post('/upgrade',         verifyToken, auth.upgrade);

module.exports = router;
