-- =====================================================================
-- CertiSafe Vault — Optional Sample Seed Data (MySQL 8.x)
--
-- Security note: 
--   This script does NOT insert users or plaintext passwords.
--   Register an account through POST /api/auth/register first (or let
--   AdminSeeder create admin@certisafe.app on backend startup), then
--   set @target_email below and run this file.
--
-- Idempotent: safe to re-run without creating duplicate checklist items,
-- certificates, or exams.
-- =====================================================================

USE `certisafe`;

SET @target_email = 'demo@certisafe.app';
SET @uid = (SELECT `id` FROM `users` WHERE `email` = @target_email LIMIT 1);

-- ---------------------------------------------------------------------
-- 1. Default checklist items (matches src/utils/constants.js)
-- ---------------------------------------------------------------------
INSERT INTO `checklist_item` (`user_id`, `label`, `custom`, `available`)
SELECT @uid, t.`label`, b'0', t.`available`
FROM (
  SELECT 'Secondary school certificate (10th)' AS `label`, b'1' AS `available`
  UNION ALL SELECT 'Higher secondary certificate (12th)', b'1'
  UNION ALL SELECT 'Degree or provisional certificate', b'0'
  UNION ALL SELECT 'Semester mark sheets', b'1'
  UNION ALL SELECT 'Transfer certificate', b'0'
  UNION ALL SELECT 'Community certificate', b'1' 
  UNION ALL SELECT 'Government ID proof', b'1'
  UNION ALL SELECT 'Internship completion letter', b'1'
  UNION ALL SELECT 'Professional certification', b'1'
  UNION ALL SELECT 'Resume or CV', b'0'
) t
WHERE @uid IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `checklist_item` ci
    WHERE ci.`user_id` = @uid AND ci.`label` = t.`label`
  );

-- ---------------------------------------------------------------------
-- 2. Sample certificates (matches src/services/seedData.js categories)
-- ---------------------------------------------------------------------
INSERT INTO `certificate` (
  `user_id`, `name`, `holder`, `issuer`, `category`,
  `issue_date`, `expiry_date`, `certificate_id`, `description`,
  `no_expiry`, `status`, `note`, `file_size`, `created_at`, `updated_at`
)
SELECT
  @uid, s.`name`, s.`holder`, s.`issuer`, s.`category`,
  s.`issue_date`, s.`expiry_date`, s.`certificate_id`, s.`description`,
  s.`no_expiry`, 'saved', '', 0, NOW(6), NOW(6)
FROM (
  SELECT 
    'AWS Certified Cloud Practitioner' AS `name`,
    'Demo User' AS `holder`,
    'Amazon Web Services' AS `issuer`,
    'Professional' AS `category`,
    DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 420 DAY), '%Y-%m-%d') AS `issue_date`,
    DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 675 DAY), '%Y-%m-%d') AS `expiry_date`,
    'AWS-CLF-7731-0042' AS `certificate_id`,
    'Foundational cloud knowledge covering core AWS services, pricing and security.' AS `description`,
    b'0' AS `no_expiry`
  UNION ALL SELECT
    'Java SE 8 Programmer I',
    'Demo User',
    'Oracle',
    'Professional',
    DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 200 DAY), '%Y-%m-%d'),
    '',
    'ORCL-JSE8-558120',
    'Core Java language certification.',
    b'1'
  UNION ALL SELECT
    'First Aid and CPR Certificate',
    'Demo User',
    'Indian Red Cross Society',
    'Course',
    DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 708 DAY), '%Y-%m-%d'),
    DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 22 DAY), '%Y-%m-%d'),
    'IRCS-FA-33071',
    'Valid for two years. Needs renewal.',
    b'0'
  UNION ALL SELECT
    'Higher Secondary Certificate',
    'Demo User',
    'Tamil Nadu State Board',
    'Academic',
    DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1250 DAY), '%Y-%m-%d'),
    '',
    'TNSB-HSC-2021-0075519',
    'Provisional mark statement and certificate.',
    b'1'
  UNION ALL SELECT
    'Smart India Hackathon Participation',
    'Demo User',
    'Ministry of Education',
    'Achievement',
    DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 260 DAY), '%Y-%m-%d'),
    '',
    'SIH-2025-TN-0917',
    'Software edition, grand finale participant.',
    b'1'
) s
WHERE @uid IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `certificate` c
    WHERE c.`user_id` = @uid
      AND c.`issuer` = s.`issuer`
      AND c.`certificate_id` = s.`certificate_id`
  );

-- ---------------------------------------------------------------------
-- 3. Sample exam record (uses fixed UUID so re-runs are idempotent)
-- ---------------------------------------------------------------------
INSERT INTO `exams` (`id`, `user_id`, `name`, `exam_date`, `exam_time`, `venue`, `roll_number`)
SELECT
  'seed-exam-0001',
  @uid,
  'Cloud Practitioner Renewal Assessment',
  DATE_ADD(CURDATE(), INTERVAL 10 DAY),
  '10:00 AM',
  'Chennai Test Centre',
  'CS-2026-0042'
WHERE @uid IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `exams` WHERE `id` = 'seed-exam-0001');

-- ---------------------------------------------------------------------
-- 4. Sample activity log entry
-- ---------------------------------------------------------------------
INSERT INTO `activity` (`user_id`, `type`, `message`, `at`)
SELECT @uid, 'seed', 'Loaded sample vault records', NOW(6)
WHERE @uid IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `activity`
    WHERE `user_id` = @uid AND `type` = 'seed'
  );
