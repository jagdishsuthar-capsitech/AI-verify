# VeriLedger AI — Compliance & Document Verification Platform

Full-stack KYC/AML application review, AI OCR & forensic document verification, automated compliance rule evaluation, risk scoring, and tamper-evident SHA-256 audit logging.

## Project Structure

```text
veriledger-ai/
├── client/                         # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── public/                     # Static assets (favicon, icons)
│   ├── src/
│   │   ├── components/             # Shared UI (Layout, StatusBadge, StatCard, DocumentPreviewModal, ProtectedRoute)
│   │   ├── context/                # AuthContext & ThemeContext (dark/light/system)
│   │   ├── pages/                  # Dashboard, Applications, ApplicationDetails, Compliance, RiskAnalysis, AuditLogs, Settings, Login, Register
│   │   ├── services/               # Modular Axios API clients (auth, applications, documents, validation, compliance, risk, audit, dashboard)
│   │   ├── utils/                  # Shared status/currency/file formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/                         # Node.js + Express 5 + Drizzle ORM + PostgreSQL backend
│   ├── controllers/                # Auth, Applications, Documents, Validation, Compliance, Risk, Audit, Dashboard, Notifications
│   ├── db/                         # Drizzle PostgreSQL connection & schema
│   ├── drizzle/                    # SQL migrations & snapshots
│   ├── middleware/                 # Session auth guard & Multer upload filter
│   ├── routes/                     # REST API route definitions
│   ├── services/                   # AI OCR / forensic scanner (pdf-parse + tesseract.js) & weighted risk scoring
│   ├── uploads/                    # Local document upload storage (.gitkeep tracked; files gitignored)
│   ├── utils/                      # SHA-256 audit logger & default compliance rule seeder
│   ├── .env.example
│   ├── drizzle.config.js
│   ├── package.json
│   └── server.js
│
├── .gitignore
├── package.json                    # Root convenience scripts
└── README.md
```

## Key Features

- **Authentication & Sessions**: Cookie-based HTTP-only SHA-256 hashed sessions, user registration/login, profile & password management, and persistent theme/notification preferences.
- **Applications & Case Review**: Searchable & paginated application queue, creation/editing, reviewer assignment, and approval/rejection decision workflow with rationale tracking.
- **Document Upload, Preview & AI OCR**: Upload PDF/JPG/PNG files with SHA-256 deduplication, inspect files inline in the preview modal, run automated OCR (`pdf-parse` + `tesseract.js`) and magic-byte forensic checks, or perform manual overrides.
- **Cross-Field Validation**: Auto-populated from OCR scans or managed manually per field (`MATCH`, `MISMATCH`, `VERIFIED`, `REJECTED`).
- **Compliance Rules & Auto-Evaluation**: Manage KYC, AML, FATF, and GDPR policy rules, toggle active/paused states, sync default rules, run automatic evaluations, and record manual overrides.
- **Weighted Risk Scoring**: Calculates `trustScore` and `riskTier` (`LOW`, `MEDIUM`, `HIGH`) from Document Authenticity (35%), Validation (35%), and Compliance (30%).
- **Tamper-Evident Audit Trail**: Every key action writes a SHA-256 hashed event record viewable per application and across the global Audit Trail.

## What This Project Uses

### Frontend

- **React 19** for the user interface
- **Vite 8** for development and production builds
- **Tailwind CSS 4** for styling
- **React Router** for page navigation
- **Axios** for API requests
- **Recharts** for dashboard charts
- **Lucide React** for icons

### Backend

- **Node.js** and **Express 5** for the REST API
- **PostgreSQL** for persistent application, user, document, compliance, and audit data
- **Drizzle ORM** for database schema and queries
- **Drizzle Kit** for migrations and schema pushes
- **bcryptjs** for password hashing
- **cookie-parser** for session cookies
- **Multer** for document uploads
- **pdf-parse** and **Tesseract.js** for OCR processing
- **Zod** for request validation
- **Nodemon** for automatic backend restarts during development

### Environment and Development

- **npm** for dependency management and project scripts
- **dotenv** for loading environment variables from `server/.env`
- **CORS** for allowing the frontend to communicate with the backend
- A local PostgreSQL database or a hosted PostgreSQL/Neon database

## How the Project Runs

The project has two separate applications:

1. **Frontend (`client/`)**: A React application served by Vite on port `5173`.
2. **Backend (`server/`)**: An Express API served by Node.js on port `5000`.

The frontend sends requests to the backend using `VITE_API_URL`, which defaults to:

```text
http://localhost:5000/api
```

The backend:

1. Loads configuration from `server/.env`.
2. Starts the Express server on `PORT`, which defaults to `5000`.
3. Connects to PostgreSQL using `DATABASE_URL`.
4. Handles authentication, applications, document uploads, OCR, validation, compliance, risk scoring, notifications, and audit logs through `/api/...` routes.
5. Allows browser requests from the frontend origin configured in `CLIENT_URL`.

