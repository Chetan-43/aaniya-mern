const pool = require('../config/db');
const WalletModel = require('../models/walletModel');
const SettingsModel = require('../models/settingsModel');
const { sendWhatsApp, messages } = require('../services/whatsappService');
const { generateUpiQR, generateUpiQRBuffer, getUpiInfo } = require('../services/upiService');
const axios = require('axios');

/* ═══════════════════════════════════════════════════
   WALLET CONTROLLER
═══════════════════════════════════════════════════ */
exports.wallet = {

  /* GET /api/wallet/history */
  getHistory: async (req, res) => {
    try {
      const phone = req.user.phone;
      const isAdmin = req.user.type.toLowerCase() === 'admin';
      const { page = 1, limit = 50 } = req.query;
      const { rows, total } = isAdmin
        ? await WalletModel.getAllHistory({ page, limit })
        : await WalletModel.getHistory(phone, { page, limit });
      return res.json({ success: true, history: rows, total, page: Number(page) });
    } catch (err) {
      console.error('getHistory:', err);
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  },

  /* GET /api/wallet/list  — admin sees all gateway txns */
  getWalletList: async (req, res) => {
    try {
      const { page = 1, limit = 50 } = req.query;
      const { rows, total } = await WalletModel.getWalletList({ page, limit });
      return res.json({ success: true, wallets: rows, total, page: Number(page) });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  },

  /* ─────────────────────────────────────────────────
     GET /api/wallet/upi-info
     Returns UPI ID, payee name, min amount, QR (base64)
     so the frontend can show the QR without an amount
     (user enters amount then pays).
  ───────────────────────────────────────────────── */
  getUpiInfo: async (req, res) => {
    try {
      const info = getUpiInfo();
      // Generate a static QR (no amount — user can enter any amount)
      const { dataUrl, upiLink } = await generateUpiQR({
        note: `${info.appName} Wallet`,
        size: 300,
      });
      return res.json({
        success: true,
        upiId: info.upiId,
        payeeName: info.payeeName,
        minAmount: info.minAmount,
        appName: info.appName,
        support: info.support,
        qrImage: dataUrl,   // base64 PNG — use directly in <img src="...">
        upiLink,             // upi://pay?... — use in an <a href="..."> for mobile
      });
    } catch (err) {
      console.error('getUpiInfo:', err);
      return res.status(500).json({ success: false, message: 'Failed to generate QR' });
    }
  },

  /* ─────────────────────────────────────────────────
     GET /api/wallet/upi-qr?amount=100&order_id=XYZ
     Returns a QR with the amount pre-filled.
     Use this when user has entered an amount.
  ───────────────────────────────────────────────── */
  getUpiQR: async (req, res) => {
    try {
      const { amount, order_id } = req.query;
      const info = getUpiInfo();

      if (amount && Number(amount) < info.minAmount) {
        return res.status(400).json({
          success: false,
          message: `Minimum amount is ₹${info.minAmount}`,
        });
      }

      const orderId = order_id || `${req.user.phone}${Date.now()}`;
      const note = `Wallet Recharge - ${info.appName}`;

      const { dataUrl, upiLink } = await generateUpiQR({
        amount: amount || undefined,
        orderId,
        note,
        size: 320,
      });

      return res.json({
        success: true,
        qrImage: dataUrl,
        upiLink,
        orderId,
        amount: amount || null,
        upiId: info.upiId,
        payeeName: info.payeeName,
      });
    } catch (err) {
      console.error('getUpiQR:', err);
      return res.status(500).json({ success: false, message: 'Failed to generate QR' });
    }
  },

  /* ─────────────────────────────────────────────────
     GET /api/wallet/upi-qr.png?amount=100
     Returns raw PNG image (for embedding as <img src="/api/wallet/upi-qr.png?amount=100">)
  ───────────────────────────────────────────────── */
  getUpiQRImage: async (req, res) => {
    try {
      const { amount, order_id } = req.query;
      const info = getUpiInfo();
      const orderId = order_id || `${req.user.phone}${Date.now()}`;

      const { buffer } = await generateUpiQRBuffer({
        amount: amount || undefined,
        orderId,
        note: `${info.appName} Wallet`,
        size: 320,
      });

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'no-cache');
      return res.send(buffer);
    } catch (err) {
      return res.status(500).json({ success: false, message: 'QR generation failed' });
    }
  },

  /* ─────────────────────────────────────────────────
     POST /api/wallet/manual-topup
     User has paid via UPI QR and submits their UTR number.
     Admin must approve — this just records the pending request.
  ───────────────────────────────────────────────── */
  manualTopupRequest: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const { amount, utr, screenshot_note } = req.body;
      const phone = req.user.phone;
      const info = getUpiInfo();

      if (!amount || Number(amount) < info.minAmount) {
        return res.status(400).json({ success: false, message: `Minimum recharge is ₹${info.minAmount}` });
      }
      if (!utr || utr.trim().length < 6) {
        return res.status(400).json({ success: false, message: 'Enter valid UTR / transaction ID' });
      }

      await conn.beginTransaction();

      // Check if UTR already submitted
      const [[already]] = await conn.query(
        `SELECT id FROM wallet WHERE BANKTXNID = ? LIMIT 1`, [utr.trim()]
      );
      if (already) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'This UTR has already been submitted' });
      }

      const orderId = `MANUPI_${phone}_${Date.now()}`;
      const txnDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

      // Insert as PENDING — admin will approve
      await conn.query(
        `INSERT INTO wallet (txn_id, BANKTXNID, RESPMSG, date, PAYMENTMODE, status, amount, phone)
         VALUES (?, ?, ?, ?, 'upi_qr', 'pending', ?, ?)`,
        [orderId, utr.trim(), screenshot_note || 'Manual UPI QR Payment', txnDate, Number(amount), phone]
      );

      await conn.commit();

      // Notify admin on WhatsApp
      const [[adminUser]] = await pool.query(
        `SELECT phone FROM users WHERE type = 'admin' LIMIT 1`
      );
      if (adminUser?.phone) {
        const adminMsg = `*${process.env.APP_NAME || 'ANIYA ADHAR CENTER'}*\n\n` +
          `💰 *Manual Wallet Request*\n\n` +
          `User: ${phone}\nAmount: ₹${amount}\nUTR: ${utr}\n\n` +
          `Please verify and approve on the admin panel.`;
        sendWhatsApp(adminUser.phone, adminMsg).catch(() => { });
      }

      return res.json({
        success: true,
        message: 'Recharge request submitted! Admin will credit your wallet after verification.',
        orderId,
      });
    } catch (err) {
      await conn.rollback();
      console.error('manualTopupRequest:', err);
      return res.status(500).json({ success: false, message: 'Submission failed' });
    } finally {
      conn.release();
    }
  },

  /* ─────────────────────────────────────────────────
     POST /api/wallet/approve-manual/:id   (Admin only)
     Admin approves a pending manual UPI payment.
  ───────────────────────────────────────────────── */
  approveManualTopup: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { id } = req.params;

      // Get the pending record
      const [[txn]] = await conn.query(
        `SELECT * FROM wallet WHERE id = ? AND status = 'pending' LIMIT 1`, [id]
      );
      if (!txn) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: 'Pending transaction not found' });
      }

      // Credit user balance
      await conn.query(
        `UPDATE users SET balance = balance + ? WHERE phone = ?`, [txn.amount, txn.phone]
      );
      const [[u]] = await conn.query(
        `SELECT balance FROM users WHERE phone = ?`, [txn.phone]
      );

      // Mark approved
      await conn.query(
        `UPDATE wallet SET status = 'success' WHERE id = ?`, [id]
      );

      // Wallet history
      await conn.query(
        `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
         VALUES (?, ?, ?, 'Wallet Topup via UPI QR', '1', 'credit')`,
        [txn.phone, txn.amount, u.balance]
      );

      await conn.commit();

      // Notify user
      const msg = messages.walletTopup(txn.amount, txn.BANKTXNID, new Date().toLocaleString('en-IN'));
      sendWhatsApp(txn.phone, msg).catch(() => { });

      return res.json({
        success: true,
        message: `₹${txn.amount} credited to ${txn.phone}`,
        newBalance: u.balance,
      });
    } catch (err) {
      await conn.rollback();
      console.error('approveManualTopup:', err);
      return res.status(500).json({ success: false, message: 'Approval failed' });
    } finally {
      conn.release();
    }
  },

  /* ─────────────────────────────────────────────────
     GET /api/wallet/pending-manual   (Admin only)
     List all pending manual UPI recharge requests.
  ───────────────────────────────────────────────── */
  getPendingManual: async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT w.*, u.name AS user_name FROM wallet w
         LEFT JOIN users u ON u.phone = w.phone
         WHERE w.status = 'pending' AND w.PAYMENTMODE = 'upi_qr'
         ORDER BY w.id DESC`
      );
      return res.json({ success: true, requests: rows, total: rows.length });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  },

  /* POST /api/wallet/topup — gateway-initiated (original) */
  initiateTopup: async (req, res) => {
    try {
      const { amount } = req.body;
      if (!amount || isNaN(amount) || Number(amount) < 10)
        return res.status(400).json({ success: false, message: 'Minimum recharge amount is ₹10' });

      const orderId = req.user.phone + Math.floor(Math.random() * 90000 + 10000);

      const payload = {
        customer_mobile: req.user.phone,
        user_token: process.env.PAYMENT_USER_TOKEN,
        amount: String(amount),
        order_id: orderId,
        redirect_url: process.env.PAYMENT_CALLBACK_URL,
        remark1: req.user.phone,
        remark2: req.user.phone,
      };

      const { data } = await axios.post(
        `${process.env.PAYMENT_GATEWAY_URL || 'https://myshopgateway.online'}/order/create`,
        payload,
        { timeout: 15000 }
      );

      if (data?.status && data?.result?.payment_url) {
        return res.json({ success: true, paymentUrl: data.result.payment_url, orderId });
      }
      return res.status(400).json({ success: false, message: data?.message || 'Payment gateway error' });
    } catch (err) {
      console.error('initiateTopup:', err.message);
      return res.status(500).json({ success: false, message: 'Payment gateway unavailable' });
    }
  },
};

/* ═══════════════════════════════════════════════════
   PAYMENT GATEWAY CALLBACK
═══════════════════════════════════════════════════ */
exports.paymentCallback = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const orderId = req.body.order_id || req.query.order_id;
    if (!orderId) { await conn.rollback(); return res.status(400).json({ success: false, message: 'order_id required' }); }

    const { data: array } = await axios.post(
      `${process.env.PAYMENT_GATEWAY_URL || 'https://myshopgateway.online'}/order/status`,
      { user_token: process.env.PAYMENT_USER_TOKEN, order_id: orderId },
      { timeout: 15000 }
    );

    if (array?.status !== 'SUCCESS') {
      await conn.rollback();
      return res.json({ success: false, message: array?.message || 'Payment not successful' });
    }

    const puser = array.remark;
    const amt = array.amount;
    const utr = array.utr;
    const txnId = array.orderId;
    const txnDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

    const [[exists]] = await conn.query(`SELECT id FROM wallet WHERE txn_id = ? LIMIT 1`, [txnId]);
    if (exists) { await conn.rollback(); return res.json({ success: true, message: 'Already processed' }); }

    await conn.query(`UPDATE users SET balance = balance + ? WHERE phone = ?`, [amt, puser]);
    const [[u]] = await conn.query(`SELECT balance FROM users WHERE phone = ?`, [puser]);
    await conn.query(
      `INSERT INTO wallet (txn_id, BANKTXNID, RESPMSG, date, PAYMENTMODE, status, amount, phone)
       VALUES (?, ?, ?, ?, 'upi', 'success', ?, ?)`,
      [txnId, utr, array.message, txnDate, amt, puser]
    );
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, 'Wallet Topup via UPI', '1', 'credit')`,
      [puser, amt, u.balance]
    );
    await conn.commit();
    sendWhatsApp(puser, messages.walletTopup(amt, utr, txnDate)).catch(() => { });
    return res.json({ success: true, message: 'Wallet updated', amount: amt, balance: u.balance });
  } catch (err) {
    await conn.rollback();
    console.error('paymentCallback:', err);
    return res.status(500).json({ success: false, message: 'Callback failed' });
  } finally {
    conn.release();
  }
};

