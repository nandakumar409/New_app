/* Shop app - fully offline, data stays on this phone.
   Files: core.js (data + rules), app.js (shell, Home, Products, Cart, Billing),
   ledger.js (Due Ledger, customers, payments), stock.js (Sales & Stock, History),
   more.js (settings, import/export, PDF, PIN), start.js (startup). */
const $ = (s) => document.querySelector(s);
const plug = () => (window.Capacitor && window.Capacitor.Plugins) || {};

// Put your email here. When set, a "Request a feature" button appears in Settings.
const FEEDBACK_EMAIL = '';

/* ---------- language (English / Tamil) ---------- */
// Code uses English text as the key. t('Save') returns the Tamil text when Tamil is selected.
// Text with no Tamil entry is shown in English. {0}, {1} are filled from the extra arguments.
const TA = {
  'Home': 'முகப்பு', 'Items': 'பொருட்கள்', 'Sell': 'விற்பனை', 'Reports': 'அறிக்கை', 'More': 'மேலும்',
  'Cart': 'கூடை', 'Billing': 'பில்', 'Due Ledger': 'கடன் கணக்கு', 'Sales & Stock': 'விற்பனை & இருப்பு', 'History': 'வரலாறு',
  'Add Product': 'பொருள் சேர்', 'Add to Cart': 'கூடையில் சேர்', 'Create Bill': 'பில் உருவாக்கு', 'Paid': 'செலுத்தியது', 'Pay Later': 'பின்னர் செலுத்த',
  'Partial Payment': 'பகுதி பணம்', 'Collect Payment': 'பணம் வசூல்', 'Stock': 'இருப்பு', 'Total Sales': 'மொத்த விற்பனை',
  'Payments Collected': 'பெற்ற பணம்', 'Outstanding Dues': 'நிலுவைத் தொகை', 'Most Purchased': 'அதிகம் வாங்கியவை', 'Low Stock': 'குறைந்த இருப்பு',
  'Total profit': 'மொத்த லாபம்', 'Total sales': 'மொத்த விற்பனை', 'Stock value (cost)': 'இருப்பு மதிப்பு (வாங்கிய விலை)',
  'Alerts': 'எச்சரிக்கைகள்', 'Nothing needs attention.': 'கவனிக்க எதுவும் இல்லை.',
  'Expired': 'காலாவதியானது', 'Expiring soon': 'விரைவில் காலாவதி',
  'expired {0} day(s) ago, stock {1}': 'காலாவதியாகி {0} நாள் ஆனது, இருப்பு {1}',
  'in {0} day(s), stock {1}': '{0} நாளில், இருப்பு {1}',
  'stock {0}': 'இருப்பு {0}',
  'Edit item': 'பொருளை திருத்து',
  'Search name or barcode': 'பெயர் அல்லது பார்கோடு தேடு', 'Scan': 'ஸ்கேன்',
  'Exp in {0}d': '{0} நாளில் காலாவதி', 'Exp {0}': 'காலாவதி {0}',
  'Code': 'குறியீடு', 'Buy': 'வாங்கல்',
  'Edit': 'திருத்து', 'Write off': 'இழப்பாக நீக்கு', 'Delete': 'நீக்கு',
  'Name': 'பெயர்', 'Buy price': 'வாங்கிய விலை', 'Sell price': 'விற்கும் விலை',
  'More details (optional)': 'கூடுதல் விவரங்கள் (விருப்பம்)', 'Barcode / code': 'பார்கோடு / குறியீடு', 'Auto': 'தானாக',
  'Expiry date (optional)': 'காலாவதி தேதி (விருப்பம்)',
  'Save': 'சேமி', 'Cancel': 'ரத்து', 'Saved': 'சேமிக்கப்பட்டது',
  'Enter a name': 'பெயரை உள்ளிடவும்', 'That code is already used by another item': 'இந்த குறியீடு வேறு பொருளுக்கு உள்ளது',
  'Write off: {0}': 'இழப்பாக நீக்கு: {0}',
  'Use for expired or damaged stock. The cost is counted as a loss.': 'காலாவதியான அல்லது சேதமான பொருளுக்கு பயன்படுத்தவும். வாங்கிய விலை இழப்பாக கணக்கிடப்படும்.',
  'Invalid quantity': 'தவறான எண்ணிக்கை', 'Written off': 'இழப்பாக நீக்கப்பட்டது',
  'Scan barcode / QR': 'பார்கோடு / QR ஸ்கேன் செய்', 'Camera problem: {0}': 'கேமரா சிக்கல்: {0}',
  'No item with code {0}. Add it as a new item?': 'குறியீடு {0} உள்ள பொருள் இல்லை. புதிய பொருளாக சேர்க்கவா?',
  'No item with code {0}': 'குறியீடு {0} உள்ள பொருள் இல்லை',
  'Qty': 'எண்ணிக்கை', 'Price': 'விலை', 'Customer name (optional)': 'வாடிக்கையாளர் பெயர் (விருப்பம்)',
  'Subtotal': 'துணை மொத்தம்', 'Discount': 'தள்ளுபடி', 'Total': 'மொத்தம்', 'Amount': 'தொகை', 'Percent %': 'சதவீதம் %',
  'Quantity must be more than 0': 'எண்ணிக்கை 0-ஐ விட அதிகமாக இருக்க வேண்டும்',
  'Not enough stock for {0}': '{0} இருப்பு போதவில்லை', '{0} is expired. Sell anyway?': '{0} காலாவதியானது. இருந்தாலும் விற்கவா?',
  'All time': 'எல்லா நேரமும்', 'This month': 'இந்த மாதம்', 'Today': 'இன்று',
  'Item': 'பொருள்', 'Sold': 'விற்றது', 'Profit': 'லாபம்', 'Sales': 'விற்பனை',
  'Import items from Excel / CSV': 'Excel / CSV-இலிருந்து பொருட்களை சேர்',
  'Get template file': 'மாதிரி கோப்பு பெறு', 'Choose your filled file (.xlsx, .xls, .csv)': 'நிரப்பிய கோப்பை தேர்வு செய்யவும் (.xlsx, .xls, .csv)',
  'Share data with another phone': 'வேறு போனுக்கு தரவு பகிர்',
  'Export to Excel': 'Excel-க்கு ஏற்றுமதி', 'Backup file': 'காப்புப்பிரதி கோப்பு',
  'Restore from backup file': 'காப்புப்பிரதியிலிருந்து மீட்டெடு',
  'Settings': 'அமைப்புகள்', 'Language': 'மொழி', 'Text size': 'எழுத்து அளவு', 'Big': 'பெரியது', 'Extra big': 'மிகப் பெரியது',
  'Expiry alert (days before)': 'காலாவதி எச்சரிக்கை (எத்தனை நாள் முன்)',
  'Set app PIN': 'ஆப் PIN அமை', 'Change / remove PIN': 'PIN மாற்று / நீக்கு',
  'All data is stored only on this phone. No internet is used. Make regular backups.': 'எல்லா தரவும் இந்த போனில் மட்டுமே உள்ளது. இணையம் பயன்படுத்தப்படாது. அடிக்கடி காப்புப்பிரதி எடுக்கவும்.',
  'Create barcode / QR': 'பார்கோடு / QR உருவாக்கு', 'Text or number': 'எழுத்து அல்லது எண்',
  'Barcode (Code 128)': 'பார்கோடு (Code 128)', 'QR code': 'QR குறியீடு', 'Pick an item code...': 'பொருள் குறியீட்டை தேர்வு...',
  'Save / share image': 'படத்தை சேமி / பகிர்', 'Enter text first': 'முதலில் எழுத்தை உள்ளிடவும்',
  'Cannot create a code from that text': 'இந்த எழுத்தில் குறியீடு உருவாக்க முடியாது', 'Could not share file': 'கோப்பை பகிர முடியவில்லை',
  'Not a valid backup file': 'சரியான காப்புப்பிரதி கோப்பு அல்ல',
  'Replace ALL current data with this backup?': 'தற்போதைய எல்லா தரவையும் இந்த காப்புப்பிரதியால் மாற்றவா?', 'Restored': 'மீட்டெடுக்கப்பட்டது',
  'No items found. Check the Name column': 'பொருட்கள் இல்லை. Name நெடுவரிசையை சரிபார்க்கவும்',
  'Import {0} item(s)? Items with the same code or name will be updated.': '{0} பொருள்(கள்) சேர்க்கவா? ஒரே குறியீடு அல்லது பெயர் உள்ள பொருட்கள் புதுப்பிக்கப்படும்.',
  '{0} added, {1} updated': '{0} சேர்க்கப்பட்டது, {1} புதுப்பிக்கப்பட்டது', 'Could not read that file': 'கோப்பை படிக்க முடியவில்லை',
  'App PIN': 'ஆப் PIN',
  'Asked every time the app starts. If you forget it, the only fix is clearing app data (which erases everything), so keep a backup.': 'ஆப் திறக்கும் ஒவ்வொரு முறையும் கேட்கும். மறந்துவிட்டால் ஆப் தரவை அழிக்க வேண்டும் (எல்லாம் அழியும்). எனவே காப்புப்பிரதி வைத்திருங்கள்.',
  'New PIN (4-8 digits)': 'புதிய PIN (4-8 இலக்கம்)', 'Save PIN': 'PIN சேமி', 'Remove PIN': 'PIN நீக்கு',
  'Use 4 to 8 digits': '4 முதல் 8 இலக்கம் பயன்படுத்தவும்', 'PIN set': 'PIN அமைக்கப்பட்டது', 'PIN removed': 'PIN நீக்கப்பட்டது',
  'Enter PIN': 'PIN உள்ளிடவும்', 'Unlock': 'திற', 'Wrong PIN': 'தவறான PIN',
  'Expiry alert': 'காலாவதி எச்சரிக்கை', '{0} expires today': '{0} இன்று காலாவதியாகிறது',
  '{0} expires in {1} day(s)': '{0} {1} நாளில் காலாவதியாகிறது',
  'Request a feature or report a problem': 'புதிய வசதி கேட்க அல்லது பிரச்சனை சொல்ல', 'Send email': 'மின்னஞ்சல் அனுப்பு',
  'Help and feedback': 'உதவி மற்றும் கருத்து', 'Create / print': 'உருவாக்கு'
};
function t(s) {
  let r = (S.settings.lang === 'ta' && TA[s]) || s;
  for (let i = 1; i < arguments.length; i++) r = r.split('{' + (i - 1) + '}').join(arguments[i]);
  return r;
}
const tr = (res) => t(res.msg, ...(res.args || []));   // message from a failed core call

