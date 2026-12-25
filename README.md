# IJAR+ website

The web version of the IJAR+ mobile app: rentals in Wilaya Bechar (08), in Arabic (default), English and French.

- `client/`: Vue 3, Vite, Vue Router, Pinia
- `server/`: Node.js, Express 5, MySQL 8
- `server/db/`: `001` is the original `ijar_plus_mysql.sql`, unchanged. `002` holds the website's additions.

## Run it

Needs Node 22+ and Docker.

```sh
npm install
npm run setup    # creates .env with random secrets (once)
npm run db:up    # starts MySQL on port 3307
npm run dev      # site on http://localhost:5180, API on http://localhost:4080
```

Tables and the 19 listings are created on first start. To use your own MySQL server instead of Docker,
set the `DB_*` values in `.env` and skip `db:up`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@ijarplus.dz | admin123 |
| Owner | owner@ijarplus.dz | owner123 |
| Tenant | tenant@ijarplus.dz | tenant123 |

`npm test` runs the API tests in a temporary database, which it removes afterwards.

## Before going public

1. Change the passwords of the three test accounts (Settings page), or delete them.
2. In `.env`: `DEMO_ACCOUNTS=false`, `COOKIE_SECURE=true` (needs HTTPS), and a MySQL user other than root.
3. `npm run build`, then `NODE_ENV=production npm start`. Express serves the site and the API on `PORT`.
4. Back up the database and `server/uploads/` (listing photos).

## Outside services

- **Rent estimate**: `RENTAL_API_URL`, used by the public `/estimate` page and the listing form. It covers the 14 districts and 4 property types it was trained on.
  Otherwise, or when it is down, the average of similar listings is shown and labelled as a local estimate.
- **Smart description**: written by Qwen when `DASHSCOPE_API_KEY` is set, otherwise from a template.
