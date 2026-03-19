/**
 * Dışa Aktarma Kontrolcüsü
 * PDF (pdfkit) ve Excel (exceljs) çıktıları
 */
const PDFDocument = require('pdfkit');
const ExcelJS     = require('exceljs');
const path        = require('path');
const fs          = require('fs');

const OUTPUT_DIR = path.join(__dirname, '../outputs');
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ── Yardımcı ──────────────────────────────────────────────
const sanitize = str => (str || '').replace(/[<>:"\/\\|?*]/g, '_');
const ts = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

// ── PDF ───────────────────────────────────────────────────
const exportPDF = (req, res, next) => {
  try {
    const { projectName = 'HES Projesi', moduleName = 'Modül', results = {} } = req.body;
    const filename = `${sanitize(projectName)}_${sanitize(moduleName)}_${ts()}.pdf`;

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    doc.pipe(res);

    // Başlık kutusu
    doc.rect(50, 50, 495, 60).fill('#0C447C');
    doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold')
       .text('HES Ekipman Tasarım Raporu', 65, 65);
    doc.fontSize(10).font('Helvetica')
       .text(`${projectName}  |  ${moduleName}  |  ${new Date().toLocaleString('tr-TR')}`, 65, 88);

    doc.fillColor('#111111').moveDown(4);

    // Tablo başlığı
    const tableTop = 130;
    doc.rect(50, tableTop, 495, 22).fill('#F1F5F9');
    doc.fillColor('#555555').fontSize(9).font('Helvetica-Bold');
    doc.text('Parametre', 60, tableTop + 6);
    doc.text('Değer', 280, tableTop + 6);
    doc.text('Birim', 390, tableTop + 6);
    doc.text('Durum', 440, tableTop + 6);

    // Satırlar
    let y = tableTop + 24;
    const entries = Object.entries(results);
    entries.forEach(([key, item], i) => {
      const bg = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      doc.rect(50, y, 495, 20).fill(bg);
      const labelText = (item.label || key).replace(/<[^>]+>/g, '');
      const valText   = String(item.value ?? '');
      const unitText  = item.unit || '';
      const okText    = item.ok === true ? '✓' : item.ok === false ? '⚠' : '';
      const okColor   = item.ok === true ? '#15803d' : item.ok === false ? '#b45309' : '#111111';

      doc.fillColor('#333333').fontSize(9).font('Helvetica').text(labelText, 60,  y + 5, { width: 210 });
      doc.fillColor('#111111').font('Helvetica-Bold').text(valText, 280, y + 5, { width: 100 });
      doc.fillColor('#777777').font('Helvetica').text(unitText, 390, y + 5, { width: 44 });
      doc.fillColor(okColor).font('Helvetica-Bold').text(okText, 440, y + 5);
      y += 20;
      if (y > 750) { 
        doc.addPage();
        y = 50; 
      }
    });

    // Alt bilgi
    doc.moveTo(50, y + 10).lineTo(545, y + 10).stroke('#DDDDDD');
    doc.fillColor('#AAAAAA').fontSize(8).font('Helvetica')
       .text('Bu rapor HES Ekipman Tasarım Platformu tarafından otomatik oluşturulmuştur.', 50, y + 16);

    doc.end();
  } catch (err) { next(err); }
};

// ── Excel ─────────────────────────────────────────────────
const exportExcel = async (req, res, next) => {
  try {
    const { projectName = 'HES Projesi', moduleName = 'Modül', results = {}, inputs = {} } = req.body;
    const filename = `${sanitize(projectName)}_${sanitize(moduleName)}_${ts()}.xlsx`;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'HES Tasarım Platformu';
    wb.created = new Date();

    // ── Sonuçlar sayfası ──
    const ws = wb.addWorksheet('Sonuçlar');
    ws.columns = [
      { key: 'param', width: 32 },
      { key: 'value', width: 20 },
      { key: 'unit',  width: 12 },
      { key: 'status',width: 20 }
    ];

    // Başlık satırı
    ws.mergeCells('A1:D1');
    ws.getCell('A1').value = `${projectName} — ${moduleName}`;
    ws.getCell('A1').font  = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    ws.getCell('A1').fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0C447C' } };
    ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 28;

    ws.mergeCells('A2:D2');
    ws.getCell('A2').value = `Oluşturulma: ${new Date().toLocaleString('tr-TR')}`;
    ws.getCell('A2').font  = { italic: true, size: 10, color: { argb: 'FF666666' } };
    ws.getRow(2).height = 18;

    // Kolon başlıkları
    const hRow = ws.addRow(['Parametre', 'Değer', 'Birim', 'Durum']);
    hRow.font = { bold: true };
    hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };

    // Veri satırları
    Object.entries(results).forEach(([key, item], i) => {
      const label  = (item.label || key).replace(/<[^>]+>/g, '');
      const val    = item.value ?? '';
      const unit   = item.unit  || '';
      const status = item.ok === true ? '✓ Uygun' : item.ok === false ? '⚠ Kontrol' : '';

      const row = ws.addRow([label, val, unit, status]);
      row.getCell(4).font = {
        color: { argb: item.ok === true ? 'FF15803D' : item.ok === false ? 'FFB45309' : 'FF111111' }
      };
      if (i % 2 === 1) {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });

    // ── Giriş Verileri sayfası ──
    const ws2 = wb.addWorksheet('Giriş Verileri');
    ws2.columns = [{ key: 'k', width: 30 }, { key: 'v', width: 25 }];
    ws2.addRow(['Parametre', 'Değer']).font = { bold: true };
    Object.entries(inputs).forEach(([k, v]) => ws2.addRow([k, String(v)]));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
};

// ── Klasöre Kaydet (JSON) ─────────────────────────────────
const saveToFolder = (req, res, next) => {
  try {
    const { projectName = 'HES', moduleName = 'module', results = {}, inputs = {} } = req.body;
    const data = { projectName, moduleName, timestamp: new Date().toISOString(), inputs, results };
    res.json({ success: true, data, filename: `${sanitize(projectName)}_${sanitize(moduleName)}_${ts()}.json` });
  } catch (err) { next(err); }
};

module.exports = { exportPDF, exportExcel, saveToFolder };