/* ---------- small helpers ---------- */
const cls = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const rs = (p) => (p % 100 ? plain(p) : String(p / 100));  // paise -> text for an input box
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.style.display = 'none'), 3000);
}
function modal(html) { $('#modal').innerHTML = '<div class="box">' + html + '</div>'; $('#modal').classList.remove('hidden'); $('#modal').scrollTop = 0; }
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; modalBack = null; }
let modalBack = null;   // what the Back button of a detail screen does
const val = (id) => ($('#' + id) ? $('#' + id).value : '');
function applyFont() { document.documentElement.style.fontSize = (S.settings.big === 2 ? 25 : 20) + 'px'; }
const statusTag = (b) => ({ paid: '<span class="tag green">' + t('Paid') + '</span>', partial: '<span class="tag org">' + t('Partial') + '</span>', due: '<span class="tag red">' + t('Not paid') + '</span>', cancelled: '<span class="tag">' + t('Cancelled') + '</span>' }[b.status]);
const unitOpts = (list, sel) => list.map((u) => '<option value="' + u + '"' + (u === sel ? ' selected' : '') + '>' + UL[u] + '</option>').join('');

/* ---------- navigation ---------- */
const NAV = [['home', '🏠', 'Home'], ['cart', '🛒', 'Cart'], ['billing', '🧾', 'Billing'], ['dues', '📒', 'Due Ledger'], ['stock', '📊', 'Sales & Stock'], ['history', '📜', 'History']];
function drawNav() {
  $('#nav').innerHTML = NAV.map((n) => '<button data-tab="' + n[0] + '" onclick="go(\'' + n[0] + '\')"><span class="ic">' + n[1] + (n[0] === 'cart' ? '<i id="cartBadge" class="badge"></i>' : '') + '</span>' + t(n[2]) + '</button>').join('');
  drawHeader(); badge();
}
function drawHeader() {
  $('#hdr').innerHTML = '<button class="appname" onclick="renameApp()">' + esc(S.settings.appName) + ' <span>✏️</span></button><button class="gear" onclick="go(\'more\')" aria-label="' + t('Settings') + '">⚙️</button>';
  document.title = S.settings.appName;
}
function badge() {
  const b = $('#cartBadge'); if (!b) return;
  const n = S.cart.lines.length;
  b.textContent = n; b.style.display = n ? 'block' : 'none';
}
function renameApp() {
  modal('<h3>' + t('App name') + '</h3><input id="an" value="' + esc(S.settings.appName) + '" maxlength="30"><button class="btn big" onclick="saveAppName()">' + t('Save') + '</button><button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>');
}
function saveAppName() {
  const n = val('an').trim(); if (!n) return toast(t('Enter a name'));
  S.settings.appName = n; log('rename', 'app', '', n); save(); closeModal(); drawHeader(); toast(t('Saved'));
}
let tab = 'home';
function go(tabName) {
  tab = tabName;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tabName));
  const v = { home: viewHome, cart: viewCart, billing: viewBilling, dues: viewDues, stock: viewStock, history: viewHistory, more: viewMore }[tabName];
  $('#main').innerHTML = v();
  if (tabName === 'more') drawCode();
  badge();
  window.scrollTo(0, 0);
}
const refresh = () => { const y = window.scrollY; go(tab); window.scrollTo(0, y); };

