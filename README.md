# StockPilot — Inventory Management System

StockPilot is a full-stack inventory management application for maintaining a
product catalog, recording stock movements, and reviewing inventory levels.
It consists of an Express/Mongoose REST API and a responsive React interface
built with Vite and Tailwind CSS.

## Table of Contents

1. [Project Title and Introduction](#1-project-title-and-introduction)
2. [Project Overview](#2-project-overview)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Project Directory Structure](#6-project-directory-structure)
7. [Database Design and Collections](#7-database-design-and-collections)
8. [Authentication and Authorization](#8-authentication-and-authorization)
9. [Installation and Setup](#9-installation-and-setup)
10. [Environment Variables](#10-environment-variables)
11. [Running the Backend](#11-running-the-backend)
12. [Running the Frontend](#12-running-the-frontend)
13. [API Documentation](#13-api-documentation)
14. [Database Initialization](#14-database-initialization)
15. [Running Tests](#15-running-tests)
16. [Transaction Integration Testing](#16-transaction-integration-testing)
17. [Code0 Development Workflow](#17-code0-development-workflow)
18. [Future Improvements](#18-future-improvements)
19. [Author Information](#19-author-information)

## 1. Project Title and Introduction

**StockPilot – Inventory Management System** provides a single workspace for
catalog administration, stock-in and stock-out operations, transaction
history, low-stock monitoring, and inventory summaries.

## 2. Project Overview

The backend exposes authenticated REST endpoints backed by MongoDB. Product
quantities are changed through the inventory service, which commits the
quantity update and transaction-history record in one MongoDB transaction.
The frontend consumes those endpoints through a centralized API client.

The repository has separate root/backend and frontend npm projects. A Vercel
deployment configuration serves the frontend and exposes the API through a
serverless function. There is no seeded administrator account in the current
implementation.

### Live Deployment

- **Frontend (Production):** https://stockpilot-frontend-ten.vercel.app
- **Frontend (Deployment Link):** https://stockpilot-frontend-6ilfqebkt-charan57290s-projects.vercel.app/
- **Backend API:** https://stockpilot-backend-umber.vercel.app

## 3. Key Features

- **Authentication and roles:** JWT login with `admin` and `staff` roles.
- **Product management:** searchable, paginated catalog with category,
  supplier, price, SKU, quantity, and per-product low-stock threshold.
- **Category management:** searchable category records with case-insensitive
  name uniqueness.
- **Supplier management:** searchable supplier contact records.
- **Stock-in and stock-out:** validated, atomic quantity changes with a
  transaction-history entry for each successful movement.
- **Transaction history:** filter by product, movement type, and date range.
- **Low-stock alerts:** products are considered low-stock when quantity is
  less than or equal to their individual threshold.
- **Dashboard and analytics:** product count, total units, inventory value,
  low-stock count, recent activity, and products needing attention.
- **Inventory reports:** paginated inventory with category, supplier, and
  stock-level filters and summary totals.
- **Responsive interface:** reusable tables, forms, dialogs, loading,
  error, and empty states.

Stock quantities cannot be directly edited through the product API. A stock
movement is limited to 1,000,000 units, and a product quantity is capped at
1,000,000,000 units.

## 4. Technology Stack

| Area | Technologies |
| --- | --- |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB |
| Authentication | JSON Web Tokens (`jsonwebtoken`), bcrypt |
| Frontend | React, React Router, Vite |
| Styling | Tailwind CSS |
| Testing | Node.js test runner, Vitest, Testing Library, jsdom |

## 5. System Architecture

```text
Browser
  └── React application (Vite)
      └── Centralized fetch API client
          └── Express REST API
              ├── Authentication and role middleware
              ├── Request validation and controllers
              ├── Inventory service and Mongoose models
              └── MongoDB (catalog and transaction history)
```

The inventory service owns stock movement logic. The UI's role gates control
which management actions are shown, while the backend middleware enforces
authorization on protected routes.

## 6. Project Directory Structure

```text
.
├── api/
│   └── [...path].js    # Vercel API function and MongoDB connection reuse
├── backend/
│   ├── config/          # Environment loading and MongoDB connection
│   ├── constants/       # Inventory quantity limits
│   ├── controllers/     # HTTP handlers
│   ├── middleware/      # Authentication, validation, and errors
│   ├── models/          # Mongoose schemas and model tests
│   ├── routes/          # REST route definitions and route tests
│   ├── scripts/         # Database check and transaction integration runner
│   ├── services/        # Atomic inventory movement logic and tests
│   ├── utils/           # Query parsing, password, and HTTP helpers
│   ├── validations/     # Request-body validation and tests
│   └── server.js        # Express application and startup
├── frontend/
│   ├── src/
│   │   ├── api/         # API client and endpoint functions
│   │   ├── auth/        # Session provider, protected routes, and role gates
│   │   ├── components/  # Shared UI components
│   │   ├── layouts/     # Authenticated and login layouts
│   │   ├── pages/       # Login and inventory pages
│   │   └── test/        # Vitest setup
│   ├── .env.example
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── .code0/
│   └── tasks/           # Code0 plan/task evidence
├── .env.example
├── package.json         # Backend and database scripts
├── vercel.json          # Vercel build, output, install, and SPA routing
└── README.md
```

## 7. Database Design and Collections

Mongoose registers the following models and default collection names:

| Collection | Main fields and relationships |
| --- | --- |
| `users` | Name, unique email, bcrypt-hashed password, and `admin`/`staff` role |
| `categories` | Name, normalized name, and description |
| `suppliers` | Name, contact person, optional email, phone, and address |
| `products` | Unique SKU, name, description, category reference, optional supplier reference, price, quantity, and low-stock threshold |
| `stocktransactions` | Product and user references, `in`/`out` type, quantity, notes, and transaction date |

All models use timestamps. Indexes support unique email, SKU, and normalized
category names, plus common product, supplier, and transaction lookups.
Category, supplier, and product deletions are constrained when they would
orphan related inventory records.

## 8. Authentication and Authorization

- `POST /api/auth/login` validates credentials and returns a one-hour HS256
  JWT and public user details.
- `POST /api/auth/register` is restricted to an authenticated admin.
- Protected API requests use `Authorization: Bearer <token>`.
- Admins can create, update, and delete products, categories, and suppliers.
- Admins and staff can read inventory, use dashboard/report endpoints, and
  record stock movements.
- The frontend keeps the JWT in `sessionStorage`, attaches it through the
  API client, and clears the session after an unauthorized response.

The frontend role gates are for presentation only; backend authorization is
the security boundary. Registration requires an existing admin, and this
repository does not currently provide a first-admin seed/bootstrap command.

## 9. Installation and Setup

Requirements: Node.js/npm and a MongoDB deployment configured for transactions.
MongoDB Atlas is supported. A local MongoDB server must run as a replica set;
a standalone server does not provide the topology required by stock movements.

From the repository root, install backend dependencies and create the root
environment file from the template:

```sh
npm install
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```sh
cp .env.example .env
```

Edit `.env` locally with the required settings in the next section. Do not
commit `.env` or paste credentials into source control. An initial admin must
be provisioned before the protected registration endpoint can be used.

## 10. Environment Variables

The backend loads the repository-root `.env` file. The root `.env.example` is
the reference for backend settings; `frontend/.env.example` documents the
optional frontend API base URL.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Atlas connection string or local replica-set URI |
| `JWT_SECRET` | Yes | Signing secret; must contain at least 32 characters |
| `PORT` | No | Backend port; defaults to `5000` |
| `LOW_STOCK_THRESHOLD` | No | Default threshold for new products; defaults to `10` |
| `NODE_ENV` | No | Set to `production` to hide internal 5xx error details |
| `JWT_EXPIRES_IN` | No | Present in the example file, but not currently consumed; token expiry is fixed at one hour |
| `CORS_ORIGIN` | No | Comma-separated allowlist of frontend origins; omit for same-origin use only |
| `VITE_API_BASE_URL` | No | Frontend API base URL; defaults to `/api` |

The `VITE_API_BASE_URL` setting belongs in `frontend/.env` when overriding the
default. Never expose backend secrets through `VITE_*` variables; frontend
environment variables are included in browser assets.

For MongoDB Atlas, copy the connection string from the Atlas database
connection dialog and replace its placeholders locally:

```text
mongodb+srv://<database-user>:<database-password>@<cluster-host>/<database>?retryWrites=true&w=majority
```

A local MongoDB URI can be used when the local server has been initialized as
a replica set named `rs0`:

```text
mongodb://127.0.0.1:27017/stockpilot?replicaSet=rs0
```

The local URI is an example, not a replica-set setup command. A standalone
MongoDB instance does not support the transactions required by stock movements.

## 11. Running the Backend

From the repository root, with `.env` configured:

```sh
npm start
```

The API listens on `PORT` (default `5000`). A basic liveness endpoint is
available at `GET /api/health`.

## 12. Running the Frontend

Install and start the Vite application in a separate terminal:

```sh
cd frontend
npm install
npm run dev
```

During development, Vite proxies `/api` requests to `http://localhost:5000`.
Set `VITE_API_BASE_URL` in `frontend/.env` only when using a different API
base URL.

## Deploying to Vercel

The repository is configured for a single Vercel project: the Vite build is
published from `frontend/dist`, and requests under `/api/*` are handled by
the Express app through a Vercel Node.js Function. The remaining paths rewrite
to the SPA entry point so React Router pages can load directly. The frontend
uses the same-origin `/api` path by default.

To deploy:

1. Import the GitHub repository into Vercel and keep the project root
   directory set to the repository root.
2. Use the checked-in install, build, output-directory, and rewrite settings
   from `vercel.json`; do not set the project root to `frontend/`.
3. Add `MONGODB_URI` and `JWT_SECRET` as server-side Vercel environment
   variables for the environments you intend to deploy. Add
   `LOW_STOCK_THRESHOLD` only if you want a non-default threshold. If serving
   the frontend from a separate origin, set `CORS_ORIGIN` to its exact origin
   (scheme and host, no path). Never set backend secrets as `VITE_*` variables.
4. Ensure the configured MongoDB deployment supports transactions and permits
   network access from the Vercel deployment.
5. Deploy and verify `GET /api/health`, login, and authenticated inventory
   requests on the Vercel deployment URL.

The API function connects to MongoDB on demand and reuses an established
connection while the function instance remains warm. Database connection
failures return a generic `503` response; connection details are not written
to logs. Actual deployment and production behavior must be verified in the
Vercel project after its environment variables are configured.

## 13. API Documentation

All routes except the health check and login require a bearer token. Admin-only
operations are identified below.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Liveness check |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `POST` | `/api/auth/register` | Admin | Register an admin/staff account |
| `GET` | `/api/products` | Admin, staff | List products |
| `POST` | `/api/products` | Admin | Create product |
| `GET` | `/api/products/:id` | Admin, staff | Get product |
| `PUT` | `/api/products/:id` | Admin | Update product fields |
| `DELETE` | `/api/products/:id` | Admin | Delete an empty product without history |
| `GET` | `/api/categories` | Admin, staff | List categories |
| `POST` | `/api/categories` | Admin | Create category |
| `GET` | `/api/categories/:id` | Admin, staff | Get category |
| `PUT` | `/api/categories/:id` | Admin | Update category |
| `DELETE` | `/api/categories/:id` | Admin | Delete an unreferenced category |
| `GET` | `/api/suppliers` | Admin, staff | List suppliers |
| `POST` | `/api/suppliers` | Admin | Create supplier |
| `GET` | `/api/suppliers/:id` | Admin, staff | Get supplier |
| `PUT` | `/api/suppliers/:id` | Admin | Update supplier |
| `DELETE` | `/api/suppliers/:id` | Admin | Delete an unreferenced supplier |
| `GET` | `/api/transactions` | Admin, staff | List/filter stock transaction history |
| `POST` | `/api/transactions/stock-in` | Admin, staff | Add stock and write history atomically |
| `POST` | `/api/transactions/stock-out` | Admin, staff | Remove stock and write history atomically |
| `GET` | `/api/dashboard/stats` | Admin, staff | Dashboard summary and recent activity |
| `GET` | `/api/reports/inventory` | Admin, staff | Paginated inventory report and totals |

List endpoints return `{ data, pagination }`; individual resource and dashboard
responses are wrapped in `data`. Stock movement responses include the
transaction, updated product, and low-stock alert state. Errors use an
`{ error: { message } }` response.

Common list query parameters are `page`, `limit`, `search`, `sortBy`, and
`sortOrder`. Pagination defaults to page `1` and limit `20`; the maximum limit
is `100`. Additional filters are:

| Endpoint | Additional query parameters |
| --- | --- |
| `/api/products` | `category`, `supplier`, `lowStock` |
| `/api/transactions` | `productId`, `type` (`in` or `out`), `startDate`, `endDate` |
| `/api/reports/inventory` | `category`, `supplier`, `lowStock` |

Search fields and sortable fields are validated per resource. Transaction
date filters use ISO-8601 dates. There is no separate alerts endpoint; the
alerts page uses the product list's `lowStock=true` filter.

## 14. Database Initialization

The backend connects to the configured MongoDB database when it starts. To
verify collections and initialize schema-declared indexes explicitly, run
from the repository root:

```sh
npm run db:check
```

The check uses the existing models, creates only missing model collections,
calls `createIndexes()` without syncing or deleting indexes, verifies the
collection list, and checks replica-set/sharded topology with MongoDB's
`hello` command. It does not seed application users or business records.

## 15. Running Tests

Backend tests use Node's built-in test runner:

```sh
npm test
npm run build
```

The root build script performs a backend server syntax check; it is not a
bundled backend build. Frontend tests and the Vite production build run from
`frontend/`:

```sh
cd frontend
npm test
npm run build
```

At the time this README was updated, the backend suite reported 31 passing
tests and the frontend suite reported 10 passing tests. Coverage includes
configuration, models, validations, authorization, routes, inventory
transactions (mocked sessions), API client behavior, and React pages.

## 16. Transaction Integration Testing

The live transaction integration runner is invoked from the repository root:

```sh
npm run db:test:transactions
```

It calls the existing inventory service, creates random temporary category,
user, and product records, verifies stock-in/out and insufficient-stock
rejection, injects a transaction-history write failure to check rollback, and
removes the temporary records it created. It refuses to proceed unless the
connected database is named `stockpilot`.

This is a live database write test, not part of `npm test`. Run it only when
temporary writes to the configured `stockpilot` database are authorized and
the database supports transactions. The runner reports each result and
sanitizes errors; it must not be treated as successful until it has actually
completed against MongoDB.

## 17. Code0 Development Workflow

The repository includes `.code0/tasks/6b33b5af1e966c2ba1d8b475.md`, the
Code0-approved plan record for the backend foundation. It records six
completed tasks covering backend setup, environment/database connection,
password hashing, JWT middleware, centralized error handling, and auth
routes. Git history separately records the inventory, dashboard/reporting,
frontend, and test work.

Code0-assisted changes were checked with the repository's backend and
frontend test commands and build commands. The database initialization and
live transaction scripts are separate checks and their results should only
be reported after running them.

### Code0 Development Evidence

The following screenshots show Code0 usage in the StockPilot project:

1. **Code0 Usage Screenshot 1**

   ![Code0 Usage Screenshot 1](docs/screenshots/code0/Screenshot%202026-12-29%20184825.png)

2. **Code0 Usage Screenshot 2**

   ![Code0 Usage Screenshot 2](docs/screenshots/code0/Screenshot%202026-12-29%20185901.png)

3. **Code0 Usage Screenshot 3**

   ![Code0 Usage Screenshot 3](docs/screenshots/code0/Screenshot%202026-12-30%20142648.png)

4. **Code0 Usage Screenshot 4**

   ![Code0 Usage Screenshot 4](docs/screenshots/code0/Screenshot%202026-12-30%20154638.png)

5. **Code0 Usage Screenshot 5**

   ![Code0 Usage Screenshot 5](docs/screenshots/code0/Screenshot%202026-12-30%20154912.png)

## 18. Future Improvements

- Add a safe first-admin bootstrap or seed workflow.
- Add browser-level end-to-end tests for complete inventory workflows.
- Make token lifetime configurable and align the example variable with runtime
  configuration.
- Add report export formats and deployment-specific configuration guidance.

These items are not implemented in the current application.

## 19. Author Information

- **Repository:** [Charan57290/stockpilot](https://github.com/Charan57290/stockpilot)
- **Individual author:** Not specified in the repository package metadata.
