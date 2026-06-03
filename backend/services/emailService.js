/**
 * emailService.js
 * Replaces WhatsApp (AiSensy) with Nodemailer-based email notifications.
 * Drop-in replacement: same function signatures as whatsappService.js
 */

const nodemailer = require('nodemailer');

/* ─── Transport ──────────────────────────────────────────────── */
const createTransport = () =>
  nodemailer.createTransport({
    host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
    port:   parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for others
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
  });

const FROM_NAME    = process.env.APP_NAME   || 'ANIYA ADHAR CENTER';
const FROM_EMAIL   = process.env.EMAIL_USER || 'noreply@nsdlpanpdffind.xyz';
const ADMIN_EMAIL  = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
const APP_DOMAIN   = process.env.APP_DOMAIN  || 'nsdlpanpdffind.xyz';

/* ─── HTML wrapper ───────────────────────────────────────────── */
const htmlWrap = (bodyHtml) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <style>
    body { font-family: Arial, sans-serif; background:#f4f6fb; margin:0; padding:0; }
    .container { max-width:560px; margin:30px auto; background:#fff; border-radius:10px;
                 overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,.08); }
    .header { background:#14191e; padding:22px 28px; }
    .header h2 { color:#fff; margin:0; font-size:20px; }
    .header span { color:#0d6efd; }
    .body { padding:28px; color:#333; line-height:1.7; font-size:15px; }
    .body h3 { color:#14191e; margin-top:0; }
    .info-box { background:#f0f4ff; border-left:4px solid #0d6efd;
                padding:14px 18px; border-radius:6px; margin:16px 0; }
    .info-box p { margin:4px 0; }
    .btn { display:inline-block; background:#0d6efd; color:#fff;
           padding:12px 28px; border-radius:8px; text-decoration:none;
           font-weight:700; margin:14px 0; }
    .footer { background:#f4f6fb; padding:16px 28px; font-size:12px;
              color:#888; text-align:center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>ANIYA <span>ADHAR CENTER</span></h2>
    </div>
    <div class="body">${bodyHtml}</div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} ${FROM_NAME} &bull; <a href="https://${APP_DOMAIN}" style="color:#0d6efd">https://${APP_DOMAIN}</a>
    </div>
  </div>
</body>
</html>`;

/* ─── Core send function ─────────────────────────────────────── */
const sendEmail = async (to, subject, html, text = '') => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('[EmailService] EMAIL_USER / EMAIL_PASS not set — skipping email.');
    return;
  }
  try {
    const transporter = createTransport();
    await transporter.sendMail({
      from:    `"${FROM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      html:    htmlWrap(html),
      text:    text || subject,
    });
    console.log(`[EmailService] Sent "${subject}" → ${to}`);
  } catch (err) {
    // Emails are non-critical — log but never throw
    console.error('[EmailService] Failed to send email:', err.message);
  }
};

/* ─── Message templates ──────────────────────────────────────── */
const emailTemplates = {

  /* LOGIN SUCCESS — sent to user */
  loginSuccess: (name, email) => ({
    to:      email,
    subject: `${FROM_NAME} — Login Successful`,
    html: `
      <h3>Welcome back, ${name}!</h3>
      <p>You have successfully logged in to your <strong>${FROM_NAME}</strong> account.</p>
      <p>All services are available 24/7 on our portal.</p>
      <a class="btn" href="https://${APP_DOMAIN}">Go to Dashboard</a>
      <p style="color:#e74c3c;font-size:13px;">
        If you did not log in, please <strong>change your password immediately</strong>.
      </p>`,
  }),

  /* REGISTRATION WELCOME — sent to user */
  registration: (name, phone, password, domain) => ({
    subject: `Welcome to ${FROM_NAME} — Your Account Details`,
    html: `
      <h3>Welcome, ${name}!</h3>
      <p>Thank you for registering with <strong>${FROM_NAME}</strong>. Your account has been created.</p>
      <div class="info-box">
        <p><strong>Username / Phone:</strong> ${phone}</p>
        <p><strong>Password:</strong> ${password}</p>
      </div>
      <a class="btn" href="https://${domain}">Login Now</a>
      <p style="font-size:13px;color:#888;">Keep your credentials safe. Do not share with anyone.</p>`,
  }),

  /* USER CREATED BY ADMIN — sent to user */
  userCreated: (name, phone, password) => ({
    subject: `${FROM_NAME} — Your Account Has Been Created`,
    html: `
      <h3>Hello, ${name}!</h3>
      <p>An account has been created for you on <strong>${FROM_NAME}</strong>.</p>
      <div class="info-box">
        <p><strong>Username / Phone:</strong> ${phone}</p>
        <p><strong>Password:</strong> ${password}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}">Login Now</a>
      <p style="font-size:13px;color:#888;">Please change your password after first login.</p>`,
  }),

  /* PASSWORD RESET LINK — sent to user */
  passwordResetLink: (name, email, resetUrl) => ({
    to:      email,
    subject: `${FROM_NAME} — Reset Your Password`,
    html: `
      <h3>Password Reset Request</h3>
      <p>Hello <strong>${name}</strong>,</p>
      <p>We received a request to reset your password. Click the button below to set a new password.</p>
      <a class="btn" href="${resetUrl}">Reset Password</a>
      <p>This link is valid for <strong>1 hour</strong>.</p>
      <p style="font-size:13px;color:#888;">
        If you did not request this, you can safely ignore this email.
      </p>`,
  }),

  /* WALLET CREDIT — sent to user */
  walletCredit: (name, email, amount, purpose, newBalance) => ({
    to:      email,
    subject: `${FROM_NAME} — Wallet Credited ₹${amount}`,
    html: `
      <h3>Wallet Credited</h3>
      <p>Hello <strong>${name}</strong>,</p>
      <div class="info-box">
        <p><strong>Amount Credited:</strong> ₹${amount}</p>
        <p><strong>Purpose:</strong> ${purpose}</p>
        <p><strong>New Balance:</strong> ₹${newBalance}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}">View Wallet</a>`,
  }),

  /* WALLET DEBIT — sent to user */
  walletDebit: (name, email, amount, purpose, newBalance) => ({
    to:      email,
    subject: `${FROM_NAME} — Wallet Debited ₹${amount}`,
    html: `
      <h3>Wallet Debited</h3>
      <p>Hello <strong>${name}</strong>,</p>
      <div class="info-box">
        <p><strong>Amount Debited:</strong> ₹${amount}</p>
        <p><strong>Purpose:</strong> ${purpose}</p>
        <p><strong>Current Balance:</strong> ₹${newBalance}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}">View Wallet</a>`,
  }),

  /* WALLET TOP-UP SUCCESSFUL — sent to user */
  walletTopup: (name, email, amount, utr, date) => ({
    to:      email,
    subject: `${FROM_NAME} — Wallet Top-Up ₹${amount} Successful`,
    html: `
      <h3>Wallet Top-Up Successful 🎉</h3>
      <p>Hello <strong>${name}</strong>,</p>
      <div class="info-box">
        <p><strong>Amount:</strong> ₹${amount}</p>
        <p><strong>UTR / Transaction No:</strong> ${utr}</p>
        <p><strong>Date:</strong> ${date}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}">Go to Dashboard</a>`,
  }),

  /* PAYMENT CONFIRMATION — sent to user */
  paymentConfirmation: (name, email, amount, orderId, status) => ({
    to:      email,
    subject: `${FROM_NAME} — Payment ${status === 'success' ? 'Successful' : 'Update'}: ₹${amount}`,
    html: `
      <h3>Payment ${status === 'success' ? 'Confirmed ✅' : 'Status Update'}</h3>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your payment has been ${status === 'success' ? 'successfully processed' : 'updated'}.</p>
      <div class="info-box">
        <p><strong>Amount:</strong> ₹${amount}</p>
        <p><strong>Order ID:</strong> ${orderId}</p>
        <p><strong>Status:</strong> ${status.toUpperCase()}</p>
        <p><strong>Date:</strong> ${new Date().toLocaleString('en-IN')}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}">View Dashboard</a>`,
  }),

  /* NEW REGISTRATION ALERT — sent to admin */
  adminNewRegistration: (userName, userPhone, userEmail, userType, amount) => ({
    to:      ADMIN_EMAIL,
    subject: `${FROM_NAME} — New Registration: ${userName}`,
    html: `
      <h3>🆕 New User Registration</h3>
      <p>A new user has registered on the portal.</p>
      <div class="info-box">
        <p><strong>Name:</strong> ${userName}</p>
        <p><strong>Phone:</strong> ${userPhone}</p>
        <p><strong>Email:</strong> ${userEmail || 'N/A'}</p>
        <p><strong>Account Type:</strong> ${userType}</p>
        <p><strong>Registration Fee:</strong> ₹${amount}</p>
        <p><strong>Registered At:</strong> ${new Date().toLocaleString('en-IN')}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}/admin/users">View Users</a>`,
  }),

  /* PAYMENT NOTIFICATION — sent to admin */
  adminPaymentAlert: (userName, userPhone, amount, orderId, paymentType) => ({
    to:      ADMIN_EMAIL,
    subject: `${FROM_NAME} — Payment Received ₹${amount} from ${userName}`,
    html: `
      <h3>💰 Payment Received</h3>
      <div class="info-box">
        <p><strong>User:</strong> ${userName} (${userPhone})</p>
        <p><strong>Amount:</strong> ₹${amount}</p>
        <p><strong>Order ID:</strong> ${orderId}</p>
        <p><strong>Type:</strong> ${paymentType}</p>
        <p><strong>Date:</strong> ${new Date().toLocaleString('en-IN')}</p>
      </div>
      <a class="btn" href="https://${APP_DOMAIN}/admin/payments">View Payments</a>`,
  }),
};

/**
 * sendEmailNotification — main helper used across controllers
 * @param {string} type   - key from emailTemplates
 * @param {Array}  args   - arguments forwarded to that template function
 */
const sendEmailNotification = async (type, ...args) => {
  const tmpl = emailTemplates[type];
  if (!tmpl) { console.warn('[EmailService] Unknown template:', type); return; }
  const { to, subject, html } = tmpl(...args);
  await sendEmail(to, subject, html);
};

module.exports = { sendEmail, sendEmailNotification, emailTemplates };