/* ---------- photos ---------- */
function photoBox(id, cl, photo) {
  const p = photo !== undefined ? photo : PH[id];
  return p ? '<div class="pimg ' + cl + '" style="background-image:url(\'' + p + '\')"></div>' : '<div class="pimg ph ' + cl + '">🛍️</div>';
}
function readPhoto(file, cb) {
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(1, 360 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => toast(t('Could not read that file'));
    img.src = r.result;
  };
  r.onerror = () => toast(t('Could not read that file'));
  r.readAsDataURL(file);
}

/* ---------- Home: dashboard + products ---------- */
let itemFilter = '';
const sel = {};   // quantity chosen on each product card: {q, u}
const selOf = (i) => sel[i.id] || (sel[i.id] = { q: '1', u: i.unit });
function viewHome() {
  const d = dashboard(), a = d.alerts;
  const lowN = a.low.length + a.out.length;
  const card = (ic, label, big, sub, act, warn) => '<div class="card stat dash' + (warn ? ' warnbg' : '') + '" onclick="' + act + '"><span class="ic">' + ic + '</span> ' + t(label) + '<b>' + big + '</b><span class="muted">' + sub + '</span></div>';
  return '<div class="grid dgrid">' +
    card('💰', 'Total Sales', money(d.sales), d.salesToday ? t('Today') + ' ' + money(d.salesToday) : '&nbsp;', "openHistory('bills')") +
    card('✅', 'Payments Collected', money(d.collected), '&nbsp;', "openHistory('payments')") +
    card('📒', 'Outstanding Dues', '<span class="' + (d.outstanding ? 'neg' : '') + '">' + money(d.outstanding) + '</span>', '&nbsp;', "go('dues')") +
    card('📦', 'Available Stock', d.inStock + ' ' + t('products'), '&nbsp;', "openStock('stock')") +
    card('🔥', 'Most Purchased', d.top.length ? esc(d.top[0].name) : '-', d.top.slice(1).map((r) => esc(r.name)).join(', ') || '&nbsp;', "openStock('sales')") +
    card('⚠️', 'Low Stock', lowN, a.expired.length + a.soon.length ? t('Expired') + '/' + t('Expiring soon') + ': ' + (a.expired.length + a.soon.length) : '&nbsp;', "openStock('stock')", lowN > 0) +
    '</div>' +
    '<button class="btn big" onclick="itemForm()">➕ ' + t('Add Product') + '</button>' +
    '<div class="row"><input id="isearch" placeholder="🔍 ' + t('Search products') + '" value="' + esc(itemFilter) + '" oninput="itemFilter=this.value;drawItems()">' +
    '<button class="btn" onclick="scanFind()">📷</button></div><div id="ilist" class="pgrid">' + itemsHtml() + '</div>';
}
function drawItems() { $('#ilist').innerHTML = itemsHtml(); }
function itemsHtml() {
  const q = itemFilter.trim().toLowerCase();
  const list = S.items.filter((i) => !q || i.name.toLowerCase().includes(q) || (i.barcode || '').toLowerCase().includes(q));
  if (!list.length) return '<div class="card muted" style="grid-column:1/-1">' + (S.items.length ? t('No products match.') : t('No products yet. Tap "Add Product" to start.')) + '</div>';
  return list.sort((a, b) => a.name.localeCompare(b.name)).map(cardHtml).join('');
}
function cardHtml(i) {
  const s = selOf(i), lowCls = i.qty <= 0 ? 'neg' : i.qty <= (i.low || 0) ? 'warn' : '';
  const off = !i.available;
  return '<div class="pcard' + (off ? ' off' : '') + '" id="pc_' + i.id + '">' + photoBox(i.id, '') +
    '<b class="pname">' + esc(i.name) + '</b>' +
    '<div class="pprice">' + money(i.sell) + ' <span class="muted">/ ' + UL[i.unit] + '</span></div>' +
    '<div class="pstock ' + lowCls + '">' + (off ? t('Not available') : t('Stock') + ': ' + fmtQty(i.qty, i.unit)) + '</div>' +
    '<div class="qsel"><button onclick="qStep(\'' + i.id + '\',-1)">−</button><input id="q_' + i.id + '" inputmode="decimal" value="' + esc(s.q) + '" onchange="sel[\'' + i.id + '\'].q=this.value">' +
    '<button onclick="qStep(\'' + i.id + '\',1)">+</button></div>' +
    (compat(i.unit).length > 1 ? '<select class="usel" onchange="qUnit(\'' + i.id + '\',this.value)">' + unitOpts(compat(i.unit), s.u) + '</select>' : '<div class="usel one">' + UL[i.unit] + '</div>') +
    '<button class="btn big addbtn" ' + (off ? 'disabled' : '') + ' onclick="addFromCard(\'' + i.id + '\')">🛒 ' + t('Add to Cart') + '</button>' +
    '<button class="btn small alt editbtn" onclick="itemForm(\'' + i.id + '\')">✏️ ' + t('Edit') + '</button></div>';
}
function qStep(id, dir) {
  const i = byId(id), s = selOf(i), step = UNIT_STEP[s.u];
  let v = r3(num($('#q_' + id).value) + dir * step);
  if (v <= 0) v = step;
  s.q = String(v); $('#q_' + id).value = s.q;
}
function qUnit(id, u) {
  const i = byId(id), s = selOf(i), v = num($('#q_' + id).value);
  s.q = String(fromBase(toBase(v > 0 ? v : 1, s.u), u) || 1); s.u = u; $('#q_' + id).value = s.q;
}
function addFromCard(id) {
  const i = byId(id), s = selOf(i);
  const q = num($('#q_' + id).value); s.q = String(q);
  const base = toBase(q, s.u);
  const r = cartAdd(id, base, s.u);
  if (!r.ok) return toast(tr(r));
  badge();
  toast('✔ ' + i.name + ': ' + fmtQty(base, i.unit) + ' ' + t('added to cart'));
}

