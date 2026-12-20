/* Due Ledger, customer profiles, bill details and collecting payments. */
const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const goBack = () => { const b = modalBack; if (b) b(); else closeModal(); };
const payKind = (k) => ({ bill: t('Paid at billing'), due: t('Due payment'), refund: t('Refund'), reversal: t('Payment undone') }[k] || k);

let ledger = { q: '', all: false };
function viewDues() {
  const s = dueSummary();
  const c = (label, v, cl) => '<div class="card stat">' + t(label) + '<b class="' + (cl || '') + '">' + v + '</b></div>';
  return '<div class="grid">' + c('Total outstanding', money(s.outstanding), s.outstanding ? 'neg' : '') + c('Customers with dues', s.customers) +
    c('Overdue', money(s.overdue), s.overdue ? 'neg' : '') + c('Due payments collected', money(s.collected), 'pos') + '</div>' +
    '<div class="row"><input id="lsearch" placeholder="🔍 ' + t('Search customer name or phone') + '" value="' + esc(ledger.q) + '" oninput="ledger.q=this.value;drawLedger()"></div>' +
    '<div class="chips"><button class="chip' + (!ledger.all ? ' on' : '') + '" onclick="ledger.all=false;refresh()">' + t('With dues') + '</button>' +
    '<button class="chip' + (ledger.all ? ' on' : '') + '" onclick="ledger.all=true;refresh()">' + t('All customers') + '</button></div>' +
    '<div id="llist">' + ledgerHtml() + '</div>' +
    '<button class="btn small alt" onclick="exportDuesCsv()">⬇ ' + t('Due Ledger report (CSV)') + '</button>';
}
function drawLedger() { $('#llist').innerHTML = ledgerHtml(); }
function ledgerHtml() {
  const q = ledger.q.trim().toLowerCase(), qd = digits(q);
  let rows = S.customers.map((c) => ({ c, st: customerStats(c.id) }));
  if (q) rows = rows.filter((r) => r.c.name.toLowerCase().includes(q) || (qd && digits(r.c.phone).includes(qd)));
  else if (!ledger.all) rows = rows.filter((r) => r.st.outstanding > 0);
  rows.sort((a, b) => b.st.outstanding - a.st.outstanding || a.c.name.localeCompare(b.c.name));
  if (!rows.length) return '<div class="card muted center">' + (q || ledger.all ? t('No customers found.') : '🎉 ' + t('Nobody owes you money.')) + '</div>';
  return rows.map(({ c, st }) => '<div class="card cust" onclick="customerProfile(\'' + c.id + '\')"><div class="item-top"><div><b>' + esc(c.name) + '</b>' + (c.phone ? '<div class="muted">☎ ' + esc(c.phone) + '</div>' : '') + '</div>' +
    '<div class="right">' + (st.outstanding ? '<div class="grand neg sm">' + money(st.outstanding) + '</div>' : '<span class="tag green">' + t('No dues') + '</span>') + '</div></div>' +
    '<div class="muted">' + t('Purchases') + ': ' + st.count + (st.last ? ' · ' + t('Last') + ': ' + fmtD(st.last) : '') + '</div>' +
    (st.outstanding && st.expected ? '<div>' + t('Expected') + ': ' + fmtD(st.expected) + (st.overdue ? ' <span class="tag red">' + t('Overdue') + '</span>' : '') + '</div>' : '') +
    (st.outstanding ? '<button class="btn big collect" onclick="event.stopPropagation();collectForm(\'customer\',\'' + c.id + '\',\'list\')">💵 ' + t('Collect Payment') + '</button>' : '') + '</div>').join('');
}
function exportDuesCsv() { shareFile('due_ledger_' + today() + '.csv', b64(duesCsv()), 'text/csv'); }

