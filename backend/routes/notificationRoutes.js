const router = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { notifications } = require('../controllers/extraControllers');

router.get('/active',      verifyToken, notifications.getActive);
router.get('/',            verifyToken, requireAdmin, notifications.getAll);
router.post('/',           verifyToken, requireAdmin, notifications.create);
router.put('/:id',         verifyToken, requireAdmin, notifications.update);
router.delete('/:id',      verifyToken, requireAdmin, notifications.delete);

module.exports = router;
