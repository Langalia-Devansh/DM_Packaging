# DM Packaging

Local migration of **DM_PACKAGING_v1.10_StickerLandscape.zip**, the latest version supplied by the owner. The application uses React + TypeScript + Vite, a NestJS API, and PostgreSQL. The existing Gujarati screens, calculations, cash/online payments, stock, customer ledgers, purchases, artisan jobs, accounts, employee permissions, backup/restore, and printing are retained.

## Open this prepared workspace

The local environment and a separate PostgreSQL cluster have been prepared on this computer. Start the app from PowerShell:

```powershell
.\Start-Local.ps1
```

Open **http://127.0.0.1:3010**. Keep the terminal open while using the application. If an instance is already running, use its page instead of starting a second instance.

Username: **DMPACKAGING**. The password for this prepared installation has been updated as requested; its bootstrap value is in the private, ignored `.env` file. You can change it in Shop Settings and set a six-digit recovery PIN. Changing `OWNER_PASSWORD` alone does not reset an existing account.

Choose Gujarati, Hindi, or English on the sign-in screen or in the application header. The choice persists through reloads and sign-out. The workspace includes a desktop sidebar, mobile tab navigation, and a dashboard with sales, bill count, stock item count, and outstanding balances.

This address is local to this computer. The existing public static site has not been changed. A Node.js host, persistent PostgreSQL database, and HTTPS address are needed before the migrated app can be shared with your father for normal laptop/phone use.

## Bring across existing records

The ZIP contains application code, not records saved in a browser.

1. In the old app on your father's laptop, export its JSON backup from Reports. Keep an untouched copy.
2. Sign in to this app as owner and import that JSON from Reports. Import **replaces** the current shared records.
3. Check stock quantities, recent bills, customers' balances, and accounts before starting new work.

Old owner passwords/PINs are not imported. Use this installation's owner login and set a new recovery PIN. Legacy employee passwords are converted to server-side password hashes. New exports exclude passwords; when restored on a different installation, reset employee passwords in Staff before they can sign in.

The original ZIP had a startup routine that cleared records without a demo-data flag. This migration does not run that deletion: older backups are preserved and missing invoice/stock IDs are filled in.

## Printing

Save a bill, choose Print in the confirmation, or use Reprint in Sales. The in-page preview waits for images/fonts. Click **Print / Save PDF**, then choose the Canon LBP6030 or Save as PDF. Sales invoices use A4 portrait; credit receipts use A5; sales reports and sticker sheets use A4 landscape.

Stickers retain the latest ZIP's inch dimensions, starting cell, quantity, barcode, logo, and sheet-position counter. Use A4 landscape, 100% scale, and disable browser headers/footers. Browser PDF layout and print-button behavior are tested; a physical Canon print and paper alignment still require a check on the connected laptop.

## Fresh installation

Use Node.js 22.12+ and PostgreSQL. This workspace was tested with Node 26 and PostgreSQL 19.

```powershell
npm ci
Copy-Item .env.example .env
# Create an empty PostgreSQL database and edit .env with its private URL.
# Set OWNER_PASSWORD (8+ characters) and a random SESSION_SECRET (32+).
npm run build
npm start
```

The server creates its schema and initial owner account on first start. It serves both the built frontend and API on one origin.

For development, run `npm run api` in one terminal and `npm run dev` in another. Vite proxies API requests to port 3010. Backend changes require restarting `npm run api`.

For deployment, set `NODE_ENV=production`, configure HTTPS, and use `HOST=0.0.0.0` in the hosting environment. Set `TRUST_PROXY=1` only behind one trusted reverse proxy. Secure session cookies require HTTPS in production. Do not put database credentials in frontend/Vite environment variables. Configure database backups at the host.

## Shared data

Business records are stored in PostgreSQL, not browser local storage. The browser only retains the language preference. Separate signed-in browsers read the same database. The app polls for updates; edits from an outdated snapshot are rejected rather than overwriting another device's work. Reload and repeat an edit if that conflict message appears. A connection to the server is required; there is no offline edit queue.

## Repository and tests

```powershell
npm run build
npm run test:model
npm test
# Or select one installed browser:
npm test -- chrome
npm test -- msedge
```

Browser tests require Chrome/Edge and a **separate** database named `dm_packaging_qa`. Put its configuration in ignored `.local/qa.env` using the same keys as `.env`, with port 3011. The test runner starts a QA API if needed. Tests replace all records in that QA database. Never point QA at business data. This workspace already has the isolated QA database configured.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/TESTING.md](docs/TESTING.md) for implementation boundaries and coverage.

Git is local only; no remote is configured. Secrets, local databases, source ZIPs, generated output, and test artifacts are ignored.

