const express = require('express');
const router  = express.Router();
const { exportPDF, exportExcel, saveToFolder } = require('../controllers/exportController');
router.post('/pdf',    exportPDF);
router.post('/excel',  exportExcel);
router.post('/folder', saveToFolder);
module.exports = router;
