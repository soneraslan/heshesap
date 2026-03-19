const express = require('express');
const router  = express.Router();
const { calcDraftTube } = require('../controllers/draftTubeController');
router.post('/calculate', calcDraftTube);
module.exports = router;
