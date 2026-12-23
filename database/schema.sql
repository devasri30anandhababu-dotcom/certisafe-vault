-- =====================================================================
-- CertiSafe Vault — MySQL 8.x Database Schema
-- Target: MySQL 8.0 / 8.4 (InnoDB, utf8mb4)
--
-- How to run:
--   MySQL Workbench: File -> Open SQL Script -> Run (Execute)
--   MySQL CLI:       mysql -u root -p < database/schema.sql  
--
-- Matches existing Spring Boot JPA entities in:
--   backend/src/main/java/com/certisafe/Models.java 
-- Plus new tables for browser-only features:
--   exams  (src/pages/Exams.jsx, src/utils/exams.js)
--   drafts (src/pages/Scan.jsx, src/utils/drafts.js) 
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `certisafe`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `certisafe`;

-- ---------------------------------------------------------------------
-- Optional: Create the app database user (matches backend/.env.example)
-- Uncomment and replace the password before running if you want a
-- dedicated non-root user for the Spring Boot backend.
-- ---------------------------------------------------------------------
-- CREATE USER IF NOT EXISTS 'certisafe_user'@'localhost'
--   IDENTIFIED BY 'replace_with_your_local_mysql_password';
-- GRANT ALL PRIVILEGES ON `certisafe`.* TO 'certisafe_user'@'localhost';
-- FLUSH PRIVILEGES;

-- =====================================================================
-- 1. users (JPA entity: Models.User)
-- =====================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id`            BIGINT        NOT NULL AUTO_INCREMENT,
  `email`         VARCHAR(255)  NOT NULL,
  `name`          VARCHAR(255)  NULL,
  `phone`         VARCHAR(255)  NULL DEFAULT '',
  `location`      VARCHAR(255)  NULL DEFAULT '',
  `about`         VARCHAR(255)  NULL DEFAULT '',
  `password_hash` VARCHAR(255)  NULL,
  `role`          VARCHAR(255)  NULL DEFAULT 'user',
  `settings`      VARCHAR(4000) NULL,
  `created_at`    DATETIME(6)   NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Note: Admin account (admin@certisafe.app) is seeded automatically
-- by AdminSeeder.java on first Spring Boot backend startup using BCrypt.

-- =====================================================================
-- 2. certificate (JPA entity: Models.Certificate)
-- =====================================================================
CREATE TABLE IF NOT EXISTS `certificate` (
  `id`             BIGINT        NOT NULL AUTO_INCREMENT,
  `user_id`        BIGINT        NULL,
  `name`           VARCHAR(255)  NULL,
  `holder`         VARCHAR(255)  NULL,
  `issuer`         VARCHAR(255)  NULL,
  `category`       VARCHAR(255)  NULL,
  `issue_date`     VARCHAR(255)  NULL,
  `expiry_date`    VARCHAR(255)  NULL,
  `certificate_id` VARCHAR(255)  NULL,
  `description`    VARCHAR(2000) NULL,
  `no_expiry`      BIT(1)        NOT NULL DEFAULT b'0',
  -- Legacy columns kept for compatibility with existing backend schema
  `verify_code`    VARCHAR(255)  NULL,
  `status`         VARCHAR(255)  NULL DEFAULT 'saved',
  `note`           VARCHAR(255)  NULL DEFAULT '',
  `file_name`      VARCHAR(255)  NULL,
  `file_type`      VARCHAR(255)  NULL,
  `file_size`      BIGINT        NOT NULL DEFAULT 0,
  `file_data`      LONGBLOB      NULL,
  `submitted_at`   DATETIME(6)   NULL,
  `verified_at`    DATETIME(6)   NULL,
  `created_at`     DATETIME(6)   NULL,
  `updated_at`     DATETIME(6)   NULL,
  PRIMARY KEY (`id`),
  KEY `idx_certificate_user_created` (`user_id`, `created_at` DESC),
  KEY `idx_certificate_user_certid_issuer` (`user_id`, `certificate_id`, `issuer`),
  KEY `idx_certificate_verify_code` (`verify_code`),
  CONSTRAINT `fk_certificate_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 3. checklist_item (JPA entity: Models.ChecklistItem)
-- =====================================================================
CREATE TABLE IF NOT EXISTS `checklist_item` (
  `id`        BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`   BIGINT       NULL,
  `label`     VARCHAR(255) NULL,
  `custom`    BIT(1)       NOT NULL DEFAULT b'0',
  `available` BIT(1)       NOT NULL DEFAULT b'0',
  PRIMARY KEY (`id`),
  KEY `idx_checklist_item_user` (`user_id`),
  CONSTRAINT `fk_checklist_item_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 4. activity (JPA entity: Models.Activity)
-- =====================================================================
CREATE TABLE IF NOT EXISTS `activity` (
  `id`      BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT       NULL,
  `type`    VARCHAR(255) NULL,
  `message` VARCHAR(255) NULL,
  `at`      DATETIME(6)  NULL,
  PRIMARY KEY (`id`),
  KEY `idx_activity_user_at` (`user_id`, `at` DESC),
  CONSTRAINT `fk_activity_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 5. exams (New table — matches src/pages/Exams.jsx & src/utils/exams.js)
-- =====================================================================
CREATE TABLE IF NOT EXISTS `exams` (
  `id`          VARCHAR(64)  NOT NULL,
  `user_id`     BIGINT       NOT NULL,
  `name`        VARCHAR(255) NOT NULL,
  `exam_date`   DATE         NULL,
  `exam_time`   VARCHAR(100) NULL,
  `venue`       VARCHAR(255) NULL,
  `roll_number` VARCHAR(100) NULL,
  `created_at`  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at`  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_exams_user_date` (`user_id`, `exam_date`),
  CONSTRAINT `fk_exams_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 6. drafts (New table — matches src/pages/Scan.jsx & src/utils/drafts.js)
-- Stores scanned certificate drafts before they are saved to `certificate`.
-- =====================================================================
CREATE TABLE IF NOT EXISTS `drafts` (
  `id`             VARCHAR(64)  NOT NULL,
  `user_id`        BIGINT       NOT NULL,
  `detected_type`  VARCHAR(100) NULL,
  `extracted_data` JSON         NULL,
  `extracted_text` LONGTEXT     NULL,
  `file_name`      VARCHAR(255) NULL,
  `file_type`      VARCHAR(100) NULL,
  `file_size`      BIGINT       NOT NULL DEFAULT 0,
  `file_data`      LONGBLOB     NULL,
  `saved_at`       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at`     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_drafts_user_saved` (`user_id`, `saved_at` DESC),
  CONSTRAINT `fk_drafts_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verify created tables
SHOW TABLES;
