/* Sales & Stock (analytics + stock tracker) and History. */
let stockSub = 'sales';
let sl = { range: 'today', from: '', to: '', sort: 'qty' };
let stockQ = '';
function openStock(sub) { stockSub = sub; go('stock'); }
function viewStock() {
  return '<div class="chips big"><button class="chip' + (stockSub === 'sales' ? ' on' : '') + '" onclick="stockSub=\'sales\';refresh()">📊 ' + t('Sales') + '</button>' +
    '<button class="chip' + (stockSub === 'stock' ? ' on' : '') + '" onclick="stockSub=\'stock\';refresh()">📦 ' + t('Stock Tracker') + '</button></div>' +
    (stockSub === 'sales' ? salesHtml() : stockHtml());
}

/* ---------- sales analytics ---------- */
const RANGES = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom Date']];
function salesHtml() {
  const rg = rangeFor(sl.range, sl.from, sl.to), rows = analytics(rg, sl.sort), tt = salesTotals(rg);
  const mx = (r) => sl.sort === 'times' ? r.times + '×' : sl.sort === 'revenue' ? money(r.revenue) : fmtQty(r.qty, r.unit);
  return '<select onchange="sl.range=this.value;refresh()">' + RANGES.map((o) => '<option value="' + o[0] + '"' + (sl.range === o[0] ? ' selected' : '') + '>' + t(o[1]) + '</option>').join('') + '</select>' +
    (sl.range === 'custom' ? '<div class="row"><input type="date" value="' + sl.from + '" onchange="sl.from=this.value;refresh()"><input type="date" value="' + sl.to + '" onchange="sl.to=this.value;refresh()"></div>' : '') +
    '<select onchange="sl.sort=this.value;refresh()">' + [['qty', 'Sort by: Quantity sold'], ['times', 'Sort by: Times bought'], ['revenue', 'Sort by: Revenue']].map((o) => '<option value="' + o[0] + '"' + (sl.sort === o[0] ? ' selected' : '') + '>' + t(o[1]) + '</option>').join('') + '</select>' +
    '<div class="grid"><div class="card stat">' + t('Total Sales') + '<b>' + money(tt.total) + '</b></div><div class="card stat">' + t('Bills') + '<b>' + tt.bills + '</b></div>' +
    '<div class="card stat">' + t('Profit on sales') + '<b class="' + cls(tt.profit) + '">' + money(tt.profit) + '</b></div><div class="card stat">' + t('Write-off loss') + '<b class="neg">' + money(tt.loss) + '</b></div></div>' +
    (rows.length ? rows.map((r, n) => '<div class="card"><div class="item-top"><b>' + (n + 1) + '. ' + esc(r.name) + '</b><b class="big">' + mx(r) + '</b></div>' +
      '<div class="muted">' + t('Quantity sold') + ': ' + fmtQty(r.qty, r.unit) + ' · ' + t('Times bought') + ': ' + r.times + ' · ' + t('Revenue') + ': ' + money(r.revenue) + '</div></div>').join('') : '<div class="card muted center">' + t('No sales in this period.') + '</div>') +
    '<button class="btn small alt" onclick="exportSalesCsv()">⬇ ' + t('Sales report (CSV)') + '</button>';
}
function exportSalesCsv() { shareFile('sales_' + today() + '.csv', b64(salesCsv(rangeFor(sl.range, sl.from, sl.to))), 'text/csv'); }

