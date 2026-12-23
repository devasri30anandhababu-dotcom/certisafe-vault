# CertiSafe Backend (Java 17, Spring Boot, Spring Security JWT, H2)

Run: `mvn spring-boot:run` -> http://localhost:8080/api
Admin: admin@certisafe.app / Admin@1234 (set ADMIN_PASSWORD and JWT_SECRET before deploying).

- POST /api/auth/register, /api/auth/login
- GET, PUT, DELETE /api/users/me; PUT /api/users/me/password {current,next}
- GET, POST /api/certificates; GET, PUT, DELETE /api/certificates/{id}
- POST, GET /api/certificates/{id}/file; POST /api/certificates/{id}/submit
- PUT /api/admin/certificates/{id}/verification {status,note} (admin only)
- GET, POST /api/checklist; PUT, DELETE /api/checklist/{id}
- GET, PUT /api/settings; GET /api/activity
- GET /api/public/verify/{code} (no login)
