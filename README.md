# Sarp-Rakshak Lite — Snakebite Emergency Information & Doctor Handover Platform

## 1. Project Overview
**Sarp-Rakshak Lite** is a mobile-first educational snakebite emergency information and doctor-handover web application. It helps a patient or bystander quickly record critical incident details—patient profile, bite date/time, elapsed time, visual snake reference or safely captured photo, GPS/manual location, and a structured danger-sign checklist—and share a standardized handover summary with a receiving medical professional via WhatsApp (`+91 7000038422`).

> **Medical Disclaimer:** Sarp-Rakshak Lite is an educational prototype and information-handover tool. It does **not** diagnose snakebites, confirm snake species, or recommend antivenom or medications. Always transport the patient to a qualified hospital immediately (India Emergency: **112**, Ambulance: **108**).

---

## 2. Features
- **Public Patient / Bystander Access:** No patient account, registration, password, OTP, or login is required. A patient, family member, or bystander enters patient details directly in the emergency form.
- **Snake Reference Image Gallery:** Responsive visual reference cards for *Indian Cobra*, *Common Krait*, *Russell's Viper*, *Saw-scaled Viper*, and *Unknown / Not Identified*, complete with attribution, license information, medical safety warnings, and direct selection into the form.
- **Patient Emergency Form:** Editable patient name, mobile and optional age, incident date/time, live elapsed-time counter, optional snake photo upload (JPEG/PNG/WebP up to 5 MB with preview & remove/change), permission-gated GPS capture with manual address fallback, and a 12-item Doctor's Danger-Sign Checklist.
- **WhatsApp Doctor Handover (`+91 7000038422`):** Validates and saves the case first with a unique sequential Case ID (`SR-YYYY-0001`), opens `https://wa.me/917000038422?text=...` with the structured summary, provides manual photo attachment guidance (plus download/Web Share options), and includes Copy Message and SMS text-only fallbacks.
- **Protected Doctor / Admin Dashboard:** Session-authenticated review panel with search by Case ID or patient mobile number, status filtering (`Submitted`, `Under Review`, `Reviewed`, `Closed`), authenticated photo viewing (`/api/admin/photos/:filename`), and status updates.
- **JSON File Storage with Safe Recovery:** Stores submitted emergency cases in `data/cases.json` using atomic writes and automatic backup recovery if a JSON file is missing or corrupted. No patient login/profile database is maintained.

---

## 3. Technology Stack
- **Frontend:** HTML5, CSS3 (Responsive Mobile-First Grid/Flexbox), Vanilla JavaScript, QRCode.js
- **Backend:** Node.js (v18+), Express.js, `express-session`, `helmet`, `multer`, `dotenv`, `bcryptjs`
- **Database:** Local JSON file storage (`data/cases.json`, `data/centres.json`)

---

## 4. Folder Structure
```text
SarpRakshakLite/
├── config/
│   └── db.js                   # Safe JSON read/write, recovery, and sequential ID generators
├── controllers/
│   ├── adminController.js      # Case search, status updates, authenticated photo serving
│   ├── authController.js       # Doctor/Admin authentication only
│   └── caseController.js       # Emergency case validation and persistence
├── data/
│   ├── cases.json              # Stored emergency cases
│   ├── centres.json            # Emergency helpline reference entries
├── middleware/
│   └── auth.js                 # Admin session guard only
├── public/
│   ├── assets/
│   │   └── snakes/             # Educational SVG diagrams + gallery.json metadata
│   ├── css/
│   │   └── style.css           # Responsive healthcare UI styles
│   ├── js/
│   │   └── app.js              # Client logic, GPS, checklist, WhatsApp handover, admin UI
│   └── index.html              # Main single-page application
├── routes/
│   ├── admin.js                # Protected /api/admin routes
│   ├── auth.js                 # /api/auth endpoints
│   └── cases.js                # /api/cases endpoints with Multer upload validation
├── uploads/
│   └── patient-photos/         # Private uploaded photographs (not publicly served)
├── .env.example                # Environment variable template
├── .gitignore
├── package.json
├── README.md
└── server.js                   # Express server entry point
```

