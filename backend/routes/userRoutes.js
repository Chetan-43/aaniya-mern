const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const auth   = require('../controllers/authController');

// All authenticated routes
router.use(verifyToken);
router.get('/profile',          auth.getProfile);
router.put('/change-password',  auth.changePassword);

module.exports = router;
