/* Settings, import / export, backup, PDF, PIN lock, alerts. */
function viewMore() {
  return '<div class="card"><h3>' + t('App name') + '</h3><div class="item-top"><b>' + esc(S.settings.appName) + '</b><button class="btn small" onclick="renameApp()">✏️ ' + t('Edit') + '</button></div></div>' +
    '<div class="card"><h3>' + t('Import items from Excel / CSV') + '</h3><button class="btn alt" onclick="downloadTemplate()">' + t('Get template file') + '</button>' +
    '<label>' + t('Choose your filled file (.xlsx, .xls, .csv)') + '</label><input type="file" accept=".xlsx,.xls,.csv" onchange="importItems(this)"></div>' +
    '<div class="card"><h3>' + t('Share data with another phone') + '</h3><button class="btn" onclick="backup()">' + t('Backup file') + '</button>' +
    '<button class="btn alt" onclick="exportExcel()">' + t('Export to Excel') + '</button>' +
    '<label>' + t('Restore from backup file') + '</label><input type="file" accept=".json" onchange="restore(this)"></div>' +
    '<div class="card"><h3>' + t('Settings') + '</h3>' +
    '<label>' + t('Language') + '</label><select onchange="setLang(this.value)"><option value="ta"' + (S.settings.lang === 'ta' ? ' selected' : '') + '>தமிழ்</option><option value="en"' + (S.settings.lang !== 'ta' ? ' selected' : '') + '>English</option></select>' +
    '<label>' + t('Text size') + '</label><select onchange="setBig(this.value)"><option value="1"' + (S.settings.big !== 2 ? ' selected' : '') + '>' + t('Big') + '</option><option value="2"' + (S.settings.big === 2 ? ' selected' : '') + '>' + t('Extra big') + '</option></select>' +
    '<label>' + t('Expiry alert (days before)') + '</label><input type="number" value="' + S.settings.alertDays + '" onchange="S.settings.alertDays=Math.max(1,num(this.value));save();toast(t(\'Saved\'))">' +
    '<button class="btn alt" onclick="pinForm()">' + (S.settings.pinHash ? t('Change / remove PIN') : t('Set app PIN')) + '</button>' +
    '<p class="muted">' + t('The PIN is also asked before stock is adjusted or written off.') + '</p>' +
    '<p class="muted">' + t('All data is stored only on this phone. No internet is used. Make regular backups.') + '</p></div>' +
    (FEEDBACK_EMAIL ? '<div class="card"><h3>' + t('Help and feedback') + '</h3><a class="btn" href="mailto:' + esc(FEEDBACK_EMAIL) + '?subject=Shop%20app">' + t('Request a feature or report a problem') + '</a></div>' : '') +
    '<div class="card"><h3>' + t('Create barcode / QR') + '</h3><label>' + t('Text or number') + '</label><input id="c_text" placeholder="123456789012" oninput="drawCode()">' +
    '<select id="c_type" onchange="drawCode()"><option value="bar">' + t('Barcode (Code 128)') + '</option><option value="qr">' + t('QR code') + '</option></select>' +
    '<select id="c_item" onchange="if(this.value){document.getElementById(\'c_text\').value=this.value;drawCode()}"><option value="">' + t('Pick an item code...') + '</option>' +
    S.items.filter((i) => i.barcode).map((i) => '<option value="' + esc(i.barcode) + '">' + esc(i.name) + '</option>').join('') + '</select>' +
    '<canvas id="c_canvas"></canvas><div><button class="btn small" onclick="saveCode()">' + t('Save / share image') + '</button></div></div>';
}
function setLang(v) { S.settings.lang = v; save(); drawNav(); go('more'); }
function setBig(v) { S.settings.big = num(v) === 2 ? 2 : 1; save(); applyFont(); }
function pickLang(v) { S.settings.lang = v; save(); closeModal(); drawNav(); go('home'); }
function drawCode() {
  const c = $('#c_canvas'); if (!c) return;
  const text = val('c_text').trim();
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  c.width = 1; c.height = 1;
  if (!text) return;
  try {
    if (val('c_type') === 'qr') {
      const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
      const n = qr.getModuleCount(), px = 8, pad = 16;
      c.width = c.height = n * px + pad * 2;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect(pad + k * px, pad + r * px, px, px);
    } else {
      JsBarcode(c, text, { format: 'CODE128', displayValue: true, margin: 12, background: '#ffffff' });
    }
  } catch (e) { toast(t('Cannot create a code from that text')); }
}
async function saveCode() {
  const c = $('#c_canvas');
  if (!val('c_text').trim() || c.width < 5) return toast(t('Enter text first'));
  await shareFile('code_' + Date.now() + '.png', c.toDataURL('image/png').split(',')[1], 'image/png');
}

