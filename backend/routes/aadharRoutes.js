/* aadharRoutes.js */
const router  = require('express').Router();
const multer  = require('multer');
const path    = require('path');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const aadhar  = require('../controllers/aadharController');

/* ── multer: store photo in uploads/aadhar/ ── */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/aadhar/'),
  filename:    (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },          // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
  },
});

router.use(verifyToken);

/* user */
router.get ('/',           aadhar.getList);          // GET  /api/aadhar
router.get ('/:id',        aadhar.getOne);           // GET  /api/aadhar/:id  (for print)
router.post('/',           upload.single('photo'), aadhar.create);   // POST /api/aadhar
router.delete('/:id',      aadhar.remove);           // DELETE /api/aadhar/:id

/* admin */
router.get ('/admin/all',  requireAdmin, aadhar.getAll);   // GET all users' records

module.exports = router;
