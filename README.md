# CertiSafe Vault – Personal Certificate Manager

CertiSafe Vault is a full-stack **Personal Certificate Management System** built with **React 18 + Vite**, **Java 17 + Spring Boot 3.3.7**, and **MySQL 8.x** (with an H2 development profile).

## Key Features
- **Account Management:** Register, log in, update profile, change password, and delete account using stateless JWT authentication and BCrypt password hashing.
- **Certificate Vault:** Add, view, edit, search, filter (by category, issuer, and expiry), download, and delete personal certificates.
- **Local OCR Auto-Fill:** Extract details from PDF (`pdfjs-dist`) and image/scanned-PDF (`tesseract.js`) files directly in the browser — no paid APIs or external keys required.
- **File Storage:** Secure PDF/JPG/PNG uploads up to 5 MB with magic-byte validation stored in MySQL `LONGBLOB`.
- **Expiry Reminders & Checklist:** Track expiring certificates (30/15/7 days), manage a personal document checklist, and view activity history.
- **Per-User Data Isolation:** Every API endpoint requires a valid JWT and scopes records strictly to the authenticated user.

## Running Locally

### Backend (MySQL profile)
```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE = "mysql"
$env:DB_USERNAME = "certisafe_user"
$env:DB_PASSWORD = "<your-local-mysql-password>"
mvn spring-boot:run
```

For quick local development with H2 (default profile):
```powershell
cd backend
mvn spring-boot:run
```

### Frontend
Copy `.env.example` to `.env`, set `VITE_USE_MOCK_API=false`, then run:
```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Run unit tests with `node --test tests/utils.test.mjs` and production build with `npm run build`.

## REST API Overview
| Endpoint | Description |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Register and log in (returns JWT + user) |
| `GET/PUT/DELETE /api/users/me`, `PUT /api/users/me/password` | Manage account profile & password |
| `GET/POST /api/certificates`, `GET/PUT/DELETE /api/certificates/{id}` | Certificate CRUD |
| `POST/GET /api/certificates/{id}/file` | Upload/download PDF, JPG, PNG (max 5 MB) |
| `GET/POST /api/checklist`, `PUT/DELETE /api/checklist/{id}` | Personal document checklist |
| `GET/PUT /api/settings` | User preferences & reminder settings |
| `GET /api/activity` | Latest 40 account activity entries |

## Security Notes
- Never commit `.env`, `.env.local`, database passwords, or JWT secrets.
- Use `backend/.env.example` and `.env.example` as templates only.