/* ---------- product form ---------- */
let pf = null;   // photo being chosen (undefined = unchanged, null = removed)
function itemForm(id, draft) {
  const it = id ? byId(id) : null;
  const d = draft || (it ? { name: it.name, unit: it.unit, sell: rs(it.sell), buy: it.buy ? rs(it.buy) : '', low: String(fromBase(it.low || 0, it.unit)), barcode: it.barcode, expiry: it.expiry, available: it.available, opening: '' }
    : { name: '', unit: 'kg', sell: '', buy: '', low: '', barcode: '', expiry: '', available: true, opening: '' });
  if (!draft) pf = undefined;
  const openMore = d.barcode || d.expiry || d.buy;
  modal('<h3>' + (id ? t('Edit Product') : t('Add Product')) + '</h3>' +
    '<div class="photorow"><div id="f_photo">' + photoBox(id, 'big', pf) + '</div><div>' +
    '<button class="btn" onclick="$(\'#f_cam\').click()">📷 ' + t('Take Photo') + '</button>' +
    '<button class="btn alt" onclick="$(\'#f_gal\').click()">🖼️ ' + t('Gallery') + '</button>' +
    '<button class="btn small red" onclick="pf=null;$(\'#f_photo\').innerHTML=photoBox(null,\'big\',null)">✖ ' + t('Remove photo') + '</button></div></div>' +
    '<input type="file" id="f_cam" accept="image/*" capture="environment" class="hidden" onchange="pickPhoto(this)">' +
    '<input type="file" id="f_gal" accept="image/*" class="hidden" onchange="pickPhoto(this)">' +
    '<label>' + t('Product name') + '</label><input id="f_name" value="' + esc(d.name) + '">' +
    '<div class="row"><div><label>' + t('Price (₹)') + '</label><input id="f_sell" inputmode="decimal" value="' + esc(d.sell) + '"></div>' +
    '<div><label>' + t('Sold by') + '</label><select id="f_unit" onchange="itemForm(\'' + (id || '') + '\',readItemForm())">' + unitOpts(UNIT_LIST, d.unit) + '</select></div></div>' +
    '<p class="muted">' + t('Price is per {0}', UL[d.unit]) + '</p>' +
    (it ? '<div class="card muted">' + t('Stock') + ': <b>' + fmtQty(it.qty, it.unit) + '</b> (' + t('change it in Sales & Stock') + ')</div>'
      : '<label>' + t('Opening stock') + ' (' + UL[d.unit] + ')</label><input id="f_open" inputmode="decimal" value="' + esc(d.opening) + '">') +
    '<label>' + t('Warn me when stock is below') + ' (' + UL[d.unit] + ')</label><input id="f_low" inputmode="decimal" placeholder="5" value="' + esc(d.low) + '">' +
    '<div class="row"><button class="btn ' + (d.available ? '' : 'alt') + '" id="f_av" onclick="toggleAvail()">' + (d.available ? '✅ ' + t('Available') : '⛔ ' + t('Not available')) + '</button></div>' +
    '<details' + (openMore ? ' open' : '') + '><summary>' + t('More details (optional)') + '</summary>' +
    '<label>' + t('Buy price (₹) per {0}', UL[d.unit]) + '</label><input id="f_buy" inputmode="decimal" value="' + esc(d.buy) + '">' +
    '<label>' + t('Barcode / code') + '</label><input id="f_barcode" value="' + esc(d.barcode) + '">' +
    '<div class="row"><button class="btn small" onclick="scanForItem(\'' + (id || '') + '\')">📷 ' + t('Scan') + '</button>' +
    '<button class="btn small alt" onclick="document.getElementById(\'f_barcode\').value=randCode()">' + t('Auto') + '</button></div>' +
    '<label>' + t('Expiry date (optional)') + '</label><input id="f_exp" type="date" value="' + esc(d.expiry) + '"></details>' +
    '<button class="btn big" onclick="saveItem(\'' + (id || '') + '\')">' + t('Save') + '</button><button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>' +
    (it ? '<button class="btn small red" onclick="delItem(\'' + id + '\')">🗑 ' + t('Delete') + '</button>' : ''));
  itemForm.avail = d.available;
}
function toggleAvail() { itemForm.avail = !itemForm.avail; const b = $('#f_av'); b.className = 'btn ' + (itemForm.avail ? '' : 'alt'); b.textContent = itemForm.avail ? '✅ ' + t('Available') : '⛔ ' + t('Not available'); }
function pickPhoto(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  readPhoto(f, (data) => { pf = data; $('#f_photo').innerHTML = photoBox(null, 'big', data); });
  inp.value = '';
}
const randCode = () => String(Date.now()).slice(-9) + String(Math.floor(Math.random() * 1000)).padStart(3, '0');
function readItemForm() {
  return { name: val('f_name').trim(), unit: val('f_unit'), sell: val('f_sell'), buy: val('f_buy'), low: val('f_low'), opening: val('f_open'), barcode: val('f_barcode').trim(), expiry: val('f_exp'), available: itemForm.avail };
}
function scanForItem(id) {
  const draft = readItemForm();
  openScan((code) => { draft.barcode = code; itemForm(id, draft); }, () => itemForm(id, draft));
}
function saveItem(id) {
  const f = readItemForm();
  const sell = toPaise(f.sell);
  if (f.sell === '' || !(sell > 0)) return toast(t('Enter a valid price'));
  const low = f.low === '' ? 5 : num(f.low);
  const r = saveProduct({ name: f.name, unit: f.unit, sell, buy: f.buy === '' ? 0 : toPaise(f.buy), low, opening: f.opening === '' ? 0 : num(f.opening), barcode: f.barcode, expiry: f.expiry, available: f.available }, id || undefined);
  if (!r.ok) return toast(tr(r));
  if (pf !== undefined) { if (pf) PH[r.item.id] = pf; else delete PH[r.item.id]; savePhotos(); }
  pf = undefined; closeModal(); refresh(); toast(t('Saved'));
}
function delItem(id) {
  if (!confirm(t('Delete this product? Past bills keep their history.'))) return;
  deleteProduct(id); closeModal(); badge(); refresh();
}

