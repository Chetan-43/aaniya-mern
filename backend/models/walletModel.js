const pool = require('../config/db');

const WalletModel = {

  /* ─── wallethistory table ─── */
  addHistory: async ({ userid, amount, balance, purpose, type }) => {
    const [result] = await pool.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, ?, '1', ?)`,
      [userid, amount, balance, purpose, type]
    );
    return result.insertId;
  },

  getHistory: async (userid, { page = 1, limit = 50 } = {}) => {
    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT * FROM wallethistory WHERE userid = ? ORDER BY id DESC LIMIT ? OFFSET ?`,
      [userid, Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM wallethistory WHERE userid = ?`,
      [userid]
    );
    return { rows, total };
  },

  getAllHistory: async ({ page = 1, limit = 50, userid } = {}) => {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];
    if (userid) { where += ' AND userid = ?'; params.push(userid); }

    const [rows] = await pool.query(
      `SELECT * FROM wallethistory ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM wallethistory ${where}`,
      params
    );
    return { rows, total };
  },

  /* ─── payment gateway wallet table ─── */
  txnExists: async (txnId) => {
    const [[row]] = await pool.query(
      `SELECT id FROM wallet WHERE txn_id = ? LIMIT 1`,
      [txnId]
    );
    return !!row;
  },

  insertTxn: async ({ txnId, bankTxnId, respMsg, paymentMode, status, amount, phone }) => {
    const date = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const [result] = await pool.query(
      `INSERT INTO wallet (txn_id, BANKTXNID, RESPMSG, date, PAYMENTMODE, status, amount, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [txnId, bankTxnId, respMsg, date, paymentMode, status, amount, phone]
    );
    return result.insertId;
  },

  getWalletList: async ({ page = 1, limit = 50 } = {}) => {
    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT w.*, u.name AS user_name
       FROM wallet w LEFT JOIN users u ON u.phone = w.phone
       ORDER BY w.id DESC LIMIT ? OFFSET ?`,
      [Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM wallet`);
    return { rows, total };
  },
};

module.exports = WalletModel;
