# MediSlot – Clinic Appointment Booking System

**ITUE301 – Advanced Web Development Frameworks | Practical Examination (Set B)**

MediSlot is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) healthcare clinic appointment booking and consultation workflow system. Patients can register, browse doctors with live availability and consultation fees, book in-person or video consultations (with automatic 20% video discount), filter and cancel bookings, while doctors can toggle availability and progress appointments through clinical workflow stages.

---

## 1. Technology Stack

**Frontend:**
- React.js 18 with Vite
- JavaScript (ES Modules)
- React Router DOM v6
- React Context API (`AuthContext`) & `useState`
- `React.lazy` and `Suspense` (code-split `DoctorPanel`)
- Fetch API (`services/api.js`)
- Responsive CSS3 & Lucide React icons

**Backend:**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JWT (`jsonwebtoken`) with 1-hour expiry
- `bcrypt` password hashing
- `node-cache` (in-memory caching with 60s TTL)
- Node.js `EventEmitter` (asynchronous background SMS reminder listener)

---

## 2. Project Folder Structure

```text
/frontend
  /src
    /components
      NavBar.jsx
      AppointmentCard.jsx
      ProtectedRoute.jsx
      LoadingSpinner.jsx
    /pages
      LoginPage.jsx
      RegisterPage.jsx
      BookAppointmentPage.jsx
      MyAppointmentsPage.jsx
      DoctorPanel.jsx
    /context
      AuthContext.jsx
    /services
      api.js
    App.jsx
    main.jsx
    styles.css
  .env.example
  package.json
  vite.config.js

/backend
  /config
    db.js
  /models
    User.js
    Doctor.js
    Appointment.js
  /middleware
    requestLogger.js
    authGuard.js
    authorize.js
    validateAppointment.js
  /routes
    authRoutes.js
    doctorRoutes.js
    appointmentRoutes.js
  /controllers
    authController.js
    doctorController.js
    appointmentController.js
  /events
    appointmentEvents.js
  /listeners
    reminderListener.js
  /scripts
    seedDoctors.js
  server.js
  package.json

/scripts
  auto-commit.ps1

README.md
.env.example
.gitignore
```

---

## 3. Environment Configuration

Copy `.env.example` to `backend/.env` (or root `.env`) and configure your values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_secure_random_secret
PORT=5000
```

For the frontend, copy `frontend/.env.example` to `frontend/.env` if customizing the API URL:

```env
VITE_API_URL=http://localhost:5000
```

> **Security Note:** `.env` files, `node_modules`, and `dist/` build artifacts are excluded via `.gitignore` and must never be committed.

---

## 4. MongoDB Connection and Setup

1. Ensure MongoDB Community Server (or MongoDB Atlas) is running locally on `127.0.0.1:27017`.
2. Verify `MONGO_URI` in `backend/.env` points to `mongodb://127.0.0.1:27017/medislot`.
3. Mongoose models created:
   - `User` (`timestamps: true`, `password` hidden via `select: false`, `role` enum `patient | doctor | admin`)
   - `Doctor` (`timestamps: true`, `consultationFee` 100–5000, `isAvailable` boolean)
   - `Appointment` (`timestamps: true`, compound partial unique index `{ doctorId: 1, date: 1, timeSlot: 1 }` for active statuses, and `{ patientId: 1, date: -1 }`)

### Double-Booking Prevention Strategy & Limitations
MediSlot stores appointment dates normalized to midnight UTC and uses a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` restricted to non-cancelled statuses (`booked`, `checked-in`, `in-consultation`, `completed`). Under concurrent requests for the same slot, MongoDB atomically allows one insert and rejects duplicates with error code `11000` (mapped to HTTP `409 Conflict`), while still permitting cancelled slots to be booked again. **Limitation:** This guarantees single-document slot uniqueness on standalone MongoDB instances without requiring a replica set for multi-document ACID transactions, though multi-collection atomic operations (e.g., simultaneous billing + booking) would require a MongoDB replica set with transactions.

---

## 5. Backend Installation and Startup

```bash
cd backend
npm install
node scripts/seedDoctors.js
node server.js
```

You can also start the backend with:

```bash
npm start
```

The Express API starts on `http://localhost:5000`.

