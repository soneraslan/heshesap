const express = require('express');
const router  = express.Router();
const { calcInsulation } = require('../controllers/otherControllers');
router.post('/calculate', calcInsulation);
module.exports = router;
