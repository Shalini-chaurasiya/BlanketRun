<div align="center">

# 🧣 Blanket Run

### Share Warmth. Deliver Hope.

**Real-time coordination of physical winter donations between donors, collection centres, volunteers and shelters.**

![AWS Winter Hacks 2026](https://img.shields.io/badge/AWS%20Winter%20Hacks-2026-FF9900?logo=amazonaws&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-frontend-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![DynamoDB](https://img.shields.io/badge/Amazon-DynamoDB-4053D6?logo=amazondynamodb&logoColor=white)
![Serverless](https://img.shields.io/badge/AWS-Lambda%20%2B%20API%20Gateway-FF9900?logo=awslambda&logoColor=white)

[🚀 Live App](#) · [🎬 Demo Walkthrough](#demo-walkthrough) · [⚙️ Run Locally](#run-locally) · [💻 Source Code](https://github.com/Shalini-chaurasiya/BlanketRun)

</div>

---

## The Problem

> A volunteer is carrying **20 blankets** when the shelter calls. Another donation just arrived, and they now need only **12**. Where do the other **8** go?

Winter relief breaks down in the gaps between people: two volunteers promise the same pickup, a shelter revises its request mid-trip, or stock is counted twice. **Blanket Run** closes those gaps. It tracks who holds the items, who still needs them and what is already promised, so no blanket is double-booked or lost on the road.

## Highlights

| | Feature | Why it matters |
|---|---|---|
| 🔒 | **Conflict-safe claiming** | DynamoDB transactions and request versioning guarantee only one volunteer wins a claim. The other gets `409 Conflict`. |
| 📦 | **Accurate stock accounting** | Available, reserved, in-transit and received counts are tracked separately, so the same item is never promised twice. |
| 🔄 | **Mid-route request changes** | Shelters can revise needs without silently releasing items a volunteer is already carrying. |
| 📍 | **Opt-in live tracking** | Volunteers choose to share location. Only the donor or shelter on that trip can follow it. |
| 👥 | **Four role-based dashboards** | Donor, collection centre, volunteer and shelter, each with its own workflow. |
| ☁️ | **Fully serverless on AWS** | Amplify Hosting, API Gateway, Lambda and DynamoDB. |

---

## Demo Walkthrough

Use **separate browser profiles** for the two volunteers. Start with a centre holding **20 verified blankets** and a shelter requesting **all 20**.

| Step | Action | What to watch |
|:---:|---|---|
| 1 | Both volunteers open **Available Pickups** before either claims the bundle. | Both see the same offer. |
| 2 | Both try to claim all 20. | Only one claim succeeds. The centre shows **0 available, 20 reserved**. |
| 3 | The winning volunteer collects the blankets and opts into location sharing. | The shelter can follow the incoming delivery. Nothing is marked received yet. |
| 4 | The shelter reduces its request to **12**. | Eight blankets need reassignment. They are still with the volunteer. |
| 5 | Reassign the eight to a second eligible shelter requesting eight. Complete both deliveries and confirm receipt. | Shelter A records **12**, Shelter B records **8**. All 20 are accounted for. |

If no second shelter needs the items, use the **return workflow**. The centre only makes returned stock available after physical receipt.

> **Verification status:** The latest frontend production build passed locally. The full two-volunteer scenario and live GPS flow still need verification on the hosted build.

---

## Four Roles, One Delivery

| Role | Dashboard | Main actions |
|---|---|---|
| 🎁 **Donor** | `/donor/dashboard` | Choose a collection centre, schedule a drop-off or home pickup, track donations, cancel eligible bookings |
| 🏢 **Collection centre** | `/centre/dashboard` | Review incoming donations, verify condition and quantity, record walk-ins, manage stock, review outgoing pickups |
| 🚚 **Volunteer** | `/volunteer/dashboard` | Find matching stock and shelter needs, claim a pickup, record collection, navigate, report delivery or return |
| 🏠 **Shelter** | `/shelter/dashboard` | Publish needs with quantity, priority and deadline, revise requests, track shipments, confirm the actual count received |

Users choose a role before registering or logging in. Registration collects name, email and password, and role-specific details are collected during profile completion. **The API authorizes from the authenticated account. Selecting a role in the browser does not grant access to it.**

---

## From Pledge to Receipt

```mermaid
flowchart LR
    A["1. Schedule<br/>Donor pledges"] --> B["2. Verify<br/>Centre counts and checks"]
    B --> C["3. Request<br/>Shelter states need"]
    C --> D["4. Claim<br/>Volunteer reserves stock"]
    D --> E["5. Collect<br/>Items leave the centre"]
    E --> F["6. Confirm<br/>Shelter records actual count"]
```

1. **Schedule.** The donor selects item, quantity, condition, centre, date and time. The centre sees an *expected* donation. Stock is unchanged.
2. **Verify.** The centre counts the items and checks their condition. Only usable items enter available stock.
3. **Request.** The shelter states its total requirement. The service accounts for items already received and reserved.
4. **Claim.** A volunteer chooses a matching centre and request. The claim reserves stock and records a shipment.
5. **Collect.** The centre's reserved count falls when the items leave. The shelter still has an outstanding shipment.
6. **Confirm.** The volunteer reports delivery. The shelter records the *actual* quantity received and explains any shortage. Outstanding demand is recalculated.

There are two distinct journeys. A **home pickup** brings pledged items from a donor to a centre. A **shelter pickup** moves verified stock from a centre to a shelter. Only the second draws from available inventory.

---

## Keeping Stock Accurate

### Two volunteers claim the same pickup

Each shelter request carries a **version**. A claim runs as a single **DynamoDB transaction** that:

1. checks the request version and the stock balance,
2. updates the request,
3. moves stock from *available* to *reserved*, and
4. creates the centre event.

If two volunteers submit the same version, only one can commit. The other client receives **HTTP `409 Conflict`**, refreshes availability and chooses again. The same stock check also protects *separate* requests competing for the last items at one centre.

### A shelter changes its needs mid-route

The service recalculates demand with these rules:

```text
need      = cancelled ? 0 : max(0, required - received)
remaining = max(0, need - reserved)
excess    = max(0, reserved - need)
```

The centre and the shelter count different things:

| Perspective | What it counts |
|---|---|
| **Centre** | Once a volunteer collects a bundle, it leaves the centre's *reserved* stock. |
| **Shelter** | The same bundle still counts as *incoming* until delivery is resolved. |

This distinction stops a second volunteer from filling a need the first volunteer is already on the road to meet. When `excess > 0`, the volunteer reassigns the surplus to another shelter or returns it to the centre.

---

## Location Sharing and Notifications

| Who | What they can do |
|---|---|
| **Volunteer** | Start sharing for an assigned trip and grant browser location permission. Keep the sharing screen open. Leaving it or hiding the tab stops sharing. |
| **Donor** | Follow the assigned volunteer during a claimed home pickup. |
| **Shelter** | Follow the assigned volunteer while a delivery is in transit. |
| **Dashboards** | Poll for notifications and refresh operational data so changes show up across roles. |

**How tracking works:** browser Geolocation, React Leaflet and a latest-location record in DynamoDB. Location is sampled about every **15 seconds**, and a position older than **45 seconds** is treated as stale. Use HTTPS or `localhost` when testing.

> A map position is an update from the volunteer's device. It is **not** proof of delivery.

---

## Architecture

### How AWS fits together

```mermaid
flowchart TB
    U([Platform user]) --> AMP["AWS Amplify Hosting<br/>React + Vite app"]
    AMP -->|"HTTPS /api"| APIGW["Amazon API Gateway"]
    APIGW --> LAM["AWS Lambda<br/>Express via serverless-http"]
    LAM --> DDB[("Amazon DynamoDB")]
```

| Component | Responsibility |
|---|---|
| **AWS Amplify Hosting** | Builds the Vite frontend from GitHub and serves the React app |
| **Amazon API Gateway** | Routes HTTP requests to the backend |
| **AWS Lambda** | Runs Express through `serverless-http` with the `lambda.handler` entry point |
| **Amazon DynamoDB** | Stores users, donations, stock, centre events, shelter requests, notifications and tracking records |

### Code map

```mermaid
flowchart LR
    subgraph Web["Web app (React)"]
        R["App.jsx<br/>router"] --> W1["center/ · auth/ · shelter/<br/>VolunteerDashboard"]
        H["usePickups · useRequirements<br/>useInventory"] --> API["api.js<br/>Axios client"]
    end

    subgraph Back["Backend (Express)"]
        APP["app.js"] --> RT["authRoutes · userRoutes · profileRoutes<br/>inventoryRoutes · pickupRoutes<br/>requirementRoutes"]
        RT --> MW["authMiddleware.js<br/>access control"]
        RT --> CT["authController · userController<br/>profileController · inventoryController<br/>pickupController · requirementController"]
        CT --> DB["dynamodb.js"]
    end

    API -->|requests| APP
```

The frontend's `AuthContext.jsx` manages the signed-in session. On the backend, `authMiddleware.js` is applied across the user, profile, inventory, pickup and requirement routes.

### Full system diagram

The diagram below shows every component and how the web app, backend, donation operations and identity layers connect. Click it to view at full size.

<a href="docs/architecture-diagram.png">
  <img src="docs/architecture-diagram.png" alt="Blanket Run full system architecture diagram showing the web app, backend and storage, donation operations, and identity and profiles" width="100%">
</a>

*Generated with [GitDiagram](https://gitdiagram.com/Shalini-chaurasiya/BlanketRun).*

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, React Router, Axios, Lucide, Leaflet, React Leaflet |
| **Backend** | Node.js, Express, AWS SDK for JavaScript v3, JWT, bcryptjs, Nodemailer |
| **Cloud** | AWS Amplify Hosting, Amazon API Gateway, AWS Lambda, Amazon DynamoDB |

---

## Run Locally

### Prerequisites

- Git, Node.js and npm. **Node.js 22.12+** (or a compatible newer release) is recommended for the Vite frontend.
- **Java 21** and [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html).
- *(Optional)* SMTP credentials for password reset emails.

The examples use **Windows PowerShell**. Run commands from the repository root unless a step changes directories.

### 1. Clone and install

```powershell
git clone https://github.com/Shalini-chaurasiya/BlanketRun.git
Set-Location BlanketRun
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure the backend

Create `backend/.env`, using `backend/.env.example` as a starting point if present. First generate a private JWT secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Then fill in the file, replacing the placeholder:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=REPLACE_WITH_THE_GENERATED_SECRET
JWT_EXPIRES_IN=1d

USERS_TABLE=BlanketRunUsers
INVENTORY_TABLE=BlanketRunInventory
CENTRE_EVENTS_TABLE=BlanketRunCentreEvents
REQUESTS_TABLE=BlanketRunRequests
DONATIONS_TABLE=BlanketRunDonations
NOTIFICATIONS_TABLE=BlanketRunNotifications
TRACKING_TABLE=BlanketRunTracking
```

> ⚠️ **Check the database target before creating tables.** Inspect `backend/config/dynamodb.js` for the local endpoint and environment variable names used by your checkout. For local development the SDK client should point to `http://localhost:8000` with a region such as `ap-south-1` and dummy local credentials. Use the same settings for the scripts and the server. If the endpoint is missing, the SDK may target **real AWS** instead.

### 3. Configure the frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Keep the `/api` suffix, because the Axios client appends route paths such as `/auth/login`. Use the actual port from the backend startup log if it differs. **Never put secrets in `VITE_` variables.**

### 4. Start DynamoDB Local (terminal 1)

Open PowerShell in the extracted folder containing `DynamoDBLocal.jar`:

```powershell
java "-Djava.library.path=./DynamoDBLocal_lib" -jar DynamoDBLocal.jar -sharedDb -port 8000
```

Keep this terminal running. Start it from the same directory each time to reuse the local database.

### 5. Create tables and start Express (terminal 2)

```powershell
Set-Location backend
Get-ChildItem ./scripts

node scripts/createUsersTable.js
node scripts/createInventoryTables.js
node scripts/createRequestsTable.js
node scripts/createDonationsTable.js
node scripts/createNotificationsTable.js
node scripts/createTrackingTable.js

node testDB.js
npm run dev
```

Use the script names that match your checkout. Compare each table and its secondary indexes against its creation script. A script that skips existing tables may leave an older table without a required index. Add the missing indexes **without deleting existing records**.

Open the health endpoint to confirm Express is running. Verify database access separately with the table check and an authenticated request.

### 6. Start React (terminal 3)

```powershell
Set-Location frontend
npm run dev
```

Open the app at `http://localhost:5173`. If Vite picks another port, update `FRONTEND_URL` and restart the backend.

---

## Deploying to AWS

- [ ] Create the cloud tables and indexes from the current scripts, in the **same region as Lambda**.
- [ ] Use the **Lambda execution role** for database access. Remove local endpoint overrides and dummy credentials.
- [ ] Set the table variables, `JWT_SECRET` and `FRONTEND_URL` in Lambda. For email recovery, also set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`.
- [ ] Package the backend with **production dependencies only** and `lambda.js` at the archive root. Exclude local environment files. Update Lambda separately from the frontend deployment.
- [ ] In Amplify, set the **app root** to `frontend`, the **build command** to `npm run build` and the **output directory** to `dist`.
- [ ] Set `VITE_API_URL` to the API Gateway invoke URL, including the stage and the `/api` suffix.
- [ ] Check direct navigation to dashboard and password reset links.
- [ ] Test the walkthrough with separate accounts. Verify that an unrelated user cannot see a volunteer's location and that sharing stops when the trip ends.

---

## Scope and Roadmap

**In scope:** physical winter essentials moved through home pickup and centre drop-off. **Out of scope:** payments. Blanket Run does not process money.

**Next engineering priorities**

- [ ] Automated tests for simultaneous claims
- [ ] Indexed pickup matching for larger scale
- [ ] Clearer recovery when a volunteer loses connectivity
- [ ] Verify the full two-volunteer scenario and live GPS flow on the hosted build

---

## Credits

Built by **[Shalini Chaurasiya](https://github.com/Shalini-chaurasiya) || Siddhant Roy (https://github.com/Sid-LD)** for **AWS Winter Hacks 2026**.

AI-assisted development: ChatGPT and GitHub Copilot were used for planning, implementation and debugging.

<div align="center">

*Every blanket accounted for. Every shelter warmer.* 🧣

</div>
