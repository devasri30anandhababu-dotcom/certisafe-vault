# Security Policy

## Authentication & Authorization
- All endpoints except `/api/auth/**` and `/error` require a valid stateless HS256 JWT bearer token.
- Passwords are hashed using BCrypt and never returned in API responses (`@JsonIgnore`).
- Every certificate, checklist, settings, and activity query is scoped to the authenticated user's ID.

## File Upload Safety
- Uploads are capped at 5 MB (`spring.servlet.multipart.max-file-size=5MB`).
- File types are validated from actual magic bytes (`%PDF`, PNG, JPEG) rather than trusting client-supplied MIME types.
- Uploaded files are stored securely in MySQL `LONGBLOB` and require JWT authentication to download.

## Secrets & Environment Variables
- Never commit `.env`, `.env.local`, `DB_PASSWORD`, `JWT_SECRET`, or `ADMIN_PASSWORD`.
- Supply credentials via environment variables (`SPRING_PROFILES_ACTIVE=mysql`, `DB_USERNAME`, `DB_PASSWORD`).
- Use `backend/.env.example` and `.env.example` as templates only.

## Reporting Issues
If you discover a security vulnerability, avoid posting credentials or personal certificates in public issues and notify the repository maintainer privately.
