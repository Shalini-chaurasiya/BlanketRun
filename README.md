Blanket Run · Share Warmth. Deliver Hope.
AWS Winter Hacks 2026 · Winter relief logistics

Open Blanket Run · Demo walkthrough · Run locally · Source code
<!-- Add the demo video link alongside the app link when published. -->
A volunteer is carrying 20 blankets when the shelter calls. Another donation just arrived. They now need 12. Where do the other 8 go?

Blanket Run helps donors, collection centres, volunteers and shelters coordinate physical donations. It keeps track of who has the blankets, who still needs them and which items are already promised. That matters when two people volunteer for the same pickup or a shelter changes its request mid-trip.
Demo walkthrough
Use separate browser profiles for the two volunteers. Start with a centre holding 20 verified blankets and a shelter requesting all 20.
Step	Action	What to watch
1	Both volunteers open Available Pickups before either claims the bundle.	Both see the same offer.
2	Both try to claim all 20.	Only one claim should succeed. The centre should show 0 available and 20 reserved.
3	The winning volunteer collects the blankets and opts into location sharing.	The shelter can follow the incoming delivery. Nothing has been marked received yet.
4	The shelter reduces its request to 12.	Eight blankets need reassignment. Those eight are still with the volunteer.
5	Reassign eight to a second eligible shelter requesting eight. Complete the deliveries and confirm receipt.	The first shelter records 12 and the second records 8. The original 20 are accounted for.
If no second shelter needs the items, use the return workflow. The centre should only make returned stock available after physical receipt.

This walkthrough describes expected behavior. The latest frontend production build passed locally. The full two-volunteer scenario and live GPS flow still need verification on the hosted build.
Four roles, one delivery
Role	Dashboard	Main actions
Donor	/donor/dashboard	Choose a collection centre, schedule a drop-off or home pickup, track donations and cancel eligible bookings
Collection centre	/centre/dashboard	Review incoming donations, verify item condition and quantity, record walk-ins, manage stock and review outgoing pickups
Volunteer	/volunteer/dashboard	Find matching stock and shelter needs, claim a pickup, record collection, navigate to a destination and report delivery or return
Shelter	/shelter/dashboard	Publish needs with quantity, priority and deadline, revise requests, track shipments and confirm the actual count received
Users choose a role before registration or login. Registration collects name, email and password. Role-specific details are collected during profile completion. The API uses the authenticated account for authorization. Selecting a role in the browser does not grant access to it.
From pledge to receipt
1. Schedule. The donor selects an item, quantity, condition, centre, date and time. The centre sees an expected donation. Stock stays unchanged.
2. Verify. The centre counts the items and checks their condition. Only usable items enter available stock.
3. Request. The shelter states its total requirement. The service accounts for items already received and reserved.
4. Claim. A volunteer chooses a matching centre and request. The claim reserves stock and records a shipment.
5. Collect. The centre’s reserved count falls when the items leave. The shelter still has an outstanding shipment.
6. Confirm. The volunteer reports delivery. The shelter records the actual received quantity and explains any shortage. Outstanding demand is recalculated.
A home pickup brings pledged items from a donor to a centre. A shelter pickup moves verified stock from a centre to a shelter. Only the second journey draws from available inventory.
Keeping stock accurate
Two volunteers claim the same pickup
Each shelter request carries a version. A claim uses a DynamoDB transaction to update the request, adjust available and reserved stock, and create the centre event. The transaction checks the request version and stock balance before committing.

