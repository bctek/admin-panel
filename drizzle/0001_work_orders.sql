CREATE TABLE IF NOT EXISTS `work_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text REFERENCES clients(id),
	`title` text NOT NULL,
	`description` text,
	`category` text NOT NULL,
	`priority` text NOT NULL,
	`status` text NOT NULL,
	`assigned_to` text,
	`estimated_hours` real,
	`actual_hours` real,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP,
	`completed_at` text
);
