/**
 * authController.js  (UPDATED)
 * — Forgot Password: secure email link (not WhatsApp plain-text password)
 * — All WhatsApp replaced with emailService
 */

const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const crypto   = require('crypto');
const UserModel = require('../models/userModel');
const { sendEmail, sendEmailNotification, emailTemplates } = require('../services/emailService');
const pool     = require('../config/db');

const signToken = (user) => jwt.sign(
  { id: user.id, phone: user.phone, type: user.type },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
);

/* POST /api/auth/login */
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ success: false, message: 'Phone/email and password required' });

    const user = await UserModel.findByCredential(username);
    if (!user)
      return res.status(401).json({ success: false, message: 'Email or Phone is not registered!' });

    if (String(user.status) !== '1')
      return res.status(403).json({ success: false, message: 'Your account is not active. Contact the team!' });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ success: false, message: 'Incorrect password. Please enter a valid password!' });

    const token = signToken(user);

    // Non-blocking email notification
    if (user.email) {
      sendEmailNotification('loginSuccess', user.name, user.email).catch(() => {});
    }

    return res.json({
      success: true, message: 'Login successful', token,
      user: { id: user.id, name: user.name, phone: user.phone, email: user.email,
              type: user.type, balance: user.balance, status: user.status },
    });
  } catch (err) {
    console.error('login:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* POST /api/auth/register */
exports.register = async (req, res) => {
  try {
    const { name, email, phone, password, cpassword, usertype, ref } = req.body;

    if (!name || !phone || !password || !usertype)
      return res.status(400).json({ success: false, message: 'All required fields must be filled' });

    if (['admin','Admin','ADMIN'].includes(usertype))
      return res.status(400).json({ success: false, message: 'Invalid account type selected' });

    if (password !== cpassword)
      return res.status(400).json({ success: false, message: 'Confirm password does not match!' });

    if (password.length < 4)
      return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });

    const exists = await UserModel.exists(phone, email);
    if (exists)
      return res.status(409).json({ success: false, message: 'Your Email or Phone Already Exists!' });

    const [[settings]] = await pool.query('SELECT ret_reg_fee, dist_reg_fee, ref_bal FROM settings WHERE id=1');
    let amount = 1;
    if (usertype === 'retailer')    amount = 149 ;
    if (usertype === 'distributor') amount =299 ;
    if (usertype === 'whitelabel')  amount = 999;

    const orderId        = 'AHK_' + Math.floor(Math.random() * 900000 + 100000);
    const hashedPassword = await bcrypt.hash(password, 10);

    let refCode = '';
    if (ref) {
      try { refCode = Buffer.from(ref, 'base64').toString('utf8'); } catch { refCode = ref; }
    }

    await UserModel.create({ name, phone, email, password: hashedPassword, type: usertype, referredBy: refCode, orderId });

    if (refCode) {
      const refBal = settings?.ref_bal || 0;
      const txnNo  = 'REF' + Math.floor(Math.random() * 90000 + 10000);
      await pool.query(
        `INSERT INTO referal (phone, referred_by, txn_no, referral_balance, status) VALUES (?, ?, ?, ?, '1')`,
        [phone, refCode, txnNo, refBal]
      );
    }

    const host = req.get('host') || process.env.APP_DOMAIN || 'nsdlpanpdffind.xyz';

    // Welcome email to user
    if (email) {
      const tmpl = emailTemplates.registration(name, phone, password, host);
      sendEmail(email, tmpl.subject, tmpl.html).catch(() => {});
    }

    // Alert admin about new registration
    sendEmailNotification('adminNewRegistration', name, phone, email, usertype, amount).catch(() => {});

    return res.json({ success: true, message: 'Registration successful! You can now login.', orderId, amount });
  } catch (err) {
    console.error('register:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* POST /api/auth/forgot-password — sends secure email reset link */
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ success: false, message: 'Email address is required' });

    const user = await UserModel.findByCredential(email);
    if (!user)
      return res.status(404).json({ success: false, message: 'No account found with this email address!' });

    if (!user.email)
      return res.status(400).json({ success: false, message: 'No email address linked to this account. Contact support.' });

    if (String(user.status) !== '1')
      return res.status(403).json({ success: false, message: 'Your account is not active. Contact the team!' });

    // Generate secure random token
    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store reset token (upsert)
    await pool.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expires_at = VALUES(expires_at)`,
      [user.id, tokenHash, expiresAt]
    );

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl    = `${frontendUrl}/reset-password?token=${rawToken}&id=${user.id}`;

    sendEmailNotification('passwordResetLink', user.name, user.email, resetUrl).catch(() => {});

    // Always return the same message to prevent email enumeration
    return res.json({ success: true, message: 'Password reset link sent to your email. Please check your inbox.' });
  } catch (err) {
    console.error('forgotPassword:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* POST /api/auth/reset-password — user submits new password from the email link */
exports.resetPassword = async (req, res) => {
  try {
    const { token, userId, newPassword, confirmPassword } = req.body;

    if (!token || !userId || !newPassword)
      return res.status(400).json({ success: false, message: 'Token, user ID and new password are required' });

    if (newPassword !== confirmPassword)
      return res.status(400).json({ success: false, message: 'Passwords do not match' });

    if (newPassword.length < 4)
      return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const [[record]] = await pool.query(
      `SELECT * FROM password_resets WHERE user_id = ? AND token_hash = ? AND expires_at > NOW() LIMIT 1`,
      [userId, tokenHash]
    );

    if (!record)
      return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired. Please request a new one.' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await UserModel.updatePassword(userId, hashed);
    await pool.query(`DELETE FROM password_resets WHERE user_id = ?`, [userId]);

    return res.json({ success: true, message: 'Password reset successfully! You can now log in.' });
  } catch (err) {
    console.error('resetPassword:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* GET /api/auth/profile */
exports.getProfile = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, user });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* PUT /api/auth/change-password */
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword)
      return res.status(400).json({ success: false, message: 'Both old and new password required' });

    const [[user]] = await pool.query(`SELECT password FROM users WHERE id = ?`, [req.user.id]);
    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match)
      return res.status(401).json({ success: false, message: 'Old password is incorrect' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await UserModel.updatePassword(req.user.id, hashed);
    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};



/* ─────────────────────────────────────────────────────────
   POST /api/auth/upgrade
   Upgrade user plan: retailer → distributor → whitelabel
───────────────────────────────────────────────────────── */
exports.upgrade = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const phone   = req.user.phone;         // consistent with serviceController
    const { newType } = req.body;

    /* ── Validate requested plan ── */
    const allowed = ['distributor', 'whitelabel'];
    if (!allowed.includes(newType)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    /* ── Fetch user with row lock ── */
    const [[user]] = await conn.query(
      `SELECT id, phone, name, type, balance FROM users WHERE phone = ? FOR UPDATE`,
      [phone]
    );
    if (!user) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const currentType = user.type?.toLowerCase();

    /* ── Validate upgrade path ── */
    if (currentType === 'admin') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Admin cannot upgrade plan' });
    }
    if (currentType === 'whitelabel') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Already on highest plan' });
    }
    if (currentType === 'distributor' && newType === 'distributor') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Already a Distributor' });
    }
    if (currentType === 'retailer' && newType === 'whitelabel') {
      // allow retailer to jump straight to whitelabel — no restriction
    }

    /* ── Get price from settings ── */
    const [[settings]] = await conn.query(`SELECT * FROM settings WHERE id = 1`);
    let price = 999;
    if (newType === 'distributor') price = parseFloat(settings?.dist_reg_fee  || 299);
    if (newType === 'whitelabel')  price = parseFloat(settings?.white_reg_fee || 999);

    /* ── Check balance ── */
    const oldBalance = parseFloat(user.balance);
    if (oldBalance < price) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Need ₹${price}, Available ₹${oldBalance.toFixed(2)}`,
      });
    }

    const newBalance = oldBalance - price;

    /* ── Deduct balance ── */
    await conn.query(
      `UPDATE users SET balance = balance - ?, type = ? WHERE phone = ?`,
      [price, newType, phone]
    );

    /* ── Log to wallethistory (same as serviceController) ── */
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, ?, '1', 'Debit')`,
      [phone, price, newBalance, `Plan Upgrade: ${currentType} → ${newType}`]
    );

    await conn.commit();

    return res.json({
      success:    true,
      message:    `Successfully upgraded to ${newType}`,
      data: {
        old_type:    currentType,
        new_type:    newType,
        fee:         price,
        old_balance: oldBalance,
        new_balance: newBalance,
      },
    });

  } catch (err) {
    await conn.rollback();
    console.error('upgrade:', err);
    return res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  } finally {
    conn.release();
  }
};