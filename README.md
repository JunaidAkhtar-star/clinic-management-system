# MediCare+ — Smart Clinic Management System

**MediCare+** is a centralized, full-stack, role-based digital healthcare management platform designed to streamline complete clinic and hospital operations — from front-desk registration and OPD queues to physician EMR, pharmacy inventory, diagnostic pathology, 24/7 emergency triage, billing, analytics, and the patient portal.

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Environment Variables (`.env`)](#environment-variables-env)
5. [Getting Started & Running Locally](#getting-started--running-locally)
6. [User Roles, Access Control & Demo Credentials](#user-roles-access-control--demo-credentials)
7. [Dashboards & Functional Modules](#dashboards--functional-modules)
8. [End-to-End Interconnected Workflows](#end-to-end-interconnected-workflows)
9. [API Endpoints Reference](#api-endpoints-reference)
10. [Security, RBAC & Audit Logging](#security-rbac--audit-logging)

---

## System Architecture

```text
MediCare+ Web Platform (React + TypeScript + Tailwind CSS)
  ├── Authentication & RBAC Route Guards (src/App.tsx, src/utils/permissions.ts)
  ├── Unified Presentation Shell (Sidebar, Header, Global Search, Notifications, AI Copilot)
  ├── Shared Reactive State & Workflow Engine (src/context/ClinicContext.tsx)
  └── Express REST API & Persistent Data Store (server/index.js → server/data/db.json)
```

All 7 role dashboards share **one unified healthcare theme** and operate on a **single interconnected data store** so actions in one department immediately update downstream departments, billing, notifications, and audit logs.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, React Router v7, Tailwind CSS v4, Lucide React icons, Recharts (Bar, Line, Area, Pie charts)
- **Build Tool:** Vite 6
- **Backend & Persistence:** Node.js + Express (`server/index.js`) with JSON file persistence (`server/data/db.json`) and client `localStorage` fallback caching
- **Visual Assets:** Custom healthcare photography in `public/images/`

---

## Project Structure

```text
clinic-management-system/
├── .env                          # Environment configuration
├── .env.example                  # Template environment file
├── package.json                  # Scripts and dependencies
├── vite.config.ts                # Vite + Tailwind + /api proxy to :3001
├── index.html                    # Entry HTML with Inter, Plus Jakarta Sans & JetBrains Mono
├── public/
│   └── images/                   # Healthcare photography for login & all dashboards
├── server/
│   ├── index.js                  # Express API + production static dist/ server
│   ├── seedData.js               # Realistic interconnected clinic seed dataset
│   └── data/db.json              # Auto-generated persistent database file
└── src/
    ├── App.tsx                   # Router & ProtectedRoute RBAC guards
    ├── main.tsx                  # React entry point
    ├── index.css                 # Tailwind v4 & print stylesheet rules
    ├── types/clinic.ts           # TypeScript interfaces for all clinic entities
    ├── utils/permissions.ts      # Role metadata, navigation & path permissions
    ├── context/ClinicContext.tsx # Global state, API sync & cross-module workflows
    ├── components/
    │   ├── ui/CommonUI.tsx       # StatCard, HeroBanner, DataTable, Modal, Print Modal, Toasts
    │   ├── layout/
    │   │   ├── DashboardLayout.tsx
    │   │   └── GlobalSearchModal.tsx
    │   └── ai/AIAssistantWidget.tsx
    └── pages/
        ├── LoginPage.tsx
        ├── ProfilePage.tsx
        ├── AccessDeniedPage.tsx
        ├── admin/AdminDashboard.tsx
        ├── reception/ReceptionDashboard.tsx
        ├── doctor/DoctorDashboard.tsx
        ├── pharmacy/PharmacyDashboard.tsx
        ├── lab/LabDashboard.tsx
        ├── emergency/EmergencyDashboard.tsx
        └── patient/PatientPortal.tsx
```

---

## Environment Variables (`.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3001` | Port for the Express API and production web server |
| `NODE_ENV` | `production` | Runtime environment (`development` or `production`) |
| `VITE_APP_NAME` | `MediCare+` | Application brand name |
| `VITE_APP_TAGLINE` | `Smart Clinic Management System` | Subtitle branding |
| `VITE_API_BASE_URL` | `http://localhost:3001` | Backend API base URL |
| `DB_STORAGE_PATH` | `server/data/db.json` | Persistent JSON store path |
| `DEFAULT_CURRENCY_SYMBOL` | `$` | Currency symbol for billing & reports |
| `DEFAULT_TAX_RATE_PERCENT` | `5` | Default billing tax percentage |
| `SESSION_TIMEOUT_MINS` | `60` | Configured session timeout in minutes |

---

## Getting Started & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Development Mode (Express API + Vite HMR)
Runs the Express API on `http://localhost:3001` and Vite dev server on `http://localhost:5173` (proxying `/api/*` to `:3001`):
```bash
npm run dev
```

### 3. Production Build & Live Server
Builds the TypeScript & Vite bundle into `dist/` and serves both the frontend and API from `http://localhost:3001`:
```bash
npm run build
npm start
```

---

## User Roles, Access Control & Demo Credentials

All account credentials are loaded by `server/index.js` and `server/seedData.js` from the `.env` file (default password: **`Password@123`**). Sign in on `/login` using any role's username or email and password:

| Role | Username | Email | Linked ID | Home Route |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin@medicareplus.org` | `STF-2002` | `/admin` |
| **Receptionist** | `reception` | `reception@medicareplus.org` | `STF-2003` | `/reception` |
| **Doctor** | `doctor` | `doctor@medicareplus.org` | `DOC-1001` | `/doctor` |
| **Pharmacist** | `pharmacist` | `pharmacy@medicareplus.org` | `STF-2004` | `/pharmacy` |
| **Lab Technician** | `lab` | `lab@medicareplus.org` | `STF-2005` | `/lab` |
| **Emergency Staff** | `emergency` | `emergency@medicareplus.org` | `STF-2006` | `/emergency` |
| **Patient** | `patient` | `patient@medicareplus.org` | `UHID-2026-0001` | `/patient` |

Direct URL navigation to unauthorized role routes is blocked by `ProtectedRoute` + `canAccessPath()` in `src/App.tsx`, displaying the RBAC **Access Restricted** screen.

---

## Dashboards & Functional Modules

- **Admin (`/admin`):** Unified Overview, Clinic Management (Add/Edit/Activate/Deactivate), User & Admin RBAC Management, Analytics, Reports & Audit Logs (Daily/Weekly/Monthly + CSV Export), Staff Management & Attendance, Doctor Management (`DOC-*`), Branch & Department Management, Emergency KPIs, Master & System Settings.
- **Reception (`/reception`):** Overview, 11-field Patient Registration with auto `UHID-2026-XXXX` & DOB-to-Age calculation, Appointment Scheduling & Confirmation, OPD Queue & Token Generation (`T-XXX`), Billing & Partial/Full Payment Collection (`Cash`/`Card`/`UPI`/`Online`) with Printable Invoices, Notifications, Emergency Quick Intake.
- **Doctor (`/doctor`):** Overview, My Schedule & Live Availability Toggle, Patient Queue, Patient Medical History, EMR / Consultation (vitals with auto BMI, diagnosis, treatment plan, auto-billing), Prescription Builder & Printable Rx, Lab Requests, Follow-Ups, Emergency Consultation Quick Action.
- **Pharmacy (`/pharmacy`):** Overview, Medicine Catalog, Stock & Batch Adjustments + Stock Movement Logs, Expiry Management (Expired & Expiring Soon <= 60 days), Received Prescriptions, Dispensing Counter (auto-deducts stock & generates Pharmacy Invoice), Suppliers & Purchase Orders, Stock/Reorder Reports.
- **Laboratory (`/lab`):** Overview, Test Catalog (`TST-*` with reference ranges & units), Test Requests, Sample Collection (`SMP-*`), Test Result Entry (`Normal`/`Abnormal`/`Critical`), Report Verification & Printable Lab Reports, Lab Billing, Category Analytics.
- **Emergency Management (`/emergency`):** Overview, Emergency Registration (Permanent or Temporary `TMP-2026-XXX` UHID + Identity Verification & Record Merging), Triage (`RED`/`ORANGE`/`YELLOW`/`GREEN`), Color-Coded Queue, Emergency Consultation & STAT Lab Orders, Emergency Billing, Ambulance Fleet Dispatch, Ward/ER/ICU Bed Grid, External Referrals & Handover, Emergency Reports.
- **Patient Portal (`/patient`):** Overview, Self-Service Appointment Booking & Cancellation, Medical Records & BP/Pulse Trend Chart, Printable Prescriptions, Printable Lab Reports, Billing & Online Payment Modal, Notifications, Doctor/Clinic Star-Rating Feedback.

---

## End-to-End Interconnected Workflows

1. **Standard OPD & Consultation Workflow:**
   - Reception registers patient → generates permanent `UHID-2026-XXXX` → books appointment (`APT-*`) → checks in patient & issues token (`T-*`).
   - Doctor picks patient from OPD Queue → records vitals, diagnosis & EMR (`CON-*`) → marks visit Completed → automatically creates Consultation Invoice (`INV-*`).
2. **Prescription & Pharmacy Dispensing Workflow:**
   - Doctor creates `RX-*` from live Pharmacy catalog → Pharmacist receives notification → verifies & dispenses `RX-*` → stock deducts automatically, `StockLog` records movement, low-stock alert triggers if below reorder level, and Pharmacy `INV-*` is generated.
3. **Laboratory Diagnostic Workflow:**
   - Doctor (or Emergency) orders test (`LAB-*`) → Lab Technician collects sample (`SMP-*`) → enters test result & Normal/Abnormal/Critical flag → verifies & approves report → Doctor & Patient receive notifications and printable report access.
4. **Emergency Triage & Temporary UHID Merge Workflow:**
   - Reception or Emergency registers arrival with Temporary UHID (`TMP-2026-XXX`) → Triage assigns `RED`/`ORANGE`/`YELLOW`/`GREEN`, ER bed, and doctor → once identity is verified, **Verify & Merge UHID** converts `TMP-*` to a permanent `UHID-2026-XXXX` across patient registry, emergency cases, lab orders, and invoices.

---

## API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/db` | Fetch complete clinic database state |
| `PUT` | `/api/db` | Persist updated clinic database state to `server/data/db.json` |
| `POST` | `/api/auth/login` | Authenticate user by email/username & password |
| `POST` | `/api/reset` | Reset `server/data/db.json` back to clean demonstration seed data |

---

## Security, RBAC & Audit Logging

- **Role-Based Route Guards:** Enforced via `canAccessPath(role, pathname)` on every route.
- **Audit Trail:** Patient registrations, temporary UHID merges, appointments, EMR saves, prescriptions, pharmacy dispensing, lab approvals, payments, emergency triage, and admin changes append timestamped entries to `auditLogs`.
- **Global Search (`Ctrl+K`) & AI Copilot:** Both respect the active user's role permissions; the AI Copilot explicitly declines unauthorized data access and independent clinical diagnosis/prescribing requests.
- **Database Reset:** Super Admin & Admin users can restore the demonstration database at any time via **Profile & Security → Reset Demo Database**.
