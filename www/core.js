/* core.js - data model, money/unit maths and business rules.
   No screen code here, so it can be tested on its own (see tests/run-tests.ps1).
   Money is stored as whole paise (integers). Quantities are stored in base units:
   grams for kg/g, millilitres for l/ml, pieces for pc. */
const KEY = 'inv_v1';                       // same key as the old version: data is upgraded in place
const PHOTO_KEY = 'inv_photos_v1';
const BACKUP_KEY = 'inv_v1_backup_before_v2'; // untouched copy of the old data, written once before upgrading
const SCHEMA = 2;

/* ---------- units, money, dates ---------- */
const UNITS = { kg: { fam: 'w', f: 1000 }, g: { fam: 'w', f: 1 }, l: { fam: 'v', f: 1000 }, ml: { fam: 'v', f: 1 }, pc: { fam: 'c', f: 1 } };
const UNIT_LIST = ['kg', 'g', 'l', 'ml', 'pc'];
const UL = { kg: 'kg', g: 'g', l: 'L', ml: 'mL', pc: 'pc' };           // short label
const UNIT_STEP = { kg: 0.5, g: 100, l: 0.5, ml: 100, pc: 1 };         // + / - button step
const compat = (u) => UNIT_LIST.filter((x) => UNITS[x].fam === UNITS[u].fam);
const r3 = (n) => Math.round(n * 1000) / 1000;
const toBase = (q, u) => r3(q * UNITS[u].f);
const fromBase = (b, u) => r3(b / UNITS[u].f);
const fmtNum = (n) => String(r3(n));
// Amount in paise for (price per product unit) x (quantity in base units).
const lineAmt = (price, baseQty, unit) => Math.round(price * baseQty / UNITS[unit].f + 1e-9);
function fmtQty(base, unit) {
  const fam = UNITS[unit].fam, a = Math.abs(base);
  if (fam === 'w') return a >= 1000 ? fmtNum(base / 1000) + ' kg' : fmtNum(base) + ' g';
  if (fam === 'v') return a >= 1000 ? fmtNum(base / 1000) + ' L' : fmtNum(base) + ' mL';
  return fmtNum(base) + ' pc';
}
function money(p) {
  p = Math.round(p || 0);
  const neg = p < 0; p = Math.abs(p);
  const r = Math.floor(p / 100), c = p % 100;
  return (neg ? '-' : '') + '\u20B9' + r.toLocaleString('en-IN') + (c ? '.' + String(c).padStart(2, '0') : '');
}
function plain(p) { // 1234 -> "12.34" for CSV and PDF
  p = Math.round(p || 0); const neg = p < 0; p = Math.abs(p);
  return (neg ? '-' : '') + Math.floor(p / 100) + '.' + String(p % 100).padStart(2, '0');
}
function toPaise(v) {
  if (v === '' || v == null) return 0;
  const n = parseFloat(String(v).replace(/,/g, ''));
  if (!isFinite(n)) return NaN;
  return Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7));
}
const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
let clock = () => new Date();                       // tests replace this
const nowISO = () => clock().toISOString();         // all timestamps are stored in UTC ...
const today = () => ymd(clock());
const localDate = (iso) => ymd(new Date(iso));      // ... and shown / grouped in the device's timezone
const fmtDT = (iso) => iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : '';
const fmtD = (s) => {
  if (!s) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
function daysLeft(exp) { return Math.round((new Date(exp + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5); }
const uid = () => (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fail = (msg, ...args) => ({ ok: false, msg, args });

/* ---------- data ---------- */
function emptyData() {
  return {
    ver: SCHEMA, items: [], customers: [], bills: [], payments: [], movements: [], audit: [],
    cart: { lines: [], token: '' },
    settings: { alertDays: 7, pinHash: '', nextInv: 1, lang: '', big: 1, appName: 'My Inventory' }
  };
}
function normalize(d) {
  const e = emptyData();
  ['items', 'customers', 'bills', 'payments', 'movements', 'audit'].forEach((k) => { e[k] = Array.isArray(d[k]) ? d[k] : []; });
  Object.assign(e.settings, d.settings || {});
  if (!e.settings.appName) e.settings.appName = 'My Inventory';
  if (d.cart && Array.isArray(d.cart.lines)) e.cart = { lines: d.cart.lines, token: d.cart.token || '' };
  return e;
}
// Upgrades version-1 data (items / sales / writeoffs in rupees) to version 2. Nothing is dropped.
function migrate(raw) {
  const d = emptyData();
  Object.assign(d.settings, raw.settings || {});
  if (!d.settings.appName) d.settings.appName = 'My Inventory';
  const mAt = nowISO();
  (raw.items || []).forEach((i) => {
    const buy = toPaise(i.buy) || 0, sell = toPaise(i.sell) || 0, qty = Number(i.qty) || 0;
    d.items.push({
      id: i.id || uid(), name: i.name || '', barcode: i.barcode || '', unit: 'pc', buy, sell, qty,
      low: i.low == null || i.low === '' ? 5 : Number(i.low) || 0, expiry: i.expiry || '', available: true,
      createdAt: mAt, priceUpdatedAt: mAt, updatedAt: mAt, priceHistory: [{ at: mAt, price: sell, unit: 'pc' }]
    });
    if (qty) d.movements.push({ id: uid(), itemId: i.id, itemName: i.name, unit: 'pc', type: 'opening', qty, balance: qty, at: mAt, note: 'Carried over from the earlier version', migrated: true });
  });
  const custByName = {};
  (raw.sales || []).forEach((s) => {
    const at = new Date((s.date || ymd(new Date())) + 'T12:00:00').toISOString();
    const lines = (s.lines || []).map((l) => {
      const price = toPaise(l.price) || 0, q = Number(l.qty) || 0;
      return { itemId: l.itemId, name: l.name, unit: 'pc', dispUnit: 'pc', qty: q, price, cost: toPaise(l.cost) || 0, total: Math.round(price * q) };
    });
    const subtotal = lines.reduce((a, l) => a + l.total, 0);
    const total = s.total != null ? toPaise(s.total) : subtotal;
    let cid = '';
    const nm = (s.customer || '').trim();
    if (nm) {
      const k = nm.toLowerCase();
      if (!custByName[k]) { custByName[k] = { id: uid(), name: nm, phone: '', createdAt: at, updatedAt: at }; d.customers.push(custByName[k]); }
      cid = custByName[k].id;
    }
    const bill = {
      id: s.id || uid(), no: s.no || 'INV-' + pad2(d.bills.length + 1), token: '', customerId: cid, customerName: nm, createdAt: at,
      lines, subtotal, discount: Math.max(0, subtotal - total), total, paid: total, balance: 0, status: 'paid', mode: 'paid', expected: '',
      given: s.given == null ? null : toPaise(s.given), change: s.change == null ? null : toPaise(s.change), cancelledAt: null, migrated: true
    };
    d.bills.push(bill);
    d.payments.push({ id: uid(), billId: bill.id, customerId: cid, amount: total, at, kind: 'bill', idemKey: 'migrated:' + bill.id, migrated: true });
  });
  (raw.writeoffs || []).forEach((w) => {
    const at = new Date((w.date || ymd(new Date())) + 'T12:00:00').toISOString();
    const cost = toPaise(w.cost) || 0;
    d.movements.push({ id: uid(), itemId: w.itemId, itemName: w.name, unit: 'pc', type: 'writeoff', qty: -(Number(w.qty) || 0), balance: null, at, note: 'Earlier write-off (stock already reduced)', loss: Math.round(cost * (Number(w.qty) || 0)), migrated: true, noEffect: true });
  });
  d.settings.nextInv = Math.max(d.settings.nextInv || 1, d.bills.length + 1);
  d.audit.push({ id: uid(), at: mAt, action: 'upgrade', entity: 'app', entityId: '', detail: 'Upgraded data to version 2. Original copy kept.' });
  return d;
}
function load() {
  let raw = null, txt = null;
  try { txt = localStorage.getItem(KEY); raw = txt ? JSON.parse(txt) : null; } catch (e) {
    try { localStorage.setItem(KEY + '_corrupt_' + Date.now(), txt); } catch (e2) { /* nothing more to do */ }
  }
  if (!raw) return emptyData();
  if (raw.ver >= 2) return normalize(raw);
  try { if (!localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, txt); } catch (e) { /* storage full: continue, data is still in the old key until save */ }
  return migrate(raw);
}
function loadPhotos() { try { return JSON.parse(localStorage.getItem(PHOTO_KEY)) || {}; } catch (e) { return {}; } }
let S = load();
let PH = loadPhotos();
let saveTimer = null;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {
    if (typeof toast === 'function') toast(t('Could not save. Phone storage may be full.'));
    return false;
  }
  if (typeof scheduleAlerts === 'function') { clearTimeout(saveTimer); saveTimer = setTimeout(scheduleAlerts, 800); }
  return true;
}
function savePhotos() {
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(PH)); return true; } catch (e) { if (typeof toast === 'function') toast(t('Could not save. Phone storage may be full.')); return false; }
}
function log(action, entity, entityId, detail) {
  S.audit.push({ id: uid(), at: nowISO(), action, entity, entityId: entityId || '', detail: detail || '' });
  if (S.audit.length > 5000) S.audit.splice(0, S.audit.length - 5000);
}
const byId = (id) => S.items.find((i) => i.id === id);
const custById = (id) => S.customers.find((c) => c.id === id);
const billById = (id) => S.bills.find((b) => b.id === id);

/* ---------- products ---------- */
function validateProduct(f, id) {
  if (!f.name || !f.name.trim()) return 'Enter a name';
  if (!UNITS[f.unit]) return 'Choose a unit';
  if (!Number.isFinite(f.sell) || f.sell < 0) return 'Enter a valid price';
  if (f.buy != null && (!Number.isFinite(f.buy) || f.buy < 0)) return 'Enter a valid price';
  if (f.low != null && (!Number.isFinite(f.low) || f.low < 0)) return 'Invalid quantity';
  if (f.opening != null && (!Number.isFinite(f.opening) || f.opening < 0)) return 'Invalid quantity';
  if (f.barcode && S.items.some((x) => x.barcode === f.barcode && x.id !== id)) return 'That code is already used by another item';
  return '';
}
// f: {name, unit, sell (paise per unit), buy (paise per unit), low (in unit), opening (in unit, new items only), barcode, expiry, available}
function saveProduct(f, id) {
  const bad = validateProduct(f, id);
  if (bad) return fail(bad);
  const at = nowISO();
  const low = f.low == null ? 5 : f.low;
  if (id) {
    const it = byId(id);
    if (!it) return fail('Item not found');
    if (UNITS[f.unit].fam !== UNITS[it.unit].fam && it.qty !== 0) return fail('Cannot change between weight, volume and pieces while stock is left');
    if (f.sell !== it.sell || f.unit !== it.unit) {
      (it.priceHistory = it.priceHistory || []).push({ at, price: f.sell, unit: f.unit });
      log('price_update', 'product', id, it.name + ': ' + money(it.sell) + '/' + it.unit + ' -> ' + money(f.sell) + '/' + f.unit);
      it.priceUpdatedAt = at;
    }
    if (f.name.trim() !== it.name) log('rename', 'product', id, it.name + ' -> ' + f.name.trim());
    Object.assign(it, {
      name: f.name.trim(), barcode: f.barcode || '', unit: f.unit, sell: f.sell, buy: f.buy || 0, low: toBase(low, f.unit),
      expiry: f.expiry || '', available: f.available !== false, updatedAt: at
    });
    save();
    return { ok: true, item: it };
  }
  const it = {
    id: uid(), name: f.name.trim(), barcode: f.barcode || '', unit: f.unit, sell: f.sell, buy: f.buy || 0, qty: 0, low: toBase(low, f.unit),
    expiry: f.expiry || '', available: f.available !== false, createdAt: at, priceUpdatedAt: at, updatedAt: at, priceHistory: [{ at, price: f.sell, unit: f.unit }]
  };
  S.items.push(it);
  log('create', 'product', it.id, it.name);
  const open = toBase(f.opening || 0, f.unit);
  if (open > 0) moveStock(it, 'opening', open, { note: 'Opening stock' });
  save();
  return { ok: true, item: it };
}
function deleteProduct(id) {
  const it = byId(id); if (!it) return;
  S.items = S.items.filter((i) => i.id !== id);
  S.cart.lines = S.cart.lines.filter((l) => l.itemId !== id);
  delete PH[id]; savePhotos();
  log('delete', 'product', id, it.name);
  save();
}
function setAvailable(id, on) {
  const it = byId(id); if (!it) return;
  it.available = !!on; it.updatedAt = nowISO();
  if (!on) S.cart.lines = S.cart.lines.filter((l) => l.itemId !== id);
  log(on ? 'available' : 'unavailable', 'product', id, it.name);
  save();
}

/* ---------- stock ---------- */
// Single place where stock changes. `key` makes a movement happen only once.
function moveStock(it, type, delta, o) {
  o = o || {};
  if (o.key && S.movements.some((m) => m.key === o.key)) return null;
  const nq = r3(it.qty + delta);
  if (nq < 0) return null;
  it.qty = nq;
  const m = { id: uid(), itemId: it.id, itemName: it.name, unit: it.unit, type, qty: delta, balance: nq, at: nowISO(), note: o.note || '', billId: o.billId || '', key: o.key || '' };
  if (o.loss != null) m.loss = o.loss;
  S.movements.push(m);
  return m;
}
function addStock(id, qtyBase, note, token) {
  const it = byId(id);
  if (!it) return fail('Item not found');
  if (!(qtyBase > 0)) return fail('Invalid quantity');
  const key = token ? 'add:' + token : '';
  if (key && S.movements.some((m) => m.key === key)) return { ok: true, dup: true };
  const m = moveStock(it, 'restock', qtyBase, { note, key });
  log('stock_add', 'product', id, it.name + ' +' + fmtQty(qtyBase, it.unit));
  save();
  return { ok: true, movement: m };
}
function adjustStock(id, newBase, note) {
  const it = byId(id);
  if (!it) return fail('Item not found');
  if (!Number.isFinite(newBase) || newBase < 0) return fail('Invalid quantity');
  const delta = r3(newBase - it.qty);
  if (delta === 0) return fail('No change');
  const m = moveStock(it, 'adjust', delta, { note });
  log('stock_adjust', 'product', id, it.name + ' ' + (delta > 0 ? '+' : '') + fmtQty(delta, it.unit));
  save();
  return { ok: true, movement: m };
}
function writeOff(id, qtyBase) {
  const it = byId(id);
  if (!it) return fail('Item not found');
  if (!(qtyBase > 0) || qtyBase > it.qty) return fail('Invalid quantity');
  const loss = lineAmt(it.buy, qtyBase, it.unit);
  const m = moveStock(it, 'writeoff', -qtyBase, { note: 'Written off', loss });
  log('writeoff', 'product', id, it.name + ' -' + fmtQty(qtyBase, it.unit));
  save();
  return { ok: true, movement: m };
}

/* ---------- cart ---------- */
function cartAdd(itemId, qtyBase, unit) {
  const it = byId(itemId);
  if (!it) return fail('Item not found');
  if (!it.available) return fail('{0} is not available', it.name);
  if (!(qtyBase > 0) || !Number.isFinite(qtyBase)) return fail('Quantity must be more than 0');
  const ln = S.cart.lines.find((l) => l.itemId === itemId);
  const total = r3((ln ? ln.qty : 0) + qtyBase);
  if (total > it.qty) return fail('Not enough stock for {0}', it.name);
  if (ln) ln.qty = total; else S.cart.lines.push({ itemId, qty: qtyBase, unit: unit || it.unit, price: null });
  if (!S.cart.token) S.cart.token = uid();
  save();
  return { ok: true };
}
function cartSetQty(idx, qtyBase) {
  const ln = S.cart.lines[idx]; if (!ln) return fail('Item not found');
  const it = byId(ln.itemId);
  if (!(qtyBase > 0) || !Number.isFinite(qtyBase)) return fail('Quantity must be more than 0');
  if (it && qtyBase > it.qty) return fail('Not enough stock for {0}', it.name);
  ln.qty = qtyBase; save();
  return { ok: true };
}
function cartSetUnit(idx, unit) { const ln = S.cart.lines[idx]; if (ln && UNITS[unit] && UNITS[unit].fam === UNITS[byId(ln.itemId).unit].fam) { ln.unit = unit; save(); } }
function cartSetPrice(idx, price) {
  const ln = S.cart.lines[idx]; if (!ln) return fail('Item not found');
  if (price !== null && (!Number.isFinite(price) || price < 0)) return fail('Enter a valid price');
  ln.price = price; save(); return { ok: true };
}
function cartRemove(idx) { S.cart.lines.splice(idx, 1); if (!S.cart.lines.length) S.cart.token = ''; save(); }
function cartClear() { S.cart = { lines: [], token: '' }; save(); }
function cartLines() {
  S.cart.lines = S.cart.lines.filter((l) => byId(l.itemId));
  return S.cart.lines.map((line) => {
    const item = byId(line.itemId);
    const price = line.price == null ? item.sell : line.price;
    return { line, item, price, total: lineAmt(price, line.qty, item.unit) };
  });
}
function calcDiscount(subtotal, disc) {
  disc = disc || {};
  let d = 0;
  if (disc.type === 'pct') { const p = parseFloat(disc.value); d = isFinite(p) && p > 0 ? Math.round(subtotal * Math.min(p, 100) / 100) : 0; } else { d = toPaise(disc.value); if (!isFinite(d)) d = 0; }
  return Math.min(Math.max(d, 0), subtotal);
}
function cartSummary(disc) {
  const lines = cartLines();
  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  const discount = calcDiscount(subtotal, disc);
  return { lines, subtotal, discount, total: subtotal - discount };
}

/* ---------- customers ---------- */
const digits = (p) => String(p || '').replace(/\D/g, '');
const samePhone = (a, b) => { a = digits(a); b = digits(b); return a.length >= 7 && b.length >= 7 && a.slice(-10) === b.slice(-10); };
function resolveCustomer(o) {
  if (o.customerId) {
    const c = custById(o.customerId);
    if (c) { if (o.phone && !c.phone) c.phone = digits(o.phone); return c; }
  }
  let name = (o.name || '').trim();
  const phone = digits(o.phone);
  let c = null;
  if (phone) c = S.customers.find((x) => x.phone && samePhone(x.phone, phone));
  if (!c && name) { const k = name.toLowerCase(); c = S.customers.find((x) => x.name.toLowerCase() === k && (!phone || !x.phone)); }
  if (c) { if (phone && !c.phone) c.phone = phone; return c; }
  if (!name && !phone) return null;
  const at = nowISO();
  c = { id: uid(), name: name || phone, phone, createdAt: at, updatedAt: at };
  S.customers.push(c);
  log('create', 'customer', c.id, c.name);
  return c;
}
function updateCustomer(id, name, phone) {
  const c = custById(id);
  if (!c) return fail('Item not found');
  name = (name || '').trim();
  if (!name) return fail('Enter a name');
  const p = digits(phone);
  if (p && (p.length < 7 || p.length > 15)) return fail('Phone number looks wrong');
  c.name = name; c.phone = p; c.updatedAt = nowISO();
  S.bills.forEach((b) => { if (b.customerId === id) b.customerName = name; });
  log('update', 'customer', id, name);
  save();
  return { ok: true };
}

/* ---------- bills and payments ---------- */
function recalcBill(b) {
  b.paid = S.payments.filter((p) => p.billId === b.id).reduce((a, p) => a + p.amount, 0);
  if (b.status === 'cancelled') { b.balance = 0; return b; }
  b.balance = b.total - b.paid;
  b.status = b.balance <= 0 ? 'paid' : (b.paid > 0 ? 'partial' : 'due');
  return b;
}
const billPayments = (b) => S.payments.filter((p) => p.billId === b.id).sort((x, y) => x.at < y.at ? -1 : 1);
function nextBillNo() {
  let n = S.settings.nextInv || 1, no;
  do { no = 'INV-' + String(n).padStart(4, '0'); n++; } while (S.bills.some((b) => b.no === no));
  S.settings.nextInv = n;
  return no;
}
// o: {mode:'paid'|'partial'|'later', customerId, name, phone, received (paise), expected (yyyy-mm-dd), disc:{type,value}, given (paise|null), token}
function createBill(o) {
  const token = o.token || S.cart.token;
  if (token) { const ex = S.bills.find((b) => b.token === token); if (ex) return { ok: true, dup: true, bill: ex }; }
  const sum = cartSummary(o.disc);
  if (!sum.lines.length) return fail('Cart is empty');
  for (const L of sum.lines) {
    if (!(L.line.qty > 0)) return fail('Quantity must be more than 0');
    if (!Number.isFinite(L.price) || L.price < 0) return fail('Enter a valid price');
    if (!L.item.available) return fail('{0} is not available', L.item.name);
    if (L.line.qty > L.item.qty) return fail('Not enough stock for {0}', L.item.name);
  }
  if (sum.total <= 0) return fail('Total must be more than 0');
  let paid;
  if (o.mode === 'paid') {
    paid = sum.total;
    if (o.given != null && o.given < sum.total) return fail('Amount given is less than the total. Use Partial Payment.');
  } else if (o.mode === 'partial') {
    paid = o.received;
    if (!Number.isInteger(paid) || paid <= 0) return fail('Enter the amount received');
    if (paid >= sum.total) return fail('Amount received must be less than the total. Use Paid instead.');
  } else if (o.mode === 'later') paid = 0;
  else return fail('Choose how the customer pays');
  const hasWho = o.customerId || (o.name && o.name.trim()) || digits(o.phone);
  if (o.mode !== 'paid' && !hasWho) return fail('Enter the customer name');
  if (o.phone && digits(o.phone) && (digits(o.phone).length < 7 || digits(o.phone).length > 15)) return fail('Phone number looks wrong');

  const cust = hasWho ? resolveCustomer(o) : null;
  const at = nowISO();
  const bill = {
    id: uid(), no: nextBillNo(), token: token || uid(), customerId: cust ? cust.id : '', customerName: cust ? cust.name : '', createdAt: at,
    lines: sum.lines.map((L) => ({ itemId: L.item.id, name: L.item.name, unit: L.item.unit, dispUnit: L.line.unit || L.item.unit, qty: L.line.qty, price: L.price, cost: L.item.buy || 0, total: L.total })),
    subtotal: sum.subtotal, discount: sum.discount, total: sum.total, paid: 0, balance: sum.total, status: 'due', mode: o.mode,
    expected: o.mode === 'paid' ? '' : (o.expected || ''), given: o.mode === 'paid' && o.given != null ? o.given : null,
    change: o.mode === 'paid' && o.given != null ? o.given - sum.total : null, cancelledAt: null
  };
  sum.lines.forEach((L) => moveStock(L.item, 'sale', -L.line.qty, { billId: bill.id, key: 'sale:' + bill.id + ':' + L.item.id, note: bill.no }));
  S.bills.push(bill);
  if (paid > 0) S.payments.push({ id: uid(), billId: bill.id, customerId: bill.customerId, amount: paid, at, kind: 'bill', idemKey: 'bill:' + bill.id });
  recalcBill(bill);
  S.cart = { lines: [], token: '' };
  log('bill', 'bill', bill.id, bill.no + ' ' + money(bill.total) + ' ' + bill.status);
  save();
  return { ok: true, bill };
}
function collectPayment(billId, amount, token) {
  if (token && S.payments.some((p) => p.idemKey === token)) return { ok: true, dup: true };
  const b = billById(billId);
  if (!b) return fail('Item not found');
  if (b.status === 'cancelled') return fail('This bill is cancelled');
  if (!Number.isInteger(amount) || amount <= 0) return fail('Enter a valid amount');
  if (amount > b.balance) return fail('Amount is more than the balance {0}', money(b.balance));
  const p = { id: uid(), billId, customerId: b.customerId, amount, at: nowISO(), kind: 'due', idemKey: token || uid() };
  S.payments.push(p);
  recalcBill(b);
  log('payment', 'bill', b.id, b.no + ' +' + money(amount));
  save();
  return { ok: true, payment: p, bill: b };
}
const unpaidBills = (cid) => S.bills.filter((b) => b.customerId === cid && b.status !== 'cancelled' && b.balance > 0).sort((x, y) => x.createdAt < y.createdAt ? -1 : 1);
// Pays the oldest bills first. One payment record per bill touched.
function collectForCustomer(cid, amount, token) {
  if (token && S.payments.some((p) => p.idemKey && p.idemKey.indexOf(token + ':') === 0)) return { ok: true, dup: true };
  const bills = unpaidBills(cid);
  const owed = bills.reduce((a, b) => a + b.balance, 0);
  if (!Number.isInteger(amount) || amount <= 0) return fail('Enter a valid amount');
  if (amount > owed) return fail('Amount is more than the balance {0}', money(owed));
  let left = amount; const made = [];
  const at = nowISO();
  token = token || uid();
  for (const b of bills) {
    if (left <= 0) break;
    const a = Math.min(left, b.balance);
    const p = { id: uid(), billId: b.id, customerId: cid, amount: a, at, kind: 'due', idemKey: token + ':' + b.id };
    S.payments.push(p); recalcBill(b); made.push(p); left -= a;
  }
  log('payment', 'customer', cid, '+' + money(amount) + ' over ' + made.length + ' bill(s)');
  save();
  return { ok: true, payments: made };
}
// Cancelling puts stock back once, and reverses money already received with a refund record.
function cancelBill(billId, reason) {
  const b = billById(billId);
  if (!b) return fail('Item not found');
  if (b.status === 'cancelled') return fail('This bill is already cancelled');
  const at = nowISO();
  b.lines.forEach((l) => { const it = byId(l.itemId), left = r3(l.qty - (l.returned || 0)); if (it && left > 0) moveStock(it, 'cancel_return', left, { billId: b.id, key: 'cancel:' + b.id + ':' + l.itemId, note: b.no + ' cancelled' }); });
  recalcBill(b);
  if (b.paid > 0) S.payments.push({ id: uid(), billId: b.id, customerId: b.customerId, amount: -b.paid, at, kind: 'refund', idemKey: 'refund:' + b.id });
  b.status = 'cancelled'; b.cancelledAt = at; b.cancelReason = reason || '';
  recalcBill(b);
  log('cancel', 'bill', b.id, b.no + (reason ? ' - ' + reason : ''));
  save();
  return { ok: true, bill: b };
}

// Customer brings back some items. Stock goes back, the bill total drops by the value of those items
// (with the bill's discount share), and money already paid above the new total is refunded.
// returns: [{itemId, qty (base units)}]
function returnItems(billId, returns, token) {
  const b = billById(billId);
  if (!b) return fail('Item not found');
  if (b.status === 'cancelled') return fail('This bill is cancelled');
  token = token || uid();
  if (S.movements.some((m) => m.key && m.key.indexOf('ret:' + token + ':') === 0)) return { ok: true, dup: true };
  const picks = (returns || []).filter((r) => r && r.qty > 0);
  if (!picks.length) return fail('Enter the quantity to return');
  const plan = [];
  for (const r of picks) {
    const l = b.lines.find((x) => x.itemId === r.itemId);
    if (!l) return fail('Item not found');
    if (!Number.isFinite(r.qty) || r3(r.qty) > r3(l.qty - (l.returned || 0))) return fail('Cannot return more than was bought ({0})', l.name);
    plan.push({ l, qty: r3(r.qty) });
  }
  if (b.baseTotal == null) b.baseTotal = b.total;
  const f = b.subtotal > 0 ? b.baseTotal / b.subtotal : 1;
  const at = nowISO();
  plan.forEach(({ l, qty }) => {
    const gross = lineAmt(l.price, qty, l.unit);
    l.returned = r3((l.returned || 0) + qty);
    l.retGross = (l.retGross || 0) + gross;
    const it = byId(l.itemId);
    if (it) moveStock(it, 'return', qty, { billId: b.id, key: 'ret:' + token + ':' + l.itemId, note: b.no + ' returned' });
  });
  const allBack = b.lines.every((l) => r3(l.qty - (l.returned || 0)) <= 0);
  const grossBack = b.lines.reduce((a, l) => a + (l.retGross || 0), 0);
  b.returnedAmt = allBack ? b.baseTotal : Math.min(b.baseTotal, Math.round(grossBack * f));
  b.total = b.baseTotal - b.returnedAmt;
  recalcBill(b);
  const excess = b.paid - b.total;
  if (excess > 0) S.payments.push({ id: uid(), billId: b.id, customerId: b.customerId, amount: -excess, at, kind: 'refund', idemKey: 'ret:' + token });
  if (allBack) { b.status = 'cancelled'; b.cancelledAt = at; b.cancelReason = 'All items returned'; }
  recalcBill(b);
  log('return', 'bill', b.id, b.no + ' -' + money(b.returnedAmt));
  save();
  return { ok: true, bill: b, refunded: excess > 0 ? excess : 0 };
}
// Undo a payment entered by mistake. The original stays in the history, marked as undone.
function reversePayment(paymentId) {
  const p = S.payments.find((x) => x.id === paymentId);
  if (!p) return fail('Item not found');
  if (p.reversed || p.kind === 'reversal' || p.kind === 'refund' || p.amount <= 0) return fail('This payment cannot be undone');
  const b = billById(p.billId);
  if (!b) return fail('Item not found');
  if (b.status === 'cancelled') return fail('This bill is cancelled');
  if (b.paid - p.amount < 0) return fail('Cannot undo: money was already refunded on this bill');
  p.reversed = true;
  S.payments.push({ id: uid(), billId: b.id, customerId: b.customerId, amount: -p.amount, at: nowISO(), kind: 'reversal', reverses: p.id, idemKey: 'rev:' + p.id });
  recalcBill(b);
  log('payment_undo', 'bill', b.id, b.no + ' -' + money(p.amount));
  save();
  return { ok: true, bill: b };
}
const netQty = (l) => r3(l.qty - (l.returned || 0));

/* ---------- reports ---------- */
const liveBills = () => S.bills.filter((b) => b.status !== 'cancelled');
function customerStats(cid) {
  const bills = S.bills.filter((b) => b.customerId === cid).sort((a, b) => a.createdAt < b.createdAt ? -1 : 1);
  const live = bills.filter((b) => b.status !== 'cancelled');
  const prods = {};
  live.forEach((b) => b.lines.forEach((l) => {
    const k = l.itemId || l.name; const r = prods[k] || (prods[k] = { name: l.name, unit: l.unit, qty: 0, amount: 0 });
    if (netQty(l) <= 0) return;
    r.qty = r3(r.qty + netQty(l)); r.amount += l.total - (l.retGross || 0);
  }));
  const owing = live.filter((b) => b.balance > 0);
  const exp = owing.map((b) => b.expected).filter(Boolean).sort();
  return {
    bills, count: live.length, billed: live.reduce((a, b) => a + b.total, 0), paid: live.reduce((a, b) => a + b.paid, 0),
    outstanding: owing.reduce((a, b) => a + b.balance, 0), last: live.length ? live[live.length - 1].createdAt : '',
    expected: exp[0] || '', overdue: owing.some((b) => b.expected && b.expected < today()),
    products: Object.values(prods).sort((a, b) => b.amount - a.amount), payments: S.payments.filter((p) => p.customerId === cid).sort((a, b) => a.at < b.at ? 1 : -1)
  };
}
function dueSummary() {
  const owing = liveBills().filter((b) => b.balance > 0);
  const live = new Set(liveBills().map((b) => b.id));
  return {
    outstanding: owing.reduce((a, b) => a + b.balance, 0),
    customers: new Set(owing.filter((b) => b.customerId).map((b) => b.customerId)).size,
    overdue: owing.filter((b) => b.expected && b.expected < today()).reduce((a, b) => a + b.balance, 0),
    collected: S.payments.filter((p) => p.kind === 'due' && !p.reversed && live.has(p.billId)).reduce((a, p) => a + p.amount, 0)
  };
}
function rangeFor(key, from, to) {
  const d = clock(), t = ymd(d), MIN = '0000-01-01', MAX = '9999-12-31';
  if (key === 'today') return [t, t];
  if (key === 'yesterday') { const y = new Date(d); y.setDate(y.getDate() - 1); return [ymd(y), ymd(y)]; }
  if (key === 'week') { const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return [ymd(m), t]; }
  if (key === 'month') return [t.slice(0, 8) + '01', t];
  if (key === 'custom') return [from || MIN, to || MAX];
  return [MIN, MAX];
}
const inRange = (iso, r) => { const k = localDate(iso); return k >= r[0] && k <= r[1]; };
function analytics(range, sortBy) {
  const m = {};
  liveBills().filter((b) => inRange(b.createdAt, range)).forEach((b) => {
    const f = b.subtotal > 0 ? (b.baseTotal != null ? b.baseTotal : b.total) / b.subtotal : 1;
    b.lines.forEach((l) => {
      if (netQty(l) <= 0) return;
      const k = l.itemId || l.name;
      const r = m[k] || (m[k] = { itemId: l.itemId, name: l.name, unit: l.unit, qty: 0, times: 0, revenue: 0, cost: 0 });
      const it = byId(l.itemId);
      r.name = it ? it.name : l.name; r.unit = l.unit;
      r.qty = r3(r.qty + netQty(l)); r.times += 1; r.revenue += Math.round((l.total - (l.retGross || 0)) * f); r.cost += lineAmt(l.cost || 0, netQty(l), l.unit);
    });
  });
  const rows = Object.values(m);
  rows.forEach((r) => { r.profit = r.revenue - r.cost; });
  const key = sortBy === 'times' ? 'times' : sortBy === 'revenue' ? 'revenue' : 'qty';
  rows.sort((a, b) => b[key] - a[key] || b.revenue - a.revenue);
  return rows;
}
function salesTotals(range) {
  const bills = liveBills().filter((b) => inRange(b.createdAt, range));
  const total = bills.reduce((a, b) => a + b.total, 0);
  const cost = bills.reduce((a, b) => a + b.lines.reduce((x, l) => x + lineAmt(l.cost || 0, netQty(l), l.unit), 0), 0);
  const loss = S.movements.filter((m) => m.type === 'writeoff' && inRange(m.at, range)).reduce((a, m) => a + (m.loss || 0), 0);
  return { bills: bills.length, total, cost, profit: total - cost, loss, net: total - cost - loss };
}
function stockAlerts() {
  const ad = S.settings.alertDays, expired = [], soon = [], low = [], out = [];
  S.items.forEach((i) => {
    if (i.qty > 0 && i.expiry) { const d = daysLeft(i.expiry); if (d < 0) expired.push(i); else if (d <= ad) soon.push(i); }
    if (i.qty <= 0) out.push(i); else if (i.qty <= (i.low || 0)) low.push(i);
  });
  return { expired, soon, low, out };
}
function dashboard() {
  const live = liveBills();
  const t = today();
  return {
    sales: live.reduce((a, b) => a + b.total, 0),
    salesToday: live.filter((b) => localDate(b.createdAt) === t).reduce((a, b) => a + b.total, 0),
    collected: S.payments.reduce((a, p) => a + p.amount, 0),
    outstanding: live.reduce((a, b) => a + b.balance, 0),
    inStock: S.items.filter((i) => i.qty > 0).length,
    top: analytics(rangeFor('all'), 'times').slice(0, 3),
    alerts: stockAlerts()
  };
}

/* ---------- CSV (amounts in plain rupees, e.g. 195.00) ---------- */
const csvCell = (v) => { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const csvText = (rows) => '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
const timeOf = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
function salesCsv(range) {
  const rows = [['Bill No', 'Date', 'Time', 'Customer', 'Product', 'Quantity', 'Unit', 'Returned Qty', 'Rate (Rs)', 'Line Amount (Rs)', 'Bill Total (Rs)', 'Paid (Rs)', 'Balance (Rs)', 'Status']];
  S.bills.filter((b) => inRange(b.createdAt, range)).sort((a, b) => a.createdAt < b.createdAt ? -1 : 1).forEach((b) => b.lines.forEach((l) =>
    rows.push([b.no, localDate(b.createdAt), timeOf(b.createdAt), b.customerName, l.name, fmtNum(fromBase(l.qty, l.unit)), l.unit, fmtNum(fromBase(l.returned || 0, l.unit)), plain(l.price), plain(l.total), plain(b.total), plain(b.paid), plain(b.balance), b.status])));
  return csvText(rows);
}
function duesCsv() {
  const rows = [['Customer', 'Phone', 'Bill No', 'Purchase Date', 'Bill Total (Rs)', 'Paid (Rs)', 'Balance (Rs)', 'Expected Date', 'Overdue']];
  liveBills().filter((b) => b.balance > 0).sort((a, b) => a.createdAt < b.createdAt ? -1 : 1).forEach((b) => {
    const c = custById(b.customerId);
    rows.push([b.customerName, c ? c.phone : '', b.no, localDate(b.createdAt), plain(b.total), plain(b.paid), plain(b.balance), b.expected, b.expected && b.expected < today() ? 'Yes' : 'No']);
  });
  return csvText(rows);
}

/* ---------- backup ---------- */
function exportData() { return JSON.stringify({ format: 'inventory-backup', ver: SCHEMA, data: S, photos: PH }); }
// Accepts new backups and old (version 1) backups.
function parseBackup(text) {
  const d = JSON.parse(text);
  if (d && d.format === 'inventory-backup' && d.data) return { data: normalize(d.data), photos: d.photos || {} };
  if (d && d.ver >= 2 && Array.isArray(d.bills)) return { data: normalize(d), photos: {} };
  if (d && Array.isArray(d.items) && Array.isArray(d.sales)) return { data: migrate(d), photos: {} };
  throw new Error('bad');
}
