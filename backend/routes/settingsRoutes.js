/* settingsRoutes.js */
const r1 = require('express').Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { settings } = require('../controllers/extraControllers');
r1.get('/',  verifyToken, requireAdmin, settings.get);
r1.put('/',  verifyToken, requireAdmin, settings.update);
module.exports = r1;
