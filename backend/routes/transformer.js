const express = require('express');
const router  = express.Router();
const { calcTransformer } = require('../controllers/otherControllers');
router.post('/calculate', calcTransformer);
module.exports = router;
