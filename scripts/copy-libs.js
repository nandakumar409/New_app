// Copies browser libraries from node_modules into www/lib so the app works fully offline.
const fs = require('fs');
const path = require('path');

const files = {
  'html5-qrcode/html5-qrcode.min.js': 'html5-qrcode.min.js',
  'jsbarcode/dist/JsBarcode.all.min.js': 'JsBarcode.all.min.js',
  'qrcode-generator/qrcode.js': 'qrcode.js',
  'xlsx/dist/xlsx.full.min.js': 'xlsx.full.min.js',
  'jspdf/dist/jspdf.umd.min.js': 'jspdf.umd.min.js'
};

const out = path.join(__dirname, '..', 'www', 'lib');
fs.mkdirSync(out, { recursive: true });
for (const [src, dest] of Object.entries(files)) {
  const from = path.join(__dirname, '..', 'node_modules', src);
  if (!fs.existsSync(from)) throw new Error('Missing library file: ' + from);
  fs.copyFileSync(from, path.join(out, dest));
  console.log('copied', dest);
}
