/**
 * Proje Kayıt / Yükleme Kontrolcüsü
 * Projeler outputs/ klasöründe JSON olarak tutulur
 */
const path = require('path');
const fs   = require('fs-extra');

const PROJECTS_DIR = path.join(__dirname, '../outputs/projects');
fs.ensureDirSync(PROJECTS_DIR);

const saveProject = async (req, res, next) => {
  try {
    const { projectName, modules = {} } = req.body;
    if (!projectName) return res.status(400).json({ success: false, message: 'Proje adı gerekli' });

    const safeName = projectName.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ _-]/g, '');
    const filepath = path.join(PROJECTS_DIR, `${safeName}.json`);
    const data = { projectName, modules, savedAt: new Date().toISOString(), version: '1.0' };

    await fs.writeJson(filepath, data, { spaces: 2 });
    res.json({ success: true, message: 'Proje kaydedildi', projectName, savedAt: data.savedAt });
  } catch (err) { next(err); }
};

const loadProject = async (req, res, next) => {
  try {
    const { name } = req.params;
    const safeName = name.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ _-]/g, '');
    const filepath = path.join(PROJECTS_DIR, `${safeName}.json`);

    if (!await fs.pathExists(filepath)) {
      return res.status(404).json({ success: false, message: 'Proje bulunamadı' });
    }
    const data = await fs.readJson(filepath);
    res.json({ success: true, ...data });
  } catch (err) { next(err); }
};

const listProjects = async (req, res, next) => {
  try {
    const files = await fs.readdir(PROJECTS_DIR);
    const projects = await Promise.all(
      files.filter(f => f.endsWith('.json')).map(async f => {
        const d = await fs.readJson(path.join(PROJECTS_DIR, f));
        return { name: d.projectName, savedAt: d.savedAt, file: f };
      })
    );
    res.json({ success: true, projects });
  } catch (err) { next(err); }
};

const deleteProject = async (req, res, next) => {
  try {
    const { name } = req.params;
    const safeName = name.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ _-]/g, '');
    const filepath = path.join(PROJECTS_DIR, `${safeName}.json`);
    await fs.remove(filepath);
    res.json({ success: true, message: 'Proje silindi' });
  } catch (err) { next(err); }
};

module.exports = { saveProject, loadProject, listProjects, deleteProject };
