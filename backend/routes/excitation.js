const express = require('express');
const router  = express.Router();
const { calcExcitation } = require('../controllers/excitationController');
router.post('/calculate', calcExcitation);
module.exports = router;
