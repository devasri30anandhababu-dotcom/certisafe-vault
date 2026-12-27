# CertiSafe Vault — Database ER Diagram & Table Reference

This document summarizes the MySQL 8.x schema backing the CertiSafe Vault Spring Boot backend.

```mermaid
erDiagram
    USERS ||--o{ CERTIFICATE : owns
    USERS ||--o{ CHECKLIST_ITEM : tracks
    USERS ||--o{ ACTIVITY : logs

    USERS {
        BIGINT id PK
        VARCHAR email UK "NOT NULL"
        VARCHAR name
        VARCHAR phone
        VARCHAR location
        VARCHAR about
        VARCHAR password_hash "BCrypt"
        VARCHAR role "default: user"
        VARCHAR settings "JSON string (4000 chars)"
        DATETIME created_at
    }

    CERTIFICATE {
        BIGINT id PK
        BIGINT user_id FK "Owner user ID"
        VARCHAR name
        VARCHAR holder
        VARCHAR issuer
        VARCHAR category
        VARCHAR issue_date "YYYY-MM-DD"
        VARCHAR expiry_date "YYYY-MM-DD or empty"
        VARCHAR certificate_id
        VARCHAR description "max 2000 chars"
        BIT no_expiry
        VARCHAR file_name
        VARCHAR file_type "PDF / PNG / JPEG"
        BIGINT file_size
        LONGBLOB file_data "up to 5 MB"
        DATETIME created_at
        DATETIME updated_at
    }

    CHECKLIST_ITEM {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR label
        BIT custom
        BIT available
    }

    ACTIVITY {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR type
        VARCHAR message
        DATETIME at
    }
```

## Notes
- `certificate.file_data` uses `LONGBLOB` to support uploads up to the configured 5 MB Spring multipart limit.
- Legacy verification columns are preserved in existing schemas to avoid destructive migrations, and are ignored in REST JSON responses (`@JsonIgnore`).
- Development uses the default `h2` profile; production/local MySQL uses `SPRING_PROFILES_ACTIVE=mysql` with credentials supplied via environment variables.