---

## 6. Frontend Installation and Startup

```bash
cd frontend
npm install
npm run dev
```

The React Vite app starts on `http://localhost:5173`.

---

## 7. Doctor Seeding & Secure Test Accounts

Run the seed script from `/backend`:

```bash
node scripts/seedDoctors.js
```

This seeds 4 doctors (including 1 unavailable doctor) and creates demo test accounts strictly through the CLI script. **No public endpoint exists to register doctors or admins** (`POST /api/v1/auth/register` ignores any client-supplied role and always creates `patient` accounts).

| Role | Email | Password |
|---|---|---|
| Patient | `patient@medislot.com` | `Patient@123` |
| Doctor | `doctor@medislot.com` | `Doctor@123` |

To create another doctor account securely for testing, add a user entry with `role: 'doctor'` in `backend/scripts/seedDoctors.js` (hashed with `bcrypt`) and re-run `node scripts/seedDoctors.js` locally, or insert a bcrypt-hashed record directly via `mongosh`.

---

## 8. REST API Endpoints

| # | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| 1 | `POST` | `/api/v1/auth/register` | Public | Register a new patient (ignores any supplied `role`) |
| 2 | `POST` | `/api/v1/auth/login` | Public | Verify credentials and issue 1-hour JWT (`{ id, role }`) |
| 3 | `GET` | `/api/v1/doctors` | Public | List all doctors & fees (`node-cache` 60s TTL, `X-Cache` header) |
| 4 | `PATCH` | `/api/v1/doctors/:id` | Doctor only | Toggle `isAvailable` and invalidate `doctors:all` cache |
| 5 | `POST` | `/api/v1/appointments` | Patient only | Validate slot, compute server fee, create booking, emit reminder |
| 6 | `GET` | `/api/v1/appointments/my` | Patient only | Get logged-in patient's appointments sorted newest first |
| 7 | `PATCH` | `/api/v1/appointments/:id/cancel` | Owner (Patient) | Cancel a `booked` appointment (`403` if not owner, `400` if not `booked`) |
| 8 | `PATCH` | `/api/v1/appointments/:id/status` | Doctor only | Progress status strictly: `booked → checked-in → in-consultation → completed` |

*(Additional clinic queue endpoint `GET /api/v1/appointments` restricted to `doctor` role powers the Doctor Panel appointment list.)*

---

## 9. Authentication Instructions

1. Call `POST /api/v1/auth/login` with `{ "email": "...", "password": "..." }`.
2. Copy the returned `token` (JWT valid for 1 hour, containing `{ id, role }`).
3. Pass the header on protected requests:
   ```http
   Authorization: Bearer <your_jwt_token>
   ```
4. Missing, invalid, or expired tokens return `401 Unauthorized`. Unauthorized roles return `403 Forbidden`.

---

## 10. Richardson Maturity Model (RMM)

MediSlot achieves **Richardson Maturity Model Level 2** because it exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) paired with standard HTTP verbs (`GET`, `POST`, `PATCH`) rather than tunneling actions through a single endpoint. It also returns semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) for every outcome, without implementing Level 3 HATEOAS hypermedia links.

---

## 11. Lazy Loading & Bundle Size Comparison

`DoctorPanel` is code-split using `React.lazy(() => import('./pages/DoctorPanel'))` and `<Suspense fallback={<LoadingSpinner label="Loading doctor tools…" />}>`.

| Build State | Main JS Bundle (`index-*.js`) | Separate `DoctorPanel` Chunk | Total Build Output Note |
|---|---|---|---|
| Before Lazy Loading | `201.30 kB` (gzip: `62.60 kB`) | None (bundled in main JS) | `vite build` produced 1 JS bundle |
| After Lazy Loading | `197.14 kB` (gzip: `62.12 kB`) | `DoctorPanel-CSzad6sn.js` (`5.55 kB`, gzip: `2.08 kB`) | `DoctorPanel` split into its own chunk |

