const express = require('express');
const router  = express.Router();
const { calcIntake } = require('../controllers/intakeController');
router.post('/calculate', calcIntake);
module.exports = router;
