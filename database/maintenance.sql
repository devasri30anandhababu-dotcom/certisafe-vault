-- =====================================================================
-- CertiSafe Vault — MySQL 8.x Maintenance & Health Queries
-- Read-only checks run safely as-is. Destructive cleanup statements
-- at the bottom are commented out so nothing is deleted accidentally.
-- =====================================================================

USE `certisafe`;

-- 1. Row counts and disk usage per table (in MB)
SELECT
  `TABLE_NAME` AS `table_name`,
  `TABLE_ROWS` AS `approx_rows`,
  ROUND((`DATA_LENGTH` + `INDEX_LENGTH`) / (1024 * 1024), 3) AS `total_mb`,
  ROUND(`DATA_LENGTH` / (1024 * 1024), 3) AS `data_mb`,
  ROUND(`INDEX_LENGTH` / (1024 * 1024), 3) AS `index_mb`,
  ROUND(`DATA_FREE` / (1024 * 1024), 3) AS `free_mb`
FROM `information_schema`.`TABLES`
WHERE `TABLE_SCHEMA` = 'certisafe'
  AND `TABLE_TYPE` = 'BASE TABLE'
ORDER BY (`DATA_LENGTH` + `INDEX_LENGTH`) DESC;

-- 2. Check table integrity
CHECK TABLE `users`, `certificate`, `checklist_item`, `activity`, `exams`, `drafts`;

-- 3. Detect orphaned records (user_id not present in `users`)
SELECT 'certificate' AS `table_name`, COUNT(*) AS `orphan_rows`
FROM `certificate` c LEFT JOIN `users` u ON u.`id` = c.`user_id`
WHERE c.`user_id` IS NOT NULL AND u.`id` IS NULL
UNION ALL
SELECT 'checklist_item', COUNT(*)
FROM `checklist_item` ci LEFT JOIN `users` u ON u.`id` = ci.`user_id`
WHERE ci.`user_id` IS NOT NULL AND u.`id` IS NULL
UNION ALL
SELECT 'activity', COUNT(*)
FROM `activity` a LEFT JOIN `users` u ON u.`id` = a.`user_id`
WHERE a.`user_id` IS NOT NULL AND u.`id` IS NULL
UNION ALL
SELECT 'exams', COUNT(*)
FROM `exams` e LEFT JOIN `users` u ON u.`id` = e.`user_id`
WHERE u.`id` IS NULL
UNION ALL
SELECT 'drafts', COUNT(*)
FROM `drafts` d LEFT JOIN `users` u ON u.`id` = d.`user_id`
WHERE u.`id` IS NULL;

-- 4. Find records with invalid ISO date strings in `certificate`
SELECT `id`, `user_id`, `name`, `issue_date`, `expiry_date`
FROM `certificate`
WHERE (`issue_date` IS NOT NULL AND `issue_date` <> '' AND STR_TO_DATE(`issue_date`, '%Y-%m-%d') IS NULL)
   OR (`expiry_date` IS NOT NULL AND `expiry_date` <> '' AND STR_TO_DATE(`expiry_date`, '%Y-%m-%d') IS NULL);

-- 5. Preview activity rows older than 180 days (safe SELECT)
SELECT COUNT(*) AS `activity_older_than_180d`
FROM `activity`
WHERE `at` < DATE_SUB(NOW(6), INTERVAL 180 DAY);

-- 6. Preview stale drafts older than 30 days (safe SELECT)
SELECT `id`, `user_id`, `file_name`, `file_size`, `saved_at`
FROM `drafts`
WHERE `saved_at` < DATE_SUB(NOW(6), INTERVAL 30 DAY)
ORDER BY `saved_at` ASC;

-- 7. Refresh optimizer statistics (safe non-destructive command)
ANALYZE TABLE `users`, `certificate`, `checklist_item`, `activity`, `exams`, `drafts`;

-- ---------------------------------------------------------------------
-- Optional cleanup templates (UNCOMMENT ONLY AFTER TAKING A BACKUP)
-- ---------------------------------------------------------------------
-- Delete activity logs older than 180 days:
-- DELETE FROM `activity` WHERE `at` < DATE_SUB(NOW(6), INTERVAL 180 DAY);
--
-- Delete stale drafts older than 30 days:
-- DELETE FROM `drafts` WHERE `saved_at` < DATE_SUB(NOW(6), INTERVAL 30 DAY);
