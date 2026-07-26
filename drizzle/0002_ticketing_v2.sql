DROP TABLE IF EXISTS `work_orders`;
DROP TABLE IF EXISTS `work_order_comments`;
DROP TABLE IF EXISTS `work_order_activity`;

CREATE TABLE `work_orders` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `status` text NOT NULL DEFAULT 'open',
  `priority` text NOT NULL DEFAULT 'medium',
  `labels` text,
  `client_id` text REFERENCES clients(id),
  `assigned_to` text,
  `created_by` text,
  `closed_at` text,
  `created_at` text DEFAULT CURRENT_TIMESTAMP,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE `work_order_comments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `work_order_id` integer NOT NULL REFERENCES work_orders(id),
  `author` text NOT NULL,
  `body` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE `work_order_activity` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `work_order_id` integer NOT NULL REFERENCES work_orders(id),
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `detail` text,
  `created_at` text DEFAULT CURRENT_TIMESTAMP
);
