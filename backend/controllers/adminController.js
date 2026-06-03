/**
 * adminController.js  (UPDATED)
 * — WhatsApp replaced with emailService
 * — loginAsUser stores adminToken for "Back to Admin" feature
 * — createUser sends email to new user
 * — balanceTransfer sends email notifications
 */

const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const UserModel  = require('../models/userModel');
const WalletModel = require('../models/walletModel');
const { sendEmail, sendEmailNotification, emailTemplates } = require('../services/emailService');
const pool = require('../config/db');

/* GET /api/admin/users */
exports.getUsers = async (req, res) => {
  try {
    const { search, type, status, page = 1, limit = 50 } = req.query;
    const { rows, total } = await UserModel.getAll({ search, type, status, page, limit });
    return res.json({ success: true, users: rows, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* GET /api/admin/users/:id */
exports.getUserById = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, user });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* POST /api/admin/users */
exports.createUser = async (req, res) => {
  try {
    const { name, phone, email, password, type } = req.body;
    if (!name || !phone || !password || !type)
      return res.status(400).json({ success: false, message: 'Name, phone, password and type are required' });

    const userType = req.user.type.toLowerCase() === 'admin' ? type : 'retailer';

    const exists = await UserModel.findByPhone(phone);
    if (exists) return res.status(409).json({ success: false, message: 'Phone already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const userId = await UserModel.createByAdmin({ parent: req.user.phone, name, phone, email, type: userType, password: hashed });

    // Email welcome to new user
    if (email) {
      const tmpl = emailTemplates.userCreated(name, phone, password);
      sendEmail(email, tmpl.subject, tmpl.html).catch(() => {});
    }

    return res.json({ success: true, message: 'User created successfully', userId });
  } catch (err) {
    console.error('createUser:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* PUT /api/admin/users/:id */
exports.updateUser = async (req, res) => {
  try {
    const { name, phone, email, type, balance, status } = req.body;
    await UserModel.update(req.params.id, { name, phone, email, type, balance, status });
    return res.json({ success: true, message: 'User updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* DELETE /api/admin/users/:id */
exports.deleteUser = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.type.toLowerCase() === 'admin')
      return res.status(403).json({ success: false, message: 'Cannot delete admin user' });

    await UserModel.delete(req.params.id);
    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* PATCH /api/admin/users/:id/status */
exports.toggleStatus = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const newStatus = String(user.status) === '1' ? '0' : '1';
    await UserModel.setStatus(req.params.id, newStatus);

    return res.json({
      success: true,
      message: newStatus === '1' ? 'User activated successfully' : 'User banned successfully',
      status: newStatus,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* PUT /api/admin/users/:id/password */
exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 4)
      return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });

    const hashed = await bcrypt.hash(password, 10);
    await UserModel.updatePassword(req.params.id, hashed);
    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/admin/users/:id/login-as
 * Admin impersonates user — returns special impersonation token.
 * Frontend stores the adminToken separately so "Back to Admin" works.
 */
exports.loginAsUser = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Impersonation token carries adminId + impersonated flag
    const token = jwt.sign(
      { id: user.id, phone: user.phone, type: user.type, impersonated: true, adminId: req.user.id },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    // Also return a "resume admin" token so frontend can restore admin session
    const adminResumeToken = jwt.sign(
      { id: req.user.id, phone: req.user.phone, type: req.user.type, isAdminResume: true },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    return res.json({ success: true, token, adminResumeToken, user });
  } catch (err) {
    console.error('loginAsUser:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* POST /api/admin/balance-transfer */
exports.balanceTransfer = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { username, txn_type, purpose, amount } = req.body;
    if (!username || !txn_type || !purpose || !amount)
      return res.status(400).json({ success: false, message: 'All fields required' });

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0)
      return res.status(400).json({ success: false, message: 'Invalid amount' });

    const [[user]] = await conn.query(
      `SELECT * FROM users WHERE phone = ? OR email = ? LIMIT 1`, [username, username]
    );
    if (!user) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'No user found with this email or phone' });
    }

    let newBalance;
    if (txn_type === 'credit') {
      newBalance = parseFloat(user.balance) + numAmount;
      await conn.query(`UPDATE users SET balance = balance + ? WHERE phone = ? OR email = ?`, [numAmount, username, username]);
    } else if (txn_type === 'debit') {
      if (parseFloat(user.balance) < numAmount) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Insufficient balance' });
      }
      newBalance = parseFloat(user.balance) - numAmount;
      await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ? OR email = ?`, [numAmount, username, username]);
    } else {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Invalid transaction type' });
    }

    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', ?)`,
      [user.phone, numAmount, newBalance, purpose, txn_type]
    );

    await conn.commit();

    // Email notification to user
    if (user.email) {
      if (txn_type === 'credit') {
        sendEmailNotification('walletCredit', user.name, user.email, numAmount, purpose, newBalance).catch(() => {});
      } else {
        sendEmailNotification('walletDebit', user.name, user.email, numAmount, purpose, newBalance).catch(() => {});
      }
    }

    return res.json({
      success: true,
      message: `Amount ${txn_type === 'credit' ? 'credited' : 'debited'} successfully!`,
      newBalance,
      user: { name: user.name, phone: user.phone, balance: newBalance },
    });
  } catch (err) {
    await conn.rollback();
    console.error('balanceTransfer:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

/* GET /api/admin/dashboard */
exports.getDashboard = async (req, res) => {
  try {
    const [[{ totalUsers }]]    = await pool.query(`SELECT COUNT(*) AS totalUsers FROM users WHERE type NOT IN ('admin','Admin','ADMIN')`);
    const [[{ activeUsers }]]   = await pool.query(`SELECT COUNT(*) AS activeUsers FROM users WHERE status = '1' AND type NOT IN ('admin','Admin','ADMIN')`);
    const [[{ retailers }]]     = await pool.query(`SELECT COUNT(*) AS retailers FROM users WHERE type = 'retailer'`);
    const [[{ distributors }]]  = await pool.query(`SELECT COUNT(*) AS distributors FROM users WHERE type = 'distributor'`);
    const [[{ totalBalance }]]  = await pool.query(`SELECT COALESCE(SUM(balance),0) AS totalBalance FROM users`);
    const [[{ todayRegs }]]     = await pool.query(`SELECT COUNT(*) AS todayRegs FROM users WHERE DATE(STR_TO_DATE(date,'%d-%m-%Y')) = CURDATE()`);
    const [[{ totalTxns }]]     = await pool.query(`SELECT COUNT(*) AS totalTxns FROM wallethistory`);
    const [[{ totalCredited }]] = await pool.query(`SELECT COALESCE(SUM(amount),0) AS totalCredited FROM wallethistory WHERE type='credit'`);
    const [[{ pendingPayments }]] = await pool.query(`SELECT COUNT(*) AS pendingPayments FROM wallet WHERE status='pending'`);

    const [recentUsers] = await pool.query(
      `SELECT id, name, phone, type, balance, date FROM users WHERE type NOT IN ('admin','Admin','ADMIN') ORDER BY id DESC LIMIT 5`
    );
    const [recentTxns] = await pool.query(
      `SELECT w.*, u.name AS user_name FROM wallethistory w LEFT JOIN users u ON u.phone = w.userid ORDER BY w.id DESC LIMIT 5`
    );
    const [notifications] = await pool.query(
      `SELECT * FROM notification WHERE status='1' ORDER BY id DESC LIMIT 5`
    );

    return res.json({
      success: true,
      stats: { totalUsers, activeUsers, retailers, distributors, totalBalance, todayRegs, totalTxns, totalCredited, pendingPayments },
      recentUsers, recentTxns, notifications,
    });
  } catch (err) {
    console.error('getDashboard:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* GET /api/admin/my-users */
exports.getMyUsers = async (req, res) => {
  try {
    const users = await UserModel.getMyUsers(req.user.phone);
    return res.json({ success: true, users });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* GET /api/admin/pending-manual-users */
exports.getPendingManualUsers = async (req, res) => {
  try {
    const [users] = await pool.query(`SELECT * FROM users WHERE status = '0' ORDER BY id DESC`);
    return res.json({ success: true, users });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
