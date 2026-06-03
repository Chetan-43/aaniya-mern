const pool       = require('../config/db');
const apiService = require('../services/apiService');

/* ─── Helper: deduct balance and record history ─── */
const deductBalance = async (conn, phone, fee, service) => {
  await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
  const [[u]] = await conn.query(`SELECT balance FROM users WHERE phone = ?`, [phone]);
  await conn.query(
    `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
     VALUES (?, ?, ?, ?, '1', 'Debit')`,
    [phone, fee, u.balance, service]
  );
  return u.balance;
};

/* ─── Helper: app number generator ─── */
const genAppNo = (prefix = 'AHK') =>
  `${prefix}_${Math.floor(Math.random() * 900000 + 100000)}`;

/* ─── Helper: validate PAN ─── */
const isValidPan = (pan) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan);

/* ─────────────────────────────────────────────────────────
   POST /api/services/pan-find
───────────────────────────────────────────────────────── */
exports.panFind = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { aadhaar_no } = req.body;
    const phone = req.user.phone;

    if (!aadhaar_no || aadhaar_no.length !== 12)
      return res.status(400).json({ success: false, message: 'Enter valid 12-digit Aadhaar number' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'pan_no' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 20);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const apiData = await apiService.panFindByAadhaar(aadhaar_no);
    const appNo   = genAppNo('AHK_PAN');

    if (apiData?.error || (!apiData?.pan_no && apiData?.StatusCode !== '100' && apiData?.StatusCode !== '2000')) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: apiData?.error || apiData?.message || 'PAN not found.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    await deductBalance(conn, phone, fee, 'PAN Number Find');

    await conn.query(
      `INSERT INTO instantpan_find (application_no, username, aadhaar_no, pan_no, clint_id, status, status_code, fee, old_balance, new_balance, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [appNo, phone, aadhaar_no, apiData.pan_no, apiData.client_id || '', apiData.message || 'success', apiData.StatusCode || '', fee, oldBalance, newBalance, apiData.message || '']
    );

    await conn.commit();
    return res.json({
      success: true, message: 'PAN found successfully',
      data: { pan_no: apiData.pan_no, name: apiData.name, father_name: apiData.fathername, gender: apiData.gender, dob: apiData.dob, aadhaar_no },
      fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('panFind error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/pan-find/list
───────────────────────────────────────────────────────── */
exports.panFindList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset  = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (pan_no LIKE '%${search}%' OR aadhaar_no LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM instantpan_find WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM instantpan_find WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/vehicle-check
───────────────────────────────────────────────────────── */
exports.vehicleCheck = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { vehicle_no } = req.body;
    const phone = req.user.phone;
    if (!vehicle_no) return res.status(400).json({ success: false, message: 'Vehicle number required' });
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'rc_vehical_fee' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 18);
    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' }); }
    const apiData = await apiService.vehicleDetailsCheck(vehicle_no);
    if (!apiData || apiData.status === 'error') { await conn.rollback(); return res.status(400).json({ success: false, message: apiData?.message || 'Vehicle not found' }); }
    await deductBalance(conn, phone, fee, 'RC Vehicle Check');
    await conn.commit();
    return res.json({ success: true, data: apiData, fee });
  } catch (err) { await conn.rollback(); return res.status(500).json({ success: false, message: 'Service error: ' + err.message }); }
  finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/dl-find
───────────────────────────────────────────────────────── */
exports.dlFind = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { dl_no, dob } = req.body;
    const phone = req.user.phone;
    if (!dl_no || !dob) return res.status(400).json({ success: false, message: 'DL number and DOB required' });
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'dlFindfee' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 18);
    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' }); }
    const apiData = await apiService.dlFindByNumber(dl_no, dob);
    if (!apiData || apiData.status === 'error') { await conn.rollback(); return res.status(400).json({ success: false, message: apiData?.message || 'DL not found' }); }
    await deductBalance(conn, phone, fee, 'DL Find');
    await conn.commit();
    return res.json({ success: true, data: apiData, fee });
  } catch (err) { await conn.rollback(); return res.status(500).json({ success: false, message: 'Service error: ' + err.message }); }
  finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/ration-card
───────────────────────────────────────────────────────── */
exports.rationCardFind = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { aadhaar_no } = req.body;
    const phone = req.user.phone;
    if (!aadhaar_no) return res.status(400).json({ success: false, message: 'Aadhaar number required' });
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'ration_pdf_hkb_print_fee' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 10);
    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' }); }
    const apiData = await apiService.rationCardFind(aadhaar_no);
    if (!apiData || apiData.status === 'error') { await conn.rollback(); return res.status(400).json({ success: false, message: apiData?.message || 'Ration card not found' }); }
    await deductBalance(conn, phone, fee, 'Ration Card Find');
    await conn.commit();
    return res.json({ success: true, data: apiData, fee });
  } catch (err) { await conn.rollback(); return res.status(500).json({ success: false, message: 'Service error: ' + err.message }); }
  finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/ayushman-find
───────────────────────────────────────────────────────── */
exports.ayushmanFind = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { aadhaar_no } = req.body;
    const phone = req.user.phone;
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'ayushman_price' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 10);
    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' }); }
    const apiData = await apiService.ayushmanCardFind(aadhaar_no);
    if (!apiData || apiData.status === 'error') { await conn.rollback(); return res.status(400).json({ success: false, message: apiData?.message || 'Ayushman card not found' }); }
    await deductBalance(conn, phone, fee, 'Ayushman Card Find');
    await conn.commit();
    return res.json({ success: true, data: apiData, fee });
  } catch (err) { await conn.rollback(); return res.status(500).json({ success: false, message: 'Service error: ' + err.message }); }
  finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/download-history
───────────────────────────────────────────────────────── */
exports.downloadHistory = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 50, service } = req.query;
    const offset  = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `userid = '${phone}'`;
    if (service) where += ` AND service = '${service}'`;
    const [rows]        = await pool.query(`SELECT * FROM alldownload WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM alldownload WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/pricing
───────────────────────────────────────────────────────── */
exports.getPricing = async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM pricing ORDER BY id ASC`);
    return res.json({ success: true, pricing: rows });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/pan-details-verify
───────────────────────────────────────────────────────── */
exports.panDetailsVerify = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { pan_no } = req.body;
    const phone = req.user.phone;
    if (!pan_no || !isValidPan(pan_no)) return res.status(400).json({ success: false, message: 'Enter valid PAN number (e.g. ABCDE1234F)' });
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'pan_no' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 20);
    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' }); }
    const apiData    = await apiService.panDetailsVerify(pan_no);
    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    await deductBalance(conn, phone, fee, 'PAN Details Verify');
    await conn.query(
      `INSERT INTO instantpan_find (application_no, username, aadhaar_no, pan_no, clint_id, status, status_code, fee, old_balance, new_balance, message, date)
       VALUES (?, ?, ?, ?, ?, 'success', ?, ?, ?, ?, ?, NOW())`,
      [genAppNo('AHK_PAN'), phone, apiData.masked_aadhaar || '', apiData.pan_no, apiData.client_id || '', apiData.StatusCode || '100', fee, oldBalance, newBalance, apiData.message || '']
    );
    await conn.commit();
    return res.json({
      success: true, message: 'PAN verified successfully',
      data: { pan_no: apiData.pan_no, name: apiData.name, dob: apiData.dob, gender: apiData.gender, masked_aadhaar: apiData.masked_aadhaar, aadhaar_linked: apiData.aadhaar_linked },
      fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('panDetailsVerify error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   POST /api/services/pan-aadhaar-link
   Table: pan_aadhaar_link
   Columns (17): application_no, username, aadhaar_no, pan_no, name,
     father_name, dob, gender, linking_status, reason, detailed_reason,
     raw_response, status, status_code, fee, old_balance, new_balance, message
───────────────────────────────────────────────────────── */
exports.panAadhaarLink = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { aadhaar_no } = req.body;
    const phone = req.user.phone;

    if (!aadhaar_no || !/^\d{12}$/.test(aadhaar_no)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Enter valid 12-digit Aadhaar number' });
    }

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'pan_aadhaar_link' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 55);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_PAL');

    // Deduct + wallet history INSIDE transaction
    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`,
      [phone, fee, newBalance, 'PAN-Aadhaar Link Check']
    );

    // Call external API
    const apiData = await apiService.panAadhaarLinkCheck(aadhaar_no);

    // Save result — columns match actual pan_aadhaar_link schema exactly
    await conn.query(
      `INSERT INTO pan_aadhaar_link
         (application_no, username, aadhaar_no, pan_no, name, father_name, dob, gender,
          linking_status, reason, detailed_reason, raw_response,
          status, status_code, fee, old_balance, new_balance, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        appNo, phone, aadhaar_no,
        apiData.full_pan || apiData.masked_pan || null,
        apiData.full_name   || null,
        apiData.father_name || null,
        apiData.dob         || null,
        apiData.gender      || null,
        apiData.linking_status ? 1 : 0,
        apiData.reason          || null,
        apiData.detailed_reason || null,
        JSON.stringify(apiData),
        apiData.linking_status ? 'success' : 'not_linked',
        apiData.StatusCode || '100',
        fee, oldBalance, newBalance,
        apiData.reason || apiData.message || '',
      ]
    );

    await conn.commit();
    return res.json({
      success: true, message: 'Link check completed',
      data: {
        aadhaar_no,
        masked_pan:      apiData.masked_pan,
        full_pan:        apiData.full_pan,
        full_name:       apiData.full_name,
        father_name:     apiData.father_name,
        dob:             apiData.dob,
        gender:          apiData.gender,
        linking_status:  apiData.linking_status,
        reason:          apiData.reason,
        detailed_reason: apiData.detailed_reason,
      },
      fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('panAadhaarLink error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   PAN NO (Apply / List / Admin / Update)
───────────────────────────────────────────────────────── */
exports.applyPan = async (req, res) => {
  const { name, aadhaar_no, dob = '', ret_wp_no } = req.body;
  const appliedby = req.user.phone;
  if (!name?.trim()) return res.status(400).json({ success: false, message: 'Name is required' });
  if (!aadhaar_no || String(aadhaar_no).replace(/\D/g, '').length !== 12) return res.status(400).json({ success: false, message: 'Enter valid Aadhaar number' });
  if (!ret_wp_no || String(ret_wp_no).length < 10) return res.status(400).json({ success: false, message: 'Enter valid WhatsApp number' });
  const cleanAadhaar = String(aadhaar_no).replace(/\D/g, '');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = ?`, ['pan_no']);
    if (!pricing) { await conn.rollback(); return res.status(500).json({ success: false, message: 'Service pricing not configured' }); }
    const fee = parseFloat(pricing.price);
    const [[userRow]] = await conn.query(`SELECT balance,name FROM users WHERE phone=?`, [appliedby]);
    if (!userRow) { await conn.rollback(); return res.status(404).json({ success: false, message: 'User not found' }); }
    const currentBalance = parseFloat(userRow.balance);
    if (currentBalance < fee) { await conn.rollback(); return res.status(400).json({ success: false, message: `Wallet Balance Low. Need ₹${fee}, Available ₹${currentBalance}` }); }
    const newBalance     = currentBalance - fee;
    const application_no = genAppNo('AHK');
    const dobValue       = dob?.trim() || 'SLOW PAN CARD';
    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone=?`, [fee, appliedby]);
    await conn.query(`INSERT INTO wallethistory (userid,amount,balance,purpose,status,type) VALUES(?,?,?,?,?,?)`, [appliedby, fee, newBalance, 'PAN Number Find', '1', 'Debit']);
    const [insert] = await conn.query(`INSERT INTO pan_no (application_no,appliedby,name,aadhaar_no,dob,status,ret_wp_no,fee) VALUES(?,?,?,?,?,?,?,?)`, [application_no, appliedby, name.trim(), cleanAadhaar, dobValue, 'pending', ret_wp_no.trim(), fee]);
    await conn.commit();
    res.json({ success: true, message: 'Application Submitted', data: { id: insert.insertId, application_no, status: 'pending', fee, balance_after: newBalance } });
  } catch (err) { await conn.rollback(); console.error(err); res.status(500).json({ success: false, message: 'Server error' }); }
  finally { conn.release(); }
};

exports.userPanList = async (req, res) => {
  const appliedby = req.user.phone;
  const page  = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 25);
  const offset = (page - 1) * limit;
  const search = req.query.search?.trim() || '';
  const status = req.query.status?.trim() || '';
  try {
    const conditions = ['p.appliedby=?'];
    const params = [appliedby];
    if (search) { conditions.push('(p.aadhaar_no LIKE ? OR p.application_no LIKE ? OR p.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (status) { conditions.push('p.status=?'); params.push(status); }
    const where = 'WHERE ' + conditions.join(' AND ');
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pan_no p ${where}`, params);
    const [records]     = await pool.query(`SELECT p.id,p.application_no,p.name,p.aadhaar_no,p.dob,p.pan_no,p.status,p.ret_wp_no,p.fee,p.apply_date FROM pan_no p ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ success: true, records, total, page, limit });
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server error' }); }
};

exports.adminPanList = async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 25);
  const offset = (page - 1) * limit;
  const search = req.query.search?.trim() || '';
  const status = req.query.status?.trim() || '';
  try {
    const conditions = [];
    const params = [];
    if (search) { conditions.push('(p.aadhaar_no LIKE ? OR p.application_no LIKE ? OR p.name LIKE ? OR p.appliedby LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
    if (status) { conditions.push('p.status=?'); params.push(status); }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pan_no p ${where}`, params);
    const [records]     = await pool.query(`SELECT p.id,p.application_no,p.appliedby,u.name AS username,p.name,p.aadhaar_no,p.dob,p.pan_no,p.status,p.ret_wp_no,p.fee,p.apply_date FROM pan_no p LEFT JOIN users u ON u.phone=p.appliedby ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ success: true, records, total, page, limit });
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server error' }); }
};

exports.updatePan = async (req, res) => {
  const { id } = req.params;
  const { pan_no, status } = req.body;
  const recordId = parseInt(id);
  if (!recordId) return res.status(400).json({ success: false, message: 'Invalid ID' });
  if (!pan_no && !status) return res.status(400).json({ success: false, message: 'Provide pan_no or status' });
  if (pan_no && !isValidPan(pan_no.trim().toUpperCase())) return res.status(400).json({ success: false, message: 'Invalid PAN format' });
  const conn = await pool.getConnection();
  try {
    const [[existing]] = await conn.query(`SELECT id FROM pan_no WHERE id=?`, [recordId]);
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });
    const setClauses = [];
    const params = [];
    if (pan_no) { setClauses.push('pan_no=?', 'status=?'); params.push(pan_no.trim().toUpperCase(), 'success'); }
    if (status) { setClauses.push('status=?'); params.push(status); }
    params.push(recordId);
    await conn.query(`UPDATE pan_no SET ${setClauses.join(',')} WHERE id=?`, params);
    res.json({ success: true, message: 'Updated successfully' });
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server error' }); }
  finally { conn.release(); }
};


/* ═════════════════════════════════════════════════════════════════════
   POST /api/services/mobile-to-rc
   
   FIX: Removed conn2 pattern. Uses single pool.query() after commit.
        All errors now logged with sqlMessage so you can see real cause.
   
   Table mobile_to_rc columns (11):
     application_no, username, mobile_no, rc_count, raw_response,
     status, status_code, fee, old_balance, new_balance, message
═══════════════════════════════════════════════════════════════════════ */
exports.mobileToRC = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { mobile_no } = req.body;
    const phone = req.user.phone;

    if (!mobile_no || !/^\d{10}$/.test(mobile_no))
      return res.status(400).json({ success: false, message: 'Enter valid 10-digit mobile number' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'mobile_to_rc' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 8.15);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_MRC');

    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(`INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`, [phone, fee, newBalance, 'Mobile To RC']);
    await conn.commit();

    // Call external API
    let apiData = null, apiSuccess = false, apiMessage = 'No RC found for this mobile number';
    try {
      apiData    = await apiService.mobileToRC(mobile_no);
      apiSuccess = true;
      apiMessage = apiData?.not_found ? 'No RC registered under this mobile number' : 'RC details found';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'RC lookup failed';
    }

    // Save to DB — uses pool directly (no conn2, no transaction needed here)
    const rcNumbers = apiData?.rc_number || [];
    try {
      await pool.query(
        `INSERT INTO mobile_to_rc
           (application_no, username, mobile_no, rc_count, raw_response,
            status, status_code, fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone, mobile_no,
          Array.isArray(rcNumbers) ? rcNumbers.length : 0,
          JSON.stringify(apiData),
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      // sqlMessage gives the real MySQL error (e.g. "Unknown column 'xyz'")
      console.error('[mobile_to_rc] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success: true, api_success: apiSuccess, message: apiMessage,
      data: apiData || { rc_number: [], mobile_number: mobile_no },
      application_no: appNo, fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[mobileToRC] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};


/* ═════════════════════════════════════════════════════════════════════
   POST /api/services/mobile-to-pan

   FIX: INSERT now includes ALL 17 columns matching actual table schema.
        Old code had only 13 columns — missing dob, gender, father_name,
        masked_aadhaar caused silent failure in MySQL strict mode.

   Table mobile_to_pan columns (17):
     application_no, username, mobile_no, name, pan_no, full_name,
     dob, gender, father_name, masked_aadhaar, raw_response,
     status, status_code, fee, old_balance, new_balance, message
═══════════════════════════════════════════════════════════════════════ */
exports.mobileToPAN = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { mobile_no, name } = req.body;
    const phone = req.user.phone;

    if (!mobile_no || !/^\d{10}$/.test(mobile_no))
      return res.status(400).json({ success: false, message: 'Enter valid 10-digit mobile number' });
    if (!name || name.trim().length < 2)
      return res.status(400).json({ success: false, message: 'Enter the name linked to PAN' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'mobile_to_pan' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 2);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_MTP');

    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(`INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`, [phone, fee, newBalance, 'Mobile To PAN']);
    await conn.commit();

    // Call external API
    let apiData = null, apiSuccess = false, apiMessage = 'No PAN found for this mobile number';
    try {
      apiData    = await apiService.mobileToPAN(mobile_no, name.trim());
      apiSuccess = true;
      apiMessage = 'PAN details found';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'PAN lookup failed';
    }

    // Save to DB — all 17 columns, matches table schema exactly
    const d = apiData || {};
    try {
      await pool.query(
        `INSERT INTO mobile_to_pan
           (application_no, username, mobile_no, name, pan_no, full_name,
            dob, gender, father_name, masked_aadhaar, raw_response,
            status, status_code, fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone, mobile_no, name.trim(),
          // API returns Pan_Number, Name, Mobile_No — map all variants
          d.Pan_Number    || d.pan_number   || d.pan_no      || null,
          d.Name          || d.full_name    || d.name        || null,
          d.dob           || d.DOB          || null,
          d.gender        || d.Gender       || null,
          d.father_name   || d.fathername   || null,
          d.masked_aadhaar || null,
          JSON.stringify(apiData),
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      console.error('[mobile_to_pan] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success: true, api_success: apiSuccess, message: apiMessage,
      data: apiData || null, application_no: appNo, fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[mobileToPAN] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};


/* ═════════════════════════════════════════════════════════════════════
   POST /api/services/vehicle-challan

   Table vehicle_challan columns (14):
     application_no, username, vehicle_no, chassis_no, engine_no,
     total_challans, total_amount, raw_response,
     status, status_code, fee, old_balance, new_balance, message
═══════════════════════════════════════════════════════════════════════ */
exports.vehicleChallan = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { vehicle_no, chassis_no, engine_no } = req.body;
    const phone = req.user.phone;

    if (!vehicle_no || !chassis_no || !engine_no)
      return res.status(400).json({ success: false, message: 'Vehicle number, chassis number and engine number are required' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'vehicle_challan' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 2.50);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_CHL');

    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(`INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`, [phone, fee, newBalance, 'Vehicle Challan Check']);
    await conn.commit();

    let apiData = null, apiSuccess = false, apiMessage = 'No challan data found';
    try {
      apiData    = await apiService.vehicleChallan(vehicle_no, chassis_no, engine_no);
      apiSuccess = true;
      const count = Array.isArray(apiData?.Challans) ? apiData.Challans.length : 0;
      apiMessage  = count > 0 ? `${count} challan(s) found` : 'No pending challans found';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'Challan lookup failed';
    }

    const challans    = apiData?.Challans || [];
    const totalAmount = challans.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
    try {
      await pool.query(
        `INSERT INTO vehicle_challan
           (application_no, username, vehicle_no, chassis_no, engine_no,
            total_challans, total_amount, raw_response,
            status, status_code, fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone,
          vehicle_no.toUpperCase(), chassis_no.toUpperCase(), engine_no.toUpperCase(),
          challans.length, totalAmount, JSON.stringify(apiData),
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      console.error('[vehicle_challan] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success: true, api_success: apiSuccess, message: apiMessage,
      data: apiData || { Challans: [], total: 0 },
      application_no: appNo, fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[vehicleChallan] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};


/* ═════════════════════════════════════════════════════════════════════
   POST /api/services/voter-id-verify

   Table voter_id_verify columns (23):
     application_no, username, voter_id, name, father_name, dob, gender,
     age, state, district, ac_name, pc_name, part_no, serial_no, ps_name,
     address, raw_response, status, status_code, fee, old_balance,
     new_balance, message
═══════════════════════════════════════════════════════════════════════ */
exports.voterIdVerify = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { voter_id } = req.body;
    const phone = req.user.phone;

    if (!voter_id || voter_id.trim().length < 8 || voter_id.trim().length > 12)
      return res.status(400).json({ success: false, message: 'Enter valid Voter ID (EPIC number)' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'voter_id_verify' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 5);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_VTR');

    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(`INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`, [phone, fee, newBalance, 'Voter ID Verification']);
    await conn.commit();

    let apiData = null, apiSuccess = false, apiMessage = 'Voter ID not found';
    try {
      apiData    = await apiService.voterIdVerify(voter_id.trim().toUpperCase());
      apiSuccess = true;
      apiMessage = 'Voter ID details found';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'Voter ID lookup failed';
    }

    const d = apiData || {};
    try {
      await pool.query(
        `INSERT INTO voter_id_verify
           (application_no, username, voter_id, name, father_name, dob, gender, age,
            state, district, ac_name, pc_name, part_no, serial_no, ps_name, address,
            raw_response, status, status_code, fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone, voter_id.trim().toUpperCase(),
          d.holder_name    || d.name           || d.Name         || null,
          d.relation       || d.relation_name  || d.father_name  || null,
          d.dob            || d.DOB            || null,
          d.gender         || d.Gender         || null,
          d.age            || null,
          d.state          || d.State          || null,
          d.district       || d.area           || d.District     || null,
          d.ac_name        || d.assembly_name  || null,
          d.pc_name        || d.parliament_name || null,
          d.part_no        || null,
          d.serial_no      || null,
          d.ps_name        || d.polling_station || null,
          d.address        || d.Address        || null,
          apiData ? JSON.stringify(apiData) : null,
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      console.error('[voter_id_verify] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success: true, api_success: apiSuccess, message: apiMessage,
      data: apiData || null, application_no: appNo, fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[voterIdVerify] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/voter-id-verify/list
───────────────────────────────────────────────────────── */
exports.voterIdVerifyList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (voter_id LIKE '%${search}%' OR name LIKE '%${search}%' OR application_no LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM voter_id_verify WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM voter_id_verify WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};


/* ═════════════════════════════════════════════════════════════════════
   POST /api/services/rc-owner-history

   FIX: Was using current_owner_number + owner_history — columns that
        DO NOT EXIST in the table. Now maps to actual schema.

   Table rc_owner_history columns (26):
     application_no, username, vehicle_no,
     owner_name, father_name, mobile_no, dob, address,
     registration_date, chassis_no, engine_no,
     fuel_type, vehicle_class, maker_model, color,
     insurance_upto, fitness_upto, rto, state,
     raw_response, status, status_code,
     fee, old_balance, new_balance, message
═══════════════════════════════════════════════════════════════════════ */
exports.rcOwnerHistory = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { vehicle_no } = req.body;
    const phone = req.user.phone;

    if (!vehicle_no || vehicle_no.trim().length < 6)
      return res.status(400).json({ success: false, message: 'Enter valid vehicle number' });

    const [[pricing]] = await conn.query(`SELECT price FROM pricing WHERE service_name = 'rc_owner_history' LIMIT 1`);
    const fee = parseFloat(pricing?.price || 15);

    const [[user]] = await conn.query(`SELECT balance FROM users WHERE phone = ? FOR UPDATE`, [phone]);
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_RC');

    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(`INSERT INTO wallethistory (userid, amount, balance, purpose, status, type) VALUES (?, ?, ?, ?, '1', 'Debit')`, [phone, fee, newBalance, 'RC Owner History']);
    await conn.commit();

    let apiData = null, apiSuccess = false, apiMessage = 'RC details not found';
    try {
      apiData    = await apiService.rcOwnerHistory(vehicle_no.trim().toUpperCase());
      apiSuccess = true;
      apiMessage = 'RC owner details found';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'RC lookup failed';
    }

    // Maps planapi.in RcOwnerHistory + RCVerification response fields
    // to the actual rc_owner_history table columns
    const d = apiData || {};
    try {
      await pool.query(
        `INSERT INTO rc_owner_history
           (application_no, username, vehicle_no,
            owner_name, father_name, mobile_no, dob, address,
            registration_date, chassis_no, engine_no,
            fuel_type, vehicle_class, maker_model, color,
            insurance_upto, fitness_upto, rto, state,
            raw_response, status, status_code,
            fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone, vehicle_no.trim().toUpperCase(),
          d.current_owner_name || d.owner_name || d.owner || null,
          d.father_name        || null,
          d.mobile_no          || d.mobile     || null,
          d.dob                || d.DOB        || null,
          d.present_address    || d.permanent_address || d.address || null,
          d.registration_date  || d.reg_date   || null,
          d.chassis_no         || d.chassis    || null,
          d.engine_no          || d.engine     || null,
          d.fuel_type          || null,
          d.vehicle_class_desc || d.vehicle_class || null,
          d.maker_model        || d.maker_description || d.model || null,
          d.color              || null,
          d.insurance_upto     || null,
          d.fitness_upto       || null,
          d.office_name        || d.rto_name   || null,
          d.state              || d.State      || null,
          apiData ? JSON.stringify(apiData) : null,
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      console.error('[rc_owner_history] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success: true, api_success: apiSuccess, message: apiMessage,
      data: apiData || null, application_no: appNo, fee, newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[rcOwnerHistory] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally { conn.release(); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/rc-owner-history/list
───────────────────────────────────────────────────────── */
exports.rcOwnerHistoryList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (vehicle_no LIKE '%${search}%' OR owner_name LIKE '%${search}%' OR application_no LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM rc_owner_history WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM rc_owner_history WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/pan-aadhaar-link/list
───────────────────────────────────────────────────────── */
exports.panAadhaarLinkList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 25, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (aadhaar_no LIKE '%${search}%' OR pan_no LIKE '%${search}%' OR name LIKE '%${search}%' OR application_no LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM pan_aadhaar_link WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pan_aadhaar_link WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/mobile-to-rc/list
───────────────────────────────────────────────────────── */
exports.mobileToRCList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 25, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (mobile_no LIKE '%${search}%' OR application_no LIKE '%${search}%' OR username LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM mobile_to_rc WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM mobile_to_rc WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/mobile-to-pan/list
───────────────────────────────────────────────────────── */
exports.mobileToPANList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 25, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (mobile_no LIKE '%${search}%' OR pan_no LIKE '%${search}%' OR full_name LIKE '%${search}%' OR name LIKE '%${search}%' OR application_no LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM mobile_to_pan WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM mobile_to_pan WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/vehicle-challan/list
───────────────────────────────────────────────────────── */
exports.vehicleChallanList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 25, search = '' } = req.query;
    const offset = (page - 1) * limit;
    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) where += ` AND (vehicle_no LIKE '%${search}%' OR chassis_no LIKE '%${search}%' OR application_no LIKE '%${search}%' OR username LIKE '%${search}%')`;
    const [rows]        = await pool.query(`SELECT * FROM vehicle_challan WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [Number(limit), offset]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM vehicle_challan WHERE ${where}`);
    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) { return res.status(500).json({ success: false, message: 'Server error' }); }
};

// ═══════════════════════════════════════════════════════════════
// serviceController.js  ← ADD THESE TWO EXPORTS
//
// POST /api/services/pan-by-gst
// GET  /api/services/pan-by-gst/list
//
// Table: pan_by_gst  (12 columns + id + apply_date)
//   application_no, username, gst_number, pan_number,
//   raw_response, status, status_code, fee,
//   old_balance, new_balance, message, apply_date
// ═══════════════════════════════════════════════════════════════

/* ─── GST number format validator ───────────────────────────
   Format: 2-digit state code + 10-char PAN + 1 digit + Z + checksum
   e.g.  22ABCDE1234F1Z5
──────────────────────────────────────────────────────────── */
const isValidGST = (gst) =>
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst);

/* ─────────────────────────────────────────────────────────
   POST /api/services/pan-by-gst
───────────────────────────────────────────────────────── */
exports.panByGST = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { gst_number } = req.body;
    const phone = req.user.phone;

    const cleanGST = (gst_number || '').trim().toUpperCase();
    if (!cleanGST || !isValidGST(cleanGST)) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Enter valid GST number (e.g. 22ABCDE1234F1Z5)',
      });
    }

    const [[pricing]] = await conn.query(
      `SELECT price FROM pricing WHERE service_name = 'pan_by_gst' LIMIT 1`
    );
    const fee = parseFloat(pricing?.price || 5);

    const [[user]] = await conn.query(
      `SELECT balance FROM users WHERE phone = ? FOR UPDATE`,
      [phone]
    );
    if (parseFloat(user.balance) < fee) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Low Balance! Please recharge first.' });
    }

    const oldBalance = parseFloat(user.balance);
    const newBalance = oldBalance - fee;
    const appNo      = genAppNo('AHK_GST');

    // Deduct balance + wallet history inside transaction
    await conn.query(`UPDATE users SET balance = balance - ? WHERE phone = ?`, [fee, phone]);
    await conn.query(
      `INSERT INTO wallethistory (userid, amount, balance, purpose, status, type)
       VALUES (?, ?, ?, ?, '1', 'Debit')`,
      [phone, fee, newBalance, 'PAN by GST Number']
    );
    await conn.commit();

    // ── Call external API ──────────────────────────────────
    let apiData = null, apiSuccess = false, apiMessage = 'PAN not found for this GST number';
    try {
      apiData    = await apiService.panByGST(cleanGST);
      apiSuccess = true;
      apiMessage = apiData.message || 'PAN found successfully';
    } catch (apiErr) {
      apiMessage = apiErr.message || 'GST lookup failed';
    }

    // ── Save to DB ─────────────────────────────────────────
    try {
      await pool.query(
        `INSERT INTO pan_by_gst
           (application_no, username, gst_number, pan_number,
            raw_response, status, status_code,
            fee, old_balance, new_balance, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          appNo, phone, cleanGST,
          apiData?.pan_number || null,
          JSON.stringify(apiData),
          apiSuccess ? 'success' : 'failed',
          apiSuccess ? '100' : '0',
          fee, oldBalance, newBalance, apiMessage,
        ]
      );
    } catch (saveErr) {
      console.error('[pan_by_gst] DB save FAILED:', saveErr.sqlMessage || saveErr.message);
    }

    return res.json({
      success:        true,
      api_success:    apiSuccess,
      message:        apiMessage,
      data:           apiData || null,
      application_no: appNo,
      fee,
      newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[panByGST] outer error:', err.sqlMessage || err.message);
    return res.status(500).json({ success: false, message: 'Service error: ' + err.message });
  } finally {
    conn.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/services/pan-by-gst/list
───────────────────────────────────────────────────────── */
exports.panByGSTList = async (req, res) => {
  try {
    const phone   = req.user.phone;
    const isAdmin = req.user.type.toLowerCase() === 'admin';
    const { page = 1, limit = 25, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let where = isAdmin ? '1=1' : `username = '${phone}'`;
    if (search) {
      where += ` AND (gst_number LIKE '%${search}%' OR pan_number LIKE '%${search}%' OR application_no LIKE '%${search}%' OR username LIKE '%${search}%')`;
    }

    const [rows] = await pool.query(
      `SELECT * FROM pan_by_gst WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [Number(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM pan_by_gst WHERE ${where}`
    );

    return res.json({ success: true, records: rows, total, page: Number(page) });
  } catch (err) {
    console.error('[panByGSTList] error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