If two volunteers submit the same version, only one can commit. The other client should receive HTTP 409 Conflict, refresh availability and choose again. The same stock check also protects separate requests competing for the last items at one centre.
A shelter changes its needs mid-route
The shelter can change its target without silently releasing items a volunteer is carrying. The service recalculates demand using these quantities.
need      = cancelled ? 0 : max(0, required - received)
remaining = max(0, need - reserved)
excess    = max(0, reserved - need)
The centre and the shelter count different things. Once a volunteer collects a bundle, it leaves the centre’s reserved stock. It still counts toward the shelter’s incoming quantity until the delivery is resolved. That distinction prevents a second volunteer from filling the same need while the first is on the road.
Location sharing and notifications
- Volunteer — Start sharing for an assigned trip and grant browser location permission. Keep the sharing screen open. Leaving it or hiding the tab stops sharing.
- Donor — Follow the assigned volunteer during a claimed home pickup.
- Shelter — Follow the assigned volunteer while a delivery is in transit.
- Dashboards — Poll for notifications and refresh operational data so users can see changes across roles.
The tracking design uses browser geolocation, React Leaflet and a latest-location record in DynamoDB. It samples about every 15 seconds and treats locations older than 45 seconds as stale. Use HTTPS or localhost for testing. A map position is an update from the volunteer’s device, not proof of delivery.
How AWS fits together
```mermaid
flowchart TD
    A[React app on AWS Amplify] -->|HTTPS and JWT| B[Amazon API Gateway]
    B --> C[Express on AWS Lambda]
    C -->|Conditional writes and transactions| D[(Amazon DynamoDB)]
    C -->|Password reset| E[SMTP via Nodemailer]
    F[Volunteer browser geolocation] -->|Opt-in updates| A
```
Component	Responsibility
AWS Amplify Hosting	Builds the Vite frontend from GitHub and serves the React app
Amazon API Gateway	Routes HTTP requests to the backend
AWS Lambda	Runs Express through serverless-http with the lambda.handler entry point
Amazon DynamoDB	Stores users, donations, stock, centre events, shelter requests, notifications and tracking records
Frontend · React 19, Vite, Tailwind CSS, React Router, Axios, Lucide, Leaflet and React Leaflet
Backend · Node.js, Express, AWS SDK for JavaScript v3, JWT, bcryptjs and Nodemailer
<details>
<summary>API routes by feature</summary>Base path	Purpose
/api/auth	Registration, sign-in, current session and password recovery
/api/users	Role selection and profiles
/api/donations	Donation scheduling and history
/api/home-pickups	Donor-to-centre pickups
/api/inventory	Centre stock and activity
/api/requests	Shelter needs and receipt confirmation
/api/pickups	Volunteer claims, deliveries, returns and reassignment
/api/notifications	Dashboard alerts
/api/tracking	Active trips and location sharing
</details>Run locally
Prerequisites
- Git, Node.js and npm. Node.js 22.12+ or a compatible newer release is recommended for the Vite frontend.
- Java 21 and DynamoDB Local.
- Optional SMTP credentials for password reset emails.
The examples use Windows PowerShell. Run project commands from the repository root unless a step changes directories.
1. Clone and install
git clone https://github.com/Shalini-chaurasiya/BlanketRun.git
Set-Location BlanketRun
npm ci --prefix backend
npm ci --prefix frontend
2. Configure the backend
Create backend/.env using backend/.env.example as the starting point if present. Replace the placeholder values below. Generate a private JWT secret with the following command.
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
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

Check the database target before creating tables. Inspect backend/config/dynamodb.js for the local endpoint and environment variable names used by your checkout. For local development, the SDK client should point to http://localhost:8000 with a region such as ap-south-1 and dummy local credentials. Use the same settings for the scripts and server. If the endpoint is missing, the SDK may target AWS instead.
3. Configure the frontend
Create frontend/.env.
VITE_API_URL=http://localhost:5000/api
Keep the /api suffix. The Axios client adds route paths such as /auth/login. Use the actual port from the backend startup log if it differs. Keep secrets out of all VITE_ variables.
4. Start DynamoDB Local in terminal 1
Open PowerShell in the extracted folder containing DynamoDBLocal.jar.
java "-Djava.library.path=./DynamoDBLocal_lib" -jar DynamoDBLocal.jar -sharedDb -port 8000
Keep this terminal running. Start it from the same directory each time to reuse the local database.
5. Create tables and start Express in terminal 2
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
Use the matching script names in your checkout. Check each table and its secondary indexes against its creation script. A script that skips existing tables may leave an older table without a required index. Add missing indexes without deleting existing records.

Open the health endpoint. A successful response confirms that Express is running. Verify database access separately through the table check and an authenticated request.
6. Start React in terminal 3
Set-Location frontend
npm run dev
Open Blanket Run locally. If Vite selects another port, update FRONTEND_URL and restart the backend.
Before deploying
1. Create the cloud tables and indexes from the current scripts in the same region as Lambda. Use the Lambda execution role for database access. Remove local endpoint overrides and dummy credentials.
2. Set the backend table variables, JWT secret and FRONTEND_URL in Lambda. For email recovery, configure SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.
3. Package the backend with production dependencies and lambda.js at the archive root. Exclude local environment files. Update Lambda separately from the frontend deployment.
4. Set Amplify’s app root to frontend, build command to npm run build and output directory to dist. Set VITE_API_URL to the API Gateway invoke URL including the appropriate stage and /api suffix.
5. Check direct navigation to dashboard and password reset links. Test the walkthrough with separate accounts. Verify that an unrelated user cannot see a volunteer’s location and that sharing stops when the trip ends.
Scope and next steps
Blanket Run handles physical winter essentials through home pickup and centre drop-off. It does not process payments. The next engineering priorities are automated tests for simultaneous claims, indexed pickup matching at larger scale and clearer recovery when a volunteer loses connectivity.
Credits
Shalini Chaurasiya · GitHub

AI-assisted development used ChatGPT and GitHub Copilot for planning, implementation and debugging.
