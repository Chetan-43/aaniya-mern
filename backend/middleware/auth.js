const jwt  = require('jsonwebtoken');
const pool = require('../config/db');

/**
 * verifyToken – attaches req.user from JWT
 */
const verifyToken = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const token   = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [[user]] = await pool.query(
      `SELECT id, name, phone, email, type, balance, status, parent
       FROM users WHERE id = ? LIMIT 1`,
      [decoded.id]
    );

    if (!user) return res.status(401).json({ success: false, message: 'User not found' });

    if (String(user.status) !== '1') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Contact support.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

/**
 * requireAdmin – must be used AFTER verifyToken
 */
const requireAdmin = (req, res, next) => {
  if ((req.user?.type || '').toLowerCase() !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

/**
 * requireAdminOrSelf – admin OR the user accessing their own resource
 */
const requireAdminOrSelf = (req, res, next) => {
  const isAdmin = (req.user?.type || '').toLowerCase() === 'admin';
  const isSelf  = String(req.user?.id) === String(req.params.id);
  if (!isAdmin && !isSelf) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  next();
};

module.exports = { verifyToken, requireAdmin, requireAdminOrSelf };
