const axios = require('axios');
const https = require('https'); // ADD THIS

const BASE     = process.env.PLANAPI_BASE_URL || 'https://planapi.in';
const TOKEN    = process.env.PLANAPI_TOKEN;
const USER_ID  = process.env.PLANAPI_USER_ID;
const PASSWORD = process.env.PLANAPI_PASSWORD;

// ── Shared headers for planapi.in ──────────────────────────
const httpsAgent = new https.Agent({ rejectUnauthorized: false }); // ADD THIS

const post = async (path, data = {}, timeout = 30000) => {
  const params = new URLSearchParams(data);
  const res = await axios.post(`${BASE}${path}`, params.toString(), {
    headers: {
      'TokenID':      TOKEN,
      'ApiUserID':    USER_ID,
      'ApiPassword':  PASSWORD,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    httpsAgent, // ADD THIS
    timeout,
  });
  return res.data;
};


// ── GET API balance ────────────────────────────────────────
const getAPIBalance = async () => {
  try {
    const data = await post('/Api/Ekyc/GetBalance');
    return data?.Balance ?? data?.balance ?? 'Error';
  } catch (err) {
    return 'Error: ' + err.message;
  }
};

// ── PAN Details by PAN number ──────────────────────────────
// planapi.in/api/Ekyc/PanDetails → input: PAN number (Panid)
// Response: { Errorcode: 100, status: "Success", data: { pan_number, full_name, dob, gender, masked_aadhaar, ... } }
const panDetailsVerify = async (panNo) => {
  const data = await post('/api/Ekyc/PanDetails', { Panid: panNo, ApiMode: '1' });
  if (data?.Errorcode === 100 || data?.status === 'Success') {
    return {
      pan_no:         data.data?.pan_number,
      name:           data.data?.full_name,
      dob:            data.data?.dob,
      gender:         data.data?.gender,
      masked_aadhaar: data.data?.masked_aadhaar,
      aadhaar_linked: data.data?.aadhaar_linked,
      client_id:      data.data?.client_id,
      StatusCode:     String(data.Errorcode),
      message:        data.msg || 'Success',
    };
  }
  throw new Error(data?.msg || data?.message || 'PAN not found');
};

// ── NOTE: planapi.in has NO direct Aadhaar→PAN endpoint ───
// panFindByAadhaar is NOT supported by this API.
// You should change your UI to accept PAN number instead of Aadhaar.
// If you need Aadhaar→PAN, you need a different API provider.
const panFindByAadhaar = async (aadhaarNo) => {
  throw new Error('Aadhaar to PAN lookup is not supported by planapi.in. Please use PAN number directly.');
};

// ── Vehicle RC Check ───────────────────────────────────────
const vehicleDetailsCheck = async (vehicleNo) => {
  const data = await post('/Api/Ekyc/RCVerification', { VehicleNumber: vehicleNo, ApiMode: '1' });
  if (data?.Errorcode === 100 || data?.status === 'Success') return data.data || data.response;
  throw new Error(data?.msg || 'Vehicle not found');
};

// ── DL Find ────────────────────────────────────────────────
const dlFindByNumber = async (dlNo, dob) => {
  const data = await post('/Api/Ekyc/ ', { DLNumber: dlNo, DOB: dob, ApiMode: '1' });
  if (data?.Errorcode === 100 || data?.status === 'Success') return data.data || data.response;
  throw new Error(data?.msg || 'DL not found');
};

// ── Ration Card Find ───────────────────────────────────────
const rationCardFind = async (aadhaarNo) => {
  throw new Error('Ration card API endpoint not available on planapi.in');
};

// ── Ayushman Card Find ─────────────────────────────────────
const ayushmanCardFind = async (aadhaarNo) => {
  throw new Error('Ayushman card API endpoint not available on planapi.in');
};

// ── Aadhaar Data Check ─────────────────────────────────────
const aadhaarDataCheck = async (aadhaarNo) => {
  const data = await post('/Api/Ekyc/AdharVerification', { Aadhaarid: aadhaarNo, ApiMode: '1' });
  if (data?.Errorcode === 200 || data?.status === 'Success') return data.response;
  throw new Error(data?.message || 'Aadhaar check failed');
};


// ADD THIS NEW FUNCTION
const panAadhaarLinkCheck = async (aadhaarNo) => {
  // Step 1: Link check via planapi.in
  const linkData = await post('/Api/Ekyc/AadharPanLinkCheck', { Aadhaarid: aadhaarNo, ApiMode: '1' });
  console.log('linkCheck raw:', JSON.stringify(linkData));

  if (linkData?.Errorcode !== 100 && linkData?.status !== 'Success') {
    throw new Error(linkData?.msg || 'Link check failed');
  }

  const maskedPan    = linkData.data?.Masked_Pan;
  const linked       = linkData.data?.Linking_Status;
  const reason       = linkData.data?.Reason;
  const detailedReason = linkData.data?.Detailed_Reason;

  let fullPan = null, fullName = null, dob = null, gender = null, fatherName = null;

  // Step 2: Get full PAN details via newjasa.in (different provider, supports Aadhaar→PAN)
  if (linked) {
    try {
      const NEWJASA_BASE = process.env.NEWJASA_BASE_URL || 'https://api.newjasa.in';
      const NEWJASA_KEY  = process.env.NEWJASA_KEY;

      const r = await axios.get(`${NEWJASA_BASE}/api/panno/instant/aadhaar_to_pan.php`, {
        params: { api_key: NEWJASA_KEY, aadhaar_no: aadhaarNo },
        httpsAgent,
        timeout: 30000,
      });
      const d = r.data;
      console.log('newjasa panFind raw:', JSON.stringify(d));

      if (d?.success && d?.result?.pan_no) {
        fullPan    = d.result.pan_no;
        fullName   = d.result.name;
        dob        = d.result.dob;
        gender     = d.result.gender;
        fatherName = d.result.fathername || d.result.father_name;
      }
    } catch (e) {
      console.log('Full PAN lookup skipped:', e.message);
      // Don't throw — still return link check result with masked PAN
    }
  }

  return {
    masked_pan:      maskedPan,
    full_pan:        fullPan,        // full unmasked PAN if newjasa succeeds
    full_name:       fullName,
    father_name:     fatherName,
    dob,
    gender,
    linking_status:  linked,
    reason,
    detailed_reason: detailedReason,
    StatusCode:      String(linkData.Errorcode),
    message:         linkData.msg || 'Success',
  };
};

// ── Mobile Number → PAN ────────────────────────────────────
// Requires BOTH Name and MobileNo (from docs screenshot)
const mobileToPAN = async (mobileNo, name) => {
  const data = await post('/Api/Ekyc/MobileToPan', {
    MobileNo: mobileNo,
    Name:     name,      // ← REQUIRED by this API
    ApiMode:  '1'
  });
  console.log('mobileToPAN raw:', JSON.stringify(data));
  if (data?.Errorcode === 100 || data?.status === 'Success') return data.data || data.response;
  throw new Error(data?.msg || data?.message || 'No PAN found');
};

// ── Mobile Number → RC ─────────────────────────────────────
// Try the correct RC section endpoint
// ── Mobile Number → RC ─────────────────────────────────────
const mobileToRC = async (mobileNo) => {
  const data = await post('/Api/Ekyc/MobileToRC', { MobileNo: mobileNo, ApiMode: '1' });
  console.log('mobileToRC raw:', JSON.stringify(data));

  // 100 = found, 211 = no RC linked to this mobile (valid response, not an error)
  if (data?.Errorcode === 100 || data?.Status === 'Success') return data.data;

  // 211 = Verification Failed = no RC registered under this mobile number
  if (data?.Errorcode === 211) {
    return { rc_number: [], mobile_number: mobileNo, not_found: true };
  }

  throw new Error(data?.Message || data?.msg || 'RC lookup failed');
};
// ── Vehicle Challan ────────────────────────────────────────
const vehicleChallan = async (vehicleNo, chassisNo, engineNo) => {
  const data = await post('/api/VehicleChallan', {
    vehicleNumber: vehicleNo,
    chassisNumber: chassisNo,
    engine_no:     engineNo,
    ApiMode:       '1',
  });
  console.log('vehicleChallan raw:', JSON.stringify(data));
  if (data?.Code === 100 || data?.Status === 'Success') return data.Response;
  throw new Error(data?.Message || 'No challan data found');
};


// ── Voter ID Verification ──────────────────────────────────
const voterIdVerify = async (voterId) => {
  const data = await post('/Api/Ekyc/VoterIdVerification', { VoterId: voterId, ApiMode: '1' });
  if (data?.Errorcode === 100 || data?.status === 'Success') {
    return data.data || data.response;
  }
  throw new Error(data?.msg || data?.message || 'Voter ID not found');
};

// ── RC Owner History ───────────────────────────────────────
// Different endpoint from RCVerification — returns owner history
const rcOwnerHistory = async (vehicleNo) => {
  const data = await post('/Api/Ekyc/RcOwnerHistory', { vehicleNumber: vehicleNo, ApiMode: '1' });
  console.log('rcOwnerHistory raw:', JSON.stringify(data));
  if (data?.Errorcode === 100 || data?.status === 'Success') return data.data || data.response;
  throw new Error(data?.msg || data?.message || 'RC owner history not found');
};

// GET PAN NUMBER BY GST NUMBER
// planapi.in/Api/Ekyc/PANByGSTNo → input: GstNumber
// Response: { ERRORCODE: 100, STATUS: "Success", MESSAGE: "done", PanNumber: "XXXXXXXXXX" }

const panByGST = async (gstNumber) => {
  const data = await post('/Api/Ekyc/PANByGSTNo', { GstNumber: gstNumber });
  console.log('panByGST raw:', JSON.stringify(data));

  if (data?.ERRORCODE === 100 || data?.STATUS === 'Success') {
    if (!data.PanNumber) throw new Error('PAN number not found in response');
    return {
      pan_number:  data.PanNumber,
      gst_number:  gstNumber,
      StatusCode:  String(data.ERRORCODE),
      message:     data.MESSAGE || 'Success',
    };
  }

  throw new Error(data?.MESSAGE || data?.message || 'GST to PAN lookup failed');
};


module.exports = {
  getAPIBalance,
  panFindByAadhaar,   // throws – unsupported
  panDetailsVerify,   // use this instead (takes PAN number)
  aadhaarDataCheck,
  vehicleDetailsCheck,
  dlFindByNumber,
  rationCardFind,
  ayushmanCardFind,
    panAadhaarLinkCheck, // ADD THIS
    mobileToRC,
    mobileToPAN,
    vehicleChallan,
    voterIdVerify,
    rcOwnerHistory,
  panByGST,

};