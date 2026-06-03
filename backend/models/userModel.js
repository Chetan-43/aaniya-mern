const pool = require('../config/db');

const UserModel = {
  /* ─── Find by phone or email (login) ─── */
  findByCredential: async (identifier) => {
    const [[row]] = await pool.query(
      `SELECT * FROM users WHERE phone = ? OR email = ? LIMIT 1`,
      [identifier, identifier]
    );
    return row || null;
  },

  findById: async (id) => {
    const [[row]] = await pool.query(
      `SELECT id, name, phone, email, type, balance, status, parent, referred_by,
             panfind_fee, date
       FROM users WHERE id = ? LIMIT 1`,
      [id]
    );
    return row || null;
  },

  findByPhone: async (phone) => {
    const [[row]] = await pool.query(
      `SELECT * FROM users WHERE phone = ? LIMIT 1`,
      [phone]
    );
    return row || null;
  },

  exists: async (phone, email) => {
    const [[row]] = await pool.query(
      `SELECT id FROM users WHERE phone = ? OR email = ? LIMIT 1`,
      [phone, email || '']
    );
    return !!row;
  },

  /* ─── Create user (free registration) ─── */
  create: async ({ name, phone, email, password, type, referredBy, orderId }) => {
    const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
      .split('/').reverse().join('-');
    const [result] = await pool.query(
      `INSERT INTO users (name, phone, email, password, type, status, referred_by, order_id, date)
       VALUES (?, ?, ?, ?, ?, '0', ?, ?, ?)`,
      [name, phone, email || '', password, type, referredBy || '', orderId, today]
    );
    return result.insertId;
  },

  /* ─── Create user by admin (adduser.php) ─── */
  createByAdmin: async ({ parent, name, phone, email, type, password }) => {
    const [result] = await pool.query(
      `INSERT INTO users (parent, name, phone, email, type, password, status)
       VALUES (?, ?, ?, ?, ?, ?, '1')`,
      [parent, name, phone, email || '', type, password]
    );
    return result.insertId;
  },

  /* ─── Update ─── */
  update: async (id, fields) => {
    const allowed = ['name', 'phone', 'email', 'type', 'balance', 'status', 'password', 'panfind_fee'];
    const sets = [];
    const vals = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k) && v !== undefined) {
        sets.push(`${k} = ?`);
        vals.push(v);
      }
    }
    if (!sets.length) return;
    vals.push(id);
    await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, vals);
  },

  updatePassword: async (id, hashedPassword) => {
    await pool.query(`UPDATE users SET password = ? WHERE id = ?`, [hashedPassword, id]);
  },

  updateBalance: async (phone, amount, operator = '+') => {
    const op = operator === '-' ? '-' : '+';
    await pool.query(
      `UPDATE users SET balance = balance ${op} ? WHERE phone = ?`,
      [Math.abs(amount), phone]
    );
  },

  setStatus: async (id, status) => {
    await pool.query(`UPDATE users SET status = ? WHERE id = ?`, [status, id]);
  },

  delete: async (id) => {
    await pool.query(`DELETE FROM users WHERE id = ?`, [id]);
  },

  /* ─── Lists ─── */
  getAll: async ({ search, type, status, page = 1, limit = 50 } = {}) => {
    let where = `WHERE u.type NOT IN ('admin','Admin','ADMIN')`;
    const params = [];

    if (search) {
      where += ` AND (u.name LIKE ? OR u.phone LIKE ? OR u.email LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (type)   { where += ` AND u.type = ?`;   params.push(type); }
    if (status !== undefined && status !== '') {
      where += ` AND u.status = ?`;
      params.push(status);
    }

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.phone, u.email, u.type, u.balance, u.status, u.date, u.panfind_fee
       FROM users u ${where}
       ORDER BY u.id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u ${where}`,
      params
    );

    return { rows, total };
  },

  /* ─── My sub-users (myusers.php) ─── */
  getMyUsers: async (parentPhone) => {
    const [rows] = await pool.query(
      `SELECT id, name, phone, email, type, balance, status, date
       FROM users WHERE parent = ? ORDER BY id DESC`,
      [parentPhone]
    );
    return rows;
  },
};

module.exports = UserModel;
