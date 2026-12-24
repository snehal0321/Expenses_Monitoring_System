# Expenses Monitoring System

Personal expense tracker: React + Vite (client) and Express + MongoDB (server).

## How money is modelled

* **Cluster** = a pot of money for one month (Bazar, Petrol, EMI saving, Personal…).
* Every movement is a **transaction** inside a cluster:
  * **Expense** – money you spent
  * **Money in** – money added to the cluster (salary, someone gave you money)
  * **Paid for someone** – you paid on someone else's behalf (shows up in *Owed to me*)
  * **Paid back** – that person returned it (credited to a cluster you pick)
* Each transaction is **Cash** or **Account**, so each cluster shows its cash and account balance separately.
* One payment can be **split across clusters** (e.g. ₹441 tap = ₹280 bazar + ₹161 personal).
* **Balances are computed**, never stored, so editing or deleting an entry can't leave a wrong number behind.
* **Carry balance to next month** creates next month's cluster with what is left (cash stays cash).
* **Deleting a cluster** asks whether to move its entries to another cluster or delete them.

## Run locally

```bash
# 1. server
cd server
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:8080

# 2. client (new terminal, project root)
npm install
npm run dev               # http://localhost:5173  (proxies /api to the server)
```

## Upgrading existing data (one time)

Old expenses are linked to clusters by *title*; the new version links them by id.

```bash
cd server
npm run migrate            # dry run: shows what would change
npm run migrate -- --apply # writes the changes
```

Old plain-text passwords keep working: each one is converted to a hash the first time that user logs in.

## Deploying

* Server (Render): needs `MONGO_URI`, `JWT_SECRET` and optionally `CORS_ORIGINS`. Deploy the server **before** the client, then run the migration.
* Client (Netlify): optionally set `VITE_API_URL` (defaults to the Render URL in `client/src/api/client.js`). `public/_redirects` makes refreshing `/login` work.

## API (all routes except login need `Authorization: Bearer <token>`)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | returns `{ token, user }` |
| GET | `/api/clusters?month=YYYY-MM` | clusters of a month with computed summary |
| POST | `/api/clusters` | create cluster |
| GET / PATCH / DELETE | `/api/clusters/:id` | detail + ledger / rename / delete (`?moveTo=` or `?force=1`) |
| POST | `/api/clusters/:id/carry` | create next month's cluster from the balance |
| POST | `/api/transactions` | add (supports `splits`) |
| PATCH / DELETE | `/api/transactions/:id` | edit / delete |
| GET | `/api/transactions/owed` | who owes you how much |
