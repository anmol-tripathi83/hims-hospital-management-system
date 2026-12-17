
# MediCore HIMS — Hospital Information Management System

A responsive, role-aware full-stack Hospital Information Management System (HIMS) MVP supporting the end-to-end patient journey: **Patient Registration (Auto-UHID) → OPD Appointment Booking → Doctor Consultation & Prescription → IPD Admission & Atomic Bed Allocation → Itemized Billing & Payments → Balance-Gated Discharge & Bed Release**.

---

## Live Deployment & Reviewer Credentials

* **Live Frontend URL:** `https://hims-hospital-portal.onrender.com` 
* **Live Backend API URL:** `https://hims-backend-api.onrender.com/api` 
* **Health Check:** `https://hims-backend-api.onrender.com/api/health`
* **Live Demo Video** `https://drive.google.com/file/d/1DFLjXUUzCaL_8QpURMvn_MTF0EbvMBSl/view?usp=sharing`

### Reviewer Demo Credentials (Seeded Accounts)

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@hims.demo` | `Password@123` | Full access: Doctors/Staff management, Bed creation, OPD/IPD, Billing, Audited Discharge Override |
| **Reception** | `reception@hims.demo` | `Password@123` | Patient registration, OPD booking, IPD admission & bed allocation, Billing & payment collection, Discharge |
| **Doctor (Cardiology)** | `dr.sharma@hims.demo` | `Password@123` | View OPD queue, record symptoms/diagnosis/notes/prescriptions, view inpatient & discharge records |
| **Doctor (General Med)** | `dr.priya@hims.demo` | `Password@123` | View OPD queue, record consultations & prescriptions |

**Note:** All Already diplayed on login page to ease login process.

---

## Chosen Tech Stack

* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons
* **Backend:** Node.js, Express.js, TypeScript, Zod (request schema validation), JWT (`jsonwebtoken`), `bcryptjs`
* **Database:** MongoDB Atlas with Mongoose ODM
* **Deployment:** Render (Web Service + Static Site)

### Optional: Docker Support
Production `Dockerfile`s are included in `backend/` and `frontend/` for optional containerized deployment (the live demo on Render uses Render's Node Web Service and Static Site runtimes directly).

---

## Key Features & Business Rules Enforced

1. **Role-Based Access Control (RBAC):** JWT authentication protecting both React routes and Express API endpoints (`ADMIN`, `RECEPTION`, `DOCTOR`).
2. **Patient Registration & Longitudinal History:** Auto-generates unique sequential UHIDs (`UHID-YYYY-XXXX`), supports search by UHID/name/phone, and aggregates appointment, consultation, admission, billing, and discharge history on one profile screen.
3. **OPD Appointments:** Tracks statuses (`Booked`, `Confirmed`, `Checked-in`, `Completed`, `Cancelled`) and blocks duplicate non-cancelled bookings for the same doctor, date, and time slot.
4. **Doctor Consultations:** Captures symptoms, diagnosis, visit notes, advice, and multi-item electronic prescriptions (`Rx`), automatically marking the appointment `Completed`.
5. **IPD Admission & Atomic Bed Locking:** Uses atomic MongoDB updates (`findOneAndUpdate` on `status: 'Available'`) so two concurrent requests cannot assign the same bed; prevents admitting an already-admitted patient.
6. **Itemized Billing & Payments:** Supports `Consultation`, `Room/Bed`, `Procedure`, `Lab`, `Pharmacy`, and `Other` charge lines with automatic subtotal, discount, tax, grand total, and balance calculation (`Unpaid`, `Partially Paid`, `Paid`).
7. **Discharge Validation & Audited Admin Override:** Blocks discharge if an admission has no bill or a non-zero balance, unless an `ADMIN` explicitly authorizes an override with a mandatory audit reason. Releases the bed back to `Available` upon discharge.

---

## Local Development Setup

### Prerequisites
* Node.js v20+ and npm
* A MongoDB Atlas cluster URI

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update MONGO_URI and JWT_SECRET inside backend/.env
npm run seed
npm run dev
```
Backend runs at http://localhost:5000.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api inside frontend/.env
npm run dev
```
Frontend runs at http://localhost:5173.

## Environment Variables
### backend/.env
- PORT: Server port (default 5000)
- NODE_ENV: development or production
- MONGO_URI: MongoDB Atlas connection string
- JWT_SECRET: Secret key for signing JWT tokens
- JWT_EXPIRES_IN: Token lifetime (e.g., 7d)
- CLIENT_URL: Frontend origin URL for CORS (e.g., http://localhost:5173 or Render frontend URL)

### frontend/.env
- VITE_API_URL: Base URL of backend API (e.g., http://localhost:5000/api)

## Key API Endpoints
* **Authentication:** All protected endpoints require the header `Authorization: Bearer <jwt_token>`.
* **Standard HTTP Status Codes:** `200` OK, `201` Created, `400` Validation / Business Rule Error, `401` Unauthorized, `403` Forbidden (Role Restriction), `404` Not Found, `409` Conflict (Duplicate Slot / Occupied Bed).

| Module | Method | Endpoint | Allowed Roles | Query Params / Body Highlights | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **System** | `GET` | `/api/health` | Public | — | Check backend API and server health status |
| **Auth** | `POST` | `/api/auth/login` | Public | `{ email, password }` | Authenticate user credentials and return JWT token |
| **Auth** | `GET` | `/api/auth/me` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Retrieve currently authenticated user profile |
| **Auth** | `POST` | `/api/auth/logout` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Terminate active client session |
| **Users** | `GET` | `/api/auth/users` | `ADMIN` | — | List all staff portal accounts and roles |
| **Users** | `POST` | `/api/auth/users` | `ADMIN` | `{ name, email, password, role, doctorId? }` | Create a new staff user account |
| **Users** | `PATCH` | `/api/auth/users/:id/status` | `ADMIN` | — | Activate or deactivate a staff user account |
| **Doctors** | `GET` | `/api/doctors` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?department`, `?search`, `?activeOnly` | List doctor profiles, specialities, and time slots |
| **Doctors** | `GET` | `/api/doctors/:id` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Fetch single doctor profile by ID |
| **Doctors** | `POST` | `/api/doctors` | `ADMIN` | `{ name, email, phone, department, speciality, consultationFee, createLoginAccount?, password? }` | Create a new doctor profile (and optional login) |
| **Doctors** | `PUT` | `/api/doctors/:id` | `ADMIN` | Partial doctor fields | Update doctor details, fees, or active status |
| **Patients** | `GET` | `/api/patients` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?search` (UHID, name, or phone) | Search and list registered patients |
| **Patients** | `GET` | `/api/patients/:id` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Get full patient profile with appointment, consultation, admission, billing, and discharge history |
| **Patients** | `POST` | `/api/patients` | `ADMIN`, `RECEPTION` | `{ fullName, age, gender, phone, address, emergencyContact, ... }` | Register a new patient with auto-generated `UHID` |
| **Patients** | `PUT` | `/api/patients/:id` | `ADMIN`, `RECEPTION` | Partial patient fields | Update patient demographics or emergency contact |
| **Appointments** | `GET` | `/api/appointments` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?status`, `?date`, `?doctorId`, `?patientId`, `?search` | List and filter OPD appointments |
| **Appointments** | `POST` | `/api/appointments` | `ADMIN`, `RECEPTION` | `{ patientId, doctorId, appointmentDate, timeSlot, reason }` | Book an OPD appointment (blocks duplicate doctor + date + slot) |
| **Appointments** | `PATCH` | `/api/appointments/:id/status` | `ADMIN`, `RECEPTION`, `DOCTOR` | `{ status }` (`Booked`, `Confirmed`, `Checked-in`, `Completed`, `Cancelled`) | Update OPD appointment status |
| **Consultations** | `GET` | `/api/consultations` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?patientId`, `?doctorId` | List recorded clinical consultations |
| **Consultations** | `GET` | `/api/consultations/appointment/:appointmentId` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Fetch consultation notes for a specific appointment |
| **Consultations** | `POST` | `/api/consultations` | `ADMIN`, `DOCTOR` | `{ appointmentId, symptoms, diagnosis, notes, advice, prescription[] }` | Save/update consultation & prescription (`Rx`) and mark appointment `Completed` |
| **Beds** | `GET` | `/api/beds` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?status`, `?type`, `?wardName` | List all hospital wards, rooms, and bed statuses |
| **Beds** | `POST` | `/api/beds` | `ADMIN` | `{ wardName, roomNumber, bedNumber, type, dailyRate }` | Add a new hospital bed |
| **Beds** | `PATCH` | `/api/beds/:id/status` | `ADMIN`, `RECEPTION` | `{ status }` (`Available`, `Cleaning`, `Maintenance`) | Update non-occupied bed status |
| **Admissions** | `GET` | `/api/admissions` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?status` (`Admitted`, `Discharged`), `?search` | List IPD admissions and inpatient details |
| **Admissions** | `GET` | `/api/admissions/:id` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Fetch single IPD admission record |
| **Admissions** | `POST` | `/api/admissions` | `ADMIN`, `RECEPTION` | `{ patientId, doctorId, bedId, department, reason }` | Admit patient and atomically lock an `Available` bed as `Occupied` |
| **Billing** | `GET` | `/api/bills` | `ADMIN`, `RECEPTION`, `DOCTOR` | `?paymentStatus`, `?patientId`, `?search` | List itemized patient bills and balances |
| **Billing** | `GET` | `/api/bills/:id` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Get itemized bill breakdown and recorded payments |
| **Billing** | `POST` | `/api/bills` | `ADMIN`, `RECEPTION` | `{ patientId, admissionId?, items[], discount, taxRate }` | Create itemized bill and compute subtotal, tax, and grand total |
| **Billing** | `POST` | `/api/bills/:id/items` | `ADMIN`, `RECEPTION` | `{ category, description, quantity, unitPrice }` | Append a charge line item to an existing bill and recalculate totals |
| **Billing** | `POST` | `/api/bills/:id/payments` | `ADMIN`, `RECEPTION` | `{ amount, mode, reference }` | Record a payment settlement (`Unpaid` $\rightarrow$ `Partially Paid` $\rightarrow$ `Paid`) |
| **Discharge** | `GET` | `/api/discharges` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | List all completed patient discharges |
| **Discharge** | `GET` | `/api/discharges/preview/:admissionId` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Preview final bill, outstanding balance, and discharge clearance |
| **Discharge** | `POST` | `/api/discharges` | `ADMIN`, `RECEPTION`, `DOCTOR` | `{ admissionId, finalDiagnosis, summary, advice, followUpDate?, adminOverride?, overrideReason? }` | Finalize discharge (enforces zero balance or audited `ADMIN` override) and release bed to `Available` |
| **Dashboard** | `GET` | `/api/dashboard` | `ADMIN`, `RECEPTION`, `DOCTOR` | — | Fetch summary KPI cards, today's OPD schedule, active IPD admissions, and pending bills |

## Assumptions & Known Limitations (48-Hour MVP Scope)
- **Demo Data Only:** All patient records, clinical notes, and billing rates are fictional sample data created for evaluation.
- **No Real Payment Gateway:** Payment modes (UPI, Cash, Card, Bank Transfer, Insurance) record manual settlement entries without third-party payment gateway integration.
- **Manual Room Charge Quantity:** Room/bed days are entered as itemized quantity lines on the bill rather than computed automatically by a midnight cron job.
- **Third-Party Libraries Disclosure:** Built using React, Express, Mongoose, Zod, Tailwind CSS, and Lucide Icons.

## Third-Party Services & AI Disclosure

### Engineering Ownership
All stack decisions (MongoDB Atlas + Mongoose, TypeScript, Vite/React/Tailwind, `ADMIN`/`RECEPTION`/`DOCTOR` RBAC), repository management, database provisioning and seeding (`hims_db`), environment/secret configuration, phase-wise local build verification, Render deployment setup, live browser/network debugging, end-to-end workflow testing, and walkthrough recording were driven and validated by the author.

### AI-Assisted Development
* **Tool:** Google Gemini
* **Scope of Material Assistance:** Used as a pair-programming assistant to accelerate this 48-hour MVP by drafting phase-wise planning, initial TypeScript scaffolding and generated code across backend modules (Mongoose schemas, Express controllers/routes, auth middleware) and frontend views (React pages, layouts, and API client), troubleshooting TypeScript/Render production build and CORS/URI configuration issues, and structuring the `README.md` and API endpoint table.
* **Validation:** Generated modules were integrated step-by-step, compiled with `tsc`/Vite builds, tested against live MongoDB Atlas data via API and browser flows, and verified across the full 8-step patient journey before submission.

### Templates, Libraries & Cloud Services
* **Project Template:** Vite `react-ts` starter (`create-vite`)
* **Core Open-Source Packages:** Express, Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, CORS, Morgan, React, React Router, Axios, Tailwind CSS, Lucide Icons, TypeScript, and `tsx` (exact versions locked in `backend/package.json` and `frontend/package.json`).
* **Optional Container Configs:** `backend/Dockerfile` and `frontend/Dockerfile` (`node:22-alpine`, `nginx:alpine`) are provided as optional build templates; the live deployment runs directly on Render's Node Web Service and Static Site runtimes.
* **Infrastructure & Hosting:** MongoDB Atlas (fictional demo database), GitHub (source control), Render (backend API & frontend hosting), and Google Drive (walkthrough video).