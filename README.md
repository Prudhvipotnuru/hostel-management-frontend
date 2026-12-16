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

Set `VITE_API_BASE_URL` in `.env` to the Spring Boot API base URL. The current interface is a preview: the dashboard values are illustrative, and the feature pages are not connected to a backend yet.

## First release scope

- Owner sign-in (owner accounts are provisioned by the backend)
- Dashboard and hostel selection
- Hostels, rooms, and individual beds
- Residents, check-in, bed assignment, and checkout
- Rent records, payments, and security deposits

Expenses and reports are intentionally deferred.

## Architecture and business rules

See [docs/architecture.md](docs/architecture.md) for the frontend structure, tenant boundary, planned API contracts, and rent-record lifecycle.
