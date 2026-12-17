# Staywise — Hostel Management Frontend

Frontend for an online hostel management system for independently managed hostels and PGs in India. Built with React, Vite, Tailwind CSS, and React Router.

## Getting started

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

On PowerShell, copy `.env.example` to `.env` with `Copy-Item .env.example .env`.

Set `VITE_API_BASE_URL` in `.env` to the Spring Boot API base URL. The app sends refresh requests with cookie credentials and keeps short-lived access JWTs in memory. The backend must allow the frontend origin through CORS.

## First release scope

- Owner sign-in and rotating refresh session (owner accounts are provisioned by the backend)
- Live dashboard and hostel selection/creation
- Rooms with individually tracked beds
- Resident check-in, later bed assignment, checkout, and rent-term changes
- Rent records, payments, net balances and rent credits, and security deposit transactions

Expenses and reports are intentionally deferred.

These workflows call the backend; the interface does not present financial demo values. See the backend repository’s `docs/first-release-schema.md` for provisioning and API setup.

## Architecture and business rules

See [docs/architecture.md](docs/architecture.md) for the frontend structure, tenant boundary, implemented API routes, and rent-record lifecycle.
