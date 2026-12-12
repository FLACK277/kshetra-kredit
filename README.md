# Kshetra Kredit — Community P2P Micro-Lending Platform (MERN)

Kshetra Kredit is a full-stack peer-to-peer (P2P) micro-lending platform built with **MongoDB, Express, React, and Node.js**. It connects rural and community borrowers who need accessible working capital in Indian Rupees (INR) with community lenders who fund loans slice-by-slice starting at ₹100 while earning transparent 8% p.a. simple interest returns.

**Demo video:** [add your Loom / YouTube link here]

---

## Problem Statement

Small-scale entrepreneurs, farmers, artisans, and students often lack access to affordable, transparent credit, while community savers have few direct ways to back local livelihoods. Traditional lending introduces opaque fine print and high interest rates. Kshetra Kredit addresses this by enabling:

- Direct borrower-to-lender funding without hidden fees.
- Micro-slice participation (starting at ₹100) so lenders can diversify across multiple loans.
- Transparent Trust Scores (0–100) and Credit Scores (300–850) that improve as borrowers repay installments on time.
- Automated monthly repayment schedule generation as soon as a loan reaches 100% funding.

---

## Features & Workflows

### Borrower Workflow (`BORROWER` role)
- Register/sign in with JWT authentication and bcrypt-hashed passwords.
- Submit loan requests (`₹2,000 – ₹1,00,000`, `1–36` months) with a clear purpose.
- Track real-time funding progress and KPI metrics on the **Borrower Dashboard**.
- View automatically generated monthly installments once a loan is `FUNDED` and pay installments online to advance status to `REPAID` and boost Trust & Credit scores.

### Lender Workflow (`LENDER` role)
- Browse, search, filter (`PENDING`, `FUNDING`, `FUNDED`, `REPAID`), and sort loans in the **Marketplace**.
- Fund loans in slices (`₹100+`) via the Marketplace modal or the interactive **Slices** studio with live progress tracking.
- Track invested capital, expected 8% p.a. interest, and repaid returns on **My Investments**.

### Platform Features
- **Bilingual Support**: Instant English (`en`) and Hindi (`hi`) switching via `i18next`.
- **Light / Dark / System Theme**: Accessible theme switcher persisted in `localStorage`.
- **Kshetra Assistant**: Bilingual help chatbot (`POST /api/chatbot/message`) with optional OpenAI integration and deterministic fallback.
- **Security & Validation**: `helmet`, CORS origin allowlist, `express-validator` input validation, Mongoose schema validation, central error handling, and role-based route protection.

---

## Technologies

- **Frontend**: React 18, React Router, Vite, Tailwind CSS, Axios, and i18next.
- **Backend**: Node.js, Express, and MongoDB with Mongoose.
- **Authentication and validation**: JWT, bcryptjs, express-validator, and Mongoose schema validation.
- **Testing**: Jest, Supertest, and React Testing Library.

---

## Application Architecture

The React single-page application calls the Express REST API. API routes apply authentication, authorization, and request validation before controllers use Mongoose models to read and update MongoDB. When a loan becomes fully funded, the backend creates the repayment schedule; dashboard endpoints then report borrower and lender activity.

```mermaid
flowchart LR
  Browser[React + Vite client] -->|HTTP / JSON| API[Express REST API]
  API --> Auth[JWT auth + validation middleware]
  Auth --> Controllers[API controllers]
  Controllers --> Models[Mongoose models]
  Models --> DB[(MongoDB)]
```

---

## Demo Walkthrough

Try the core workflow with two accounts in separate browser sessions:

1. Register as a borrower and submit a loan request.
2. Register as a lender, find the request in the marketplace, and fund it in one or more slices.
3. After the loan is fully funded, return to the borrower account to view the generated monthly repayment schedule and pay installments.
4. Check the dashboards for funding progress, repayment status, and lender return estimates.

The local demo requires a MongoDB connection; see the setup instructions below.

### Screenshots

**English**

![Kshetra Kredit landing page in English](docs/screenshots/landing-en.png)

**Hindi**

![Kshetra Kredit landing page in Hindi](docs/screenshots/landing-hi.png)

**Lender funding preview**

![Lender funding a ₹6,000 slice with projected interest](docs/screenshots/lender-funding-preview.png)

