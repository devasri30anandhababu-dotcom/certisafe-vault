# CertiSafe Backend

Spring Boot 3.3.7 REST API for the **CertiSafe Personal Certificate Manager** (Java 17+, Spring Security JWT, Spring Data JPA, MySQL 8.x / H2).

## Running Locally

### Default H2 Development Profile
```powershell
mvn spring-boot:run
```
Runs at `http://localhost:8080/api` using `./data/certisafe`.

### MySQL 8.x Profile
Set database credentials via environment variables (never commit real passwords):
```powershell
$env:SPRING_PROFILES_ACTIVE = "mysql"
$env:DB_USERNAME = "certisafe_user"
$env:DB_PASSWORD = "<your-local-password>"
mvn spring-boot:run
```
See `backend/.env.example` for optional overrides (`DB_URL`, `DB_DDL_AUTO`).

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `h2` | Active Spring profile (`h2` or `mysql`) |
| `DB_URL` | `jdbc:mysql://localhost:3306/certisafe?...` | MySQL JDBC URL (`mysql` profile) |
| `DB_USERNAME` | `certisafe_user` | MySQL username (`mysql` profile) |
| `DB_PASSWORD` | *(required for mysql)* | MySQL password |
| `DB_DDL_AUTO` | `update` | Hibernate schema mode (`update` or `validate`) |
| `JWT_SECRET` | dev-only default | Secret key for HS256 JWT signing |
| `ADMIN_PASSWORD` | dev-only default | Initial password for seeded admin account |

## REST API Endpoints

### Auth (public)
- `POST /api/auth/register` — `{ name, email, password }` -> `{ token, user }`
- `POST /api/auth/login` — `{ email, password }` -> `{ token, user }`

### Account & Settings (JWT required)
- `GET /api/users/me` — current user profile
- `PUT /api/users/me` — update profile (`{ name, email, phone, location, about }`)
- `PUT /api/users/me/password` — change password (`{ current, next }`)
- `DELETE /api/users/me` — delete account and all owned records
- `GET /api/settings`, `PUT /api/settings` — user preferences JSON

### Certificates & Files (JWT required)
- `GET /api/certificates` — list user certificates (newest first)
- `GET /api/certificates/{id}` — get single certificate
- `POST /api/certificates` — create certificate metadata
- `PUT /api/certificates/{id}` — update certificate metadata
- `DELETE /api/certificates/{id}` — delete certificate and file
- `POST /api/certificates/{id}/file` — upload PDF, JPG, or PNG (max 5 MB, magic-byte checked)
- `GET /api/certificates/{id}/file` — download stored file bytes

### Checklist & Activity (JWT required)
- `GET /api/checklist`, `POST /api/checklist`
- `PUT /api/checklist/{id}`, `DELETE /api/checklist/{id}`
- `GET /api/activity` — latest 40 activity entries

## Security Notes
- All endpoints except `/api/auth/**` and `/error` require `Authorization: Bearer <jwt>`.
- Every user can access, update, download, and delete only their own records.
- CORS allows `http://localhost:5173` and `http://localhost:5174` via `app.cors-origin`.
