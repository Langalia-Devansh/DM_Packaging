# Implementation

- `src/main.tsx`: React authentication and application lifecycle.
- `src/dashboard.ts`: a small React external store for dashboard aggregates, refreshed by the compatibility workflows after data changes.
- `src/i18n.ts` and `src/translations*.ts`: shared Gujarati/Hindi/English translations, persisted selection, dynamic text and attribute updates, and print-preview translation. Original text is retained per node so switching languages is reversible. Form values are not rewritten.
- `src/screens/`: separate TypeScript React screen components preserving the latest HTML's controls and labels.
- `src/workflows.js` still coordinates form inputs, draft previews and older print templates. `src/react-views.tsx` renders the remaining list and editor templates with React events. `src/invoice.tsx` renders the customer invoice separately.
- `server/commands.ts` applies sales, payments, stock, purchases, artisan, staff, account and settings operations on the server. The browser submits the intended change with a revision to `POST /api/v1/commands`. The existing snapshot endpoint supports legacy clients and backup restoration.
- `src/api.ts`: typed, same-origin API client.
- `server/main.ts`: NestJS versioned API, session authentication, owner/employee accounts, password/PIN changes and recovery, transactional saves.
- `server/model.ts`: data validation, visibility rules, and employee change permissions.

## Storage and concurrency

PostgreSQL tables:

| Table | Purpose |
|---|---|
| dm_shop | Versioned JSONB shop document; a single shop row |
| dm_account | Owner and employee accounts, bcrypt password/PIN hashes, session version |
| dm_session | Server-side sessions |

The shop document keeps the source app's backup shape, including inventory, invoices, customers, purchases, artisan work, account heads and entries, and settings. A save locks the shop row and compares its revision before committing the full update. Invoice, stock, customer balance, and receipt changes therefore commit together. Account changes also share this transaction.

The shop uses one JSONB document. Command responses include the updated role-filtered snapshot. Concurrent changes use a single shop revision. Photos are included in the document and requests have a 24 MB limit.

For later expansion, introduce domain-specific API operations and relational tables behind the versioned API, then replace individual compatibility workflows with React state. Preserve the import/export format and regression tests during that work. Native clients can use the same authenticated API after an appropriate mobile authentication flow is implemented.

## Authentication

Login creates an HTTP-only, SameSite session backed by PostgreSQL. Production cookies require HTTPS. Employee costs and owner-only accounting/job/purchase records are removed server-side. The server validates employee changes, preserves private purchase costs, and accepts accounting receipts only when they correspond to recorded invoice payments. Password changes/recovery and employee permission changes invalidate older sessions.

All write requests require a custom same-origin header; no cross-origin API access is enabled. Login and PIN recovery are rate-limited. The limiter is process-local; a multi-instance deployment needs a shared limiter. Owner bootstrap runs only when no owner exists.

## Compatibility changes

Business persistence now goes through the API and waits for commit. Browser-stored owner credentials are not used. The dangerous source startup demo reset is removed. Bill, receipt, and report printing uses an in-page preview with explicit print gestures and document paper settings; the landscape sticker iframe is retained. An existing purchase-photo preview interpolation error is corrected.

Cancellation behavior remains as in the supplied version: it removes the sale, returns stock, and recomputes the customer's balance. Received cash/online entries remain; refunds are handled separately as the original confirmation explains.

