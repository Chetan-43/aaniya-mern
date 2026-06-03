/* paymentRoutes.js */
const r1 = require('express').Router();
const { paymentCallback } = require('../controllers/extraControllers');
r1.post('/callback', paymentCallback);
r1.get('/callback',  paymentCallback);
module.exports = r1;