/* ---------- Excel export / import (English column names so files can be imported on any phone) ---------- */
function exportExcel() {
  const wb = XLSX.utils.book_new();
  const R = (p) => Math.round(p) / 100;
  const add = (rows, name) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);
  add(S.items.map((i) => ({ Name: i.name, Unit: i.unit, Code: i.barcode, 'Buy price': R(i.buy), 'Sell price': R(i.sell), Quantity: fromBase(i.qty, i.unit), 'Low stock at': fromBase(i.low || 0, i.unit), 'Expiry date': i.expiry, Available: i.available ? 'Yes' : 'No', 'Price updated': fmtDT(i.priceUpdatedAt), Created: fmtDT(i.createdAt) })), 'Products');
  const rows = [];
  S.bills.forEach((b) => b.lines.forEach((l) => rows.push({ Bill: b.no, Date: localDate(b.createdAt), Time: timeOf(b.createdAt), Customer: b.customerName, Item: l.name, Unit: l.unit, Qty: fromBase(l.qty, l.unit), Rate: R(l.price), 'Line total': R(l.total), 'Bill total': R(b.total), Status: b.status })));
  add(rows, 'Sales');
  add(S.bills.map((b) => ({ Bill: b.no, Created: fmtDT(b.createdAt), Customer: b.customerName, Subtotal: R(b.subtotal), Discount: R(b.discount), Total: R(b.total), Paid: R(b.paid), Balance: R(b.balance), Status: b.status, Expected: b.expected, Cancelled: b.cancelledAt ? fmtDT(b.cancelledAt) : '' })), 'Bills');
  add(S.payments.map((p) => { const b = billById(p.billId); return { Time: fmtDT(p.at), Bill: b ? b.no : '', Customer: b ? b.customerName : '', Amount: R(p.amount), Type: payKind(p.kind) }; }), 'Payments');
  add(S.customers.map((c) => { const s = customerStats(c.id); return { Name: c.name, Phone: c.phone, Purchases: s.count, Billed: R(s.billed), Paid: R(s.paid), Outstanding: R(s.outstanding) }; }), 'Customers');
  add(S.movements.map((m) => ({ Time: fmtDT(m.at), Item: m.itemName, Type: MVT[m.type] || m.type, Change: m.qty, Balance: m.balance == null ? '' : m.balance, Note: m.note })), 'Stock movements');
  add(analytics(rangeFor('all'), 'revenue').map((r) => ({ Item: r.name, 'Qty sold': fromBase(r.qty, r.unit), Unit: r.unit, 'Times bought': r.times, Revenue: R(r.revenue), Cost: R(r.cost), Profit: R(r.profit) })), 'Profit per item');
  shareFile('shop_' + today() + '.xlsx', XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
function downloadTemplate() {
  const ws = XLSX.utils.json_to_sheet([
    { Name: 'Rice', Unit: 'kg', Code: '1001', 'Buy price': 50, 'Sell price': 60, Quantity: 100, 'Low stock at': 10, 'Expiry date': '' },
    { Name: 'Biscuit', Unit: 'pc', Code: '', 'Buy price': 8, 'Sell price': 10, Quantity: 40, 'Low stock at': 5, 'Expiry date': '2026-12-31' }
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Items');
  shareFile('items_template.xlsx', XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
function importItems(inp) {
  const f = inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const wb = XLSX.read(r.result, { type: 'array', cellDates: true });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      const pick = (row, names) => { for (const k of Object.keys(row)) if (names.includes(k.toLowerCase().replace(/[^a-z]/g, ''))) return row[k]; return ''; };
      const toDate = (v) => {
        if (v instanceof Date && !isNaN(v)) return ymd(v);
        const s = String(v || '').trim();
        return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
      };
      const recs = [];
      rows.forEach((row) => {
        const name = String(pick(row, ['name', 'item', 'itemname', 'product'])).trim();
        if (!name) return;
        let unit = String(pick(row, ['unit', 'sold by'])).trim().toLowerCase(); if (!UNITS[unit]) unit = unit === 'litre' || unit === 'liter' ? 'l' : unit === 'pcs' || unit === 'piece' ? 'pc' : 'pc';
        const low = pick(row, ['lowstockat', 'low', 'lowstock']);
        recs.push({ name, unit, barcode: String(pick(row, ['code', 'barcode'])).trim(), buy: toPaise(pick(row, ['buyprice', 'buy', 'cost', 'costprice'])), sell: toPaise(pick(row, ['sellprice', 'sell', 'price', 'sellingprice'])), qty: num(pick(row, ['quantity', 'qty', 'stock'])), low: low === '' ? 5 : num(low), expiry: toDate(pick(row, ['expirydate', 'expiry', 'exp'])) });
      });
      if (!recs.length) return toast(t('No items found. Check the Name column'));
      if (!confirm(t('Import {0} item(s)? Items with the same code or name will be updated.', recs.length))) return;
      let added = 0, updated = 0, skipped = 0;
      recs.forEach((rec) => {
        const ex = S.items.find((x) => (rec.barcode && x.barcode === rec.barcode) || x.name.toLowerCase() === rec.name.toLowerCase());
        if (ex) {
          const unit = UNITS[rec.unit].fam === UNITS[ex.unit].fam ? rec.unit : ex.unit;
          const q = toBase(rec.qty, unit);
          const res = saveProduct({ name: rec.name, unit, sell: rec.sell, buy: rec.buy, low: rec.low, barcode: rec.barcode, expiry: rec.expiry, available: ex.available }, ex.id);
          if (!res.ok) { skipped++; return; }
          if (q !== ex.qty && q >= 0) adjustStock(ex.id, q, 'Excel import');
          updated++;
        } else {
          const res = saveProduct({ name: rec.name, unit: rec.unit, sell: rec.sell, buy: rec.buy, low: rec.low, barcode: rec.barcode, expiry: rec.expiry, opening: rec.qty, available: true });
          if (res.ok) added++; else skipped++;
        }
      });
      go('home'); toast(t('{0} added, {1} updated', added, updated) + (skipped ? ', ' + skipped + ' ' + t('skipped') : ''));
    } catch (e) { toast(t('Could not read that file')); }
  };
  r.readAsArrayBuffer(f);
}

/* ---------- backup ---------- */
function backup() { shareFile('shop_backup_' + today() + '.json', b64(exportData()), 'application/json'); }
function restore(inp) {
  const f = inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    let bk;
    try { bk = parseBackup(r.result); } catch (e) { return toast(t('Not a valid backup file')); }
    if (!confirm(t('Replace ALL current data with this backup?'))) return;
    try { localStorage.setItem('inv_v1_before_restore', JSON.stringify(S)); } catch (e) { /* storage full: continue */ }
    S = bk.data; PH = bk.photos; save(); savePhotos(); applyFont(); drawNav(); go('more'); toast(t('Restored'));
  };
  r.readAsText(f);
}
async function shareFile(name, b64data, mime) {
  const FS = plug().Filesystem, SH = plug().Share;
  try {
    if (FS && SH) {
      const r = await FS.writeFile({ path: name, data: b64data, directory: 'CACHE' });
      await SH.share({ title: name, url: r.uri, dialogTitle: name });
    } else {
      const a = document.createElement('a'); a.href = 'data:' + mime + ';base64,' + b64data; a.download = name; a.click();
    }
  } catch (e) { if (!/cancel/i.test(String(e))) toast(t('Could not share file')); }
}

/* ---------- PDF (the built-in PDF font has no rupee sign, so PDFs use "Rs.") ---------- */
const rsP = (p) => 'Rs.' + plain(p);
async function billPdf(id) {
  const b = billById(id); if (!b) return;
  if (!window.jspdf) return toast(t('Could not share file'));
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a5' });
  let y = 14;
  doc.setFontSize(15); doc.text(String(S.settings.appName).slice(0, 34), 10, y); y += 7;
  doc.setFontSize(10); doc.text('BILL ' + b.no + (b.status === 'cancelled' ? '  (CANCELLED)' : ''), 10, y); y += 5;
  doc.text('Date: ' + fmtDT(b.createdAt), 10, y); y += 5;
  if (b.customerName) { doc.text('Customer: ' + b.customerName, 10, y); y += 5; }
  y += 1; doc.line(10, y, 138, y); y += 5;
  doc.text('Item', 10, y); doc.text('Qty', 70, y); doc.text('Rate', 92, y); doc.text('Amount', 118, y); y += 3; doc.line(10, y, 138, y); y += 5;
  b.lines.forEach((l) => {
    doc.text(String(l.name).slice(0, 32) + (l.returned ? ' (returned ' + fmtQty(l.returned, l.unit) + ')' : ''), 10, y); doc.text(fmtQty(l.qty, l.unit), 70, y);
    doc.text(plain(l.price) + '/' + UL[l.unit], 92, y); doc.text(plain(l.total), 118, y); y += 5;
    if (y > 185) { doc.addPage(); y = 15; }
  });
  doc.line(10, y, 138, y); y += 6;
  if (b.discount > 0) { doc.text('Subtotal: ' + rsP(b.subtotal), 90, y); y += 5; doc.text('Discount: -' + rsP(b.discount), 90, y); y += 5; }
  if (b.returnedAmt) { doc.text('Returned items: -' + rsP(b.returnedAmt), 90, y); y += 5; }
  doc.setFontSize(12); doc.text('Total: ' + rsP(b.total), 90, y); y += 6; doc.setFontSize(10);
  doc.text('Paid: ' + rsP(b.paid), 90, y); y += 5;
  doc.text('Balance: ' + rsP(b.balance), 90, y); y += 5;
  doc.text('Status: ' + b.status.toUpperCase(), 90, y); y += 7;
  const pays = billPayments(b);
  if (pays.length) {
    doc.setFontSize(9);
    pays.forEach((p) => { if (y > 195) { doc.addPage(); y = 15; } doc.text(fmtDT(p.at) + '  ' + (p.kind === 'refund' ? 'Refund' : p.kind === 'due' ? 'Payment' : 'Paid') + '  ' + rsP(p.amount), 10, y); y += 4.5; });
  }
  y += 4; doc.setFontSize(9); doc.text('Thank you.', 10, y);
  await shareFile(b.no + '.pdf', doc.output('datauristring').split(',')[1], 'application/pdf');
}
async function statementPdf(cid) {
  const c = custById(cid); if (!c) return;
  if (!window.jspdf) return toast(t('Could not share file'));
  const st = customerStats(cid);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  let y = 15;
  const need = (n) => { if (y + n > 282) { doc.addPage(); y = 15; } };
  doc.setFontSize(16); doc.text(String(S.settings.appName).slice(0, 40), 12, y); y += 7;
  doc.setFontSize(12); doc.text('Customer statement', 12, y); y += 6;
  doc.setFontSize(10); doc.text('Name: ' + c.name + (c.phone ? '   Phone: ' + c.phone : ''), 12, y); y += 5;
  doc.text('Printed: ' + fmtDT(nowISO()), 12, y); y += 7;
  doc.text('Purchases: ' + st.count + '    Billed: ' + rsP(st.billed) + '    Paid: ' + rsP(st.paid) + '    Outstanding: ' + rsP(st.outstanding), 12, y); y += 8;
  doc.setFontSize(11); doc.text('Bills', 12, y); y += 5; doc.setFontSize(9);
  doc.text('Bill', 12, y); doc.text('Date', 40, y); doc.text('Total', 100, y); doc.text('Paid', 130, y); doc.text('Balance', 155, y); doc.text('Status', 180, y); y += 2; doc.line(12, y, 198, y); y += 4;
  st.bills.forEach((b) => {
    need(5);
    doc.text(b.no, 12, y); doc.text(fmtDT(b.createdAt), 40, y); doc.text(plain(b.total), 100, y); doc.text(plain(b.paid), 130, y); doc.text(plain(b.balance), 155, y); doc.text(b.status, 180, y); y += 4.5;
  });
  y += 4; need(12); doc.setFontSize(11); doc.text('Payments', 12, y); y += 5; doc.setFontSize(9);
  doc.text('Date and time', 12, y); doc.text('Bill', 70, y); doc.text('Type', 100, y); doc.text('Amount', 160, y); y += 2; doc.line(12, y, 198, y); y += 4;
  st.payments.slice().reverse().forEach((p) => {
    need(5); const b = billById(p.billId);
    doc.text(fmtDT(p.at), 12, y); doc.text(b ? b.no : '', 70, y); doc.text(p.kind === 'refund' ? 'Refund' : p.kind === 'due' ? 'Due payment' : 'At billing', 100, y); doc.text(plain(p.amount), 160, y); y += 4.5;
  });
  y += 4; need(8); doc.setFontSize(11); doc.text('Outstanding balance: ' + rsP(st.outstanding), 12, y);
  await shareFile('statement_' + c.name.replace(/[^a-z0-9]+/gi, '_') + '_' + today() + '.pdf', doc.output('datauristring').split(',')[1], 'application/pdf');
}

/* ---------- PIN lock ---------- */
async function hashPin(p) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('inv|' + p));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function pinForm() {
  modal('<h3>' + t('App PIN') + '</h3><p class="muted">' + t('Asked every time the app starts. If you forget it, the only fix is clearing app data (which erases everything), so keep a backup.') + '</p>' +
    '<label>' + t('New PIN (4-8 digits)') + '</label><input id="p_new" type="password" inputmode="numeric" maxlength="8">' +
    '<button class="btn big" onclick="setPin()">' + t('Save PIN') + '</button>' +
    (S.settings.pinHash ? '<button class="btn big red" onclick="removePin()">' + t('Remove PIN') + '</button>' : '') +
    '<button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>');
}
async function setPin() {
  const p = val('p_new');
  if (!/^\d{4,8}$/.test(p)) return toast(t('Use 4 to 8 digits'));
  S.settings.pinHash = await hashPin(p); log('pin', 'app', '', 'PIN set'); save(); closeModal(); go('more'); toast(t('PIN set'));
}
function removePin() { S.settings.pinHash = ''; log('pin', 'app', '', 'PIN removed'); save(); closeModal(); go('more'); toast(t('PIN removed')); }
function showLock() {
  const L = $('#lock');
  L.classList.remove('hidden');
  L.innerHTML = '<div class="box"><h3>' + t('Enter PIN') + '</h3><input id="l_pin" type="password" inputmode="numeric" maxlength="8"><button class="btn big" id="l_ok">' + t('Unlock') + '</button></div>';
  $('#l_ok').onclick = async () => {
    if ((await hashPin(val('l_pin'))) === S.settings.pinHash) { L.classList.add('hidden'); L.innerHTML = ''; } else { toast(t('Wrong PIN')); $('#l_pin').value = ''; }
  };
}

/* ---------- expiry notifications ---------- */
async function scheduleAlerts() {
  const LN = plug().LocalNotifications;
  if (!LN) return;
  try {
    const perm = await LN.checkPermissions();
    if (perm.display !== 'granted') return;
    const pend = await LN.getPending();
    if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });
    const list = []; let id = 1; const now = Date.now();
    S.items.forEach((it) => {
      if (!it.expiry || it.qty <= 0) return;
      new Set([S.settings.alertDays, 1, 0]).forEach((d) => {
        const at = new Date(it.expiry + 'T09:00:00');
        at.setDate(at.getDate() - d);
        if (at.getTime() > now) {
          const msg = d === 0 ? t('{0} expires today', it.name) : t('{0} expires in {1} day(s)', it.name, d);
          list.push({ id: id++, title: t('Expiry alert'), body: msg + ' (' + t('stock {0}', fmtQty(it.qty, it.unit)) + ')', schedule: { at, allowWhileIdle: true } });
        }
      });
    });
    if (list.length) await LN.schedule({ notifications: list.slice(0, 400) });
  } catch (e) { console.log(e); }
}