/* ---------- scanner ---------- */
let scanner = null;
function openScan(onCode, onCancel) {
  modal('<h3>' + t('Scan barcode / QR') + '</h3><div id="reader"></div><button class="btn big alt" id="scanCancel">' + t('Cancel') + '</button>');
  $('#scanCancel').onclick = async () => { await stopScan(); closeModal(); if (onCancel) onCancel(); };
  if (typeof Html5Qrcode === 'undefined') return toast(t('Camera problem: {0}', 'scanner missing'));
  scanner = new Html5Qrcode('reader');
  let done = false;
  scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 180 } },
    async (text) => { if (done) return; done = true; await stopScan(); closeModal(); onCode(text); },
    () => {}
  ).catch((e) => toast(t('Camera problem: {0}', e)));
}
async function stopScan() {
  try { if (scanner) { await scanner.stop(); scanner.clear(); } } catch (e) { /* already stopped */ }
  scanner = null;
}
function scanFind() {
  openScan((code) => {
    const it = S.items.find((i) => i.barcode === code);
    if (it) { itemFilter = it.name; go('home'); } else if (confirm(t('No item with code {0}. Add it as a new item?', code))) itemForm(null, { name: '', unit: 'kg', sell: '', buy: '', low: '', barcode: code, expiry: '', available: true, opening: '' });
  });
}

