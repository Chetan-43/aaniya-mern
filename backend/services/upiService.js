const QRCode = require('qrcode');

/**
 * Build a UPI deep-link string.
 * Format: upi://pay?pa=UPI_ID&pn=PAYEE_NAME&am=AMOUNT&cu=INR&tn=NOTE
 *
 * This is the universal UPI payment link standard used by all Indian
 * payment apps (PhonePe, GPay, Paytm, BHIM, etc.)
 */
const buildUpiLink = ({ amount, orderId, note } = {}) => {
  const upiId    = process.env.UPI_ID       || 'yourname@ybl';
  const payeeName = process.env.UPI_PAYEE_NAME || 'ANIYA ADHAR CENTER';
  const currency  = 'INR';

  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    cu: currency,
  });

  if (amount)  params.append('am', String(amount));
  if (orderId) params.append('tr', String(orderId));   // transaction reference
  if (note)    params.append('tn', String(note));       // transaction note

  return `upi://pay?${params.toString()}`;
};

/**
 * Generate a QR code PNG as a base64 data URL.
 * Returns: "data:image/png;base64,iVBORw0K..."
 *
 * @param {object} opts
 * @param {number|string} opts.amount   - Pre-fill amount (optional)
 * @param {string}        opts.orderId  - Order ID for traceability (optional)
 * @param {string}        opts.note     - Payment note (optional)
 * @param {number}        opts.size     - QR image size in px (default 256)
 */
const generateUpiQR = async ({ amount, orderId, note, size = 256 } = {}) => {
  const upiLink = buildUpiLink({ amount, orderId, note });

  const dataUrl = await QRCode.toDataURL(upiLink, {
    width:            size,
    margin:           2,
    color: {
      dark:  '#000000',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'M',
  });

  return { dataUrl, upiLink };
};

/**
 * Generate a QR code as a raw PNG Buffer (for streaming to browser).
 */
const generateUpiQRBuffer = async ({ amount, orderId, note, size = 300 } = {}) => {
  const upiLink = buildUpiLink({ amount, orderId, note });

  const buffer = await QRCode.toBuffer(upiLink, {
    type:   'png',
    width:  size,
    margin: 2,
    errorCorrectionLevel: 'M',
  });

  return { buffer, upiLink };
};

/**
 * Return UPI config info for the frontend to display.
 */
const getUpiInfo = () => ({
  upiId:    process.env.UPI_ID           || '',
  payeeName: process.env.UPI_PAYEE_NAME  || 'ANIYA ADHAR CENTER',
  minAmount: Number(process.env.UPI_MIN_AMOUNT || 10),
  appName:   process.env.APP_NAME        || 'ANIYA ADHAR CENTER',
  support:   process.env.APP_SUPPORT_WHATSAPP || '9997090779',
});

module.exports = { generateUpiQR, generateUpiQRBuffer, buildUpiLink, getUpiInfo };