### How to Capture Evidence
1. **Separate `DoctorPanel` chunk in build output:** Run `cd frontend && npm run build` and screenshot the terminal showing `dist/assets/DoctorPanel-*.js` emitted separately from `dist/assets/index-*.js`.
2. **DevTools Network Tab (Slow 3G):**
   - Run `npm run preview` (or `npm run dev`), open Chrome DevTools → **Network** tab, set throttling to **Slow 3G**, filter by **JS**, log in as a doctor (`doctor@medislot.com`), and navigate to `/doctor`.
   - Capture the `"Loading doctor tools…"` fallback and the separate `DoctorPanel-*.js` network request triggered only when `/doctor` loads.

---

## 12. Cache Performance Measurement (`node-cache`)

`GET /api/v1/doctors` caches the doctor list under key `doctors:all` with `TTL = 60` seconds and returns `X-Cache: MISS` (MongoDB query) or `X-Cache: HIT` (cached response). Updating a doctor via `PATCH /api/v1/doctors/:id` deletes `doctors:all`.

Measured against the configured MongoDB Atlas cluster (`medislot` database, over 3 fresh MISS calls and 3 consecutive HIT calls):

| Request | Response Time |
|---|---|
| MISS 1 | `55.79 ms` |
| MISS 2 | `60.27 ms` |
| MISS 3 | `60.84 ms` |
| **Average MISS** | **`58.97 ms`** |
| HIT 1 | `4.52 ms` |
| HIT 2 | `2.76 ms` |
| HIT 3 | `1.28 ms` |
| **Average HIT** | **`2.85 ms`** |

### How to Measure in Postman or Thunder Client
1. Clear or wait 60s (or toggle a doctor via `PATCH /api/v1/doctors/:id`) so the cache is cold.
2. Send `GET http://localhost:5000/api/v1/doctors` 3 times after cold resets and record the response time and `X-Cache: MISS` header.
3. Immediately send 3 more `GET` requests within 60s and record the response time and `X-Cache: HIT` header, then compute the averages.

---

## 13. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

If three Express instances run behind a load balancer, in-memory `node-cache` becomes inconsistent because toggling a doctor on Instance A only deletes `doctors:all` in Instance A while Instances B and C continue serving stale data. Similarly, an in-process `EventEmitter` only triggers listeners inside the instance that received the HTTP request, offering no shared or durable background processing across restarts or workers, and concurrent booking requests routed to different instances can race on the same slot. To scale cleanly, keep backend instances stateless and use a shared **Redis** cache (with centralized invalidation), a durable **message queue** (such as BullMQ/Redis or RabbitMQ) for reminder jobs, and **MongoDB atomic partial unique indexes or multi-document transactions** to enforce slot uniqueness at the database layer.

---

## 14. GitHub Repository & Automatic 20-Minute Checkpoints

- **Repository:** `https://github.com/Neel-gorasiya/-itue301-exam-24CS026-A.git`
- **Branch:** `main`

Start the automatic 20-minute (1200-second) commit & push script in a separate PowerShell terminal from the repository root and keep it running throughout the examination:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1
```

- **Stop safely:** Press `Ctrl+C` in that terminal.
- **Manual checkpoint & verify latest commit:**
  ```bash
  git add -A
  git commit -m "chore: manual checkpoint"
  git push origin main
  git log -1 --oneline
  ```

---

## 15. Final PDF Report Screenshot Checklist

- [ ] `MyAppointmentsPage` showing `AppointmentCard`s, status badges, `VIDEO` badge, and active filters.
- [ ] Postman `POST /api/v1/appointments` returning `201 Created` with server-generated `appointmentNo` and fee.
- [ ] Postman double-booking `POST /api/v1/appointments` for the same doctor, date, and slot returning `409 Conflict`.
- [ ] Terminal output of `npm run build` showing separate `DoctorPanel-*.js` chunk.
- [ ] Chrome DevTools **Network** tab on **Slow 3G** showing lazy loading of `DoctorPanel` chunk.
- [ ] Postman/Thunder Client response headers showing `X-Cache: MISS` and `X-Cache: HIT`.
- [ ] Backend terminal console showing `[POST] [/api/v1/appointments] [201]` logged **before** `[REMINDER] done`.
- [ ] MongoDB Compass showing the saved `appointments` document (with midnight UTC `date`, `appointmentNo`, and server `fee`).
