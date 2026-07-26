import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const clients = sqliteTable('clients', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email'),
	attioRecordId: text('attio_record_id'),
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const projects = sqliteTable('projects', {
	id: text('id').primaryKey(),
	clientId: text('client_id').references(() => clients.id).notNull(),
	name: text('name').notNull(),
	status: text('status').notNull(), // e.g. 'In Progress', 'Review', 'Completed'
	progress: integer('progress').default(0), // 0 to 100
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const invoices = sqliteTable('invoices', {
	id: text('id').primaryKey(), // e.g. 'INV-2026-042'
	clientId: text('client_id').references(() => clients.id).notNull(),
	amount: real('amount').notNull(),
	status: text('status').notNull(), // e.g. 'Pending', 'Paid', 'Overdue'
	issuedAt: text('issued_at').default(sql`CURRENT_TIMESTAMP`),
	dueDate: text('due_date'),
});

export const billingUsage = sqliteTable('billing_usage', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	serviceName: text('service_name').notNull(), // e.g. 'OpenAI', 'Anthropic', 'Server'
	cost: real('cost').notNull(),
	recordedAt: text('recorded_at').default(sql`CURRENT_TIMESTAMP`),
});

export const crmSyncLog = sqliteTable('crm_sync_log', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	direction: text('direction').notNull(), // 'pull' | 'push'
	source: text('source').notNull(), // 'attio'
	entityType: text('entity_type').notNull(), // 'client' | 'project' | 'invoice'
	recordId: text('record_id').notNull(),
	attioRecordId: text('attio_record_id'),
	status: text('status').notNull(), // 'success' | 'error'
	error: text('error'),
	meta: text('meta'),
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const syncCursors = sqliteTable('sync_cursors', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	source: text('source').notNull(),
	entityType: text('entity_type').notNull(),
	cursor: text('cursor'),
	updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});
