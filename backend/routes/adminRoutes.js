const router = require('express').Router();
const admin  = require('../controllers/adminController');
const { verifyToken, requireAdmin } = require('../middleware/auth');

router.use(verifyToken);

// Dashboard (any logged-in)
router.get('/dashboard', requireAdmin, admin.getDashboard);

// Users (admin only)
router.get('/users',                       requireAdmin, admin.getUsers);
router.get('/users/pending-manual',        requireAdmin, admin.getPendingManualUsers);
router.get('/users/my-users',              admin.getMyUsers);
router.get('/users/:id',                   requireAdmin, admin.getUserById);
router.post('/users',                      requireAdmin, admin.createUser);
router.put('/users/:id',                   requireAdmin, admin.updateUser);
router.delete('/users/:id',               requireAdmin, admin.deleteUser);
router.patch('/users/:id/status',         requireAdmin, admin.toggleStatus);
router.put('/users/:id/password',         requireAdmin, admin.resetPassword);
router.post('/users/:id/login-as',        requireAdmin, admin.loginAsUser);
router.post('/balance-transfer',          requireAdmin, admin.balanceTransfer);

module.exports = router;
