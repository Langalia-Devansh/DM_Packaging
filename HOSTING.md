# Hosting DM Packaging

Use the Render blueprint in render.yaml with a private source repository and a managed PostgreSQL database such as Neon. The Node server serves both the built React app and its API.

## Move the existing shop

1. Create an empty destination database. Keep its connection string, including SSL settings, in private environment settings.
2. Schedule a short pause in billing and stock changes. Back up the existing PostgreSQL shop with pg_dump in custom format. Include dm_shop and dm_account with their schemas and data. Exclude dm_session so users sign in again.
3. Restore that backup into the empty destination with pg_restore using --no-owner, --no-acl, and --single-transaction. Check the shop revision, bill count, stock item count, and account count against the source. Keep the original database and backup until the client accepts the switch.
4. Deploy the repository as a Render Blueprint. Supply the destination DATABASE_URL and a private OWNER_PASSWORD when requested. Restored owner records retain their existing password hash. Render generates the session secret. Use a supported Node version (the project has been tested on Node 26).
5. From the hosted URL, sign in on two devices, compare a recent invoice and stock quantity, and preview the current stock report. Switch clients to the hosted URL together before reopening writes. Avoid taking new orders on both databases after cutover.

Free Render services can take about a minute to wake after idle time. A paid always-on app instance avoids that delay. Review database and hosting quotas before choosing a plan.
