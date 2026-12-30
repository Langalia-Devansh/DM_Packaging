# Verification

Run `npm run build`, `npm run test:model`, then `npm test -- chrome` (or `npm test -- msedge`). PostgreSQL must be running first; `Start-Local.ps1` starts the prepared workspace cluster.

Browser tests use only the separate `dm_packaging_qa` database configured in ignored `.local/qa.env`. They replace QA records and reset its test owner password through the recovery flow. Never use business data for these tests.

The model suite covers employee permissions, protected costs, sale stock validation, invalid data, and legacy credential removal. Browser regression tests cover billing, cancellation, cash/online receipts, stock adjustments, purchases, artisan jobs, accounts, employee access, backup/restore, password recovery, and PDF layouts.

The UI suite then switches between Gujarati, Hindi, and English across all ten screens; checks remaining Gujarati text in English/Hindi screens, language persistence across reload and logout, browser errors, and mobile horizontal overflow. It saves desktop/mobile screenshots under ignored `test-results/`.

After the workflow suite populates QA, run `npm test -- --responsive` to check all ten screens in three themes at six viewport sizes on Chrome, Edge, Firefox and WebKit. Install Firefox and WebKit with `npx playwright install firefox webkit`. The matrix also checks system theme changes, persistence and invoice privacy. These are browser viewport tests.

Print tests verify browser PDF dimensions and content. Physical printer alignment still needs a check on the connected printer. The compatibility adapter remains part of the incremental React migration.
