import { clients, crmSyncLog, syncCursors } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import crypto from 'crypto';
import { AttioClient } from './attio';
import type { DrizzleD1Database } from 'drizzle-orm/d1';

export interface SyncOptions {
	attioApiKey: string;
	collections?: {
		clients?: string;
		projects?: string;
		invoices?: string;
	};
}

export class AttioSyncEngine {
	private db: DrizzleD1Database;
	private attio: {
		listRecords(collectionSlug: string, cursor?: string): Promise<{ data: any[]; next: string | null }>;
		createRecord(collectionSlug: string, attributes: Record<string, any>): Promise<{ id: string }>;
		updateRecord(collectionSlug: string, recordId: string, attributes: Record<string, any>): Promise<void>;
		deleteRecord(collectionSlug: string, recordId: string): Promise<void>;
	};

	private collections: {
		clients?: string;
		projects?: string;
		invoices?: string;
	};

	constructor(db: DrizzleD1Database, options: SyncOptions) {
		this.db = db;
		this.attio = new AttioClient(options.attioApiKey);
		this.collections = options.collections || {
			clients: 'companies',
			projects: 'projects',
			invoices: 'invoices',
		};
	}

	async pullClients(): Promise<number> {
		if (!this.collections.clients) return 0;
		const cursor = await this.getCursor('attio', 'clients');
		const result = await this.attio.listRecords(this.collections.clients, cursor || undefined);
		let count = 0;

		for (const record of result.data) {
			try {
				const attioRecord = record;
				const name = attioRecord.name || 'Unknown';
				const email = attioRecord.emailAddresses?.[0]?.emailAddress || null;
				const attioRecordId = attioRecord.id;

				await this.db.insert(clients).values({
					id: crypto.randomUUID(),
					name,
					email,
					attioRecordId,
				}).onConflictDoUpdate({
					target: clients.attioRecordId,
					set: { name, email },
				});

				if (attioRecordId) {
					await this.logSync('pull', 'client', null, attioRecordId, 'success');
				}

				count++;
			} catch (error) {
				await this.logSync('pull', 'client', null, null, 'error', String(error));
			}
		}

		if (result.next) {
			await this.setCursor('attio', 'clients', result.next);
		} else {
			await this.setCursor('attio', 'clients', null);
		}

		return count;
	}

	async pushClient(client: typeof clients.$inferSelect): Promise<string | null> {
		if (!this.collections.clients) return null;

		try {
			const attributes: Record<string, any> = {
				name: client.name,
				email: client.email,
			};

			let attioRecordId = client.attioRecordId;

			if (attioRecordId) {
				await this.attio.updateRecord(this.collections.clients, attioRecordId, attributes);
			} else {
				const result = await this.attio.createRecord(this.collections.clients, attributes);
				attioRecordId = result.id;
				await this.db.update(clients).set({ attioRecordId }).where(eq(clients.id, client.id));
			}

			await this.logSync('push', 'client', client.id, attioRecordId, 'success');
			return attioRecordId;
		} catch (error) {
			await this.logSync('push', 'client', client.id, null, 'error', String(error));
			return null;
		}
	}

	private async getCursor(source: string, entityType: string): Promise<string | null> {
		const result = await this.db.select().from(syncCursors).where(
			sql`${syncCursors.source} = ${source} AND ${syncCursors.entityType} = ${entityType}`
		).limit(1);
		return result[0]?.cursor || null;
	}

	private async setCursor(source: string, entityType: string, cursor: string | null): Promise<void> {
		const existing = await this.getCursor(source, entityType);
		if (existing) {
			await this.db.update(syncCursors).set({ cursor, updatedAt: new Date().toISOString() }).where(
				sql`${syncCursors.source} = ${source} AND ${syncCursors.entityType} = ${entityType}`
			);
		} else {
			await this.db.insert(syncCursors).values({ source, entityType, cursor });
		}
	}

	private async logSync(
		direction: 'pull' | 'push',
		entityType: string,
		recordId: string | null,
		attioRecordId: string | null,
		status: 'success' | 'error',
		error?: string,
	): Promise<void> {
		await this.db.insert(crmSyncLog).values({
			direction,
			source: 'attio',
			entityType,
			recordId: recordId || '',
			attioRecordId,
			status,
			error,
		});
	}
}