/* ---------- Cart ---------- */
function viewCart() {
  const L = cartLines();
  if (!L.length) return '<div class="card muted center"><div class="bigic">🛒</div>' + t('Your cart is empty.') + '</div><button class="btn big" onclick="go(\'home\')">🏠 ' + t('Choose products') + '</button>';
  const sum = cartSummary({});
  return L.map((l, n) => {
    const u = l.line.unit || l.item.unit, shown = fromBase(l.line.qty, u);
    return '<div class="card cline"><div class="item-top"><div class="row nogrow">' + photoBox(l.item.id, 'thumb') + '<div><b>' + esc(l.item.name) + '</b>' +
      '<div class="muted">' + money(l.price) + ' / ' + UL[l.item.unit] + (l.line.price != null ? ' ✎' : '') + ' <a class="lnk" onclick="priceForm(' + n + ')">' + t('change price') + '</a></div></div></div>' +
      '<button class="btn small red" onclick="cRemove(' + n + ')">✖</button></div>' +
      '<div class="qsel wide"><button onclick="cStep(' + n + ',-1)">−</button><input inputmode="decimal" value="' + shown + '" onchange="cQty(' + n + ',this.value)"><button onclick="cStep(' + n + ',1)">+</button>' +
      (compat(l.item.unit).length > 1 ? '<select class="usel" onchange="cUnit(' + n + ',this.value)">' + unitOpts(compat(l.item.unit), u) + '</select>' : '<span class="usel one">' + UL[u] + '</span>') + '</div>' +
      '<div class="item-top"><span class="muted">' + fmtNum(shown) + ' ' + UL[u] + ' × ' + money(l.price) + '/' + UL[l.item.unit] + '</span><b class="big">= ' + money(l.total) + '</b></div></div>';
  }).join('') +
    '<div class="card total"><div class="item-top"><span>' + L.length + ' ' + t('items') + '</span><span class="muted">' + t('Grand Total') + '</span></div><div class="grand">' + money(sum.total) + '</div></div>' +
    '<button class="btn big" onclick="go(\'billing\')">🧾 ' + t('Create Bill') + '</button>' +
    '<button class="btn big alt" onclick="go(\'home\')">➕ ' + t('Add more products') + '</button>' +
    '<button class="btn small red" onclick="clearCart()">' + t('Clear cart') + '</button>';
}
function cQty(n, v) {
  const q = num(v), ln = S.cart.lines[n], u = ln.unit || byId(ln.itemId).unit;
  const r = cartSetQty(n, toBase(q, u)); if (!r.ok) toast(tr(r));
  refresh();
}
function cStep(n, dir) {
  const ln = S.cart.lines[n], u = ln.unit || byId(ln.itemId).unit;
  let q = r3(fromBase(ln.qty, u) + dir * UNIT_STEP[u]); if (q <= 0) q = UNIT_STEP[u];
  const r = cartSetQty(n, toBase(q, u)); if (!r.ok) toast(tr(r));
  refresh();
}
function cUnit(n, u) { cartSetUnit(n, u); refresh(); }
function cRemove(n) { cartRemove(n); badge(); refresh(); }
function clearCart() { if (!confirm(t('Remove everything from the cart?'))) return; cartClear(); badge(); refresh(); }
function priceForm(n) {
  const l = cartLines()[n];
  modal('<h3>' + esc(l.item.name) + '</h3><p class="muted">' + t('Change the price for this bill only. The product price stays the same.') + '</p>' +
    '<label>' + t('Price (₹)') + ' / ' + UL[l.item.unit] + '</label><input id="cp_price" inputmode="decimal" value="' + rs(l.price) + '">' +
    '<button class="btn big" onclick="savePriceForm(' + n + ')">' + t('Save') + '</button>' +
    '<button class="btn big alt" onclick="cartSetPrice(' + n + ',null);closeModal();refresh()">' + t('Use product price') + '</button><button class="btn big alt" onclick="closeModal()">' + t('Cancel') + '</button>');
}
function savePriceForm(n) {
  const p = toPaise(val('cp_price')), r = cartSetPrice(n, p);
  if (!r.ok) return toast(tr(r));
  closeModal(); refresh();
}