The frontend:

1. Loads configuration from `client/.env`.
2. Starts the Vite development server on port `5173`.
3. Uses Axios to call the backend API.
4. Uses HTTP-only session cookies set by the backend for authentication.
5. Displays the dashboard, applications, document review, compliance rules, risk analysis, settings, and audit logs.

The normal development flow is:

```text
Browser -> React frontend (5173) -> Express API (5000) -> PostgreSQL
```

Both the frontend and backend must be running for the complete application to work. The root package scripts run each application separately because there is no combined development command:

```powershell
# Terminal 1
npm run dev:server

# Terminal 2
npm run dev:client
```

## Local Setup

### Prerequisites

- Node.js 20.19 or newer (Node.js 22 LTS is also supported)
- npm (included with Node.js)
- A PostgreSQL database, such as a local PostgreSQL server or a Neon database
- Two terminal windows for the backend and frontend

Check that Node.js and npm are available:

```powershell
node --version
npm --version
```

### 1. Open the project

Open PowerShell and move to the project root:

```powershell
cd "C:\mohit\AI verify"
```

The project root is the directory containing the root `package.json`, `client/`, and `server/`.

### 2. Install all dependencies

Install dependencies for both the frontend and backend:

```powershell
npm run install:all
```

This runs `npm install` inside both `server/` and `client/`.

### 3. Configure the backend environment

Create `server/.env` from the provided example:

```powershell
Copy-Item server\.env.example server\.env
```

Open `server/.env` and configure it:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

- `PORT` controls the backend port.
- `CLIENT_URL` must contain the frontend origin. Separate multiple allowed origins with commas.
- `DATABASE_URL` is the pooled PostgreSQL connection string used by the application.
- `DATABASE_URL_UNPOOLED` is the direct PostgreSQL connection string used by Drizzle migrations.

For a local PostgreSQL database, a connection string usually looks like:

```env
DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/veriledger
DATABASE_URL_UNPOOLED=postgresql://postgres:PASSWORD@localhost:5432/veriledger
```

Replace `PASSWORD` and the database name with your own values.

### 4. Configure the frontend environment

Create `client/.env` from the provided example:

```powershell
Copy-Item client\.env.example client\.env
```

The default file contains:

```env
VITE_API_URL=http://localhost:5000/api
```

Keep this value when the backend runs on port `5000`. Change it only if your backend uses a different URL.

### 5. Prepare the database

Run the included Drizzle migrations:

```powershell
npm run db:migrate
```

This uses `DATABASE_URL_UNPOOLED` from `server/.env`.

If you need to push the current schema directly instead of running migrations, use:

```powershell
npm run db:push
```

Use `db:migrate` for the normal setup.

### 6. Start the backend

In the first PowerShell terminal, from the project root:

```powershell
npm run dev:server
```

The backend uses `nodemon`, so it automatically restarts when server files change.

The backend runs at:

- Server root: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`
- Database test: `http://localhost:5000/api/test-db`

### 7. Start the frontend

Open a second PowerShell terminal, move to the project root, and run:

```powershell
cd "C:\mohit\AI verify"
npm run dev:client
```

The frontend runs at:

```text
http://localhost:5173
```

Open that URL in a browser. Keep both terminal windows running while developing.

### 8. Verify the application

1. Open `http://localhost:5000/api/health` and confirm that the API responds successfully.
2. Open `http://localhost:5000/api/test-db` and confirm that the database connection succeeds.
3. Open `http://localhost:5173` and verify that the frontend loads.

### Available root commands

| Command                | Purpose                                          |
| ---------------------- | ------------------------------------------------ |
| `npm run install:all`  | Install frontend and backend dependencies        |
| `npm run dev:server`   | Start the backend in development mode            |
| `npm run dev:client`   | Start the frontend development server            |
| `npm run start:server` | Start the backend without nodemon                |
| `npm run build:client` | Create a production frontend build               |
| `npm run lint:client`  | Lint the frontend                                |
| `npm run db:migrate`   | Run database migrations                          |
| `npm run db:push`      | Push the current schema directly to the database |

### Troubleshooting

- **`DATABASE_URL is required in server/.env`**: Confirm that `server/.env` exists and contains `DATABASE_URL`.
- **Database connection fails**: Verify the host, port, database name, username, password, and SSL settings in `server/.env`.
- **Frontend cannot reach the API**: Confirm that the backend is running and `VITE_API_URL` in `client/.env` is correct.
- **CORS error**: Ensure `CLIENT_URL` in `server/.env` includes the frontend origin, normally `http://localhost:5173`.
- **Port already in use**: Stop the process using the port or change `PORT` in `server/.env` and update `VITE_API_URL` in `client/.env`.
