const express = require('express');
const router  = express.Router();
const { calcPowerhouse } = require('../controllers/powerhouseController');
router.post('/calculate', calcPowerhouse);
module.exports = router;
