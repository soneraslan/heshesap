const express = require('express');
const router  = express.Router();
const { calcAuxiliary } = require('../controllers/otherControllers');
router.post('/calculate', calcAuxiliary);
module.exports = router;