/* ═══════════════════════════════════════════════════
   NOTIFICATIONS CONTROLLER
═══════════════════════════════════════════════════ */
exports.notifications = {
  getAll: async (req, res) => { try { const [r] = await pool.query(`SELECT * FROM notification ORDER BY id DESC`); return res.json({ success: true, notifications: r }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
  getActive: async (req, res) => { try { const [r] = await pool.query(`SELECT * FROM notification WHERE status = '1' ORDER BY id DESC`); return res.json({ success: true, notifications: r }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
  create: async (req, res) => { try { const { message } = req.body; if (!message) return res.status(400).json({ success: false, message: 'Message required' }); await pool.query(`INSERT INTO notification (message, status) VALUES (?, '1')`, [message]); return res.json({ success: true, message: 'Created' }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
  update: async (req, res) => { try { const { message, status } = req.body; await pool.query(`UPDATE notification SET message = ?, status = ? WHERE id = ?`, [message, status, req.params.id]); return res.json({ success: true, message: 'Updated' }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
  delete: async (req, res) => { try { await pool.query(`DELETE FROM notification WHERE id = ?`, [req.params.id]); return res.json({ success: true, message: 'Deleted' }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
};

/* ═══════════════════════════════════════════════════
   SETTINGS CONTROLLER
═══════════════════════════════════════════════════ */
exports.settings = {
  get: async (req, res) => {
    try {
      const data = await SettingsModel.get();
      if (!data) return res.status(404).json({ success: false, message: 'Settings not found' });
      const { mkey, salt, upi_key, nsdl_api_key, ...safe } = data;
      return res.json({ success: true, settings: safe });
    } catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
  update: async (req, res) => {
    try {
      const updated = await SettingsModel.update(req.body);
      if (!updated) return res.status(400).json({ success: false, message: 'Nothing to update' });
      return res.json({ success: true, message: 'Settings updated' });
    } catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
};

/* ═══════════════════════════════════════════════════
   PRICING CONTROLLER
═══════════════════════════════════════════════════ */
exports.pricing = {
  getAll: async (req, res) => { try { const [r] = await pool.query(`SELECT * FROM pricing ORDER BY id ASC`); return res.json({ success: true, pricing: r }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
  updateBulk: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const [name, price] of Object.entries(req.body)) {
        if (!isNaN(price)) await conn.query(`UPDATE pricing SET price = ? WHERE service_name = ?`, [price, name]);
      }
      await conn.commit();
      return res.json({ success: true, message: 'Prices updated' });
    } catch { await conn.rollback(); return res.status(500).json({ success: false, message: 'Server error' }); }
    finally { conn.release(); }
  },
  updateOne: async (req, res) => { try { await pool.query(`UPDATE pricing SET price = ? WHERE service_name = ?`, [req.body.price, req.params.service_name]); return res.json({ success: true, message: 'Price updated' }); } catch { return res.status(500).json({ success: false, message: 'Server error' }); } },
};

/* ═══════════════════════════════════════════════════
   REFERRAL CONTROLLER
═══════════════════════════════════════════════════ */
exports.referral = {
  getMyReferrals: async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT r.*, u.name AS referred_name FROM referal r LEFT JOIN users u ON u.phone = r.phone WHERE r.referred_by = ? ORDER BY r.id DESC`,
        [req.user.phone]
      );
      const [[{ totalEarned }]] = await pool.query(
        `SELECT COALESCE(SUM(referral_balance),0) AS totalEarned FROM referal WHERE referred_by = ? AND status = '1'`,
        [req.user.phone]
      );
      const refLink = `https://${req.get('host') || process.env.APP_DOMAIN || 'nsdlpanpdffind.xyz'}/register?ref=` + Buffer.from(req.user.phone).toString('base64');
      return res.json({ success: true, referrals: rows, totalEarned, refLink });
    } catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
};

/* ═══════════════════════════════════════════════════
   REPORTS CONTROLLER
═══════════════════════════════════════════════════ */
exports.reports = {
  panFind: async (req, res) => {
    try {
      const { page = 1, limit = 50, search } = req.query;
      const phone = req.user.phone;
      const isAdmin = req.user.type.toLowerCase() === 'admin';
      const offset = (page - 1) * limit;
      let where = isAdmin ? '1=1' : `username = '${phone}'`;
      if (search) where += ` AND (aadhaar_no LIKE '%${search}%' OR pan_no LIKE '%${search}%')`;
      const [rows] = await pool.query(`SELECT * FROM instantpan_find WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM instantpan_find WHERE ${where}`);
      return res.json({ success: true, records: rows, total, page: Number(page) });
    } catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
  walletHistory: async (req, res) => {
    try {
      const { page = 1, limit = 50 } = req.query;
      const phone = req.user.phone;
      const isAdmin = req.user.type.toLowerCase() === 'admin';
      const offset = (page - 1) * limit;
      const where = isAdmin ? '1=1' : `userid = '${phone}'`;
      const [rows] = await pool.query(`SELECT w.*, u.name AS user_name FROM wallethistory w LEFT JOIN users u ON u.phone = w.userid WHERE ${where} ORDER BY w.id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM wallethistory WHERE ${where}`);
      return res.json({ success: true, history: rows, total, page: Number(page) });
    } catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
  contactMessages: async (req, res) => {
    try { const [rows] = await pool.query(`SELECT * FROM contact ORDER BY id DESC`); return res.json({ success: true, messages: rows }); }
    catch { return res.status(500).json({ success: false, message: 'Server error' }); }
  },
};
