// routes/turbine.js
const express = require('express');
const router  = express.Router();
const { calcTurbine } = require('../controllers/turbineController');
router.post('/calculate', calcTurbine);
module.exports = router;