---

## 5. Prerequisites & Installation
- **Node.js 18 or higher** and **npm** installed.

### Windows (PowerShell / Command Prompt)
```powershell
# 1. Extract the ZIP folder and open a terminal inside the extracted folder
cd SarpRakshakLite

# 2. Install dependencies
npm install

# 3. Create your local .env file from .env.example
Copy-Item .env.example .env

# 4. Edit .env in Notepad or VS Code and set a strong SESSION_SECRET and ADMIN_PASSWORD
notepad .env

# 5. Start the server
npm start
```

### macOS / Linux
```bash
cd SarpRakshakLite
npm install
cp .env.example .env
npm start
```

Open **`http://localhost:3000`** in your browser.

---

## 6. Environment Configuration (`.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | HTTP port for the Express server | `3000` |
| `SESSION_SECRET` | Long random string used to sign session cookies | `replace-with-random-64-char-secret` |
| `ADMIN_USERNAME` | Doctor/Admin login username | `doctor` |
| `ADMIN_PASSWORD` | Doctor/Admin login password | `ChangeThisPassword123` |
| `ADMIN_PASSWORD_HASH` | Optional `bcryptjs` hash (overrides `ADMIN_PASSWORD` if set) | `$2a$10$...` |
| `NODE_ENV` | Set to `production` when running behind HTTPS | `development` |

---

## 7. Data Storage, Backup & Recovery
- Emergency submissions are stored in `data/cases.json`. Patient profile registration and storage have been removed.
- Both `/data` and `/uploads` are blocked from public static HTTP access (`403 Forbidden`). Uploaded photos can only be viewed through the authenticated `/api/admin/photos/:filename` route after logging in as Doctor/Admin.
- **Backup:** Periodically copy the `data/` folder and `uploads/patient-photos/` folder to an encrypted backup location.
- **Recovery:** If a JSON file is accidentally corrupted, `config/db.js` automatically saves a timestamped `.bak` copy of the corrupted file and re-initializes a clean structure so the server does not crash.

---

## 8. Security & Production Deployment Limitations
- **Prototype Notice:** Public patient submissions do not verify identity. Anyone can submit a case; use this workflow only when public intake is intended. JSON file storage is designed for local demonstration and educational evaluation.
- **Before Real Clinical Deployment:**
  1. Replace JSON storage with an encrypted relational/document database (e.g., PostgreSQL) with daily automated backups and a formal medical data-retention policy.
  2. Protect the Doctor/Admin account with multi-factor authentication (MFA), rate limiting, and audit logging. Consider abuse protection for the public submission endpoint.
  3. Deploy behind HTTPS (TLS) with `NODE_ENV=production`, a reverse proxy (Nginx/Caddy), rate limiting, and audit logging.

---

## 9. Manual & API Verification Checklist
1. **Health Check:** Visit `http://localhost:3000/health` and confirm `{"status":"running"}`.
2. **Public Patient Submission:** Open `/#emergency`; enter patient name, 10-digit mobile number starting with `6–9`, and optional age directly in the form. No patient login or registration is available or required.
3. **Snake Gallery:** Click any reference card in `#gallery` and verify it populates the dropdown in `#emergency` while keeping uploaded photos separate.
4. **Emergency Submission & WhatsApp Handover:** Fill incident date, time, snake reference, danger signs, and optional photo/location; click **SHARE EMERGENCY DETAILS WITH DOCTOR**; confirm the case is saved in `data/cases.json` with a `SR-YYYY-0001` ID and opens `https://wa.me/917000038422?text=...`.
5. **Doctor/Admin Dashboard:** Log in under `#admin` using `.env` credentials, search by Case ID or mobile number, inspect the authenticated photo, and update the case status. Patient login has been removed; only Doctor/Admin login remains.
