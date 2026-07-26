import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const clients = sqliteTable('clients', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email'),
	attioRecordId: text('attio_record_id'),
	accountingId: text('accounting_id'), // e.g. QuickBooks Customer ID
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
	projectId: text('project_id').references(() => projects.id),
	workOrderId: integer('work_order_id').references(() => workOrders.id),
	amount: real('amount').notNull(),
	taxRate: real('tax_rate').default(0), // e.g. 0.08 for 8%
	lineItems: text('line_items', { mode: 'json' }), // stores array of { description, type, qty, rate }
	status: text('status').notNull(), // e.g. 'Pending', 'Paid', 'Overdue', 'Approved'
	accountingId: text('accounting_id'), // e.g. QuickBooks Invoice ID
	accountingSyncStatus: text('accounting_sync_status').default('pending'), // 'pending', 'synced', 'failed'
	issuedAt: text('issued_at').default(sql`CURRENT_TIMESTAMP`),
	dueDate: text('due_date'),
});

export const billingUsage = sqliteTable('billing_usage', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	clientId: text('client_id').references(() => clients.id),
	projectId: text('project_id').references(() => projects.id),
	serviceName: text('service_name').notNull(), // e.g. 'OpenAI', 'Anthropic', 'Server'
	cost: real('cost').notNull(),
	recordedAt: text('recorded_at').default(sql`CURRENT_TIMESTAMP`),
});

export const workOrders = sqliteTable('work_orders', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	title: text('title').notNull(),
	description: text('description'),
	status: text('status').notNull().default('open'), // 'open' | 'in_progress' | 'resolved' | 'closed'
	priority: text('priority').notNull().default('medium'), // 'low' | 'medium' | 'high' | 'critical'
	labels: text('labels', { mode: 'json' }), // ['bug', 'feature', 'docs', 'infrastructure', 'billing', 'security']
	clientId: text('client_id').references(() => clients.id),
	projectId: text('project_id').references(() => projects.id),
	assignedTo: text('assigned_to'),
	createdBy: text('created_by'),
	closedAt: text('closed_at'),
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
	updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const workOrderComments = sqliteTable('work_order_comments', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	workOrderId: integer('work_order_id').references(() => workOrders.id).notNull(),
	author: text('author').notNull(),
	body: text('body').notNull(),
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const workOrderActivity = sqliteTable('work_order_activity', {
	id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
	workOrderId: integer('work_order_id').references(() => workOrders.id).notNull(),
	actor: text('actor').notNull(),
	action: text('action').notNull(), // 'status_change' | 'priority_change' | 'assign' | 'label_add' | 'label_remove' | 'comment'
	detail: text('detail'), // e.g. "open → in_progress"
	createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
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
