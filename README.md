# Sasi International Hospital Platform

Full-stack MERN hospital website, real-time online appointment booking system, patient booking-ID portal, and role-based access control (RBAC) admin CMS for **Sasi International Hospital** in Vizianagaram, Andhra Pradesh.

- **Official Website:** https://sasiinternationalhospital.com/
- **Address:** Main Road, Nelimarla Road, Near Ayyappa Swamy Temple, Ayyappa Nagar, Phool Bagh Colony, Vizianagaram, Andhra Pradesh – 535002
- **Appointments:** +91 90594 74225
- **Emergency (24/7):** 08922 242455
- **Hero Headline:** Your Health, Our Priority.
- **Hero Subtitle:** Advanced Healthcare. Compassionate Care. Better Living.
- **Brand Tagline:** Your Health, Our Mission. Your Trust, Our Strength.

## Design & Brand Identity

- **Primary Color:** Medical Blue (`#0877C9`)
- **Secondary Color:** White (`#FFFFFF`)
- **Accent Color:** Teal (`#14B8A6`)
- **Emergency Accent:** Crimson (`#DC2626` — reserved strictly for 24/7 emergency indicators)
- **Localization:** English and Telugu (`EN` / `TE`) UI support
- **Accessibility & UX:** Mobile-first responsive layout, click-to-call actions, WhatsApp integration, embedded Google Maps location, and printable appointment receipts

## Architecture & Repository Layout

```text
sasi-international-hospital-platform/
├── README.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── config/db.js
│       ├── models/index.js
│       ├── middleware/auth.js
│       ├── routes/publicRoutes.js
│       ├── routes/appointmentRoutes.js
│       ├── routes/adminRoutes.js
│       ├── seed/seed.js
│       └── server.js
└── frontend/              # Phase 2–3 (React, TypeScript, Tailwind CSS)
```

## Seeded Departments & Doctors

### Departments (9)
1. Orthopaedics & Trauma Care
2. Paediatrics & Neonatology
3. General Medicine
4. General & Laparoscopic Surgery
5. Cardiology
6. Urology
7. Neurosciences & Neurosurgery
8. Gynaecology & Obstetrics
9. Plastic & Reconstructive Surgery

### Initial Doctors Directory
- **Dr. S. Sasi Bhushana Rao Sasapu** – Managing Director
- **Dr. N. V. Sujatha** – Consultant
- **Dr. Sasidhar** – Consultant
- **Dr. Meghana Subramanyam** – Consultant

## Data Integrity Guardrails

- Never invent or hardcode unverified hospital history, awards, certifications, patient testimonials, doctor qualifications, years of experience, or consultation fees.
- Unconfirmed fields are stored as editable placeholders (`[Pending Verification — Editable in Admin]`) so hospital staff can update them through the Admin CMS without code changes.
- Only admin-verified and published patient testimonials are exposed by the public API.
- Clearly distinguish 24/7 emergency availability from doctor consultation schedules.

## Local Setup (Phase 1 Backend)

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create `backend/.env` from `backend/.env.example` and set:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `ADMIN_SEED_EMAIL`
   - `ADMIN_SEED_PASSWORD`
3. Seed verified hospital config, departments, doctors, and initial admin account:
   ```bash
   npm run seed
   ```
4. Start the API server:
   ```bash
   npm run dev
   ```

## Security & Booking Rules

- **Double-Booking Protection:** Slot availability is gated by staff-configured `scheduleRules` and enforced atomically with a partial unique index on `(doctorId, appointmentDate, timeSlot)` for active statuses (`Pending`, `Confirmed`, `Completed`).
- **Appointment Lifecycle:** `Pending` → `Confirmed` → `Completed` | `Cancelled`.
- **Patient Portal Privacy:** Requires both `bookingId` and matching registered `mobile` number to view records or submit reschedule/cancellation requests.
- **Admin Security:** Passwords are hashed with `bcryptjs`; protected routes require JWT authentication and RBAC role checks (`SUPER_ADMIN`, `STAFF`).
- **Secrets Hygiene:** Never commit `.env`, credentials, or database dumps. Rotate the seeded admin password immediately after first login and configure automated MongoDB backups in production.

## Delivery Roadmap

- **Phase 1 (Backend & Database):** Mongoose models, seed script, auth middleware, public/appointment/admin REST APIs.
- **Phase 2 (Public Frontend & Booking Engine):** Responsive React + TypeScript + Tailwind UI, EN/TE switcher, department/doctor pages, booking wizard, printable receipt.
- **Phase 3 (Patient & Admin Dashboards):** Booking-ID lookup portal, KPI overview, appointment status controls, no-code doctor/department/CMS editors.
