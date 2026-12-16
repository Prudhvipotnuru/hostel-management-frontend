# Frontend architecture and first-release decisions

## Application structure

```text
src/
  App.jsx                 Route definitions
  main.jsx                React entry point and browser router
  layouts/                Shared navigation and application shell
  pages/                  Route-level screens
  services/               Shared API client (to add with API integration)
  context/                Authentication and selected-hostel state (to add)
  features/               Feature-specific components and workflows (to grow)
  utils/                  Formatting and shared helpers (to add)
```

Start with route-level screens and a small shared shell. Move feature behavior into `features/` as the workflows are implemented. Avoid adding a state library until the app needs one. Authentication and selected hostel belong in lightweight React context; server data stays with the screen or feature that loads it.

## First-release navigation

- Overview
- Residents
- Rooms and beds
- Rent and payments
- Security deposits

Expenses and reports are deferred. Every hostel-specific view should display the selected hostel context. The current UI is a preview shell: dashboard sample values and names are illustrative, and feature screens contain no live data.

## Ownership and tenant isolation

An owner account is provisioned by the backend; owner self-registration is out of scope initially. One owner can create and manage multiple hostels. A hostel owns its rooms, beds, residents, rent settings, and financial activity. A resident who moves to another hostel receives a new hostel-specific resident record, preserving the prior hostel history.

The browser sends the selected hostel in an `X-Hostel-Id` header. This selects context only. Every backend request must authenticate the owner and verify that the selected hostel belongs to that owner. Frontend routing and filtering are not security boundaries.

## Rooms, beds, residents, and allocations

Rooms contain individually tracked beds. A check-in can assign an available bed immediately, with support for assigning one later. A bed allocation is a dated history record; checkout closes the active allocation and releases the bed without removing history. The backend must prevent overlapping active allocations for a bed or resident.

Resident phone numbers are normalized and unique within a hostel. Resident IDs remain the stable record identifiers.

## Rent settings and records

The hostel has default monthly rent and daily rate values. At check-in these prefill the resident's rent settings; the owner may change either amount for that resident. Rent terms are versioned by effective date so later changes do not rewrite historical charges. The cycle day is 1 for first-of-month billing, the resident's billing start day for joining-date billing, or the owner's chosen day for custom billing. If a cycle day does not exist in a month, use that month's last day.

Initial rent records are created at check-in. They store the covered period, due date, amount, record type, and calculation basis. The initial prorated period and following full cycle may be stored as separate rent records due at check-in. Future cycle records are created by an idempotent backend process. A daily backend job is the proposed first-release mechanism: it ensures records for cycles coming due exist before the dues page reads them. The dues page is read-only and does not create charges as a side effect.

For each rent record, outstanding is the record amount minus payment allocations. A payment is its own immutable record; allocations connect it to one or more rent records. Overpayment remains rent credit and can be allocated as the owner chooses. Security deposit transactions are tracked separately. Corrections to rent records should be auditable adjustments, not silent edits.

Changing a resident's billing method takes effect at the next cycle boundary. The current rent record remains unchanged; a transition stub period is prorated at the resident's daily rate where needed. Show the owner a preview before confirming the change.

The prorated daily rate is entered by the owner (prefilled from hostel defaults), rather than derived from monthly rent. The backend owns all authoritative calculations and rounding. The frontend displays the returned calculation breakdown.

## Authentication

Use a short-lived JWT access token held in memory and a refresh token in a `Secure`, `HttpOnly`, `SameSite` cookie. The backend provides login, refresh, logout, and current-owner endpoints, and enforces owner-level authorization for every protected endpoint. The frontend must not be treated as an authorization layer.

## API conventions (proposed, not yet implemented)

Base URL comes from `VITE_API_BASE_URL` (example: `http://localhost:8080/api/v1`). Authenticated hostel-specific calls include `X-Hostel-Id`. JSON errors should have a stable code, human-readable message, and optional field errors. Backend status and balances are authoritative.

| Capability | Proposed endpoint | Notes |
|---|---|---|
| Login | `POST /auth/login` | Email or phone plus password; refresh cookie set by backend. |
| Refresh / logout / session | `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Refresh cookie; me returns owner summary. |
| Hostels | `GET /hostels`, `POST /hostels`, `GET/PATCH /hostels/{hostelId}` | Only the authenticated owner's hostels. |
| Hostel defaults | `GET/PATCH /hostels/{hostelId}/settings` | Includes default daily and monthly rent. |
| Dashboard | `GET /dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` | Hostel header required; summary and recent activity. |
| Rooms and beds | `GET/POST /rooms`, `GET/PATCH /rooms/{roomId}`, `POST /rooms/{roomId}/beds`, `PATCH /beds/{bedId}` | Individual beds and occupancy. |
| Residents | `GET/POST /residents`, `GET/PATCH /residents/{residentId}` | List search/status/pagination; hostel-scoped phone uniqueness. |
| Check-in/out | `POST /residents/{residentId}/check-ins`, `POST /residents/{residentId}/checkouts` | Check-in terms and optional bed; checkout date and reviewed deposit actions. |
| Allocation history | `GET /residents/{residentId}/bed-allocations` | Current and previous bed assignments. |
| Rent terms | `GET/POST /residents/{residentId}/rent-terms` | Default values may be overridden; changes effective-dated. |
| Rent records | `GET /rent-records?status=&residentId=&from=&to=` | Dues are records with outstanding balance; GET has no write side effects. |
| Rent generation | Backend daily job; optional `POST /rent-records/generation` for an explicit owner action | Idempotent per resident and covered period; no duplicate charges. |
| Payments | `GET/POST /payments`, `GET /residents/{residentId}/payments` | Create a payment and allocation instructions; return applied and unallocated credit amounts. |
| Deposit history | `GET/POST /residents/{residentId}/deposit-transactions` | Collection, deduction, and refund transactions, separate from rent. |

For money, use a consistent decimal representation such as JSON decimal strings backed by PostgreSQL `NUMERIC(12,2)`. Backend validation must cover ownership, date ranges, duplicate period generation, occupied-bed conflicts, nonpositive amounts, and invalid payment allocation. Suggested conflict status is `409`; validation errors `400`; unauthenticated requests `401`.

## Development sequence

1. Establish the app shell, route placeholders, configuration, and documented business rules.
2. Agree and document backend DTOs, then implement the reusable API client and authentication flow.
3. Add hostel setup and selected-hostel context.
4. Build rooms, beds, resident, and allocation workflows.
5. Build rent settings, rent records, payments, and deposits.
6. Connect dashboard data and refine loading, empty, error, and responsive states.

Implement one end-to-end workflow at a time and explain the backend contract before integrating each feature.
