const QRCode = require('qrcode');
const pool   = require('../config/db');
const { sendWhatsApp, messages } = require('../services/whatsappService');

/* ─────────────────────────────────────────────────────
   Helper: Build UPI deep-link from env config
   Format: upi://pay?pa=UPI_ID&pn=NAME&am=AMOUNT&cu=INR&tn=NOTE
   This is the universal UPI standard — works with
   PhonePe, Google Pay, Paytm, BHIM, Amazon Pay, etc.
───────────────────────────────────────────────────── */
const buildUpiLink = (amount) => {
  const pa = process.env.UPI_ID          || 'yourname@paytm';
  const pn = process.env.UPI_NAME        || 'ANIYA ADHAR CENTER';
  const tn = process.env.UPI_DESCRIPTION || 'Wallet Topup';
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=INR&tn=${encodeURIComponent(tn)}`;
};

/* ─────────────────────────────────────────────────────
   GET /api/upi/qr?amount=100
   Generates a base64 QR image the frontend displays.
   User scans this with PhonePe / GPay / Paytm.
───────────────────────────────────────────────────── */
exports.generateQR = async (req, res) => {
  try {
    const amount  = parseFloat(req.query.amount || 0);
    const minAmt  = parseFloat(process.env.UPI_MIN_AMOUNT || 10);

    if (!amount || amount < minAmt) {
      return res.status(400).json({
        success: false,
        message: `Minimum amount is ₹${minAmt}`,
      });
    }

    const upiLink = buildUpiLink(amount);

    // Generate QR as base64 PNG string
    const qrBase64 = await QRCode.toDataURL(upiLink, {
      width:           300,
      margin:          2,
      color: {
        dark:  '#000000',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    });

    return res.json({
      success:   true,
      qrCode:    qrBase64,         // data:image/png;base64,xxxxx
      upiLink,                     // upi://pay?pa=...
      upiId:     process.env.UPI_ID,
      upiName:   process.env.UPI_NAME,
      amount,
    });
  } catch (err) {
    console.error('generateQR error:', err);
    return res.status(500).json({ success: false, message: 'QR generation failed' });
  }
};

/* ─────────────────────────────────────────────────────
   POST /api/upi/submit-utr
   User submits UTR (transaction reference) after paying.
   Creates a pending request for admin to approve.

   Body: { amount, utr, screenshot_url? }
───────────────────────────────────────────────────── */
exports.submitUTR = async (req, res) => {
  try {
    const { amount, utr, screenshot_url } = req.body;
    const phone = req.user.phone;
    const name  = req.user.name;

    if (!amount || !utr) {
      return res.status(400).json({ success: false, message: 'Amount and UTR are required' });
    }

    const numAmount = parseFloat(amount);
    const minAmt    = parseFloat(process.env.UPI_MIN_AMOUNT || 10);
    if (numAmount < minAmt) {
      return res.status(400).json({ success: false, message: `Minimum amount is ₹${minAmt}` });
    }

    if (!/^\d{10,22}$/.test(utr.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid UTR number. Should be 10-22 digits.',
      });
    }

    // Check if this UTR was already submitted
    const [[exists]] = await pool.query(
      `SELECT id FROM upi_topup_requests WHERE utr = ? LIMIT 1`,
      [utr.trim()]
    );
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'This UTR has already been submitted. Contact support if not credited.',
      });
    }

    // Check if same user already has a pending request
    const [[pending]] = await pool.query(
      `SELECT id FROM upi_topup_requests WHERE phone = ? AND status = 'pending' LIMIT 1`,
      [phone]
    );
    if (pending) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending request. Please wait for admin approval.',
      });
    }

    const date = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await pool.query(
      `INSERT INTO upi_topup_requests (phone, name, amount, utr, screenshot_url, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
      [phone, name, numAmount, utr.trim(), screenshot_url || '', date]
    );

    // Notify admin via WhatsApp
    const adminMsg = `*${process.env.APP_NAME}*%0A%0A*New Wallet Topup Request*%0A%0AName: ${name}%0APhone: ${phone}%0AAmount: ₹${numAmount}%0AUTR: ${utr}%0ADate: ${date}%0A%0APlease verify and approve at admin panel.`;
    sendWhatsApp(process.env.SUPPORT_PHONE, adminMsg).catch(() => {});

    return res.json({
      success: true,
      message: 'Request submitted successfully! Admin will verify and credit your wallet within 30 minutes.',
    });
  } catch (err) {
    console.error('submitUTR error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────
   GET /api/upi/requests  (Admin)
   Lists all pending/approved/rejected UPI topup requests
───────────────────────────────────────────────────── */
exports.getRequests = async (req, res) => {
  try {
    const { status = '', page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let where = '1=1';
    const params = [];
    if (status) { where += ' AND r.status = ?'; params.push(status); }

    const [rows] = await pool.query(
      `SELECT r.*, u.balance AS current_balance
       FROM upi_topup_requests r
       LEFT JOIN users u ON u.phone = r.phone
       WHERE ${where}
       ORDER BY r.id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM upi_topup_requests r WHERE ${where}`,
      params
    );

    return res.json({ success: true, requests: rows, total, page: Number(page) });
  } catch (err) {
    console.error('getRequests error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────
   POST /api/upi/approve/:id  (Admin)
   Admin approves a UTR request → credits wallet
───────────────────────────────────────────────────── */
exports.approveRequest = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { id } = req.params;

    // Get request details
    const [[req_row]] = await conn.query(
      `SELECT * FROM upi_topup_requests WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!req_row) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    if (req_row.status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Request is already ${req_row.status}`,
      });
    }

    // Credit user wallet
    await conn.query(
      `UPDATE users SET balance = balance + ? WHERE phone = ?`,
      [req_row.amount, req_row.phone]
    );
    const [[u]] = await conn.query(
      `SELECT balance FROM users WHERE phone = ?`,
      [req_row.phone]
    );

    // Mark request approved
    await conn.query(
      `UPDATE upi_topup_requests SET status = 'approved', approved_at = NOW(), approved_by = ? WHERE id = ?`,
      [req.user.phone, id]
    );

    // Insert wallet history
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, 'UPI Topup - UTR: ${req_row.utr}', '1', 'credit')`,
      [req_row.phone, req_row.amount, u.balance]
    );

    await conn.commit();

    // WhatsApp notification to user
    const userMsg = `*${process.env.APP_NAME}*%0A%0A✅ *Wallet Topup Approved!*%0A%0ADear ${req_row.name}%0A%0AAmount: ₹${req_row.amount}%0AUTR: ${req_row.utr}%0ANew Balance: ₹${u.balance}%0A%0AThank you for using our services!`;
    sendWhatsApp(req_row.phone, userMsg).catch(() => {});

    return res.json({
      success: true,
      message: `₹${req_row.amount} credited to ${req_row.phone}. New balance: ₹${u.balance}`,
      newBalance: u.balance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('approveRequest error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

/* ─────────────────────────────────────────────────────
   POST /api/upi/reject/:id  (Admin)
   Admin rejects a UTR request
───────────────────────────────────────────────────── */
exports.rejectRequest = async (req, res) => {
  try {
    const { id }     = req.params;
    const { reason } = req.body;

    const [[req_row]] = await pool.query(
      `SELECT * FROM upi_topup_requests WHERE id = ? LIMIT 1`, [id]
    );
    if (!req_row) return res.status(404).json({ success: false, message: 'Request not found' });
    if (req_row.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Already ${req_row.status}` });
    }

    await pool.query(
      `UPDATE upi_topup_requests SET status = 'rejected', reject_reason = ?, approved_at = NOW(), approved_by = ? WHERE id = ?`,
      [reason || 'Rejected by admin', req.user.phone, id]
    );

    const userMsg = `*${process.env.APP_NAME}*%0A%0A❌ *Wallet Topup Rejected*%0A%0ADear ${req_row.name}%0A%0AAmount: ₹${req_row.amount}%0AUTR: ${req_row.utr}%0AReason: ${reason || 'Invalid UTR'}%0A%0AContact support: wa.me/91${process.env.SUPPORT_PHONE}`;
    sendWhatsApp(req_row.phone, userMsg).catch(() => {});

    return res.json({ success: true, message: 'Request rejected' });
  } catch (err) {
    console.error('rejectRequest error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────
   GET /api/upi/my-requests  (User)
   User's own topup request history
───────────────────────────────────────────────────── */
exports.getMyRequests = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, amount, utr, status, reject_reason, created_at, approved_at
       FROM upi_topup_requests
       WHERE phone = ?
       ORDER BY id DESC LIMIT 20`,
      [req.user.phone]
    );
    return res.json({ success: true, requests: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
