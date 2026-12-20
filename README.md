# My Inventory (offline shop app for Android)
Products, cart, billing, customer dues, stock and history. Data stays on the phone only. No server, no internet use. Amounts are in Indian rupees.

## What is inside (version 2)
- Home: dashboard cards, Add Product (camera or gallery photo), product cards with quantity and Add to Cart.
- Cart, Billing (Paid / Partial Payment / Pay Later), Due Ledger with customer profiles and Collect Payment.
- Sales & Stock: sales analytics (Today, Yesterday, This Week, This Month, Custom) and a Stock Tracker.
- History: bills, customers, products, payments, dues, stock movements. Bill and statement PDFs, sales and due-ledger CSV.
- Settings (gear icon): app name, language, text size, PIN, Excel import/export, backup and restore.

## Upgrading from version 1
Your old items and invoices are converted automatically the first time version 2 opens. An untouched copy of the old data is kept on the phone (key inv_v1_backup_before_v2). Old items become "pieces" with their old stock; old invoices become Paid bills. Make a Backup file from Settings before installing as an extra safeguard.

## Get the APK (no installs on your PC)
1. Create a free account at github.com and a new **private** repository.
2. Upload everything in this inventory_app folder (keep the .github folder).
3. Open the repo, go to **Actions > Build APK > Run workflow**.
4. When it finishes (about 5 minutes), open the run and download the **inventory-apk** artifact. Unzip it to get pp-debug.apk.
5. Copy the APK to your phone and install it (allow "install unknown apps" when asked). Installing over the old app keeps its data.
Works on Android 5.1 and newer.

## Tests
powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1 runs the money, stock, billing and screen tests in headless Chrome.

## Returns and undo
Open a bill (History > Bills) and use **Return items** for a partial return (stock goes back, the bill total drops, money paid above the new total is refunded) or **Undo** next to a payment entered by mistake (the balance goes back up and both records stay in the history).
