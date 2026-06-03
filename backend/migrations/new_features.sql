-- ════════════════════════════════════════════════════════
--  MIGRATION: New Features (Email, Payments, QR)
--  Run once against: aaniyaga_gate database
-- ════════════════════════════════════════════════════════

USE `aaniyaga_gate`;

-- ── 1. Password reset tokens table ──────────────────────
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id`         INT          NOT NULL AUTO_INCREMENT,
  `user_id`    INT          NOT NULL,
  `token_hash` VARCHAR(64)  NOT NULL,
  `expires_at` DATETIME     NOT NULL,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_reset` (`user_id`),
  INDEX `idx_token_hash` (`token_hash`),
  CONSTRAINT `fk_pr_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. Ensure wallet table has required columns ──────────
-- (wallet table already exists in DB; add missing columns if needed)
ALTER TABLE `wallet`
  ADD COLUMN IF NOT EXISTS `user_name` VARCHAR(255) DEFAULT NULL AFTER `phone`,
  ADD COLUMN IF NOT EXISTS `admin_note` TEXT         DEFAULT NULL AFTER `RESPMSG`,
  ADD COLUMN IF NOT EXISTS `updated_at` DATETIME     DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP;

-- ── 3. Add email column to users if missing ──────────────
-- (email already exists; this is a safety guard)
-- ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `email` VARCHAR(255) DEFAULT NULL;

-- ── 4. QR payment transactions table ─────────────────────
-- The existing `qrtxn` table is used; ensure columns exist:
ALTER TABLE `qrtxn`
  ADD COLUMN IF NOT EXISTS `user_name`  VARCHAR(255) DEFAULT NULL AFTER `emailid`,
  ADD COLUMN IF NOT EXISTS `phone`      VARCHAR(20)  DEFAULT NULL AFTER `user_name`,
  ADD COLUMN IF NOT EXISTS `order_id`   VARCHAR(100) DEFAULT NULL AFTER `txnid`,
  ADD COLUMN IF NOT EXISTS `admin_note` TEXT         DEFAULT NULL AFTER `status`;

-- ── 5. Index for faster payment lookups ──────────────────
CREATE INDEX IF NOT EXISTS `idx_wallet_status`   ON `wallet` (`status`);
CREATE INDEX IF NOT EXISTS `idx_wallet_phone`    ON `wallet` (`phone`);
CREATE INDEX IF NOT EXISTS `idx_wallet_txn_date` ON `wallet` (`txn_date`);

-- Done
SELECT 'Migration completed successfully' AS result;
