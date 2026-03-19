const express = require('express');
const router  = express.Router();
const { calcGovernor } = require('../controllers/otherControllers');
router.post('/calculate', calcGovernor);
module.exports = router;
