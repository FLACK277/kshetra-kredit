# Kshetra Kredit — Community P2P Micro-Lending Platform (MERN)

Kshetra Kredit is a full-stack peer-to-peer (P2P) micro-lending platform built with **MongoDB, Express, React, and Node.js**. It connects rural and community borrowers who need accessible working capital in Indian Rupees (INR) with community lenders who fund loans slice-by-slice starting at ₹100 while earning transparent 8% p.a. simple interest returns.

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

## Technologies

- **Frontend**: React 18, React Router, Vite, Tailwind CSS, Axios, and i18next.
- **Backend**: Node.js, Express, and MongoDB with Mongoose.
- **Authentication and validation**: JWT, bcryptjs, express-validator, and Mongoose schema validation.
- **Testing**: Jest, Supertest, and React Testing Library.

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
│           └── app.test.jsx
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

## Setup & Running Locally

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

### 3. Seed Demo Data (Optional)
```bash
npm run seed
```
This creates demo accounts (`borrower@demo.com` and `lender@demo.com`, password `password123`) along with sample community loans and repayment schedules.

### 4. Start Backend & Frontend
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/health`

### 5. Production Build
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

- **Backend Integration Tests (Jest + Supertest)**: Automatically target the isolated `app_test` database derived from `MONGODB_URI` so `app_db` data is never modified.
- **Frontend Unit/Integration Tests (Jest + React Testing Library)**: Test routing, theme/language toggles, form validation, dashboards, marketplace funding modal, and chatbot UI.

```bash
# Run server tests (uses app_test database)
npm --prefix server test

# Run client tests
npm --prefix client test

# Run syntax/build checks
npm run lint
```

## AI Development Experience

Code0 was used as an AI development assistant for implementation support, code review, and test planning. Its suggestions were checked against the source, tests, and documented business rules rather than accepted without verification. Specific tasks included:

1. **Loan request validation and marketplace browsing** — assisted with request checks and marketplace search/filter behavior.
2. **Bilingual chatbot behavior** — assisted with English and Hindi chatbot responses and related frontend behavior.
3. **Repayment schedule edge-case review** — reviewed rounding, partial-payment, and tenure cases; hand-check the interest calculation against the README's 8% p.a. simple-interest rule and use server tests for behavior.
4. **English/Hindi translation parity** — asked Code0 to flag missing keys, mismatched placeholders, and untranslated strings; verify findings in the locale files and language toggle.
5. **Frontend test and lint audit** — asked Code0 to suggest focused tests for invalid funding-slice amounts and empty dashboard states; validate proposed changes with the client tests and lint command.

```bash
npm --prefix server test
npm --prefix client test
npm run lint
```

---

## Known Limitations

- Payments and slice contributions simulate ledger transactions in MongoDB without an external payment gateway (e.g., Razorpay/UPI).
- Trust and Credit scores adjust deterministically on installment repayment rather than pulling live bureau credit reports.
- `OPENAI_API_KEY` is optional; when omitted, the assistant responds using built-in bilingual (`en`/`hi`) domain rules.