**Lender portfolio after funding**

![Lender portfolio showing the funded loan and expected return](docs/screenshots/lender-investments.png)

**Borrower dashboard after funding**

![Borrower dashboard showing the funded loan and repayment schedule](docs/screenshots/borrower-funded-dashboard.png)

The borrower and lender screenshots show one local demo transaction created with an isolated, temporary database; they do not represent real users or money.

---

## Folder Structure

```text
kshetra-kredit-mern/
├── package.json
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/
│       ├── landing-en.png
│       ├── landing-hi.png
│       ├── lender-funding-preview.png
│       ├── lender-investments.png
│       └── borrower-funded-dashboard.png
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── babel.config.cjs
│   ├── jest.config.js
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── setupTests.js
│       ├── components/
│       │   ├── Chatbot.jsx
│       │   ├── CreditScoreBadge.jsx
│       │   ├── Footer.jsx
│       │   ├── FundLoanModal.jsx
│       │   ├── LoanCard.jsx
│       │   ├── Navbar.jsx
│       │   ├── ProgressBar.jsx
│       │   ├── StatCard.jsx
│       │   └── TrustScoreBadge.jsx
│       ├── contexts/
│       │   ├── AuthContext.jsx
│       │   ├── I18nContext.jsx
│       │   ├── ThemeContext.jsx
│       │   └── ToastContext.jsx
│       ├── lib/
│       │   ├── api.js
│       │   └── i18n.js
│       ├── locales/
│       │   ├── en.json
│       │   └── hi.json
│       ├── pages/
│       │   ├── BorrowerDashboard.jsx
│       │   ├── Investments.jsx
│       │   ├── Landing.jsx
│       │   ├── Login.jsx
│       │   ├── Marketplace.jsx
│       │   ├── NotFound.jsx
│       │   ├── Register.jsx
│       │   └── Slices.jsx
│       └── tests/
│           ├── app.test.jsx
│           ├── fundloanmodal.test.jsx
│           └── borrowerdashboard.test.jsx
└── server/
    ├── .env.example
    ├── jest.config.js
    ├── package.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── seed.js
    │   ├── config/
    │   │   ├── db.js
    │   │   └── env.js
    │   ├── controllers/
    │   │   ├── authController.js
    │   │   ├── chatbotController.js
    │   │   ├── dashboardController.js
    │   │   ├── loanController.js
    │   │   └── repaymentController.js
    │   ├── middleware/
    │   │   ├── authMiddleware.js
    │   │   ├── errorMiddleware.js
    │   │   └── validate.js
    │   ├── models/
    │   │   ├── Funding.js
    │   │   ├── LoanRequest.js
    │   │   ├── Repayment.js
    │   │   └── User.js
    │   ├── routes/
    │   │   ├── authRoutes.js
    │   │   ├── chatbotRoutes.js
    │   │   ├── dashboardRoutes.js
    │   │   ├── loanRoutes.js
    │   │   └── repaymentRoutes.js
    │   └── utils/
    │       ├── AppError.js
    │       ├── asyncHandler.js
    │       └── repaymentSchedule.js
    └── tests/
        ├── setup.js
        ├── auth.test.js
        ├── loans.test.js
        └── dashboardRepaymentsChatbot.test.js
```

---

## Setup & Installation

### Prerequisites
- Node.js v18+ and npm
- MongoDB Atlas cluster or local MongoDB instance

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example environment files and populate your local values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` variables:
- `PORT=5000`
- `NODE_ENV=development`
- `MONGODB_URI=<your-mongodb-connection-string>`
- `JWT_SECRET=<your-strong-secret>`
- `JWT_EXPIRES_IN=7d`
- `FRONTEND_URL=http://localhost:5173`
- `OPENAI_API_KEY=` (optional)

`client/.env` variables:
- `VITE_API_BASE_URL=http://localhost:5000/api`

> Never commit `.env` files. They are listed in `.gitignore`.

### 3. Seed Demo Data (Optional)
```bash
npm run seed
```
This creates demo accounts (`borrower@demo.com` and `lender@demo.com`, password `password123`) along with sample community loans and repayment schedules.

---

## Running the Application