/* ---------- Billing ---------- */
const newBl = () => ({ mode: 'paid', cid: '', name: '', phone: '', received: '', expected: '', given: '', dtype: 'amt', dval: '' });
let bl = newBl();
let busy = false;
function viewBilling() {
  const L = cartLines();
  if (!L.length) return '<div class="card muted center"><div class="bigic">🧾</div>' + t('Nothing to bill. Add products to the cart first.') + '</div><button class="btn big" onclick="go(\'home\')">🏠 ' + t('Choose products') + '</button>';
  const sum = cartSummary({ type: bl.dtype, value: bl.dval });
  const modes = [['paid', '✅', 'Paid', 'green'], ['partial', '🟡', 'Partial Payment', 'amber'], ['later', '📒', 'Pay Later', 'red']];
  return '<div class="card">' + L.map((l) => '<div class="item-top"><span>' + esc(l.item.name) + ' <span class="muted">' + fmtQty(l.line.qty, l.item.unit) + '</span></span><b>' + money(l.total) + '</b></div>').join('') +
    '<details><summary>' + t('Discount (optional)') + (sum.discount ? ': -' + money(sum.discount) : '') + '</summary><div class="row"><input inputmode="decimal" value="' + esc(bl.dval) + '" onchange="bl.dval=this.value;drawBilling()">' +
    '<select onchange="bl.dtype=this.value;drawBilling()"><option value="amt"' + (bl.dtype === 'amt' ? ' selected' : '') + '>₹</option><option value="pct"' + (bl.dtype === 'pct' ? ' selected' : '') + '>%</option></select></div></details>' +
    (sum.discount ? '<div class="item-top muted"><span>' + t('Subtotal') + '</span><span>' + money(sum.subtotal) + '</span></div><div class="item-top muted"><span>' + t('Discount') + '</span><span>-' + money(sum.discount) + '</span></div>' : '') +
    '<div class="item-top"><span class="muted">' + t('Grand Total') + '</span></div><div class="grand">' + money(sum.total) + '</div></div>' +
    '<div class="paybtns">' + modes.map((m) => '<button class="pay ' + m[3] + (bl.mode === m[0] ? ' on' : '') + '" onclick="setMode(\'' + m[0] + '\')"><span>' + m[1] + '</span>' + t(m[2]) + '</button>').join('') + '</div>' +
    '<div class="card" id="bpanel">' + panelHtml(sum.total) + '</div>' +
    '<button class="btn big" id="mk" onclick="doCreateBill()">🧾 ' + t('Create Bill') + '</button>';
}
const drawBilling = () => { $('#main').innerHTML = viewBilling(); };
function setMode(m) { bl.mode = m; drawBilling(); }
function panelHtml(total) {
  let h = '';
  if (bl.mode === 'partial') {
    h += '<label>' + t('Amount received (₹)') + '</label><input id="b_rec" inputmode="decimal" value="' + esc(bl.received) + '" oninput="bl.received=this.value;calcBox()">' +
      '<div class="chips"><button class="chip" onclick="bl.received=rs(Math.floor(' + total + '/2));drawBilling()">' + t('Half') + '</button></div><div id="calcbox">' + calcHtml(total) + '</div>';
  }
  if (bl.mode === 'paid') h += '<label>' + t('Amount given (optional)') + '</label><input id="b_given" inputmode="decimal" value="' + esc(bl.given) + '" oninput="bl.given=this.value;calcBox()"><div id="calcbox">' + calcHtml(total) + '</div>';
  if (bl.mode !== 'paid') {
    h += '<label>' + t('Expected payment date') + '</label><input id="b_exp" type="date" value="' + esc(bl.expected) + '" onchange="bl.expected=this.value">' +
      '<div class="chips">' + [[3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month']].map((c) => '<button class="chip" onclick="bExp(' + c[0] + ')">' + t(c[1]) + '</button>').join('') + '</div>';
  }
  return h + custHtml(bl.mode === 'paid');
}
function calcHtml(total) {
  if (bl.mode === 'partial') {
    const rec = toPaise(bl.received);
    if (bl.received === '' || !isFinite(rec)) return '';
    if (rec >= total) return '<div class="neg">' + t('Amount received must be less than the total. Use Paid instead.') + '</div>';
    return '<h3 class="neg">' + t('Balance to pay later: {0}', money(total - rec)) + '</h3>';
  }
  if (bl.given === '') return '';
  const g = toPaise(bl.given); if (!isFinite(g)) return '';
  return g >= total ? '<h3 class="pos">' + t('Return to customer: {0}', money(g - total)) + '</h3>' : '<h3 class="neg">' + t('Still to receive: {0}', money(total - g)) + '</h3>';
}
function calcBox() { const b = $('#calcbox'); if (b) b.innerHTML = calcHtml(cartSummary({ type: bl.dtype, value: bl.dval }).total); }
function bExp(days) { const d = clock(); d.setDate(d.getDate() + days); bl.expected = ymd(d); const e = $('#b_exp'); if (e) e.value = bl.expected; }
function custHtml(optional) {
  let h;
  if (bl.cid && custById(bl.cid)) {
    const c = custById(bl.cid), st = customerStats(c.id);
    h = '<label>' + t('Customer') + '</label><div class="chosen">✔ <b>' + esc(c.name) + '</b>' + (c.phone ? ' · ☎ ' + esc(c.phone) : '') + (st.outstanding ? ' · <span class="neg">' + t('Due') + ' ' + money(st.outstanding) + '</span>' : '') +
      ' <button class="btn small alt" onclick="bl.cid=\'\';drawBilling()">✖</button></div>';
  } else {
    h = '<label>' + t('Customer name') + (optional ? ' (' + t('optional') + ')' : '') + '</label><input id="b_name" autocomplete="off" value="' + esc(bl.name) + '" oninput="bl.name=this.value;drawSug()">' +
      '<div id="csug">' + sugHtml() + '</div>' +
      '<label>' + t('Phone (optional)') + '</label><input id="b_phone" inputmode="tel" value="' + esc(bl.phone) + '" oninput="bl.phone=this.value;drawSug()">';
  }
  return optional && !bl.cid && !bl.name && !bl.phone ? '<details><summary>👤 ' + t('Add customer (optional)') + '</summary>' + h + '</details>' : h;
}
function custMatches(q) {
  q = (q || '').trim().toLowerCase(); const qd = digits(q);
  let list = S.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || (qd && digits(c.phone).includes(qd)));
  list = list.map((c) => ({ c, o: customerStats(c.id).outstanding })).sort((a, b) => (b.o > 0) - (a.o > 0) || (a.c.updatedAt < b.c.updatedAt ? 1 : -1));
  return list.slice(0, 5);
}
function sugHtml() {
  const q = bl.name || bl.phone;
  if (!q && bl.mode === 'paid') return '';
  const m = custMatches(q);
  if (!m.length) return '';
  return '<div class="sugs">' + m.map((x) => '<button class="sug" onclick="pickCust(\'' + x.c.id + '\')">' + esc(x.c.name) + (x.c.phone ? ' <span class="muted">☎ ' + esc(x.c.phone) + '</span>' : '') + (x.o ? ' <span class="neg">' + money(x.o) + '</span>' : '') + '</button>').join('') + '</div>';
}
function drawSug() { const e = $('#csug'); if (e) e.innerHTML = sugHtml(); }
function pickCust(id) { bl.cid = id; drawBilling(); }
function doCreateBill() {
  if (busy) return;
  const L = cartLines();
  for (const l of L) if (l.item.expiry && daysLeft(l.item.expiry) < 0 && !confirm(t('{0} is expired. Sell anyway?', l.item.name))) return;
  const given = bl.given === '' ? null : toPaise(bl.given);
  if (given !== null && !isFinite(given)) return toast(t('Enter a valid amount'));
  busy = true; const mk = $('#mk'); if (mk) mk.disabled = true;
  try {
    const r = createBill({ mode: bl.mode, customerId: bl.cid, name: bl.name, phone: bl.phone, received: toPaise(bl.received), expected: bl.expected, disc: { type: bl.dtype, value: bl.dval }, given });
    if (!r.ok) { toast(tr(r)); return; }
    bl = newBl(); badge();
    if (r.dup) toast(t('This bill was already created'));
    billDone(r.bill);
  } finally { busy = false; const m2 = $('#mk'); if (m2) m2.disabled = false; }
}
function billDone(b) {
  modal('<div class="center"><div class="bigic">✅</div><h3>' + t('Bill {0} created', b.no) + '</h3><div class="grand">' + money(b.total) + '</div><div>' + statusTag(b) + '</div>' +
    (b.balance > 0 ? '<h3 class="neg">' + t('Balance to pay later: {0}', money(b.balance)) + '</h3>' : '') + (b.change > 0 ? '<h3 class="pos">' + t('Return to customer: {0}', money(b.change)) + '</h3>' : '') + '</div>' +
    '<button class="btn big" onclick="billPdf(\'' + b.id + '\')">📄 ' + t('Share Bill PDF') + '</button>' +
    '<button class="btn big alt" onclick="closeModal();go(\'home\')">🛍️ ' + t('New Bill') + '</button>');
}
