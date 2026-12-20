# CampusLink

**Smart QR Link Shortener for College**

CampusLink is a full-stack URL shortener and QR code management platform designed for campus communities. It turns long Google Drive, Google Forms, timetable, placement, and event URLs into short, memorable links with downloadable QR codes, optional expiration dates, and real-time click analytics.

---

## Table of Contents

1. [Overview & Problem Statement](#overview--problem-statement)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Tech Stack](#tech-stack)
5. [Project Directory Structure](#project-directory-structure)
6. [Database Design (Azure Cosmos DB — MongoDB API)](#database-design-azure-cosmos-db--mongodb-api)
7. [REST API Reference](#rest-api-reference)
8. [Frontend Architecture & Components](#frontend-architecture--components)
9. [Environment Variables](#environment-variables)
10. [Local Setup & Running the Project](#local-setup--running-the-project)
11. [Build, Lint & API Verification](#build-lint--api-verification)
12. [Deployment Architecture Notes](#deployment-architecture-notes)
13. [Future Enhancements](#future-enhancements)

---

## Overview & Problem Statement

In college environments, students, faculty, and clubs frequently share long, hard-to-type URLs (course drives, attendance forms, hackathon registrations, placement portals, and PDF timetables) across notice boards, posters, slides, and messaging groups.

**CampusLink** solves this by providing:
- **Short, clean URLs** using either an auto-generated 6-character code or a human-readable custom alias (e.g., `/timetable`, `/notes`, `/fest`).
- **Instant QR codes** generated client-side and exportable as PNG files for printed posters and presentation slides.
- **Link lifecycle control** through optional future expiry timestamps (returning HTTP `410 Gone` once expired).
- **Real-time engagement tracking** via atomic click counters and dashboard statistics.

---

## Key Features

### Link Creation & Validation
- **Automatic Protocol Normalization:** Automatically prepends `https://` in the UI if the user enters a domain/path without `http://` or `https://`.
- **Strict URL Validation:** Validates URLs using the native `URL` constructor and restricts schemes to `http:` and `https:` on both client and server.
- **Custom Aliases:** Optional 3–30 character aliases (`[a-zA-Z0-9_-]`), automatically normalized to lowercase, with quick-fill campus chips (`notes`, `timetable`, `placement`, `fest`, `assignment`).
- **Reserved Route Protection:** Blocks aliases that conflict with system routes (`api`, `health`, `admin`, `login`, `signup`, `dashboard`, `favicon.ico`).
- **Cryptographic Random Short Codes:** Uses Node.js `crypto.randomInt` to generate 6-character lowercase alphanumeric codes (`[a-z0-9]`) with up to 5 collision-retry attempts.
- **Optional Expiry Scheduling:** Supports future `datetime-local` expiry dates; expired links are flagged in the dashboard and blocked from redirecting.

### QR Code Generation & Export
- **Client-Side QR Rendering:** Uses `qrcode.react` (`QRCodeCanvas`) to render QR codes directly from `shortUrl` in both the creation result card and a dedicated modal.
- **One-Click PNG Download:** Exports any link's QR code as `campuslink-<shortCode>.png`.

### Analytics & Link Management Dashboard
- **Summary Metrics:** Live cards for **Total Links**, **Total Clicks**, **Active Links**, and **Expired Links** fetched from `/api/stats`.
- **Search, Filter & Sort:** Instant search by `shortCode` or `originalUrl`, status filtering (`All`, `Active`, `Expired`), and sorting (`Newest first`, `Most clicks`).
- **Safe Deletion:** Custom confirmation modal before permanently deleting a link from the database.
- **Database as Source of Truth:** No `localStorage` caching; all state refreshes directly from the backend and Azure Cosmos DB.

---

## System Architecture

```mermaid
flowchart LR
    User["User / Student Browser"] -->|"SPA UI (React + Vite)"| Frontend["Frontend (localhost:5173)"]
    Frontend -->|"REST JSON (/api/*)"| Backend["Express + TypeScript API (localhost:5000)"]
    User -->|"Scan QR / Open Short URL (/:code)"| RedirectProxy["Optional Vercel Rewrite Proxy (link-redirect/)"]
    RedirectProxy -->|"Rewrite /:path*"| Backend
    Backend -->|"Mongoose ODM"| CosmosDB[("Azure Cosmos DB (MongoDB API)")]
```

### Request Flow
1. **Create Link (`POST /api/shorten`):** The React frontend validates inputs, normalizes `customAlias` to lowercase, and sends JSON to the Express API. The backend validates the URL, checks alias availability/reserved words, generates a 6-character code if needed, persists the document in Azure Cosmos DB, and returns `201 Created` with `shortUrl` built from `PUBLIC_BASE_URL` (when set) or from the incoming request protocol and host (`trust proxy` enabled for Azure App Service).
2. **QR Generation:** The frontend renders a `<canvas>` QR code from `shortUrl` using `qrcode.react` and allows downloading it as PNG.
3. **Short Link Redirect (`GET /:code`):** When a user opens or scans a short link, Express looks up `shortCode`, verifies it is active and not expired (`404` if missing, `410` if expired), atomically increments `clicks` using `$inc`, and responds with HTTP `302 Found` redirecting to `longUrl`.
4. **Dashboard & Stats (`GET /api/links`, `GET /api/stats`):** The frontend fetches links and aggregated counts from the backend on load and after create/delete/refresh actions.

---

## Tech Stack

### Frontend (`/frontend`)
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| React | `^19.3.1` | Component-based UI and state (`useState`, `useEffect`) |
| TypeScript | `~7.0.2` | Static type safety (`strict` / `verbatimModuleSyntax`) |
| Vite | `^8.4.3` | Fast dev server and production bundler |
| Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` | Utility-first responsive styling (Tailwind v4) |
| `qrcode.react` | `^4.2.0` | Client-side QR code `<canvas>` rendering |
| `lucide-react` | `^1.94.0` | Consistent UI icons |
| `oxlint` | `^1.97.0` | Fast JavaScript/TypeScript/React linter |

### Backend (`/backend`)
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Node.js | v24.x (runtime) | JavaScript server runtime & `crypto.randomInt` |
| Express | `^5.3.0` | HTTP server, REST API routing, and `302` redirects |
| TypeScript | `^5.9.3` | Typed controllers, models, and utilities |
| Mongoose | `^9.13.6` | ODM schema definition and Azure Cosmos DB queries |
| `cors` | `^2.8.6` | Cross-origin resource sharing (`FRONTEND_URL`) |
| `dotenv` | `^18.0.10` | Environment variable loading |
| `nodemon` & `ts-node` | `^3.1.14` / `^10.9.2` | Local development auto-restart |

### Database & Hosting
- **Database:** Azure Cosmos DB for MongoDB
- **Backend Hosting Target:** Azure App Service (via `trust proxy`)
- **Redirect Proxy:** Vercel URL rewrite configuration in [`link-redirect/vercel.json`](link-redirect/vercel.json)

---

## Project Directory Structure

```text
campus-link/
├── .github/
│   └── workflows/
│       └── main_nakul-urlshortener-api.yml  # GitHub Actions CI/CD to Azure App Service
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                      # Express entry point, CORS, trust proxy, route mounting
│       ├── config/
│       │   └── db.ts                     # Mongoose connection to Azure Cosmos DB (graceful skip if URI missing)
│       ├── models/
│       │   └── Link.ts                   # Mongoose Link schema, ILink interface, and indexes
│       ├── routes/
│       │   └── linkRoutes.ts             # /api/shorten, /api/links, /api/stats, /api/links/:id
│       ├── controllers/
│       │   └── linkController.ts         # Validation, code retry, stats calculation, redirect & CRUD logic
│       └── utils/
│           └── generateCode.ts           # Cryptographic 6-character alphanumeric short code generator
├── frontend/
│   ├── .env.example
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts                    # Vite + React + Tailwind CSS v4 plugin config
│   └── src/
│       ├── main.tsx                      # React root mount
│       ├── index.css                     # Tailwind CSS v4 entry (@import "tailwindcss";)
│       ├── App.tsx                       # Main single-page dashboard, header, hero, filters, modals
│       ├── services/
│       │   └── api.ts                    # Typed fetch client, _id -> id normalization, error handling
│       ├── utils/
│       │   └── linkHelpers.ts            # Expiry checks, date formatting, clipboard, PNG download
│       └── components/
│           ├── LinkForm.tsx              # URL/alias/expiry form with quick chips & inline validation
│           ├── LinkCard.tsx              # Individual link card with status badge and actions
│           ├── StatsCards.tsx            # 4-card metrics summary grid
│           └── QrModal.tsx               # Accessible QR modal with Copy Link and PNG download
└── link-redirect/
    └── vercel.json                       # Vercel edge rewrite forwarding /:path* to Azure App Service backend
```

---

## Database Design (Azure Cosmos DB — MongoDB API)

The `Link` collection is modeled in [`backend/src/models/Link.ts`](backend/src/models/Link.ts) using Mongoose with automatic `timestamps: true`.

### Schema Definition (`Link` / `ILink`)

| Field | Type | Constraints / Options | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `shortCode` | `String` | `required`, `unique`, `trim`, `lowercase`, `index: true` | — | Normalized short code or custom alias |
| `longUrl` | `String` | `required`, `trim` | — | Destination `http://` or `https://` URL |
| `clicks` | `Number` | — | `0` | Total redirect count (incremented via `$inc`) |
| `expiryDate` | `Date \| null` | Optional | `null` | Expiration timestamp (`null` = never expires) |
| `qrCodeUrl` | `String` | — | `""` | Reserved field (QR codes are generated client-side) |
| `isActive` | `Boolean` | — | `true` | Soft active flag checked during redirect |
| `createdAt` | `Date` | Auto-managed (`timestamps: true`), indexed `{ createdAt: -1 }` | Auto | Document creation timestamp |
| `updatedAt` | `Date` | Auto-managed (`timestamps: true`) | Auto | Document last-updated timestamp |

### API Contract vs. Internal Schema Mapping
To keep a clean public API contract while preserving internal database fields:
- `longUrl` (DB) ↔ `originalUrl` (API request & response)
- `expiryDate` (DB) ↔ `expiresAt` (API request & response)
- `_id` (DB) → `id` (API response, with defensive `_id` fallback normalization in `frontend/src/services/api.ts`)

### Azure Cosmos DB Compatibility Decisions
1. **In-Memory Sorting (`GET /api/links`):** Azure Cosmos DB (MongoDB API) rejects `.sort({ createdAt: -1 })` with `BadRequest (400): The index path corresponding to the specified order-by item is excluded` if the path is not indexed. CampusLink both declares `linkSchema.index({ createdAt: -1 })` and sorts fetched documents newest-first in JavaScript inside `getAllLinks`.
2. **JavaScript Stats Aggregation (`GET /api/stats`):** Instead of relying on MongoDB aggregation pipelines that may behave inconsistently across Cosmos DB tiers, `getStats` computes `totalLinks`, `totalClicks`, `activeLinks`, and `expiredLinks` directly in JavaScript.

---

## REST API Reference

Base URL (local): `http://localhost:5000`

All error responses follow a uniform JSON structure:
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

### 1. Health Checks

#### `GET /`
Returns basic server status.
```json
{
  "status": "ok",
  "message": "CampusLink Backend Running"
}
```

#### `GET /api/health`
Returns server status and live Mongoose connection state (`disconnected`, `connected`, `connecting`, `disconnecting`, or `unknown`).
```json
{
  "status": "ok",
  "message": "CampusLink Backend Running",
  "dbStatus": "connected"
}
```

---

### 2. Create Short Link — `POST /api/shorten`

**Request Body:**
```json
{
  "originalUrl": "https://example.com/campus-notes",
  "customAlias": "notes-sem4",
  "expiresAt": "2026-12-31T18:00:00.000Z"
}
```
- `originalUrl` *(required)*: Must parse via `new URL(...)` with `http:` or `https:` protocol.
- `customAlias` *(optional)*: Trimmed, 3–30 characters matching `^[a-zA-Z0-9_-]{3,30}$`, stored in lowercase. Reserved aliases (`api`, `health`, `admin`, `login`, `signup`, `dashboard`, `favicon.ico`) are rejected.
- `expiresAt` *(optional)*: Valid date string/timestamp strictly in the future.

**Responses:**
- `201 Created`:
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2520e8838a795bb8afd943",
      "originalUrl": "https://example.com/campus-notes",
      "shortCode": "notes-sem4",
      "shortUrl": "http://localhost:5000/notes-sem4",
      "clicks": 0,
      "expiresAt": "2026-12-31T18:00:00.000Z",
      "createdAt": "2026-12-18T12:02:48.537Z"
    }
  }
  ```
- `400 Bad Request`: Missing/invalid `originalUrl`, disallowed protocol, invalid/reserved `customAlias`, or non-future `expiresAt`.
- `409 Conflict`: `customAlias` is already in use (also handles MongoDB duplicate key error `11000`).
- `500 Internal Server Error`: Failed after 5 random code collision retries or unexpected DB error.

---

### 3. List All Links — `GET /api/links`

Returns all links sorted newest-first, each formatted with `shortUrl`.

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2520e8838a795bb8afd943",
      "originalUrl": "https://example.com/campus-notes",
      "shortCode": "notes-sem4",
      "shortUrl": "http://localhost:5000/notes-sem4",
      "clicks": 4,
      "expiresAt": null,
      "createdAt": "2026-12-18T12:02:48.537Z"
    }
  ]
}
```

---

### 4. Dashboard Statistics — `GET /api/stats`

Returns summary counts calculated from stored links. A link is counted as expired only when `expiresAt` exists and is `<= Date.now()`.

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "totalLinks": 12,
    "totalClicks": 87,
    "activeLinks": 10,
    "expiredLinks": 2
  }
}
```

---

### 5. Delete Link — `DELETE /api/links/:id`

Validates `:id` as a MongoDB `ObjectId` and deletes the document.

**Responses:**
- `200 OK`: `{ "success": true, "message": "Link deleted successfully" }`
- `400 Bad Request`: `{ "success": false, "message": "Invalid link ID" }`
- `404 Not Found`: `{ "success": false, "message": "Link not found" }`

---

### 6. Redirect Short Code — `GET /:code`

Mounted **after** `/api` routes in `backend/src/index.ts` so API endpoints are never shadowed.

**Behavior & Responses:**
- `302 Found`: Atomically increments `clicks` by `1` (`$inc: { clicks: 1 }`) and redirects to `longUrl`.
- `404 Not Found`: `{ "success": false, "message": "Link not found" }` if `shortCode` does not exist or `isActive` is `false`.
- `410 Gone`: `{ "success": false, "message": "This link has expired" }` if `expiryDate` is in the past.

---

## Frontend Architecture & Components

- **`src/services/api.ts`:** Centralized `fetch` wrapper reading `VITE_API_BASE_URL` (trailing slashes stripped, defaults to `http://localhost:5000`). Normalizes `_id` to `id`, parses backend error messages, and converts network failures into a user-friendly `"Backend is not reachable. Start the backend server and try again."` error.
- **`src/components/LinkForm.tsx`:** Handles URL auto-prefixing (`https://`), lowercase alias normalization, regex validation, quick suggestion chips, future-date validation, loading state (`Creating...`), and inline error alerts.
- **`src/components/StatsCards.tsx`:** Displays 4 responsive metric cards (`Total Links`, `Total Clicks`, `Active Links`, `Expired Links`).
- **`src/components/LinkCard.tsx`:** Displays link metadata, `Active`/`Expired` badge, truncated `originalUrl` with full URL tooltip, click count, formatted timestamps, and `Copy` / `Open` / `QR` / `Delete` actions.
- **`src/components/QrModal.tsx`:** Accessible dialog (`role="dialog"`, `aria-modal="true"`, Escape key & backdrop dismiss) displaying `QRCodeCanvas`, copy button, and PNG download.
- **`src/App.tsx`:** Coordinates initial parallel fetch (`Promise.all([getLinks(), getStats()])`), created link highlight card, search/filter/sort controls, loading/error/empty states, and custom delete confirmation modal.

---

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Port the Express server listens on |
| `MONGODB_URI` | *(empty)* | Azure Cosmos DB (MongoDB API) connection string. If omitted, the server logs a warning and starts without crashing (`dbStatus: "disconnected"`). |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin for the frontend app |
| `PUBLIC_BASE_URL` | *(empty)* | Optional public base URL (e.g., short redirect domain) used by `buildShortUrl`; falls back to `${req.protocol}://${req.get('host')}` when unset |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Base URL of the CampusLink backend API |

---

## Local Setup & Running the Project

### Prerequisites
- **Node.js** (v18+ recommended; tested on Node.js `v24.20.0` / npm `11.19.0`)
- **Azure Cosmos DB for MongoDB** connection string (optional for health-check startup, required for link CRUD & stats)

### 1. Start the Backend
```bash
cd backend
npm install
cp .env.example .env
# Add your MONGODB_URI inside backend/.env
npm run dev
```
The backend will start on `http://localhost:5000` using `nodemon`.

To compile and run the production build locally:
```bash
cd backend
npm run build
npm start
```

### 2. Start the Frontend
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The Vite dev server will start at `http://localhost:5173`.

---

## Build, Lint & API Verification

### Compile & Lint Commands
```bash
# Backend TypeScript compilation check
cd backend && npm run build

# Frontend TypeScript check + Vite production bundle
cd frontend && npm run build

# Frontend linting (oxlint)
cd frontend && npm run lint
```

### Quick API Test Workflow (`curl`)
With the backend running on `http://localhost:5000` and connected to the database:

```bash
# 1. Check API & database health
curl http://localhost:5000/api/health

# 2. Create a short link with a custom alias
curl -X POST http://localhost:5000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl":"https://example.com/campus-event","customAlias":"campus-event"}'

# 3. Verify duplicate alias returns 409 Conflict
curl -i -X POST http://localhost:5000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl":"https://example.com/other","customAlias":"campus-event"}'

# 4. List links and stats
curl http://localhost:5000/api/links
curl http://localhost:5000/api/stats

# 5. Test 302 redirect (and increment click count)
curl -i http://localhost:5000/campus-event

# 6. Delete a link by ID (replace <id> with the returned id)
curl -X DELETE http://localhost:5000/api/links/<id>
```

---

## Deployment Architecture Notes

- **CI/CD Pipeline (`.github/workflows/main_nakul-urlshortener-api.yml`):** Automatically builds (`npm install`, `npm run build`, `npm prune --omit=dev`) and deploys `backend/` to Azure Web App (`nakul-urlshortener-api`, Node `22.x`) on pushes to `main` affecting `backend/**` or the workflow file.
- **Reverse Proxy Support (`trust proxy`) & `PUBLIC_BASE_URL`:** `backend/src/index.ts` sets `app.set('trust proxy', true)` so `req.protocol` and `req.get('host')` accurately reflect `https://` and the public host when running behind Azure App Service or a reverse proxy. When `PUBLIC_BASE_URL` is configured, `buildShortUrl` uses it as the base for generated `shortUrl` links.
- **Short-Domain Redirect Proxy (`link-redirect/vercel.json`):** Contains a Vercel rewrite rule forwarding `/:path*` to the Azure App Service backend (`https://nakul-urlshortener-api-gbb0fzfqazf7gsas.centralindia-01.azurewebsites.net/:path*`), enabling a short branded domain in front of the Azure API.
- **CORS Configuration:** Update `FRONTEND_URL` in the backend environment to match your deployed frontend origin.

---

## Future Enhancements

- **Campus Authentication & Ownership:** Restrict link creation/deletion to verified college email accounts (`@college.edu`) and show per-user dashboards.
- **Link Editing & Deactivation:** Toggle `isActive` or update destination URLs and expiry dates without changing printed QR codes.
- **Detailed Click Analytics:** Track time-series clicks, referrer headers, and device types (mobile vs. desktop QR scans).
- **Rate Limiting & Malware URL Checks:** Protect public shortening endpoints against abuse.