In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/health`

### Production Build
```bash
npm run build
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API and MongoDB connection health status |
| `POST` | `/api/auth/register` | Public | Register a new `BORROWER` or `LENDER` |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current authenticated user profile |
| `GET` | `/api/loans` | Public | List loans with `status`, `search`, `sort`, `page`, `limit` |
| `GET` | `/api/loans/:id` | Public | Get loan details, fundings, and repayments |
| `POST` | `/api/loans` | `BORROWER` | Create a new loan request |
| `POST` | `/api/loans/:id/fund` | `LENDER` | Fund a slice (`₹100+`); auto-generates schedule at 100% |
| `POST` | `/api/loans/:id/repay` | `BORROWER` (owner) | Record repayment amount against a funded loan |
| `GET` | `/api/dashboard/my-loans` | `BORROWER` | List authenticated borrower's loans with metrics |
| `GET` | `/api/dashboard/my-investments` | `LENDER` | List authenticated lender's slices and returns |
| `GET` | `/api/dashboard/stats` | Authenticated | Role-specific dashboard KPIs |
| `GET` | `/api/repayments/my-schedule` | `BORROWER` | Fetch borrower's installment schedule |
| `POST` | `/api/repayments/:id/pay` | `BORROWER` (owner) | Pay a scheduled installment & boost scores |
| `POST` | `/api/chatbot/message` | Public | Bilingual (`en`/`hi`) assistant query |

---

## Testing & Linting

**42 tests pass in total: 12 server tests and 30 client tests.**

### Server (Jest + Supertest) — 12 tests, 3 suites

Tests run against an isolated `app_test` database derived from `MONGODB_URI`. `tests/setup.js` aborts if the database name is not `app_test`, so `app_db` data is never modified. Collections are cleared before each test.

| Suite | Tests | Coverage |
| :--- | :---: | :--- |
| `auth.test.js` | 5 | Register (hashed password, token), duplicate email (409), invalid or missing fields (400), login (success and wrong password), `GET /me` with valid, missing and invalid tokens |
| `loans.test.js` | 4 | Create loan (valid, wrong role, unauthenticated, invalid amount/purpose/term), list, filter, search and sort, invalid and missing IDs, funding (partial, full with schedule created, overfunding, self-funding, minimum slice), repayment (ownership, zero and over-payment, full payment sets `REPAID`) |
| `dashboardRepaymentsChatbot.test.js` | 3 | Health check, unknown route (404), dashboard role isolation, end-to-end borrower and lender workflow (fund, schedule, pay, `REPAID`, scores boosted), chatbot validation and English and Hindi responses |

### Client (Jest + React Testing Library) — 30 tests, 3 suites

| Suite | Tests | Coverage |
| :--- | :---: | :--- |
| `app.test.jsx` | 8 | Theme and language toggles, login and register validation, protected routes, borrower dashboard, marketplace funding modal, investments page, chatbot |
| `fundloanmodal.test.jsx` | 15 | Closed and empty states, default values, minimum and maximum slice validation, preset buttons, slider and input sync, closing with Escape, ×, Cancel and backdrop, successful and failed submission |
| `borrowerdashboard.test.jsx` | 7 | Empty loan and schedule states, stats failure and retry, create-loan validation (amount and purpose), paid and pending installment rows, failed payment |

### Commands

```bash
# Run server tests (uses app_test database)
npm --prefix server test

# Run client tests
npm --prefix client test

# Run lint checks
npm run lint

# Production build
npm run build
```

---

## AI Development Experience

I designed and built Kshetra Kredit myself: the architecture, the API, the database models and the React interface. I used **Code0** as an AI assistant for testing and code review on four specific tasks, not to generate the application.

For every task I followed the same process:

1. Give Code0 a narrow task on one feature or file.
2. Read its output critically and keep only what I understood.
3. Verify the result myself with the source code, the test suites, the running application, or a manual calculation.
4. Keep a change only if the checks passed.

### Task 1: Test suite for the API and main UI flows

