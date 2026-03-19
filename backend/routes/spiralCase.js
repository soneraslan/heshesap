const express = require('express');
const router  = express.Router();
const { calcSpiralCase } = require('../controllers/spiralCaseController');
router.post('/calculate', calcSpiralCase);
module.exports = router;
