const express = require('express');
const router  = express.Router();
const { calcGenerator } = require('../controllers/generatorController');
router.post('/calculate', calcGenerator);
module.exports = router;
