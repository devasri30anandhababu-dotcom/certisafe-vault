# CertiSafe – Personal Digital Certificate Management

A React + Vite frontend for storing, organising, tracking and sharing personal certificates.
This build runs entirely in the browser: data is kept in `localStorage`, and no API keys or paid services are used.
 
## Run it 

```bash 
npm install
npm run dev
```

Open http://localhost:5173. Other commands: `npm run build` (production build), `npm run preview`.

**Quick start:** on the log-in page choose **Try the demo account** (`demo@certisafe.app` / `Demo@1234`), which comes with 11 sample certificates. Or register a new account, which starts empty (the dashboard offers to load sample data).

## Stack

React 18, Vite, JavaScript, React Router DOM 6, Lucide React, plain CSS, `qrcode` (offline QR generation).

## What is included

| Area | Route |
| --- | --- |
| Landing page | `/` |
| Log in, register, forgot password | `/login`, `/register`, `/forgot-password` |
| Dashboard | `/dashboard` |
| My certificates (grid/list, search, filter, sort) | `/certificates` |
| Upload and edit | `/certificates/new`, `/certificates/:id/edit` |
| Certificate detail and file preview | `/certificates/:id` |
| Verification (QR/link and by certificate ID) | `/verification` |
| Public verification page (from QR/link) | `/verify/:code` |
| Missing-document checklist | `/checklist` |
| Expiry reminders and settings | `/reminders` |
| Profile, password, privacy, account | `/settings` |

## About verification

Verification in this demo is **simulated**. A certificate is never presented as authentic: every verification screen says statuses come from the demo and that no issuer has confirmed them. The "Demo tools" section on a certificate lets you simulate an issuer reply. In production, the *Verified* status must only be set when the issuer (or an issuer-authorised service) confirms the record through the backend.

## Project structure

```
src/
  components/   reusable UI (Button, Modal, Field, badges, charts, QR, previews)
  pages/        one file per screen
  layouts/      PublicLayout, AuthLayout, AppLayout (sidebar shell)
  context/      Auth, Data, Toast, Confirm providers
  hooks/        filters, file preview loading, document title, localStorage state
  services/     data access layer (the only place that touches storage or the API)
  utils/        dates, validators, formatting, constants
  styles/       global.css (design tokens and all styles)
  assets/       static assets
```

## Connecting the Spring Boot backend later

All persistence goes through `src/services/`. Pages and components never call `localStorage` or `fetch` directly.

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` and `VITE_USE_MOCK_API=false`.
2. `services/apiClient.js` already sends `Authorization: Bearer <jwt>` and handles 401 responses.
3. Replace the body of each function in `authService.js` and `dataService.js` with the matching call. Suggested endpoints:

| Service function | Endpoint |
| --- | --- |
| `login`, `register` | `POST /auth/login`, `POST /auth/register` |
| `getCurrentUser`, `updateProfile`, `changePassword` | `GET/PUT /users/me`, `PUT /users/me/password` |
| `loadAll` | `GET /certificates`, `GET /checklist`, `GET /settings`, `GET /activity` |
| `createCertificate`, `updateCertificate` | `POST /certificates` (multipart), `PUT /certificates/{id}` |
| `deleteCertificate` | `DELETE /certificates/{id}` |
| `setVerification` | `POST /certificates/{id}/verification` |
| `verifyByCertificateId` | `GET /certificates/lookup?certificateId=` |
| `findPublicByCode` | `GET /public/verify/{code}` (no auth) |

Store uploaded files in server-side storage and return a signed URL for previews instead of the base64 data URLs used here.

## Demo limitations

- Data and files live in your browser. Large files may exceed `localStorage` limits; the app then keeps the preview for the current session only and tells you.
- Passwords are hashed in the browser for the demo. Real security comes from the backend.
- Email reminders and password-reset emails are UI only.
- The shareable link works on the device where the data lives; a backend makes it work for anyone.
