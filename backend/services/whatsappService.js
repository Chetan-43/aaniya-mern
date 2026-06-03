const axios = require('axios');

const API_KEY = process.env.WHATSAPP_API_KEY;
const SENDER  = process.env.WHATSAPP_SENDER;
const BASE    = process.env.WHATSAPP_URL || 'https://wa.aisensy.in';
const LOGO    = 'https://nsdlpanpdffind.xyz/logo.jpg';

/**
 * Send WhatsApp message with media (image + caption)
 * Mirrors: file_get_contents(wa.aisensy.in/send-media?...)
 */
const sendWhatsApp = async (mobile, message, imageUrl = LOGO) => {
  if (!API_KEY || !SENDER) return;
  try {
    const url = `${BASE}/send-media`;
    await axios.get(url, {
      params: {
        api_key:    API_KEY,
        sender:     SENDER,
        number:     `91${mobile}`,
        media_type: 'image',
        caption:    message,
        url:        imageUrl,
      },
      timeout: 8000,
    });
  } catch (_) {
    // WhatsApp is non-critical – never throw
  }
};

/**
 * Message templates (mirrors PHP $msg strings)
 */
const messages = {
  loginSuccess: (name) =>
    `*ANIYA ADHAR CENTER*\n\nDear ${name},\n\n*You have successfully logged in.*\n\nWelcome back! All services are available 24/7.`,

  registration: (name, phone, password, domain) =>
    `*ANIYA ADHAR CENTER*\n\n*Thank you* for Registration!\n\nDear ${name} your ID has been created.\n\nUsername: ${phone}\nPassword: ${password}\n\nLogin URL: https://${domain}`,

  userCreated: (name, phone, password) =>
    `*ANIYA ADHAR CENTER*\n\nDear ${name}\n\n*Your ID has been created successfully.*\n\nUsername: ${phone}\nPassword: ${password}\n\n*Login Now:* https://nsdlpanpdffind.xyz/`,

  walletCredit: (username, amount, purpose, newBalance) =>
    `*ANIYA ADHAR CENTER*\nhttps://nsdlpanpdffind.xyz\n\nDear ${username}\n\n₹${amount} ${purpose} payment has been credited to your wallet.\nCurrent balance: ₹${newBalance}`,

  walletDebit: (username, amount, purpose, newBalance) =>
    `*ANIYA ADHAR CENTER*\nhttps://nsdlpanpdffind.xyz\n\nDear ${username}\n\n₹${amount} ${purpose} payment has been debited from your wallet.\nCurrent balance: ₹${newBalance}`,

  walletTopup: (amount, utr, date) =>
    `*ANIYA ADHAR CENTER*\nhttps://nsdlpanpdffind.xyz\n\nDear Partner,\n\nYour Wallet Top-up ₹${amount} is Successful.\nUTR No: ${utr}\nDate: ${date}`,

  passwordReset: (username, newPassword) =>
    `*ANIYA ADHAR CENTER*\n\n*Dear Partner, Your Password has been Reset successfully.*\n\nUsername: ${username}\nNew Password: ${newPassword}\n\nLogin Now: https://nsdlpanpdffind.xyz`,
};

module.exports = { sendWhatsApp, messages };