/* ---------- customer profile ---------- */
function customerProfile(id) {
  const c = custById(id); if (!c) return;
  const st = customerStats(id);
  modalBack = null;
  const cell = (l, v, cl) => '<div class="card stat">' + t(l) + '<b class="' + (cl || '') + '">' + v + '</b></div>';
  modal('<div class="item-top"><h3>' + esc(c.name) + '</h3><button class="btn small alt" onclick="closeModal()">✖</button></div>' +
    (c.phone ? '<div class="muted">☎ ' + esc(c.phone) + '</div>' : '') +
    '<button class="btn small alt" onclick="editCustomer(\'' + id + '\')">✏️ ' + t('Edit name / phone') + '</button>' +
    '<div class="grid">' + cell('Purchases', st.count) + cell('Total billed', money(st.billed)) + cell('Total paid', money(st.paid), 'pos') + cell('Outstanding', money(st.outstanding), st.outstanding ? 'neg' : '') + '</div>' +
    '<div class="muted">' + (st.last ? t('Last purchase') + ': ' + fmtDT(st.last) : '') + (st.expected && st.outstanding ? '<br>' + t('Expected payment') + ': ' + fmtD(st.expected) + (st.overdue ? ' (' + t('Overdue') + ')' : '') : '') + '</div>' +
    (st.outstanding ? '<button class="btn big collect" onclick="collectForm(\'customer\',\'' + id + '\',\'profile\')">💵 ' + t('Collect Payment') + '</button>' : '') +
    '<button class="btn big alt" onclick="statementPdf(\'' + id + '\')">📄 ' + t('Customer statement (PDF)') + '</button>' +
    '<h3>' + t('Products bought') + '</h3><div class="card">' + (st.products.map((p) => '<div class="item-top"><span>' + esc(p.name) + '</span><span>' + fmtQty(p.qty, p.unit) + ' · ' + money(p.amount) + '</span></div>').join('') || '<span class="muted">-</span>') + '</div>' +
    '<h3>' + t('Bills') + '</h3>' + (st.bills.slice().reverse().map((b) => '<div class="card pick" onclick="showBill(\'' + b.id + '\',\'' + id + '\')"><div class="item-top"><b>' + esc(b.no) + '</b>' + statusTag(b) + '</div>' +
      '<div class="muted">' + fmtDT(b.createdAt) + '</div><div class="item-top"><span>' + t('Total') + ' ' + money(b.total) + '</span>' + (b.balance > 0 ? '<b class="neg">' + t('Due') + ' ' + money(b.balance) + '</b>' : '') + '</div></div>').join('') || '<div class="card muted">-</div>') +
    '<h3>' + t('Payment history') + '</h3><div class="card">' + (st.payments.map((p) => { const b = billById(p.billId); return '<div class="item-top"><span>' + fmtDT(p.at) + '<div class="muted">' + payKind(p.kind) + (b ? ' · ' + esc(b.no) : '') + '</div></span><b class="' + cls(p.amount) + '">' + money(p.amount) + '</b></div>'; }).join('') || '<span class="muted">-</span>') + '</div>' +
    '<button class="btn big alt" onclick="closeModal()">' + t('Close') + '</button>');
}
function editCustomer(id) {
  const c = custById(id);
  modal('<h3>' + t('Edit customer') + '</h3><label>' + t('Customer name') + '</label><input id="ec_name" value="' + esc(c.name) + '"><label>' + t('Phone (optional)') + '</label><input id="ec_phone" inputmode="tel" value="' + esc(c.phone) + '">' +
    '<button class="btn big" onclick="saveCustomer(\'' + id + '\')">' + t('Save') + '</button><button class="btn big alt" onclick="customerProfile(\'' + id + '\')">' + t('Cancel') + '</button>');
}
function saveCustomer(id) {
  const r = updateCustomer(id, val('ec_name'), val('ec_phone'));
  if (!r.ok) return toast(tr(r));
  toast(t('Saved')); customerProfile(id); if (tab === 'dues') drawLedger();
}