/* ---------- stock tracker ---------- */
function stockHtml() {
  const a = stockAlerts();
  const box = (cl, title, list, f) => list.length ? '<div class="card alertbox ' + cl + '"><b>' + title + '</b>' + list.map((i) => '<div>' + esc(i.name) + ' <span class="muted">' + f(i) + '</span></div>').join('') + '</div>' : '';
  return box('red', '⛔ ' + t('Out of stock'), a.out, () => '') + box('org', '⚠️ ' + t('Low Stock'), a.low, (i) => t('stock {0}', fmtQty(i.qty, i.unit))) +
    box('red', '⌛ ' + t('Expired'), a.expired, (i) => t('expired {0} day(s) ago, stock {1}', -daysLeft(i.expiry), fmtQty(i.qty, i.unit))) +
    box('org', '⏳ ' + t('Expiring soon'), a.soon, (i) => t('in {0} day(s), stock {1}', daysLeft(i.expiry), fmtQty(i.qty, i.unit))) +
    '<input placeholder="🔍 ' + t('Search products') + '" value="' + esc(stockQ) + '" oninput="stockQ=this.value;$(\'#slist\').innerHTML=stockListHtml()"><div id="slist">' + stockListHtml() + '</div>' +
    '<button class="btn small alt" onclick="openHistory(\'stock\')">📜 ' + t('Stock movement history') + '</button>';
}
function stockListHtml() {
  const q = stockQ.trim().toLowerCase();
  const list = S.items.filter((i) => !q || i.name.toLowerCase().includes(q)).sort((x, y) => x.name.localeCompare(y.name));
  if (!list.length) return '<div class="card muted center">' + t('No products yet. Tap "Add Product" to start.') + '</div>';
  return list.map((i) => {
    const warn = i.qty <= 0 ? 'neg' : i.qty <= (i.low || 0) ? 'warn' : 'pos';
    return '<div class="card"><div class="item-top"><div class="row nogrow">' + photoBox(i.id, 'thumb') + '<div><b>' + esc(i.name) + '</b><div class="muted">' + t('Warn below') + ' ' + fmtQty(i.low || 0, i.unit) + (i.available ? '' : ' · ' + t('Not available')) + '</div></div></div>' +
      '<b class="big ' + warn + '">' + fmtQty(i.qty, i.unit) + '</b></div>' +
      '<button class="btn small" onclick="stockForm(\'add\',\'' + i.id + '\')">➕ ' + t('Add Stock') + '</button>' +
      '<button class="btn small alt" onclick="requireAuth(() => stockForm(\'adjust\',\'' + i.id + '\'))">✏️ ' + t('Adjust') + '</button>' +
      (i.qty > 0 ? '<button class="btn small red" onclick="requireAuth(() => stockForm(\'off\',\'' + i.id + '\'))">' + t('Write off') + '</button>' : '') +
      '<button class="btn small alt" onclick="openHistory(\'stock\',\'' + esc(i.name).replace(/'/g, '&#39;') + '\')">📜</button></div>';
  }).join('');
}
// Manual changes ask for the PIN when one is set (that is who is "authorized").
let authCb = null;
function requireAuth(fn) {
  if (!S.settings.pinHash) return fn();
  authCb = fn;
  modal('<h3>🔒 ' + t('Enter PIN') + '</h3><input id="au_pin" type="password" inputmode="numeric" maxlength="8"><button class="btn big" onclick="authGo()">' + t('Unlock') + '</button><button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>');
}
async function authGo() {
  if ((await hashPin(val('au_pin'))) !== S.settings.pinHash) { toast(t('Wrong PIN')); $('#au_pin').value = ''; return; }
  closeModal(); const f = authCb; authCb = null; if (f) f();
}
let sf = null;
function stockForm(kind, id) {
  const i = byId(id);
  sf = { kind, id, token: uid(), unit: i.unit };
  const title = { add: '➕ ' + t('Add Stock'), adjust: '✏️ ' + t('Adjust stock'), off: t('Write off: {0}', esc(i.name)) }[kind];
  const hint = { add: t('Quantity received'), adjust: t('Correct stock is'), off: t('Quantity to write off') }[kind];
  const start = kind === 'adjust' ? fromBase(i.qty, i.unit) : '';
  modal('<h3>' + title + '</h3><div><b>' + esc(i.name) + '</b> · ' + t('Stock') + ': ' + fmtQty(i.qty, i.unit) + '</div>' +
    (kind === 'off' ? '<p class="muted">' + t('Use for expired or damaged stock. The cost is counted as a loss.') + '</p>' : '') +
    '<label>' + hint + '</label><div class="row"><input id="sf_q" inputmode="decimal" value="' + start + '">' +
    (compat(i.unit).length > 1 ? '<select id="sf_u" onchange="sf.unit=this.value">' + unitOpts(compat(i.unit), i.unit) + '</select>' : '<div class="usel one">' + UL[i.unit] + '</div>') + '</div>' +
    (kind !== 'off' ? '<label>' + t('Note (optional)') + '</label><input id="sf_n" placeholder="' + (kind === 'add' ? t('e.g. new delivery') : t('e.g. counted again')) + '">' : '') +
    '<button class="btn big' + (kind === 'off' ? ' red' : '') + '" id="sf_ok" onclick="doStock()">' + t('Save') + '</button><button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>');
}
function doStock() {
  if (busy || !sf) return;
  const u = val('sf_u') || sf.unit, q = num(val('sf_q')), base = toBase(q, u), note = val('sf_n');
  busy = true;
  try {
    const r = sf.kind === 'add' ? addStock(sf.id, base, note, sf.token) : sf.kind === 'adjust' ? adjustStock(sf.id, base, note) : writeOff(sf.id, base);
    if (!r.ok) return toast(tr(r));
    toast(r.dup ? t('This stock entry was already saved.') : t('Saved'));
    sf = null; closeModal(); refresh();
  } finally { busy = false; }
}

/* ---------- history ---------- */
let hist = { kind: 'bills', q: '', from: '', to: '' };
function openHistory(kind, q) { hist.kind = kind; hist.q = q || ''; go('history'); }
const HKINDS = [['bills', '🧾', 'Bills'], ['customers', '👤', 'Customers'], ['products', '🛍️', 'Products'], ['payments', '💵', 'Payments'], ['dues', '📒', 'Dues'], ['stock', '📦', 'Stock']];
function viewHistory() {
  return '<div class="chips scroll">' + HKINDS.map((k) => '<button class="chip' + (hist.kind === k[0] ? ' on' : '') + '" onclick="hist.kind=\'' + k[0] + '\';refresh()">' + k[1] + ' ' + t(k[2]) + '</button>').join('') + '</div>' +
    '<input id="hsearch" placeholder="🔍 ' + t('Search') + '" value="' + esc(hist.q) + '" oninput="hist.q=this.value;drawHist()">' +
    (hist.kind !== 'customers' && hist.kind !== 'dues' ? '<div class="row"><div><label>' + t('From') + '</label><input type="date" value="' + hist.from + '" onchange="hist.from=this.value;drawHist()"></div><div><label>' + t('To') + '</label><input type="date" value="' + hist.to + '" onchange="hist.to=this.value;drawHist()"></div></div>' : '') +
    '<div id="hlist">' + histHtml() + '</div>' +
    (hist.kind === 'bills' || hist.kind === 'products' ? '<button class="btn small alt" onclick="histCsv()">⬇ ' + t('Sales report (CSV)') + '</button>' : '') +
    (hist.kind === 'dues' ? '<button class="btn small alt" onclick="exportDuesCsv()">⬇ ' + t('Due Ledger report (CSV)') + '</button>' : '');
}
function drawHist() { $('#hlist').innerHTML = histHtml(); }
function histCsv() { shareFile('sales_' + today() + '.csv', b64(salesCsv([hist.from || '0000-01-01', hist.to || '9999-12-31'])), 'text/csv'); }
const MVT = { opening: 'Opening stock', restock: 'Stock added', sale: 'Sold', adjust: 'Adjusted', writeoff: 'Written off', cancel_return: 'Returned (bill cancelled)', return: 'Returned by customer' };
function histHtml() {
  const q = hist.q.trim().toLowerCase(), qd = digits(q);
  const rg = [hist.from || '0000-01-01', hist.to || '9999-12-31'];
  const has = (...a) => !q || a.some((x) => String(x || '').toLowerCase().includes(q));
  const cap = (arr) => (arr.length > 200 ? arr.slice(0, 200) : arr);
  const empty = '<div class="card muted center">' + t('Nothing found.') + '</div>';
  let rows = [];
  if (hist.kind === 'bills') {
    rows = S.bills.filter((b) => inRange(b.createdAt, rg) && has(b.no, b.customerName, b.lines.map((l) => l.name).join(' '))).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    return cap(rows).map((b) => '<div class="card pick" onclick="showBill(\'' + b.id + '\')"><div class="item-top"><b>' + esc(b.no) + '</b>' + statusTag(b) + '</div><div class="muted">' + fmtDT(b.createdAt) + (b.customerName ? ' · ' + esc(b.customerName) : '') + '</div>' +
      '<div class="item-top"><span>' + b.lines.length + ' ' + t('items') + ' · ' + t('Total') + ' ' + money(b.total) + '</span>' + (b.balance > 0 ? '<b class="neg">' + t('Due') + ' ' + money(b.balance) + '</b>' : '') + '</div></div>').join('') || empty;
  }
  if (hist.kind === 'customers') {
    rows = S.customers.map((c) => ({ c, st: customerStats(c.id) })).filter((r) => !q || r.c.name.toLowerCase().includes(q) || (qd && digits(r.c.phone).includes(qd))).sort((a, b) => a.c.name.localeCompare(b.c.name));
    return rows.map(({ c, st }) => '<div class="card pick" onclick="customerProfile(\'' + c.id + '\')"><div class="item-top"><b>' + esc(c.name) + '</b>' + (st.outstanding ? '<b class="neg">' + money(st.outstanding) + '</b>' : '') + '</div><div class="muted">' + (c.phone ? '☎ ' + esc(c.phone) + ' · ' : '') + st.count + ' ' + t('purchases') + ' · ' + money(st.billed) + '</div></div>').join('') || empty;
  }
  if (hist.kind === 'products') {
    S.bills.filter((b) => inRange(b.createdAt, rg)).forEach((b) => b.lines.forEach((l) => { if (has(l.name, b.no, b.customerName)) rows.push({ b, l }); }));
    rows.sort((x, y) => x.b.createdAt < y.b.createdAt ? 1 : -1);
    return cap(rows).map(({ b, l }) => '<div class="card pick" onclick="showBill(\'' + b.id + '\')"><div class="item-top"><b>' + esc(l.name) + '</b><b>' + money(l.total) + '</b></div><div class="muted">' + fmtQty(l.qty, l.unit) + ' × ' + money(l.price) + '/' + UL[l.unit] + ' · ' + fmtDT(b.createdAt) + '<br>' + esc(b.no) + (b.customerName ? ' · ' + esc(b.customerName) : '') + (b.status === 'cancelled' ? ' · ' + t('Cancelled') : '') + '</div></div>').join('') || empty;
  }
  if (hist.kind === 'payments') {
    rows = S.payments.filter((p) => inRange(p.at, rg)).map((p) => ({ p, b: billById(p.billId) })).filter(({ p, b }) => has(b && b.no, b && b.customerName, payKind(p.kind))).sort((x, y) => x.p.at < y.p.at ? 1 : -1);
    return cap(rows).map(({ p, b }) => '<div class="card pick" onclick="' + (b ? 'showBill(\'' + b.id + '\')' : '') + '"><div class="item-top"><b class="' + cls(p.amount) + '">' + money(p.amount) + '</b><span class="muted">' + fmtDT(p.at) + '</span></div><div class="muted">' + payKind(p.kind) + (b ? ' · ' + esc(b.no) + (b.customerName ? ' · ' + esc(b.customerName) : '') : '') + '</div></div>').join('') || empty;
  }
  if (hist.kind === 'dues') {
    rows = liveBills().filter((b) => b.balance > 0 && has(b.no, b.customerName)).sort((a, b) => a.createdAt < b.createdAt ? -1 : 1);
    return rows.map((b) => '<div class="card"><div class="item-top" onclick="showBill(\'' + b.id + '\')"><b>' + esc(b.customerName || b.no) + '</b><b class="neg">' + money(b.balance) + '</b></div><div class="muted">' + esc(b.no) + ' · ' + fmtD(b.createdAt) + (b.expected ? ' · ' + t('Expected') + ' ' + fmtD(b.expected) : '') + (b.expected && b.expected < today() ? ' <span class="tag red">' + t('Overdue') + '</span>' : '') + '</div>' +
      '<button class="btn small collect" onclick="collectForm(\'bill\',\'' + b.id + '\',\'list\')">💵 ' + t('Collect Payment') + '</button></div>').join('') || '<div class="card muted center">🎉 ' + t('Nobody owes you money.') + '</div>';
  }
  rows = S.movements.filter((m) => inRange(m.at, rg) && has(m.itemName, t(MVT[m.type]), m.note)).sort((a, b) => a.at < b.at ? 1 : -1);
  return cap(rows).map((m) => { const it = byId(m.itemId), u = m.unit || (it ? it.unit : 'pc'); return '<div class="card"><div class="item-top"><b>' + esc(m.itemName) + '</b><b class="' + cls(m.qty) + '">' + (m.qty > 0 ? '+' : '') + fmtQty(m.qty, u) + '</b></div><div class="muted">' + t(MVT[m.type] || m.type) + ' · ' + fmtDT(m.at) + (m.balance != null ? ' · ' + t('Stock') + ' ' + fmtQty(m.balance, u) : '') + (m.note ? '<br>' + esc(m.note) : '') + '</div></div>'; }).join('') || empty;
}
