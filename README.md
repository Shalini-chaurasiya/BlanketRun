<div align="center">

<!-- Animated Vector Hero Banner -->
<img src="docs/hero-banner.svg" alt="Blanket Run — Share Warmth. Deliver Hope. Animated banner showing a verified winter delivery traveling from donor through collection centre and volunteer to shelter." width="100%" />

<br />
<br>

<p align="center">

  <a href="https://blanketrun.amplify.app">
    <img src="https://img.shields.io/badge/Live_Demo-Visit_Website-15803d?style=for-the-badge&logo=amazonwebservices&logoColor=white" alt="Live Website">
  </a>

  <a href="https://youtu.be/2QcoWYu_sg4">
    <img src="https://img.shields.io/badge/Demo_Video-Watch_on_YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Demo Video">
  </a>

</p>
<br />

<!-- Badges -->
![AWS Winter Hacks 2026](https://img.shields.io/badge/AWS%20Winter%20Hacks-2026-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js&logoColor=white)
![AWS Lambda](https://img.shields.io/badge/AWS%20Lambda-Serverless-FF9900?style=for-the-badge&logoColor=white)
![API Gateway](https://img.shields.io/badge/API%20Gateway-HTTP%20API-FF4F8B?style=for-the-badge&logoColor=white)
![AWS Amplify](https://img.shields.io/badge/AWS%20Amplify-Frontend%20Hosting-FF9900?style=for-the-badge&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-111827?style=for-the-badge&logo=express&logoColor=white)
![DynamoDB](https://img.shields.io/badge/Amazon%20DynamoDB-7%20Tables-4053D6?style=for-the-badge&logo=amazondynamodb&logoColor=white)
![EventBridge](https://img.shields.io/badge/EventBridge-1m%20Expiry%20Sweep-FF4F8B?style=for-the-badge&logo=amazoneventbridge&logoColor=white)
![CloudWatch](https://img.shields.io/badge/CloudWatch-Logs%20%26%20Monitoring-FF4F8B?style=for-the-badge&logo=amazoncloudwatch&logoColor=white)
![CI/CD](https://img.shields.io/badge/CI%2FCD-Automated%20Deployment-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![IAM](https://img.shields.io/badge/AWS%20IAM-Least%20Privilege-DD344C?style=for-the-badge&logoColor=white)
![OIDC](https://img.shields.io/badge/OIDC-Secure%20Authentication-F78C40?style=for-the-badge&logo=openid&logoColor=white)
[![Backend Workflow](https://github.com/Shalini-chaurasiya/BlanketRun/actions/workflows/deploy-backend.yml/badge.svg)](https://github.com/Shalini-chaurasiya/BlanketRun/actions/workflows/deploy-backend.yml)

<p align="center">
  <a href="#-try-the-demo-in-2-minutes"><strong>🎬 Demo Walkthrough</strong></a> ·
  <a href="#-the-hard-problem-animated"><strong>⚡ How We Prevent Races</strong></a> ·
  <a href="#-aws-serverless-architecture"><strong>☁️ AWS Architecture</strong></a> ·
  <a href="#-cicd--deployment-automation"><strong>🔁 CI/CD</strong></a> ·
  <a href="#-api-reference"><strong>🔌 API</strong></a> ·
  <a href="#-automated-tests"><strong>🧪 Tests</strong></a> ·
  <a href="#-run-locally"><strong>⚙️ Run Locally</strong></a>
</p>

</div>

---

## ❄️ The Problem

> It is **9:00 PM on a cold winter night.** A volunteer picks up **20 blankets** and drives toward a shelter — when the shelter calls: another donation just arrived, so they only need **12**.
>
> **Where do the other 8 go?** And what if a second volunteer already promised those exact same 20 blankets five seconds earlier?

Winter relief breaks down in the **coordination gaps** between people:

- **Double-claimed pickups** send two volunteers to the same pile of blankets.
- **Phantom stock** happens when pledged donations are treated as verified inventory.
- **Stale shelter needs** leave surplus blankets stranded in someone's trunk mid-route.
- **Silent abandoned claims** lock up urgently needed supplies indefinitely.

**Blanket Run** solves all four using **DynamoDB atomic transactions, optimistic request versioning, an EventBridge-triggered Lambda that releases unconfirmed 30-minute claims, and opt-in live GPS tracking** — wrapped in four role-specific, mobile-first dashboards.

---

## ✨ Key Engineering Highlights

| | Capability | Engineering Guarantee |
|:---:|---|---|
| 🔒 | **Conflict-safe claiming** | Single DynamoDB `TransactWriteCommand` verifies request `version` + centre `available` stock + creates the audit event atomically. Tested with **20 simultaneous claims → 1 winner, 19 × `409 Conflict`**. |
| 🔄 | **Mid-route need revision** | Shelters can lower or cancel needs while a driver is en route. Surplus is flagged as `excess` (never silently erased) for reassignment to another shelter or physical return. |
| ⏱️ | **Self-healing 30-min claims** | An Amazon EventBridge rule triggers `releaseClaimsLambda.js` every minute to release stale unconfirmed claims — conditionally so it **never** undoes a `collected` bundle. |
| 📦 | **Dual-perspective accounting** | Collection centres count stock leaving *reserved* on collection; shelters keep it counted as *incoming* until confirmed receipt with actual count. |
| 📍 | **Privacy-first live tracking** | Opt-in browser Geolocation (15s sampling, 45s staleness window) stored in DynamoDB with **TTL auto-cleanup**. Only the donor or shelter on that exact trip can view it. |
| 🛡️ | **Server-enforced RBAC** | Client role selection is UX only. Express middleware authorizes every endpoint from the signed JWT and persisted user record, with `bcrypt` hashing and rate limits. |

---

## ⚡ The Hard Problem, Animated

### 1. Twenty Volunteers Click "Claim" at the Exact Same Millisecond

<div align="center">
  <img src="docs/concurrency-race.svg" alt="Animated diagram showing 20 simultaneous volunteer claims hitting a DynamoDB TransactWriteCommand gate: 1 succeeds with HTTP 200 and 19 receive HTTP 409 Conflict." width="100%" />
</div>

```mermaid
sequenceDiagram
    autonumber
    participant VA as Volunteer A
    participant VB as Volunteer B
    participant API as Express / Lambda
    participant DDB as DynamoDB (Transaction)

    Note over VA,VB: Both view Shelter A needing 20 blankets (version 1)
    par Simultaneous claims
        VA->>API: POST /api/pickups/:id/claim (v1, qty: 20)
        VB->>API: POST /api/pickups/:id/claim (v1, qty: 20)
    end
    API->>DDB: TransactWrite (A): version==1 AND available>=20
    DDB-->>API: COMMIT ✅ (version→2, available 20→0, reserved 0→20)
    API-->>VA: 200 OK · Claimed (expires in 30 min)

    API->>DDB: TransactWrite (B): version==1 AND available>=20
    DDB-->>API: ConditionalCheckFailedException ❌
    API-->>VB: 409 Conflict · Refresh availability & retry
```

### 2. Shelter Reduces Its Need While the Volunteer Is on the Road

<div align="center">
  <img src="docs/midroute-reroute.svg" alt="Animated diagram showing a volunteer carrying 20 blankets splitting into 12 confirmed at Shelter A and 8 reassigned to Shelter B or returned to the collection centre." width="100%" />
</div>

Every shelter requirement recalculates from three pure invariants:

| Perspective | What counts as committed | Why it matters |
|---|---|---|
| **Collection Centre** | Items leave `reserved` stock as soon as the volunteer collects them | Prevents double-counting physical boxes sitting on the shelf |
| **Shelter** | The same items stay counted as `incoming` until receipt is confirmed | Stops a second volunteer from rushing to fill a need that is already en route |

---

## 🔄 Claim & Delivery Lifecycle

```mermaid
stateDiagram-v2
    direction LR
    [*] --> available : Shelter publishes need
    available --> claimed : Volunteer claims (atomic tx)
    claimed --> expired : EventBridge sweep (>30 min)
    expired --> available : Stock & need restored once
    claimed --> cancelled : Volunteer cancels claim
    cancelled --> available : Stock & need restored once
    claimed --> collected : Handover at centre
    collected --> delivered : Driver marks delivered
    delivered --> confirmed : Shelter confirms actual count
    collected --> reassigned : Surplus moved to Shelter B
    collected --> return_pending : Excess return requested
    return_pending --> returned : Centre confirms physical receipt
    returned --> available : Stock restored after check
    confirmed --> [*]
    reassigned --> [*]
```

---

## ☁️ AWS Serverless Architecture

<div align="center">
  <img src="docs/aws-architecture-animated.svg" alt="Animated AWS Serverless Architecture showing Users, Amplify Hosting, API Gateway, Express Lambda, 7 DynamoDB tables, EventBridge scheduler, Expiry Lambda, and optional SMTP." width="100%" />
</div>

| AWS Service | Role in Blanket Run | Why this service fits |
|---|---|---|
| **AWS Amplify Hosting** | Builds & serves the React 19 + Vite 8 app (`frontend/`) over HTTPS | Required for browser Geolocation, instant GitHub CI/CD, zero server ops |
| **Amazon API Gateway** | Routes `/api/*` REST traffic to Lambda with CORS & throttling | Managed TLS termination and pay-per-request scaling |
| **AWS Lambda** (`lambda.js`) | Runs Express 5 through `serverless-http` (`lambda.handler`) | On-demand execution without managing application servers |
| **AWS Lambda** (`releaseClaimsLambda.js`) | Reclaims unconfirmed claims older than `CLAIM_TTL_MINUTES` (default `30`) | Idempotent conditional sweep — never releases `collected` shipments |
| **Amazon EventBridge** | Fires `releaseClaimsLambda.js` every **1 minute** | Keeps stale claims from starving shelters without background polling servers |
| **Amazon DynamoDB** | Stores 7 tables with `TransactWriteCommand`, `ConditionExpression`, GSIs, and **TTL** (`Tracking.expiresAt`) | Atomic cross-item transactions guarantee inventory correctness under concurrency |
| **AWS IAM** | Lambda execution roles and scoped GitHub deployment role | Separates application permissions from deployment permissions |
| **AWS STS / OIDC** | Exchanges GitHub Actions identity for temporary AWS credentials | Avoids storing permanent AWS access keys in GitHub |
| **Amazon CloudWatch** | Lambda execution logs and service metrics | Supports debugging and operational monitoring |

> **Local dev parity:** Running locally swaps API Gateway/Lambda for Express (`:5000`) and points the AWS SDK v3 client at **DynamoDB Local (`:8000`)** via `DYNAMODB_ENDPOINT`. Leaving `DYNAMODB_ENDPOINT` unset automatically targets real AWS DynamoDB using the Lambda execution role.

### DynamoDB Data Model (7 Tables)

| Table Env Var | Default Name | Responsibility |
|---|---|---|
| `USERS_TABLE` | `BlanketRunUsers` | Accounts, roles, profile details, `bcrypt` hashes, `tokenVersion` |
| `INVENTORY_TABLE` | `BlanketRunInventory` | Verified per-centre `available` and `reserved` balances |
| `CENTRE_EVENTS_TABLE` | `BlanketRunCentreEvents` | Append-only audit log of drop-offs, reservations, handovers, and returns |
| `REQUESTS_TABLE` | `BlanketRunRequests` | Shelter needs, optimistic `version`, active claims, and `claimExpiresAt` |
| `DONATIONS_TABLE` | `BlanketRunDonations` | Donor drop-off & home pickup pledges (separate from verified stock) |
| `NOTIFICATIONS_TABLE` | `BlanketRunNotifications` | Private per-user alerts for claims, expiries, edits, returns, and deliveries |
| `TRACKING_TABLE` | `BlanketRunTracking` | Latest opt-in GPS coordinates with **DynamoDB TTL** on `expiresAt` |

### Complete Code Map

```mermaid
flowchart LR
    subgraph FE["frontend/ (React 19 · Vite 8 · Tailwind 4)"]
        APP["App.jsx + AuthContext + NotificationContext"]
        PAGES["Home · RoleSelection · Auth · Profile<br/>Donor · Centre · Volunteer · Shelter"]
        HOOKS["useInventory · useDonations · usePickups<br/>useHomePickups · useRequirements<br/>useTracking · useLiveRefresh"]
        MAP["LiveMap (Leaflet) · ClaimCountdown<br/>PickupCard · NotificationPanel"]
        API["services/api.js (Axios)"]
        APP --> PAGES --> HOOKS --> API
        PAGES --> MAP
    end

    subgraph BE["backend/ (Node.js · Express 5 · AWS SDK v3)"]
        ENTRY["server.js (local)<br/>lambda.js (API GW)<br/>releaseClaimsLambda.js (EventBridge)"]
        EXP["app.js + authMiddleware.js"]
        RTS["auth · users · profile · donations<br/>inventory · requests · pickups<br/>home-pickups · notifications · tracking"]
        JOBS["jobs/releaseExpiredClaims.js<br/>utils/claims · notify · sendEmail"]
        DDB["config/dynamodb.js"]
        ENTRY --> EXP --> RTS --> DDB
        ENTRY --> JOBS --> DDB
    end

    API -->|"HTTPS /api/*"| EXP
```

<details>
<summary><strong>🗺️ View full static system diagram (<code>docs/architecture-diagram.png</code>)</strong></summary>
<br />
<a href="docs/architecture-diagram.png">
  <img src="docs/architecture-diagram.png" alt="Blanket Run full system architecture diagram showing web app, backend and storage, donation operations, and identity layers" width="100%" />
</a>
<p><em>Generated with <a href="https://gitdiagram.com/Shalini-chaurasiya/BlanketRun">GitDiagram</a>.</em></p>
</details>

---

## 🔁 CI/CD & Deployment Automation

Blanket Run separates frontend hosting from backend deployment, using GitHub as the source of truth for application code.

| Component | Deployment Tool | Trigger |
|---|---|---|
| React frontend | AWS Amplify Hosting | Automatic builds on the connected Git branch |
| Express API backend | GitHub Actions + AWS Lambda | Changes under `backend/` pushed or merged into `main` |
| API configuration | Amazon API Gateway | Automatic deployment to the existing `$default` stage |
| Claim expiry Lambda | Separate scheduled function | EventBridge invokes it every minute; code updates require a separate deployment |

### Deployment pipeline

```mermaid
flowchart TD
    DEV["Developer / reviewed pull request"] --> GH["GitHub · main"]
    GH -->|"Connected branch build"| AMP["AWS Amplify Hosting"]
    GH -->|"backend/** changes"| GA["GitHub Actions runner"]
    AMP --> WEB["React frontend"]
    GA --> PKG["npm ci --omit=dev + ZIP package"]
    GA -->|"Request OIDC token"| OIDC["GitHub OIDC provider"]
    OIDC -->|"Signed identity token"| STS["AWS STS"]
    STS -->|"Evaluate trust policy"| ROLE["Scoped IAM deployment role"]
    ROLE -->|"Temporary AWS credentials"| DEP["AWS CLI deployment"]
    PKG --> DEP
    DEP -->|"UpdateFunctionCode + wait"| LAMBDA["BlanketRunBackend · AWS Lambda"]
    WEB --> API["Amazon API Gateway"]
    API --> LAMBDA
    LAMBDA --> DB["Amazon DynamoDB"]
    LAMBDA -.-> LOG["Amazon CloudWatch"]
```

### Secure backend deployment

- Workflow: [`.github/workflows/deploy-backend.yml`](.github/workflows/deploy-backend.yml).
- GitHub Actions checks out the repository, sets up Node.js, installs locked production dependencies and creates the deployment ZIP, excluding local environment files and development database artifacts.
- The GitHub OIDC provider and AWS STS issue temporary credentials for an IAM role whose trust policy is restricted to BlanketRun's `main` branch.
- The deployment role permits `lambda:UpdateFunctionCode` and `lambda:GetFunctionConfiguration` only for the existing `BlanketRunBackend` function.
- The workflow uses the role ARN stored as the GitHub Actions repository variable `AWS_ROLE_ARN`; no permanent AWS access keys are required.
- The AWS CLI submits the ZIP and waits for the function update to finish. The pipeline does not replace DynamoDB tables, change Lambda environment variables, or deploy the separate expiry function.
- The `workflow_dispatch` dry-run option validates the deployment request and permissions without replacing production Lambda code.

[View backend workflow runs](https://github.com/Shalini-chaurasiya/BlanketRun/actions/workflows/deploy-backend.yml)

**Validation:** The initial manual deployment dry run succeeded. A successful dry run does not prove that the new code executes correctly in production; verify a live deployment and smoke-test the hosted application before relying on it. Integration tests are available separately; running them as deployment gates is a future improvement.

### Observability & release checks

- Inspect CloudWatch Lambda logs and invocation/error/duration metrics when investigating backend issues.
- Monitor build and deployment results in GitHub Actions and AWS Amplify.
- Confirm `GET /api/health`, authentication, and role-specific workflows after production releases.
- Maintain an explicit API Gateway CORS allowlist for production and approved preview origins. Preview frontends can share the production API; use separate backend environments for isolated testing where needed.

---

## 👥 Four Roles, Two Distinct Journeys

```mermaid
flowchart LR
    subgraph J1["Journey 1 · Home Pickup (Pledged Stock)"]
        direction LR
        D1["Donor schedules<br/>home pickup"] --> V1["Volunteer collects<br/>from doorstep"] --> C1["Centre verifies<br/>count &amp; condition"]
    end
    subgraph J2["Journey 2 · Shelter Delivery (Verified Stock)"]
        direction LR
        C2["Verified inventory<br/>(available)"] --> V2["Volunteer claims<br/>&amp; collects"] --> S2["Shelter confirms<br/>actual count received"]
    end
    C1 -. "Only usable items<br/>enter stock" .-> C2
```

| Role | Route | Key Workflows |
|---|---|---|
| 🎁 **Donor** | `/donor/dashboard` | Browse centres, schedule drop-off or home pickup, cancel eligible bookings, follow volunteer on live map |
| 🏢 **Collection Centre** | `/centre/dashboard` | Verify incoming drop-offs & returns, log walk-ins, manage stock & low-stock alerts, review outgoing pickups & history |
| 🚚 **Volunteer** | `/volunteer/dashboard` | Claim shelter or home pickups, race-safe reservation with **30-min live countdown**, opt-in GPS sharing, reassign excess or request return |
| 🏠 **Shelter** | `/shelter/dashboard` | Publish prioritized needs, edit remaining quantity mid-route, track incoming volunteers live, confirm actual count received |

---

## 🎬 Try the Demo in 2 Minutes

Open **two separate browser profiles** (for Volunteer A and Volunteer B). Start with a centre holding **20 verified blankets** and Shelter A requesting **all 20**.

| Step | Action | What to Watch |
|:---:|---|---|
| **1** | Both volunteers open **Available Pickups** before claiming. | Both see the exact same 20-blanket offer. |
| **2** | Both click **Claim** for all 20 at the same moment. | **Exactly one succeeds.** The loser gets `409 Conflict` and refreshes. Centre stock flips to **0 available / 20 reserved**. |
| **3** | Winner collects the blankets and enables **Share Location**. | The 30-min countdown clears, Shelter A sees the volunteer moving live on the Leaflet map (15s sampling, 45s staleness window). |
| **4** | Shelter A edits its need down from **20 → 12**. | **8 excess items** are immediately flagged — still safely held by the volunteer, never silently returned to stock. |
| **5** | Reassign the 8 to Shelter B (requesting 8) and confirm both deliveries. | Shelter A records **12**, Shelter B records **8**. All **20 blankets** accounted for. |

> *No Shelter B available?* Trigger the **Return to Centre** flow — returned blankets only re-enter `available` inventory after the centre physically confirms receipt.

---

## 📍 Opt-In Live Location Tracking

- **Volunteer-controlled:** Sharing runs only while the volunteer explicitly enables it and keeps the sharing view open. Closing or backgrounding the tab stops broadcasting immediately.
- **Privacy-scoped:** Only the assigned donor (for a claimed home pickup) or assigned shelter (for an in-transit delivery) can query coordinates.
- **Freshness & cleanup:** Positions sample every **~15 seconds**, show as stale after **45 seconds**, and become eligible for eventual automatic deletion via **DynamoDB TTL** (`expiresAt`). TTL cleanup is asynchronous; it is not an immediate privacy or freshness boundary.
- **Map UX:** Responsive React Leaflet map with GPS accuracy circle, drag-aware auto-follow with a one-tap **Recenter** button, and step-by-step journey timeline.

> A GPS coordinate is a convenience signal from the volunteer's device — **it is never treated as proof of delivery.** Shelter confirmation records the real handover count.

---

## 🔌 API Reference

All routes are mounted in `backend/app.js` under `/api`. Protected routes verify JWT + role + profile completion via `authMiddleware.js`.

| Base Path | Purpose |
|---|---|
| `GET /api/health` | Service health check |
| `/api/auth` | Register, login (`bcrypt` cost 12, HS256 JWT), `GET /me`, forgot/reset password (optional SMTP) |
| `/api/users` | Role selection, profile completion, and profile read/update |
| `/api/donations` | Donor scheduling, listing, and eligible cancellation |
| `/api/home-pickups` | Volunteer claiming, collection, and centre handover for doorstep pickups |
| `/api/inventory` | Centre stock overview, walk-in logging, verification, returns confirmation, and events |
| `/api/requests` | Shelter requirement creation, mid-route versioned edits, cancellation, and open-need lookup |
| `/api/pickups` | Atomic claim, collect, cancel, deliver, confirm receipt, reassign surplus, and request return |
| `/api/notifications` | Private per-user alert feed and read receipts |
| `/api/tracking` | Opt-in volunteer GPS publish and authorized trip-scoped reads |

---

## 🧪 Automated Tests

Real DynamoDB Local integration tests live in `backend/tests/` using Node's built-in test runner (`node --test`):

| Command | Suite | What It Proves |
|---|---|---|
| `npm run test:concurrency` | `tests/concurrency.test.js` | Simultaneous claims on one pickup, stock exhaustion across requests, duplicate Claim clicks, shelter-edit vs claim version serialization, idempotent cancellation, concurrent delivery confirmation |
| `npm run test:expiry` | `tests/claimExpiry.test.js` | Exact 30-min expiry, stock restoration on release, `collect` vs expiry race (**30×**), 5 parallel sweeps releasing once, collected items never released, Lambda ignores event clock |
| `npm run test:notifications` | `tests/notifications.test.js` | **20 simultaneous claims → 1 winner, 1 notification**, drop-off/home-pickup/shelter/return alerts, excess warnings, private read states, role-boundary isolation |
| `npm run test:db` | `testDB.js` | Verifies DynamoDB connectivity and lists all tables |

```powershell
# Run from backend/ with DynamoDB Local listening on http://localhost:8000
$env:ALLOW_DYNAMODB_LOCAL_TESTS="1"
npm run test:concurrency
npm run test:expiry
npm run test:notifications
```

---

## ⚙️ Run Locally

### Prerequisites

- **Node.js 22.12+** and npm
- **Java 21** + [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html)
- *(Optional)* SMTP credentials for password reset emails

### 1. Clone & install dependencies

```powershell
git clone https://github.com/Shalini-chaurasiya/BlanketRun.git
Set-Location BlanketRun
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure environment files

Generate a 32+ character JWT secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Create `backend/.env` (copy from `backend/.env.example`):

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
AWS_REGION=ap-south-1
DYNAMODB_ENDPOINT=http://localhost:8000

USERS_TABLE=BlanketRunUsers
INVENTORY_TABLE=BlanketRunInventory
CENTRE_EVENTS_TABLE=BlanketRunCentreEvents
REQUESTS_TABLE=BlanketRunRequests
DONATIONS_TABLE=BlanketRunDonations
NOTIFICATIONS_TABLE=BlanketRunNotifications
TRACKING_TABLE=BlanketRunTracking

CLAIM_TTL_MINUTES=30
JWT_SECRET=REPLACE_WITH_THE_GENERATED_SECRET
JWT_EXPIRES_IN=1d
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

> ⚠️ **Safety check:** Always keep `DYNAMODB_ENDPOINT=http://localhost:8000` in local `.env`. If it is missing, AWS SDK v3 will attempt to connect to real AWS. Never store secrets in `VITE_` variables.

### 3. Start all 3 terminals

**Terminal 1 — DynamoDB Local** (inside your extracted DynamoDB Local folder):

```powershell
java "-Djava.library.path=./DynamoDBLocal_lib" -jar DynamoDBLocal.jar -sharedDb -port 8000
```

**Terminal 2 — Create tables & start backend:**

```powershell
Set-Location backend
npm run create:all
node scripts/createTrackingTable.js
node scripts/enableTrackingTTL.js
npm run test:db
npm run dev
```

*(Note: `npm run create:all` runs `createTables.js`, `createInventoryTables.js`, `createRequestsTable.js`, `createDonationsTable.js`, and `createNotificationsTable.js`.)*

**Terminal 3 — Start frontend:**

```powershell
Set-Location frontend
npm run dev
```

Open **http://localhost:5173** and check API health at **http://localhost:5000/api/health**.

---

## 🚀 Deploying to AWS

Use this checklist when provisioning or reproducing the environment. For normal backend code updates, use the configured GitHub Actions pipeline rather than manually uploading ZIP files.

- [ ] Provision all 7 DynamoDB tables + GSIs in `ap-south-1` and run `node scripts/enableTrackingTTL.js`.
- [ ] Deploy `lambda.js` (`lambda.handler`) behind **Amazon API Gateway** with production dependencies only and IAM access to the 7 tables.
- [ ] Deploy `releaseClaimsLambda.js` on a **1-minute Amazon EventBridge** schedule rule.
- [ ] Configure Lambda env vars (`USERS_TABLE`, table names, `CLAIM_TTL_MINUTES`, `JWT_SECRET`, `FRONTEND_URL`, optional `SMTP_*`). Omit `DYNAMODB_ENDPOINT`.
- [ ] Connect **AWS Amplify Hosting** to `frontend` (`npm run build` → `dist/`) and set `VITE_API_URL` to the API Gateway invoke URL ending in `/api`.
- [ ] Configure the GitHub OIDC identity provider, scoped IAM deployment role and `AWS_ROLE_ARN` repository variable.
- [ ] Verify the backend workflow with a dry run, then perform a real deployment and smoke test.
- [ ] Configure API Gateway CORS for production and approved preview origins.
- [ ] Verify CloudWatch logging for the backend and scheduled expiry Lambda.
- [ ] Run the full two-volunteer concurrency and live GPS walkthrough against the hosted HTTPS URL.

---

## 🧭 Scope & Roadmap

- **In scope:** Physical winter essentials (blankets, jackets, winter clothing) across drop-off and doorstep pickup flows.
- **Out of scope:** Financial payments — Blanket Run intentionally handles only physical items.

| Status | Milestone |
|:---:|---|
| ✅ | Four role-based dashboards with semantic status badges & live 30-min countdown bar |
| ✅ | Atomic DynamoDB transactions (`TransactWriteCommand`) + optimistic request versioning |
| ✅ | Automated EventBridge claim expiry Lambda (`releaseClaimsLambda.js`) |
| ✅ | Opt-in React Leaflet live tracking with DynamoDB TTL |
| ✅ | Automated concurrency, expiry, and notification test suites |
| ✅ | GitHub Actions backend deployment workflow and successful dry-run validation |
| ✅ | OIDC federation, temporary AWS credentials and least-privilege IAM deployment role |
| ✅ | API Gateway CORS configuration for production and preview |
| 🔜 | Automated integration-test gates and verified production deployment |
| 🔜 | Full end-to-end verification of two-volunteer race + live GPS on hosted AWS build |
| 🔜 | Indexed pickup matching and offline-resilient volunteer retry queue |

## 👨‍💻 Team & Credits

Built for **WeMakeDevs × AWS "Winter Hacks" 2026** (Bharat Builds Tour) by:

- **[Shalini Chaurasiya](https://github.com/Shalini-chaurasiya)**
- **[Siddhant Roy](https://github.com/Sid-LD)**



<div align="center">

<br />

*Every blanket accounted for. Every shelter warmer.* 🧣

</div>