/* ---------- bill detail ---------- */
function showBill(id, fromCust) {
  const b = billById(id); if (!b) return;
  modalBack = fromCust ? () => customerProfile(fromCust) : null;
  const pays = billPayments(b);
  modal('<div class="item-top"><h3>' + esc(b.no) + '</h3><button class="btn small alt" onclick="goBack()">' + (fromCust ? '◀ ' + t('Back') : '✖') + '</button></div>' +
    '<div>' + statusTag(b) + '</div><div class="muted">' + t('Bought on') + ': ' + fmtDT(b.createdAt) + '</div>' +
    (b.customerName ? '<div>👤 ' + esc(b.customerName) + '</div>' : '') +
    (b.status === 'cancelled' ? '<div class="neg">' + t('Cancelled on') + ': ' + fmtDT(b.cancelledAt) + '</div>' : '') +
    '<div class="card">' + b.lines.map((l) => '<div class="item-top"><span>' + esc(l.name) + '<div class="muted">' + fmtQty(l.qty, l.unit) + ' × ' + money(l.price) + '/' + UL[l.unit] + '</div>' + (l.returned ? '<div class="neg">↩ ' + t('Returned') + ': ' + fmtQty(l.returned, l.unit) + '</div>' : '') + '</span><b>' + money(l.total) + '</b></div>').join('') +
    (b.returnedAmt ? '<div class="item-top neg"><span>↩ ' + t('Returned items') + '</span><span>-' + money(b.returnedAmt) + '</span></div>' : '') +
    (b.discount ? '<div class="item-top muted"><span>' + t('Discount') + '</span><span>-' + money(b.discount) + '</span></div>' : '') +
    '<div class="item-top"><b>' + t('Total') + '</b><b>' + money(b.total) + '</b></div>' +
    '<div class="item-top"><span>' + t('Paid') + '</span><span class="pos">' + money(b.paid) + '</span></div>' +
    '<div class="item-top"><span>' + t('Balance') + '</span><b class="' + (b.balance ? 'neg' : '') + '">' + money(b.balance) + '</b></div>' +
    (b.expected && b.balance > 0 ? '<div class="muted">' + t('Expected payment') + ': ' + fmtD(b.expected) + '</div>' : '') + '</div>' +
    '<h3>' + t('Payments') + '</h3><div class="card">' + (pays.map((p) => '<div class="item-top"><span' + (p.reversed ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + fmtDT(p.at) + '<div class="muted">' + payKind(p.kind) + '</div></span><span class="right"><b class="' + cls(p.amount) + '">' + money(p.amount) + '</b>' +
      (!p.reversed && (p.kind === 'bill' || p.kind === 'due') && p.amount > 0 && b.status !== 'cancelled' ? '<br><button class="btn small red" onclick="askUndo(\'' + p.id + '\',\'' + (fromCust || '') + '\')">↩ ' + t('Undo') + '</button>' : '') + '</span></div>').join('') || '<span class="muted">' + t('No payment received yet.') + '</span>') + '</div>' +
    (b.status !== 'cancelled' && b.balance > 0 ? '<button class="btn big collect" onclick="collectForm(\'bill\',\'' + id + '\',\'bill\',\'' + (fromCust || '') + '\')">💵 ' + t('Collect Payment') + '</button>' : '') +
    '<button class="btn big alt" onclick="billPdf(\'' + id + '\')">📄 ' + t('Share Bill PDF') + '</button>' +
    (b.status !== 'cancelled' ? '<button class="btn big alt" onclick="returnForm(\'' + id + '\',\'' + (fromCust || '') + '\')">↩ ' + t('Return items') + '</button>' : '') +
    (b.status !== 'cancelled' ? '<button class="btn small red" onclick="askCancel(\'' + id + '\',\'' + (fromCust || '') + '\')">' + t('Cancel Bill') + '</button>' : ''));
}
function askCancel(id, fromCust) {
  if (!confirm(t('Cancel this bill? The items go back to stock and any money received is marked as refunded. The bill stays in History.'))) return;
  const r = cancelBill(id, '');
  if (!r.ok) return toast(tr(r));
  toast(t('Bill cancelled')); showBill(id, fromCust || ''); badge(); refresh();
}

/* ---------- undo a payment, return items ---------- */
function askUndo(pid, fromCust) {
  const p = S.payments.find((x) => x.id === pid); if (!p) return;
  if (!confirm(t('Undo this payment of {0}? The balance goes back up. The payment stays in the history as undone.', money(p.amount)))) return;
  const r = reversePayment(pid);
  if (!r.ok) return toast(tr(r));
  toast(t('Payment undone')); showBill(p.billId, fromCust || ''); refresh();
}
let rf = null;
function returnForm(id, fromCust) {
  const b = billById(id);
  rf = { id, from: fromCust || '', token: uid(), lines: b.lines.filter((l) => netQty(l) > 0) };
  modal('<h3>↩ ' + t('Return items') + '</h3><p class="muted">' + t('Enter only the quantity the customer brings back. Stock goes up and the bill total goes down.') + '</p>' +
    rf.lines.map((l, n) => '<div class="card"><b>' + esc(l.name) + '</b><div class="muted">' + t('Bought') + ' ' + fmtQty(l.qty, l.unit) + (l.returned ? ' · ' + t('Returned') + ' ' + fmtQty(l.returned, l.unit) : '') + '</div>' +
      '<div class="row"><input id="rt_' + n + '" inputmode="decimal" placeholder="0">' + (compat(l.unit).length > 1 ? '<select id="rtu_' + n + '">' + unitOpts(compat(l.unit), l.unit) + '</select>' : '<div class="usel one" id="rtu_' + n + '" data-u="' + l.unit + '">' + UL[l.unit] + '</div>') + '</div>' +
      '<button class="chip" onclick="$(\'#rt_' + n + '\').value=' + fromBase(netQty(l), l.unit) + '">' + t('All') + ' ' + fmtQty(netQty(l), l.unit) + '</button></div>').join('') +
    '<button class="btn big" id="rt_ok" onclick="doReturn()">' + t('Save return') + '</button><button class="btn big alt" onclick="showBill(\'' + id + '\',\'' + (fromCust || '') + '\')">' + t('Cancel') + '</button>');
}
function doReturn() {
  if (busy || !rf) return;
  const picks = rf.lines.map((l, n) => { const e = $('#rtu_' + n), u = e.value || e.dataset.u; const q = num(val('rt_' + n)); return { itemId: l.itemId, qty: q > 0 ? toBase(q, u) : 0 }; });
  busy = true;
  try {
    const r = returnItems(rf.id, picks, rf.token);
    if (!r.ok) return toast(tr(r));
    toast(r.dup ? t('This return was already saved.') : r.refunded ? t('Return saved. Give back {0}', money(r.refunded)) : t('Return saved'));
    const c = rf; rf = null; badge(); showBill(c.id, c.from); refresh();
  } finally { busy = false; }
}

/* ---------- collect payment ---------- */
let cf = null;   // {scope, id, token, from, cust}
function collectForm(scope, id, from, cust) {
  let owed, who;
  if (scope === 'bill') { const b = billById(id); owed = b.balance; who = b.no + (b.customerName ? ' · ' + b.customerName : ''); } else {
    owed = unpaidBills(id).reduce((a, b) => a + b.balance, 0); who = custById(id).name;
  }
  if (owed <= 0) return toast(t('Nothing is due.'));
  cf = { scope, id, token: uid(), from, cust: cust || '', owed };
  modal('<h3>💵 ' + t('Collect Payment') + '</h3><div><b>' + esc(who) + '</b></div><div class="muted">' + t('Outstanding') + '</div><div class="grand neg">' + money(owed) + '</div>' +
    (scope === 'customer' ? '<p class="muted">' + t('Money is applied to the oldest bill first.') + '</p>' : '') +
    '<label>' + t('Amount received (₹)') + '</label><input id="cf_amt" inputmode="decimal" value="' + rs(owed) + '" oninput="cfCalc()">' +
    '<div class="chips"><button class="chip" onclick="$(\'#cf_amt\').value=rs(' + owed + ');cfCalc()">' + t('Full') + ' ' + money(owed) + '</button>' +
    '<button class="chip" onclick="$(\'#cf_amt\').value=rs(' + Math.floor(owed / 2) + ');cfCalc()">' + t('Half') + '</button></div><div id="cf_left"></div>' +
    '<button class="btn big" id="cf_ok" onclick="doCollect()">✅ ' + t('Save payment') + '</button><button class="btn big alt" onclick="cfBack()">' + t('Cancel') + '</button>');
  cfCalc();
}
function cfCalc() {
  const a = toPaise(val('cf_amt')), e = $('#cf_left');
  if (!isFinite(a) || a <= 0) e.innerHTML = '<span class="neg">' + t('Enter a valid amount') + '</span>';
  else if (a > cf.owed) e.innerHTML = '<span class="neg">' + t('Amount is more than the balance {0}', money(cf.owed)) + '</span>';
  else e.innerHTML = a === cf.owed ? '<span class="pos">' + t('Everything will be cleared.') + '</span>' : '<span>' + t('Balance after this: {0}', money(cf.owed - a)) + '</span>';
}
function cfBack() {
  const c = cf; closeModal();
  if (c && c.from === 'profile') customerProfile(c.id); else if (c && c.from === 'bill') showBill(c.id, c.cust);
}
function doCollect() {
  if (busy || !cf) return;
  const a = toPaise(val('cf_amt'));
  busy = true; $('#cf_ok').disabled = true;
  try {
    const r = cf.scope === 'bill' ? collectPayment(cf.id, a, cf.token) : collectForCustomer(cf.id, a, cf.token);
    if (!r.ok) { toast(tr(r)); $('#cf_ok').disabled = false; return; }
    toast(r.dup ? t('This payment was already saved.') : t('Payment saved: {0}', money(a)));
    const c = cf; cf = null; closeModal();
    if (c.from === 'profile') customerProfile(c.id); else if (c.from === 'bill') showBill(c.id, c.cust);
    refresh();
  } finally { busy = false; }
}