- **Task:** Asked Code0 to write and run Jest and Supertest tests for the API and React Testing Library tests for the main UI flows. The brief required valid input, invalid input, missing fields, unauthorized access and database changes to be covered for every endpoint, a separate test database, and fixes in the app (never weakened tests) if a test exposed a bug.
- **How it helped:** It wrote 20 tests: 12 server tests (authentication, loans, funding, repayment, role isolation, an end-to-end workflow and the chatbot) and 8 client tests (theme and language toggles, login and register, protected routes, dashboard, marketplace modal, investments and chatbot).
- **What I verified independently:** I ran both test suites myself, confirmed in `server/tests/setup.js` that tests abort unless the database is `app_test`, and checked that `app_db` was untouched.
- **Outcome:** 20 tests passed with no failures. No app bugs surfaced, so no application code changed. Remaining gaps are listed under Known Limitations.

### Task 2: Frontend test and lint audit

- **Task:** Asked Code0 to suggest additional unit tests for `FundLoanModal.jsx` and `BorrowerDashboard.jsx`, covering invalid slice amounts and empty states.
- **How it helped:** It drafted two test files (`fundloanmodal.test.jsx` with 15 tests and `borrowerdashboard.test.jsx` with 7). While drafting, it corrected two of its own assumptions: the retry button reads "Try Again", and `FundLoanModal` needs no context providers. It also found that the dashboard empty state renders two "Request New Loan" buttons, so the tests select the header toggle explicitly.
- **What I verified independently:** I read the new tests and compared the messages and limits (₹100 minimum slice, ₹2,000 – ₹1,00,000 loan range) with the components, then ran the client tests, lint and build myself.
- **Outcome:** The client suite grew from 8 to 30 passing tests. Lint and the production build pass. The only output is the existing React Router v7 warnings.

### Task 3: English and Hindi translation parity check

- **Task:** Asked Code0 to compare `en.json` and `hi.json` for missing keys, mismatched placeholders and untranslated strings.
- **How it helped:** It reported 84 keys in both files, none missing or extra, and identical monetary values (₹2,000, ₹1,00,000, ₹100). It flagged one string, `landing.badge`, which keeps "P2P" in Hindi as a common technical term.
- **What I verified independently:** I compared the key lists myself, switched the app to Hindi and checked the main pages for English text or raw keys, and confirmed the loan limits shown in Hindi match the validation rules.
- **Outcome:** The files were already consistent, so no changes were needed. "P2P" was kept deliberately.

### Task 4: Repayment schedule and controller review

- **Task:** Asked Code0 to review `repaymentSchedule.js` and `repaymentController.js` for rounding, installment-payment and tenure edge cases.
- **How it helped:** It checked the total payable and installment amounts on five loan combinations (for example ₹2,000 for 1 month and ₹1,00,000 for 36 months) and all matched to the cent. It confirmed the final installment absorbs the rounding difference so installments add up to the total, that the 1–36 month range causes no overflow, and how paying an installment updates the loan status and the borrower's Trust and Credit scores.
- **What I verified independently:** I recalculated an example by hand against the 8% p.a. simple-interest rule and compared it with the generated schedule. I rejected Code0's warning that two loans could share one `loanRequest` id, because MongoDB `_id` values are unique and no change was needed. I also tested due dates for a loan funded at the end of a month: 
- **Outcome:** The interest and installment calculations were already correct to the cent, so no code changed. The review also confirmed the 1–36 month term range is handled safely, and the one risk Code0 raised (shared loan IDs) was ruled out.

### Verification commands

```bash
npm --prefix server test
npm --prefix client test
npm run lint
```

---

## Known Limitations

- Payments and slice contributions simulate ledger transactions in MongoDB without an external payment gateway (e.g., Razorpay/UPI).
- Trust and Credit scores adjust deterministically on installment repayment rather than pulling live bureau credit reports.
- `OPENAI_API_KEY` is optional; when omitted, the assistant responds using built-in bilingual (`en`/`hi`) domain rules. The OpenAI path itself is not covered by tests because it needs an API key.
- **Test coverage gaps (server):** some error-handling branches in `errorMiddleware.js` (invalid ID format, duplicate keys, JWT errors) and part of the role check in `authMiddleware.js` are not directly tested.
- **Test coverage gaps (client):** the axios interceptors in `api.js`, the Slices page, and the navbar login and logout states have little or no test coverage.
- The Hindi translations have not been reviewed by a native speaker; only key and placeholder parity was checked.
