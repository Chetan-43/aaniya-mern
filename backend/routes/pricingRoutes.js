const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { pricing } = require('../controllers/extraControllers');

router.get('/',                   verifyToken, pricing.getAll);
router.put('/',                   verifyToken, requireAdmin, pricing.updateBulk);
router.put('/:service_name',      verifyToken, requireAdmin, pricing.updateOne);

module.exports = router;
