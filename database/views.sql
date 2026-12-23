-- =====================================================================
-- CertiSafe Vault — MySQL 8.x Reporting Views
-- Run after database/schema.sql
-- =====================================================================

USE `certisafe`;

-- ---------------------------------------------------------------------
-- 1. v_expiring_certificates
--    Parses ISO expiry_date strings from `certificate` and classifies
--    each record against the app reminder windows (30, 15, 7 days).
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW `v_expiring_certificates` AS
SELECT
  c.`id`,
  c.`user_id`,
  c.`name`,
  c.`holder`,
  c.`issuer`,
  c.`category`,
  c.`certificate_id`,
  STR_TO_DATE(NULLIF(c.`issue_date`, ''), '%Y-%m-%d') AS `issue_date`,
  STR_TO_DATE(NULLIF(c.`expiry_date`, ''), '%Y-%m-%d') AS `expiry_date`,
  c.`no_expiry`,
  CASE
    WHEN c.`no_expiry` = b'1' OR NULLIF(c.`expiry_date`, '') IS NULL THEN NULL
    ELSE DATEDIFF(STR_TO_DATE(c.`expiry_date`, '%Y-%m-%d'), CURDATE())
  END AS `days_until_expiry`,
  CASE
    WHEN c.`no_expiry` = b'1' OR NULLIF(c.`expiry_date`, '') IS NULL THEN 'no_expiry'
    WHEN DATEDIFF(STR_TO_DATE(c.`expiry_date`, '%Y-%m-%d'), CURDATE()) < 0 THEN 'expired'
    WHEN DATEDIFF(STR_TO_DATE(c.`expiry_date`, '%Y-%m-%d'), CURDATE()) <= 7 THEN 'expiring_7d'
    WHEN DATEDIFF(STR_TO_DATE(c.`expiry_date`, '%Y-%m-%d'), CURDATE()) <= 15 THEN 'expiring_15d'
    WHEN DATEDIFF(STR_TO_DATE(c.`expiry_date`, '%Y-%m-%d'), CURDATE()) <= 30 THEN 'expiring_30d'
    ELSE 'valid'
  END AS `expiry_state`,
  c.`file_name`,
  c.`file_size`,
  c.`updated_at`
FROM `certificate` c;

-- ---------------------------------------------------------------------
-- 2. v_checklist_progress
--    Per-user document checklist completion counts and percentage.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW `v_checklist_progress` AS
SELECT
  u.`id` AS `user_id`,
  u.`email`,
  COUNT(ci.`id`) AS `total_items`,
  COALESCE(SUM(CASE WHEN ci.`available` = b'1' THEN 1 ELSE 0 END), 0) AS `completed_items`,
  COALESCE(SUM(CASE WHEN ci.`available` = b'0' THEN 1 ELSE 0 END), 0) AS `missing_items`,
  CASE
    WHEN COUNT(ci.`id`) = 0 THEN 0.00
    ELSE ROUND(
      (SUM(CASE WHEN ci.`available` = b'1' THEN 1 ELSE 0 END) * 100.0) / COUNT(ci.`id`),
      2
    )
  END AS `completion_pct`
FROM `users` u
LEFT JOIN `checklist_item` ci ON ci.`user_id` = u.`id`
GROUP BY u.`id`, u.`email`;

-- ---------------------------------------------------------------------
-- 3. v_upcoming_exams
--    Upcoming exams within the next 14 days (matches src/utils/exams.js).
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW `v_upcoming_exams` AS
SELECT
  e.`id`,
  e.`user_id`,
  e.`name`,
  e.`exam_date`,
  e.`exam_time`,
  e.`venue`,
  e.`roll_number`,
  DATEDIFF(e.`exam_date`, CURDATE()) AS `days_until_exam`
FROM `exams` e
WHERE e.`exam_date` IS NOT NULL
  AND DATEDIFF(e.`exam_date`, CURDATE()) BETWEEN 0 AND 14;

-- ---------------------------------------------------------------------
-- 4. v_user_vault_summary
--    High-level dashboard metrics per user.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW `v_user_vault_summary` AS
SELECT
  u.`id` AS `user_id`,
  u.`name`,
  u.`email`,
  u.`role`,
  (SELECT COUNT(*) FROM `certificate` c WHERE c.`user_id` = u.`id`) AS `certificate_count`,
  (SELECT COUNT(*) FROM `certificate` c WHERE c.`user_id` = u.`id` AND c.`file_name` IS NOT NULL) AS `certificates_with_file`,
  (SELECT COALESCE(SUM(c.`file_size`), 0) FROM `certificate` c WHERE c.`user_id` = u.`id`) AS `total_file_bytes`,
  (SELECT COUNT(*) FROM `v_expiring_certificates` v WHERE v.`user_id` = u.`id` AND v.`expiry_state` = 'expired') AS `expired_count`,
  (SELECT COUNT(*) FROM `v_expiring_certificates` v WHERE v.`user_id` = u.`id` AND v.`expiry_state` IN ('expiring_7d', 'expiring_15d', 'expiring_30d')) AS `expiring_soon_count`,
  (SELECT COUNT(*) FROM `exams` e WHERE e.`user_id` = u.`id`) AS `exam_count`,
  (SELECT COUNT(*) FROM `drafts` d WHERE d.`user_id` = u.`id`) AS `draft_count`
FROM `users` u;
