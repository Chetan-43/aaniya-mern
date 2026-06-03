/**
 * ═══════════════════════════════════════════════════════════════
 *  IMB UPI PAYMENT GATEWAY SERVICE
 *  Node.js port of the PHP gateway in the uploaded ZIP
 *
 *  The ZIP contains a self-hosted UPI payment gateway that:
 *  1. Creates payment orders with QR code + UPI deep links
 *  2. Polls PhonePe Business / Paytm Business / SBI Merchant
 *     merchant sessions to verify if payment was received
 *  3. Fires a callback URL when payment succeeds/fails
 *
 *  We expose this as a REST client that calls the gateway's
 *  own API endpoints (/order/create, /order/status).
 *  If you are self-hosting the gateway, point IMB_BASE_URL
 *  to your gateway server.
 * ═══════════════════════════════════════════════════════════════
 */

const axios = require('axios');
const pool  = require('../config/db');
const { sendWhatsApp, messages } = require('./whatsappService');

/* ─────────────────────────────────────────────────────────────
   CONFIG — read from .env
───────────────────────────────────────────────────────────── */
const IMB_BASE_URL    = process.env.IMB_BASE_URL    || 'https://imb.org.in';
const IMB_TOKEN       = process.env.IMB_TOKEN;        // Your useraccount token from IMB dashboard
const IMB_CALLBACK    = process.env.IMB_CALLBACK_URL || `${process.env.PAYMENT_CALLBACK_URL}`;

/* ─────────────────────────────────────────────────────────────
   HELPER — generate a unique order ID (matches PHP order_txn_id)
───────────────────────────────────────────────────────────── */
const generateOrderId = (prefix = 'AHK') => {
  const now   = new Date();
  const stamp = now.toISOString().replace(/[-T:.Z]/g, '').slice(2, 14); // yymmddHHiiss
  const rand  = Math.floor(Math.random() * 1e8).toString().padStart(8, '0');
  return `${prefix}${stamp}${rand}`;
};

/* ─────────────────────────────────────────────────────────────
   1. CREATE ORDER
   Mirrors: POST /order/create.php
   
   Required fields:
     token            - Your IMB account token
     order_id         - Unique ID (min 6 chars)
     txn_amount       - Amount in rupees (max 5 digits)
     txn_note         - Short note shown on UPI app
     product_name     - Product description
     customer_name    - Customer's name
     customer_mobile  - 10-digit mobile
     customer_email   - Valid email
     callback_url     - Your backend URL to receive result

   Returns on success:
     { status: true, results: { txn_id, payment_url, upi_intent, qr_image } }
───────────────────────────────────────────────────────────── */
const createOrder = async ({
  amount,
  orderId,
  customerName,
  customerMobile,
  customerEmail,
  note        = 'Wallet Recharge',
  productName = 'Wallet',
}) => {
  if (!IMB_TOKEN) throw new Error('IMB_TOKEN not set in .env');

  const payload = {
    token:           IMB_TOKEN,
    order_id:        orderId || generateOrderId('WLT'),
    txn_amount:      String(amount),
    txn_note:        note,
    product_name:    productName,
    customer_name:   customerName,
    customer_mobile: customerMobile,
    customer_email:  customerEmail,
    callback_url:    IMB_CALLBACK,
  };

  const { data } = await axios.post(`${IMB_BASE_URL}/order/create`, payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
  });

  return data;
};

/* ─────────────────────────────────────────────────────────────
   2. CHECK ORDER STATUS
   Mirrors: POST /order/status.php
   
   Polls the gateway for payment verification.
   The gateway internally queries PhonePe/Paytm/SBI merchant
   sessions to check if the QR was scanned and paid.

   Returns:
     status: "Success" | "Failed" | "Pending"
     utr_number: bank UTR/RRN
     customer_vpa: customer's UPI ID
───────────────────────────────────────────────────────────── */
const checkOrderStatus = async (orderId) => {
  if (!IMB_TOKEN) throw new Error('IMB_TOKEN not set in .env');

  const { data } = await axios.post(`${IMB_BASE_URL}/order/status`, {
    token:    IMB_TOKEN,
    order_id: orderId,
  }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
  });

  return data;
};

/* ─────────────────────────────────────────────────────────────
   3. VERIFY & CREDIT WALLET
   Called by:
     - The polling endpoint  (/api/payment/imb/poll)
     - The callback endpoint (/api/payment/imb/callback)

   Finds the pending wallet request by orderId,
   verifies status = Success, then credits balance.
───────────────────────────────────────────────────────────── */
const verifyAndCredit = async (orderId) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Find pending wallet request by order ID
    const [[walletReq]] = await conn.query(
      `SELECT * FROM wallet WHERE txn_id = ? LIMIT 1`, [orderId]
    );

    if (!walletReq) {
      await conn.rollback();
      return { success: false, message: 'Order not found', status: 'not_found' };
    }

    // Idempotency — already credited
    if (walletReq.status === 'success') {
      await conn.rollback();
      return { success: true, message: 'Already credited', status: 'already_done' };
    }

    // Poll the IMB gateway
    const result = await checkOrderStatus(orderId);

    if (!result.status) {
      await conn.rollback();
      return { success: false, message: result.message || 'Gateway error', status: 'gateway_error' };
    }

    const txn = result.results;

    if (txn.status === 'Success') {
      const phone = walletReq.phone;
      const amt   = parseFloat(txn.txn_amount || walletReq.amount);

      // Credit user balance
      await conn.query(`UPDATE users SET balance = balance + ? WHERE phone = ?`, [amt, phone]);
      const [[u]] = await conn.query(`SELECT balance FROM users WHERE phone = ?`, [phone]);

      // Mark wallet record success
      await conn.query(
        `UPDATE wallet SET status = 'success', BANKTXNID = ?, RESPMSG = ? WHERE txn_id = ?`,
        [txn.utr_number, `Paid via ${txn.payment_mode} | VPA: ${txn.customer_vpa}`, orderId]
      );

      // Wallet history
      await conn.query(
        `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
         VALUES (?, ?, ?, ?, '1', 'credit')`,
        [phone, amt, u.balance, `UPI QR Payment | UTR: ${txn.utr_number}`]
      );

      await conn.commit();

      // WhatsApp notification
      const date = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      sendWhatsApp(phone, messages.walletTopup(amt, txn.utr_number, date)).catch(() => {});

      return {
        success:    true,
        message:    'Payment verified and wallet credited',
        status:     'credited',
        amount:     amt,
        balance:    u.balance,
        utr:        txn.utr_number,
        paymentMode: txn.payment_mode,
        customerVpa: txn.customer_vpa,
      };

    } else if (txn.status === 'Failed') {
      await conn.query(
        `UPDATE wallet SET status = 'failed', RESPMSG = 'Payment Failed' WHERE txn_id = ?`,
        [orderId]
      );
      await conn.commit();
      return { success: false, message: 'Payment failed at bank', status: 'failed' };

    } else {
      // Still Pending
      await conn.rollback();
      return { success: false, message: 'Payment still pending', status: 'pending' };
    }
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = { createOrder, checkOrderStatus, verifyAndCredit, generateOrderId };
