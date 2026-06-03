const pool = require('../config/db');

const SettingsModel = {
  get: async () => {
    const [[row]] = await pool.query(
      `SELECT * FROM settings WHERE id = 1 AND status = 1 LIMIT 1`
    );
    return row || null;
  },

  update: async (fields) => {
    const allowed = [
      'webname','phone','email','address','pgtype','mid','mkey',
      'callback_url','paytm','payu','upi','qr','upi_id','upi_key',
      'nsdl_api_key','HomeTemplatename','ret_reg_fee','dist_reg_fee',
      'payu_mkey','salt','ref_bal','brourl','broid','brokey',
      'wa_api_key','wa_sender',
    ];
    const sets = [];
    const vals = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k) && v !== undefined) {
        sets.push(`${k} = ?`);
        vals.push(v);
      }
    }
    if (!sets.length) return false;
    vals.push(1);
    await pool.query(`UPDATE settings SET ${sets.join(', ')} WHERE id = ?`, vals);
    return true;
  },

  getColumn: async (columnName) => {
    const [[row]] = await pool.query(
      `SELECT ${columnName} FROM settings WHERE id = 1 LIMIT 1`
    );
    return row ? row[columnName] : null;
  },
};

module.exports = SettingsModel;
