/**
 * IMB UPI Gateway Controller
 * Handles: order creation, payment page, status polling, callback
 */
const pool = require('../config/db');
const {
  createOrder,
  checkOrderStatus,
  verifyAndCredit,
  generateOrderId,
} = require('../services/imbGatewayService');
const { generateUpiQR } = require('../services/upiService');

/* ─────────────────────────────────────────────────────────────
   POST /api/payment/imb/create
   
   Creates a payment order on the IMB gateway.
   Returns: payment_url (redirect user here) + QR image + deep links
   
   Body: { amount }
   Auth: verifyToken (user must be logged in)
───────────────────────────────────────────────────────────── */
exports.createPayment = async (req, res) => {
  try {
    const { amount } = req.body;
    const minAmt = Number(process.env.UPI_MIN_AMOUNT || 10);

    if (!amount || isNaN(amount) || Number(amount) < minAmt) {
      return res.status(400).json({
        success: false,
        message: `Minimum recharge is ₹${minAmt}`,
      });
    }

    const user    = req.user;
    const orderId = generateOrderId('WLT');

    // Save pending record in wallet table before calling gateway
    // (so callback/poll can find it)
    const txnDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await pool.query(
      `INSERT INTO wallet (txn_id, BANKTXNID, RESPMSG, date, PAYMENTMODE, status, amount, phone)
       VALUES (?, '', 'IMB UPI Gateway', ?, 'upi_imb', 'pending', ?, ?)`,
      [orderId, txnDate, Number(amount), user.phone]
    );

    // Call IMB gateway to create order
    const result = await createOrder({
      amount,
      orderId,
      customerName:   user.name,
      customerMobile: user.phone,
      customerEmail:  user.email || `${user.phone}@aaniya.in`,
      note:           `Wallet Recharge - ${process.env.APP_NAME || 'ANIYA ADHAR CENTER'}`,
      productName:    'Wallet Balance',
    });

    if (!result.status) {
      // Rollback the pending record
      await pool.query(`DELETE FROM wallet WHERE txn_id = ?`, [orderId]);
      return res.status(400).json({
        success: false,
        message: result.message || 'Gateway error',
      });
    }

    return res.json({
      success:    true,
      orderId,
      paymentUrl: result.results.payment_url,
      qrImage:    result.results.qr_image  || null,
      upiIntent:  result.results.upi_intent || null,
      txnId:      result.results.txn_id,
      amount:     Number(amount),
    });

  } catch (err) {
    console.error('createPayment:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Payment gateway unavailable. Try again.',
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET /api/payment/imb/poll?order_id=WLT...
   
   Frontend polls this every 3 seconds to check payment status.
   Mirrors: PHP check_payment_status() + payment_status.php
   
   Returns: { status: 'pending'|'credited'|'failed', ... }
───────────────────────────────────────────────────────────── */
exports.pollStatus = async (req, res) => {
  try {
    const { order_id } = req.query;

    if (!order_id) {
      return res.status(400).json({ success: false, message: 'order_id required' });
    }

    // Security: verify this order belongs to the logged-in user
    const [[walletRow]] = await pool.query(
      `SELECT phone FROM wallet WHERE txn_id = ? LIMIT 1`, [order_id]
    );

    if (!walletRow) {
      return res.status(404).json({ success: false, message: 'Order not found', status: 'not_found' });
    }

    if (walletRow.phone !== req.user.phone) {
      return res.status(403).json({ success: false, message: 'Unauthorized', status: 'forbidden' });
    }

    const result = await verifyAndCredit(order_id);
    return res.json(result);

  } catch (err) {
    console.error('pollStatus:', err.message);
    return res.status(500).json({ success: false, message: 'Poll failed', status: 'error' });
  }
};

/* ─────────────────────────────────────────────────────────────
   POST /api/payment/imb/callback
   GET  /api/payment/imb/callback
   
   The IMB gateway POSTs to this URL when payment is done.
   Mirrors: PHP callback_url handling in payment.php
   
   Gateway sends: { status: true|false, order_id, message }
   
   ⚠ This endpoint is PUBLIC (no JWT) — secured by orderId lookup
───────────────────────────────────────────────────────────── */
exports.imbCallback = async (req, res) => {
  try {
    const orderId = req.body.order_id || req.query.order_id;

    if (!orderId) {
      return res.status(400).send('order_id required');
    }

    const result = await verifyAndCredit(orderId);

    if (result.status === 'credited') {
      console.log(`✅ IMB callback: ${orderId} → ₹${result.amount} credited to ${result.balance}`);
      return res.json({ success: true, message: 'Credited', ...result });
    }

    if (result.status === 'already_done') {
      return res.json({ success: true, message: 'Already processed' });
    }

    return res.json({ success: false, message: result.message, status: result.status });

  } catch (err) {
    console.error('imbCallback:', err.message);
    return res.status(500).json({ success: false, message: 'Callback processing failed' });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET /api/payment/imb/status/:orderId
   
   Admin-only: check any order's status and force-verify it.
───────────────────────────────────────────────────────────── */
exports.checkStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await checkOrderStatus(orderId);
    return res.json({ success: true, gateway: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
