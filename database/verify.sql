-- =====================================================================
-- CertiSafe Vault — MySQL 8.x Schema Verification Script
-- Run after database/schema.sql and database/views.sql to confirm that
-- all expected tables, views, foreign keys, and indexes exist.
-- =====================================================================

USE `certisafe`;

-- 1. Check all 6 expected base tables exist
SELECT
  expected.`table_name`,
  IF(t.`TABLE_NAME` IS NOT NULL, 'OK', 'MISSING') AS `status`,
  COALESCE(t.`ENGINE`, '-') AS `engine`,
  COALESCE(t.`TABLE_COLLATION`, '-') AS `collation`
FROM (
  SELECT 'users' AS `table_name`
  UNION ALL SELECT 'certificate'
  UNION ALL SELECT 'checklist_item'
  UNION ALL SELECT 'activity'
  UNION ALL SELECT 'exams'
  UNION ALL SELECT 'drafts'
) expected
LEFT JOIN `information_schema`.`TABLES` t
  ON t.`TABLE_SCHEMA` = 'certisafe'
 AND t.`TABLE_NAME` = expected.`table_name`
 AND t.`TABLE_TYPE` = 'BASE TABLE'
ORDER BY expected.`table_name`;

-- 2. Check all 4 expected reporting views exist
SELECT
  expected.`view_name`,
  IF(v.`TABLE_NAME` IS NOT NULL, 'OK', 'MISSING') AS `status`
FROM (
  SELECT 'v_expiring_certificates' AS `view_name`
  UNION ALL SELECT 'v_checklist_progress'
  UNION ALL SELECT 'v_upcoming_exams'
  UNION ALL SELECT 'v_user_vault_summary'
) expected
LEFT JOIN `information_schema`.`VIEWS` v
  ON v.`TABLE_SCHEMA` = 'certisafe'
 AND v.`TABLE_NAME` = expected.`view_name`
ORDER BY expected.`view_name`;

-- 3. Verify foreign key constraints reference `users(id)`
SELECT
  `TABLE_NAME`,
  `CONSTRAINT_NAME`,
  `COLUMN_NAME`,
  `REFERENCED_TABLE_NAME`,
  `REFERENCED_COLUMN_NAME`
FROM `information_schema`.`KEY_COLUMN_USAGE`
WHERE `TABLE_SCHEMA` = 'certisafe'
  AND `REFERENCED_TABLE_NAME` IS NOT NULL
ORDER BY `TABLE_NAME`, `CONSTRAINT_NAME`;

-- 4. Verify indexes (including unique constraints)
SELECT
  `TABLE_NAME`,
  `INDEX_NAME`,
  `NON_UNIQUE`,
  GROUP_CONCAT(`COLUMN_NAME` ORDER BY `SEQ_IN_INDEX` SEPARATOR ', ') AS `columns`
FROM `information_schema`.`STATISTICS`
WHERE `TABLE_SCHEMA` = 'certisafe'
GROUP BY `TABLE_NAME`, `INDEX_NAME`, `NON_UNIQUE`
ORDER BY `TABLE_NAME`, `INDEX_NAME`;

-- 5. Quick column sanity check for Hibernate 6 boolean/LOB columns
SELECT
  `TABLE_NAME`,
  `COLUMN_NAME`,
  `COLUMN_TYPE`,
  `IS_NULLABLE`,
  `COLUMN_DEFAULT`
FROM `information_schema`.`COLUMNS`
WHERE `TABLE_SCHEMA` = 'certisafe'
  AND (
    (`TABLE_NAME` = 'certificate' AND `COLUMN_NAME` IN ('no_expiry', 'file_data', 'issue_date', 'expiry_date'))
    OR (`TABLE_NAME` = 'checklist_item' AND `COLUMN_NAME` IN ('custom', 'available'))
    OR (`TABLE_NAME` = 'drafts' AND `COLUMN_NAME` IN ('extracted_data', 'extracted_text', 'file_data'))
    OR (`TABLE_NAME` = 'users' AND `COLUMN_NAME` IN ('email', 'password_hash', 'settings'))
  )
ORDER BY `TABLE_NAME`, `COLUMN_NAME`;
