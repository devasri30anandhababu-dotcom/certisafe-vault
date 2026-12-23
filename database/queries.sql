-- =====================================================================
-- CertiSafe Vault — Useful MySQL 8.x Reference Queries
-- Run after database/schema.sql and database/views.sql
-- Replace `:user_id` (or `@user_id`) with the target user's ID.
-- =====================================================================

USE `certisafe`; 
 
-- Set a user ID for interactive testing in MySQL Workbench / CLI
SET @user_id = 1;

-- 1. Dashboard summary for all users
SELECT * FROM `v_user_vault_summary` ORDER BY `user_id`;

-- 2. Certificates expiring within the next 30 days (reminder windows: 30, 15, 7)
SELECT
  `id`,
  `name`,
  `issuer`,
  `category`,
  `expiry_date`,
  `days_until_expiry`,
  `expiry_state`
FROM `v_expiring_certificates`
WHERE `user_id` = @user_id
  AND `expiry_state` IN ('expired', 'expiring_7d', 'expiring_15d', 'expiring_30d')
ORDER BY `days_until_expiry` ASC;

-- 3. Certificate count grouped by category
SELECT
  `category`,
  COUNT(*) AS `total`
FROM `certificate`
WHERE `user_id` = @user_id
GROUP BY `category`
ORDER BY `total` DESC, `category` ASC;

-- 4. Duplicate certificate ID check per user and issuer (matches VaultController.fill)
SELECT
  `user_id`,
  LOWER(TRIM(`issuer`)) AS `issuer_key`,
  LOWER(TRIM(`certificate_id`)) AS `cert_id_key`,
  COUNT(*) AS `duplicate_count`
FROM `certificate`
WHERE `certificate_id` IS NOT NULL AND TRIM(`certificate_id`) <> ''
GROUP BY `user_id`, LOWER(TRIM(`issuer`)), LOWER(TRIM(`certificate_id`))
HAVING COUNT(*) > 1;

-- 5. Missing checklist documents for a user
SELECT `id`, `label`, `custom`
FROM `checklist_item`
WHERE `user_id` = @user_id
  AND `available` = b'0'
ORDER BY `custom` ASC, `id` ASC;

-- 6. Checklist completion percentage across users
SELECT * FROM `v_checklist_progress` ORDER BY `completion_pct` DESC;

-- 7. Latest 40 activity entries (matches Repos.Activities.findTop40ByUserIdOrderByAtDesc)
SELECT `id`, `type`, `message`, `at`
FROM `activity`
WHERE `user_id` = @user_id
ORDER BY `at` DESC
LIMIT 40;

-- 8. Upcoming exams in the next 14 days
SELECT `id`, `name`, `exam_date`, `exam_time`, `venue`, `roll_number`, `days_until_exam`
FROM `v_upcoming_exams`
WHERE `user_id` = @user_id
ORDER BY `exam_date` ASC;

-- 9. Pending scanned certificate drafts waiting for review
SELECT
  `id`,
  `detected_type`,
  JSON_UNQUOTE(JSON_EXTRACT(`extracted_data`, '$.name')) AS `draft_title`,
  `file_name`,
  `file_size`,
  `saved_at`
FROM `drafts`
WHERE `user_id` = @user_id
ORDER BY `saved_at` DESC;

-- 10. Storage usage per user (certificates + drafts, in MB)
SELECT
  u.`id` AS `user_id`,
  u.`email`,
  ROUND(
    (
      COALESCE((SELECT SUM(c.`file_size`) FROM `certificate` c WHERE c.`user_id` = u.`id`), 0) +
      COALESCE((SELECT SUM(d.`file_size`) FROM `drafts` d WHERE d.`user_id` = u.`id`), 0)
    ) / (1024 * 1024),
    2
  ) AS `total_mb`
FROM `users` u
ORDER BY `total_mb` DESC;
