const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

try {
    const doc = new PDFDocument();
    const filepath = path.join(__dirname, 'test.pdf');
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);
    doc.text('Test PDF', 100, 100);
    doc.end();
    stream.on('finish', () => {
        console.log('PDF created successfully at ' + filepath);
        process.exit(0);
    });
    stream.on('error', (err) => {
        console.error('Stream error:', err);
        process.exit(1);
    });
} catch (err) {
    console.error('Catch error:', err);
    process.exit(1);
}
