const express = require('express');
const router  = express.Router();
const { saveProject, loadProject, listProjects, deleteProject } = require('../controllers/projectController');
router.post('/',           saveProject);
router.get('/',            listProjects);
router.get('/:name',       loadProject);
router.delete('/:name',    deleteProject);
module.exports = router;
