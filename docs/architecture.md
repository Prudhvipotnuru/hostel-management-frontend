# Frontend architecture and first-release decisions

## Application structure

```text
src/
  App.jsx                 Route definitions
  main.jsx                React entry point and browser router
  layouts/                Shared navigation and application shell
  pages/                  Route-level screens
  services/               Shared API client
  context/                Authentication and selected-hostel state
  features/               Feature-specific components and workflows (to grow)
  utils/                  Formatting and shared helpers (to add)
```

The current implementation starts with route-level screens and a small shared shell. Move feature behavior into `features/` as the workflows grow. Avoid adding a state library until the app needs one. Authentication and selected-hostel state live in lightweight React context; server data stays with the screen that loads it.

## First-release navigation

- Overview
- Residents
- Rooms and beds
- Rent and payments
- Security deposits

Expenses and reports are deferred. Every hostel-specific view displays the selected hostel context. Dashboard, residents, rooms/beds, rent/payment, and deposit screens load through the backend API. Loading, empty, and API error states replace sample financial figures.

## Ownership and tenant isolation

An owner account is provisioned by the backend; owner self-registration is out of scope initially. One owner can create and manage multiple hostels. A hostel owns its rooms, beds, residents, rent settings, and financial activity. A resident who moves to another hostel receives a new hostel-specific resident record, preserving the prior hostel history.

The browser sends the selected hostel in an `X-Hostel-Id` header. This selects context only. Every backend request must authenticate the owner and verify that the selected hostel belongs to that owner. Frontend routing and filtering are not security boundaries.

## Rooms, beds, residents, and allocations

Rooms contain individually tracked beds. A check-in can assign an available bed immediately, with support for assigning one later. A bed allocation is a dated history record; checkout closes the active allocation and releases the bed without removing history. The backend must prevent overlapping active allocations for a bed or resident.

Resident phone numbers are normalized and globally unique. Resident IDs remain the stable record identifiers.

## Rent settings and records

The hostel has default monthly rent and daily rate values. At check-in these prefill the resident's rent settings; the owner may change either amount for that resident. Rent terms are versioned by effective date so later changes do not rewrite historical charges. The cycle day is 1 for first-of-month billing, the resident's billing start day for joining-date billing, or the owner's chosen day for custom billing. If a cycle day does not exist in a month, use that month's last day.

Initial rent records are created at check-in. They store the covered period, due date, amount, record type, and calculation basis. The initial prorated period and following full cycle may be stored as separate rent records due at check-in. Future cycle records are created by an idempotent backend process. A daily backend job is the proposed first-release mechanism: it ensures records for cycles coming due exist before the dues page reads them. The dues page is read-only and does not create charges as a side effect.

The resident account balance is the sum of rent records minus the sum of rent payments. A positive balance is due; a negative balance is rent credit that automatically offsets future rent. Payments are recorded without selecting rent records. For the dated dues list, the backend applies the lifetime payment total to the oldest rent records first as a derived display calculation; it does not save payment allocations. Security deposits are tracked separately.

Changing a resident's billing method takes effect at the next cycle boundary. The current rent record remains unchanged; a transition stub period is prorated at the resident's daily rate where needed. Show the owner a preview before confirming the change.

The prorated daily rate is entered by the owner (prefilled from hostel defaults), rather than derived from monthly rent. The backend owns all authoritative calculations and rounding. The frontend displays the returned calculation breakdown.

## Authentication

Use a short-lived JWT access token held in memory and a refresh token in a `Secure`, `HttpOnly`, `SameSite` cookie. The backend provides login, refresh, logout, and current-owner endpoints, and enforces owner-level authorization for every protected endpoint. The frontend must not be treated as an authorization layer.

## API conventions

Base URL comes from `VITE_API_BASE_URL` (example: `http://localhost:8080/api/v1`). Authenticated hostel-specific calls include `X-Hostel-Id`. API errors carry a stable code and message, with field errors for validation. Backend statuses and balances are authoritative.

| Capability | Proposed endpoint | Notes |
|---|---|---|
| Owner provisioning | `POST /admin/owners` | Backend-only operation protected by `X-Provisioning-Key`; password is BCrypt hashed. |
| Login | `POST /auth/login` | Email or phone plus password; backend sets the refresh cookie and returns short-lived access JWT. |
| Refresh / logout / session | `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Rotating refresh cookie; me returns owner summary. |
| Hostels | `GET /hostels`, `POST /hostels` | Lists only the authenticated owner's hostels; create includes default rent settings. |
| Dashboard | `GET /dashboard` | Requires `X-Hostel-Id`; returns current occupancy, month collection, rent due, and rent credit. |
| Rooms and beds | `GET/POST /rooms`, `PATCH /rooms/{roomId}/beds`, `GET /beds` | Creating a room makes its individual bed records. Bed count can be adjusted; occupied or maintenance beds cannot be removed. |
| Residents | `GET/POST /residents` | Check-in is hostel-scoped, resident phone is globally unique, rent defaults prefill terms, bed assignment is optional. |
| Check-in/out | `POST /residents/{residentId}/checkouts`, `POST /residents/{residentId}/bed-allocations` | Checkout releases the bed and preserves rent history even when dues remain. |
| Rent terms | `POST /residents/{residentId}/rent-terms/preview`, `PATCH /residents/{residentId}/rent-terms` | Preview effective date and prorated transition before confirming the next-cycle change. |
| Rent records and balances | `GET /rent-records?outstandingOnly=true`, `GET /rent-balances` | Returns dated outstanding charges and per-resident totals for rent, payments, amount due, and rent credit. Payments are applied oldest rent first only for displaying the dated dues. |
| Rent generation | Backend daily job at the cycle boundary | Creates later cycle records idempotently; check-in creates the initial prorated and full-cycle records. |
| Payments | `GET/POST /payments` | Record payment history. The backend calculates resident dues and credit from total charges minus total payments. |
| Deposit history | `GET/POST /residents/{residentId}/deposit-transactions` | Collections, deductions, and refunds remain separate from rent. |

Money uses PostgreSQL `NUMERIC(12,2)` and is returned as JSON numbers. The backend checks ownership, date ranges, duplicate period generation, occupied-bed conflicts, and positive payment amounts. Conflicts return `409`, validation errors `400`, and unauthenticated requests `401`.

## First release status

Owner authentication, hostel setup, rooms and beds, resident lifecycle, rent records, payment-based balances, security deposits, and dashboard workflows are connected to the backend. Expenses and reports remain deferred. Configure `VITE_API_BASE_URL` to the backend's `/api/v1` base URL before starting Vite.
