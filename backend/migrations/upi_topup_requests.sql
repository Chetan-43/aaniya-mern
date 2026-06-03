-- ══════════════════════════════════════════════════════════
--  UPI Topup Requests Table
--  Run this SQL in phpMyAdmin or MySQL before starting server
-- ══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS `upi_topup_requests` (
  `id`              INT(11)       NOT NULL AUTO_INCREMENT,
  `phone`           VARCHAR(15)   NOT NULL COMMENT 'User phone number',
  `name`            VARCHAR(100)  NOT NULL COMMENT 'User name',
  `amount`          DECIMAL(10,2) NOT NULL COMMENT 'Amount paid',
  `utr`             VARCHAR(30)   NOT NULL UNIQUE COMMENT 'UTR / transaction reference from UPI',
  `screenshot_url`  VARCHAR(500)  DEFAULT '' COMMENT 'Optional payment screenshot URL',
  `status`          ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reject_reason`   VARCHAR(255)  DEFAULT NULL COMMENT 'Reason if rejected',
  `approved_by`     VARCHAR(15)   DEFAULT NULL COMMENT 'Admin phone who approved',
  `created_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `approved_at`     DATETIME      DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_phone`  (`phone`),
  KEY `idx_status` (`status`),
  KEY `idx_utr`    (`utr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='UPI manual wallet topup requests';
