/* controllers/aadharController.js */
const pool = require('../config/db');
const fs   = require('fs');
const path = require('path');

/* helper: format aadhaar as  XXXX XXXX XXXX */
const fmtAadhar = (n) =>
  String(n).replace(/\D/g, '').replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

/* ═══════════════════════════════════════════════════
   GET /api/aadhar  — list for logged-in user
   GET /api/aadhar/admin/all — admin sees all
═══════════════════════════════════════════════════ */
exports.getList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const { page = 1, limit = 25 } = req.query;
    const offset  = (page - 1) * limit;

    const [rows] = await pool.query(
      `SELECT aadharmanualid, aadharno, originalaadharno, aadharname,
              fathername, dob, gender, locallanguage, createdatetime
       FROM aadharmanual
       WHERE userid = ?
       ORDER BY aadharmanualid DESC
       LIMIT ? OFFSET ?`,
      [phone, Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM aadharmanual WHERE userid = ?`, [phone]
    );

    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) {
    console.error('aadhar.getList:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ═══════════════════════════════════════════════════
   GET /api/aadhar/admin/all
═══════════════════════════════════════════════════ */
exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 25, search } = req.query;
    const offset = (page - 1) * limit;
    let   where  = '1=1';
    const params = [];

    if (search) {
      where += ' AND (a.aadharno LIKE ? OR a.aadharname LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [rows] = await pool.query(
      `SELECT a.*, u.name AS user_name
       FROM aadharmanual a
       LEFT JOIN users u ON u.phone = a.userid
       WHERE ${where}
       ORDER BY a.aadharmanualid DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM aadharmanual a WHERE ${where}`, params
    );

    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) {
    console.error('aadhar.getAll:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ═══════════════════════════════════════════════════
   GET /api/aadhar/:id  — single record (for print)
═══════════════════════════════════════════════════ */
exports.getOne = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';

    const [[row]] = await pool.query(
      `SELECT * FROM aadharmanual WHERE aadharmanualid = ?`, [req.params.id]
    );

    if (!row) return res.status(404).json({ success: false, message: 'Record not found' });

    // Non-admin can only see their own records
    if (!isAdmin && row.userid !== phone)
      return res.status(403).json({ success: false, message: 'Forbidden' });

    return res.json({ success: true, record: row });
  } catch (err) {
    console.error('aadhar.getOne:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/* ═══════════════════════════════════════════════════
   POST /api/aadhar  — create new manual aadhaar
═══════════════════════════════════════════════════ */
exports.create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const phone = req.user.phone;

    /* ── 1. balance check ── */
    const [[user]] = await conn.query(
      `SELECT balance FROM users WHERE phone = ?`, [phone]
    );
    const [[pricing]] = await conn.query(
      `SELECT price FROM pricing WHERE service_name = 'aadhar_manual_fee' LIMIT 1`
    );
    const fee = pricing?.price ?? 10;

    if (Number(user.balance) < Number(fee)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Insufficient balance. Please recharge.' });
    }

    /* ── 2. extract fields ── */
    const {
      aadharno, name, fathername, dobadhar,
      gender, genderlocal, birthtithilocal,
      language, namelocal, addresslocal, patalocal,
      houseno, street, vtcandpost, dist, statename, pincode,
    } = req.body;

    /* ── 3. basic validation ── */
    const required = { aadharno, name, fathername, dobadhar, gender, language, namelocal, addresslocal };
    for (const [k, v] of Object.entries(required)) {
      if (!v || !String(v).trim()) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: `${k} is required` });
      }
    }
    if (String(aadharno).replace(/\D/g, '').length !== 12) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Aadhaar number must be 12 digits' });
    }

    /* ── 4. duplicate check ── */
    const [[dup]] = await conn.query(
      `SELECT aadharmanualid FROM aadharmanual WHERE aadharno = ? LIMIT 1`,
      [aadharno.replace(/\D/g, '')]
    );
    if (dup) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'This Aadhaar number already exists' });
    }

    /* ── 5. build address & formatted no ── */
    const cleanNo      = aadharno.replace(/\D/g, '');
    const originalNo   = fmtAadhar(cleanNo);
    const building     = req.body.building || '';
    const gali         = req.body.gali || street || '';
    const locality     = req.body.locality || '';
    const fulladdress  = building
      ? `S/O ${fathername}, ${building} ${gali} ${locality} ${vtcandpost}, ${dist}, ${statename}, ${pincode}`
      : `S/O ${fathername}, ${gali} ${locality} ${vtcandpost}, ${dist}, ${statename}, ${pincode}`;

    /* ── 6. photo path ── */
    const photoPath = req.file
      ? `uploads/aadhar/${req.file.filename}`
      : '';

    /* ── 7. get next srno ── */
    const [[{ maxSrno }]] = await conn.query(
      `SELECT COALESCE(MAX(srno),0) AS maxSrno FROM aadharmanual`
    );
    const srno = maxSrno + 1;

    /* ── 8. insert record ── */
    const [result] = await conn.query(
      `INSERT INTO aadharmanual
         (aadharno, originalaadharno, aadharname, fathername, dob, gender,
          sexinlocal, fulladdress, locallanguage, localname, localaddress,
          imagepathoriginal, dobinlocal, pata, houseno, street, vtcandpost,
          dist, statename, pincode, srno, userid, createdatetime)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
      [
        cleanNo, originalNo, name, fathername, dobadhar, gender,
        genderlocal || gender, fulladdress, language, namelocal, addresslocal,
        photoPath, birthtithilocal || '', patalocal || '',
        houseno || '', street || '', vtcandpost || '',
        dist || '', statename || '', pincode || '',
        srno, phone,
      ]
    );
    const insertId = result.insertId;

    /* ── 9. debit wallet ── */
    await conn.query(
      `UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]
    );
    const [[updated]] = await conn.query(
      `SELECT balance FROM users WHERE phone = ?`, [phone]
    );
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, 'Aadhar Card Manual', '1', 'debit')`,
      [phone, fee, updated.balance]
    );

    /* ── 10. referral commission ── */
    const [[u]] = await conn.query(`SELECT referred_by FROM users WHERE phone = ?`, [phone]);
    if (u?.referred_by && u.referred_by !== 0) {
      const [[priceRow]] = await conn.query(
        `SELECT discom FROM pricing WHERE service_name = 'aadhar_commission' LIMIT 1`
      ).catch(() => [[null]]);
      const commission = priceRow?.discom ?? 0;
      if (commission > 0) {
        await conn.query(
          `UPDATE users SET balance = balance + ? WHERE phone = ?`, [commission, u.referred_by]
        );
        await conn.query(
          `INSERT INTO commission_report (userid, commission, cardprint, refid, date)
           VALUES (?, ?, 1, ?, CURDATE())`,
          [u.referred_by, commission, phone]
        );
      }
    }

    await conn.commit();

    return res.json({
      success: true,
      message: 'Aadhaar record created successfully',
      id: insertId,
      balance: updated.balance,
      fee,
    });
  } catch (err) {
    await conn.rollback();
    // Delete uploaded file if DB failed
    if (req.file) fs.unlink(req.file.path, () => {});
    console.error('aadhar.create:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

/* ═══════════════════════════════════════════════════
   DELETE /api/aadhar/:id
═══════════════════════════════════════════════════ */
exports.remove = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';

    const [[row]] = await pool.query(
      `SELECT aadharmanualid, userid, imagepathoriginal
       FROM aadharmanual WHERE aadharmanualid = ?`, [req.params.id]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Record not found' });
    if (!isAdmin && row.userid !== phone)
      return res.status(403).json({ success: false, message: 'Forbidden' });

    await pool.query(`DELETE FROM aadharmanual WHERE aadharmanualid = ?`, [req.params.id]);

    // Delete photo file
    if (row.imagepathoriginal) {
      fs.unlink(path.join(__dirname, '..', row.imagepathoriginal), () => {});
    }

    return res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    console.error('aadhar.remove:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
