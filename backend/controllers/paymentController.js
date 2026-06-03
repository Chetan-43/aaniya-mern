const pool = require('../config/db');
const QRCode = require('qrcode');
const { sendEmail, sendEmailNotification, emailTemplates } = require('../services/emailService');

/* ─────────────────────────────────────────────────────────
   GET /api/admin/payments
   Returns all wallet (payment) records with optional filters
   ?type=manupi  → MANUPI_* txn_ids (registration fees)
   ?type=ahk     → AHK_*    txn_ids (wallet recharges)
   (no type)     → all records
───────────────────────────────────────────────────────── */
exports.getAllPayments = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50, from, to, type } = req.query;

    let where = 'WHERE 1=1';
    const params = [];

    // ── Type filter (MANUPI_ vs AHK_) ─────────────────────
    if (type === 'manupi') {
      where += ` AND w.txn_id LIKE 'MANUPI_%'`;
    } else if (type === 'ahk') {
      where += ` AND w.txn_id LIKE 'AHK_%'`;
    }

    if (status && ['pending', 'success', 'rejected'].includes(status)) {
      where += ' AND w.status = ?';
      params.push(status);
    }

    if (search) {
      where += ' AND (w.phone LIKE ? OR w.txn_id LIKE ? OR u.name LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    if (from) { where += ' AND DATE(w.txn_date) >= ?'; params.push(from); }
    if (to)   { where += ' AND DATE(w.txn_date) <= ?'; params.push(to); }

    const offset = (Number(page) - 1) * Number(limit);

    const [rows] = await pool.query(
      `SELECT w.*, u.name AS user_name, u.email AS user_email
       FROM wallet w
       LEFT JOIN users u ON u.phone = w.phone
       ${where}
       ORDER BY w.id DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM wallet w LEFT JOIN users u ON u.phone = w.phone ${where}`,
      params
    );

    // Summary stats — scoped to the same type filter
    const [[stats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_count,
         SUM(CASE WHEN w.status='success'  THEN 1 ELSE 0 END) AS success_count,
         SUM(CASE WHEN w.status='pending'  THEN 1 ELSE 0 END) AS pending_count,
         SUM(CASE WHEN w.status='rejected' THEN 1 ELSE 0 END) AS rejected_count,
         SUM(CASE WHEN w.status='success'  THEN CAST(w.amount AS DECIMAL(10,2)) ELSE 0 END) AS total_success_amount
       FROM wallet w
       LEFT JOIN users u ON u.phone = w.phone
       ${where}`,
      params
    );

    return res.json({ success: true, payments: rows, total, page: Number(page), limit: Number(limit), stats });
  } catch (err) {
    console.error('getAllPayments:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────────
   PUT /api/admin/payments/:id
   Admin manually updates payment status
   Body: { status: 'success' | 'rejected', note?: string }
───────────────────────────────────────────────────────── */
exports.updatePaymentStatus = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { status, note } = req.body;
    const paymentId = req.params.id;

    if (!['success', 'rejected'].includes(status))
      return res.status(400).json({ success: false, message: 'Status must be "success" or "rejected"' });

    // Get current payment record
    const [[payment]] = await conn.query(`SELECT * FROM wallet WHERE id = ? LIMIT 1`, [paymentId]);
    if (!payment)
      return res.status(404).json({ success: false, message: 'Payment record not found' });

    if (payment.status === status)
      return res.status(400).json({ success: false, message: `Payment is already marked as ${status}` });

    // Get user details
    const [[user]] = await conn.query(
      `SELECT * FROM users WHERE phone = ? LIMIT 1`, [payment.phone]
    );

    // Update wallet record status
    await conn.query(
      `UPDATE wallet SET status = ?, RESPMSG = CONCAT(IFNULL(RESPMSG,''), ' | Admin: ${status.toUpperCase()}${note ? ' - ' + note.replace(/'/g, "''") : ''}') WHERE id = ?`,
      [status, paymentId]
    );

    // If marking as SUCCESS — credit user balance and record in wallethistory
    if (status === 'success' && payment.status !== 'success') {
      const amount = parseFloat(payment.amount) || 0;

      await conn.query(
        `UPDATE users SET balance = balance + ? WHERE phone = ?`,
        [amount, payment.phone]
      );

      const [[{ newBalance }]] = await conn.query(
        `SELECT balance AS newBalance FROM users WHERE phone = ?`, [payment.phone]
      );

      await conn.query(
        `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
         VALUES (?, ?, ?, 'Wallet Recharge - Admin Verified', '1', 'credit')`,
        [payment.phone, amount, newBalance]
      );

      // Email confirmation to user
      if (user?.email) {
        sendEmailNotification('paymentConfirmation',
          user.name, user.email, amount, payment.txn_id, 'success'
        ).catch(() => {});
      }

      // Alert admin
      sendEmailNotification('adminPaymentAlert',
        user?.name || payment.phone, payment.phone, amount, payment.txn_id, 'Manual Wallet Recharge'
      ).catch(() => {});
    }

    await conn.commit();
    return res.json({ success: true, message: `Payment status updated to ${status} successfully` });
  } catch (err) {
    await conn.rollback();
    console.error('updatePaymentStatus:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/payment/qr/initiate
   Generate a UPI QR code for registration payment
   Body: { orderId, amount, phone, name, email }
───────────────────────────────────────────────────────── */
exports.initiateQRPayment = async (req, res) => {
  try {
    const { orderId, amount, phone, name, email } = req.body;

    if (!orderId || !amount || !phone)
      return res.status(400).json({ success: false, message: 'orderId, amount and phone are required' });

    const upiId      = process.env.UPI_ID       || 'aaniyapanfind@ybl';
    const payeeName  = process.env.UPI_PAYEE_NAME || 'ANIYA ADHAR CENTER';
    const amountNum  = parseFloat(amount);

    if (isNaN(amountNum) || amountNum <= 0)
      return res.status(400).json({ success: false, message: 'Invalid amount' });

    // UPI deep link / QR string
    const upiString = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amountNum}&tn=${encodeURIComponent('Registration:' + orderId)}&cu=INR`;

    // Generate base64 QR image
    const qrBase64 = await QRCode.toDataURL(upiString, {
      width: 300,
      margin: 2,
      color: { dark: '#14191e', light: '#ffffff' },
    });

    // Record pending payment in wallet table
    await pool.query(
      `INSERT INTO wallet (phone, amount, txn_id, email, PAYMENTMODE, RESPMSG, status)
       VALUES (?, ?, ?, ?, 'UPI_QR', 'QR Payment Initiated', 'pending')
       ON DUPLICATE KEY UPDATE status = 'pending', RESPMSG = 'QR Payment Re-Initiated'`,
      [phone, amountNum, orderId, email || '']
    );

    return res.json({
      success: true,
      qrCode:    qrBase64,
      upiId,
      payeeName,
      amount:    amountNum,
      orderId,
      message:   'Scan the QR code with any UPI app to pay',
    });
  } catch (err) {
    console.error('initiateQRPayment:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/payment/qr/verify
   User submits their UTR after scanning — marks payment pending-review
   Body: { orderId, utr, phone }
───────────────────────────────────────────────────────── */
exports.verifyQRPayment = async (req, res) => {
  try {
    const { orderId, utr, phone } = req.body;

    if (!orderId || !utr || !phone)
      return res.status(400).json({ success: false, message: 'orderId, UTR and phone are required' });

    // Update wallet record with UTR — admin will then manually verify
    await pool.query(
      `UPDATE wallet SET BANKTXNID = ?, RESPMSG = ?, status = 'pending'
       WHERE txn_id = ? AND phone = ?`,
      [utr, `UTR Submitted: ${utr} — Pending Admin Verification`, orderId, phone]
    );

    // Notify admin to verify this payment
    const [[user]] = await pool.query(`SELECT * FROM users WHERE phone = ? LIMIT 1`, [phone]);
    if (user) {
      sendEmailNotification('adminPaymentAlert',
        user.name, phone, '', orderId, `QR Payment — UTR: ${utr}`
      ).catch(() => {});
    }

    return res.json({
      success: true,
      message: 'UTR submitted successfully. Your payment will be verified by admin shortly.',
    });
  } catch (err) {
    console.error('verifyQRPayment:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/payment/qr/status/:orderId
   Poll payment status for a given order
───────────────────────────────────────────────────────── */
exports.getQRPaymentStatus = async (req, res) => {
  try {
    const [[payment]] = await pool.query(
      `SELECT id, txn_id, amount, status, BANKTXNID, RESPMSG, txn_date
       FROM wallet WHERE txn_id = ? LIMIT 1`,
      [req.params.orderId]
    );

    if (!payment)
      return res.status(404).json({ success: false, message: 'Payment record not found' });

    return res.json({ success: true, payment });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
