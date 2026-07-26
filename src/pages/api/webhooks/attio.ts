import type { APIRoute } from 'astro';
import { clients, crmSyncLog } from '../../../db/schema';
import { drizzle as drizzleDb } from 'drizzle-orm/d1';
import crypto from 'crypto';

interface AttioWebhookPayload {
	id: string;
	eventType: string;
	timestamp: string;
	collectionSlug: string;
	record: {
		id: string;
		name?: string;
		emailAddresses?: { emailAddress: string }[];
		[key: string]: any;
	};
}

export const POST: APIRoute = async ({ request, locals }) => {
	const env = locals.runtime?.env;
	if (!env?.DB) {
		return new Response(JSON.stringify({ error: 'Database not configured' }), { status: 500 });
	}

	const db = drizzleDb(env.DB);

	const rawBody = await request.text();
	const signature = request.headers.get('x-attio-signature');
	const timestamp = request.headers.get('x-attio-timestamp');

	if (!signature || !timestamp) {
		return new Response(JSON.stringify({ error: 'Missing signature headers' }), { status: 400 });
	}

	const webhookSecret = env.ATTIO_WEBHOOK_SECRET;
	if (!webhookSecret) {
		return new Response(JSON.stringify({ error: 'Webhook secret not configured' }), { status: 500 });
	}

	const expectedSignature = crypto.createHmac('sha256', webhookSecret)
		.update(`${timestamp}.${rawBody}`)
		.digest('hex');

	try {
		const payload: AttioWebhookPayload = JSON.parse(rawBody);

		const { id, eventType, timestamp: eventTimestamp, collectionSlug, record } = payload;

		await db.insert(crmSyncLog).values({
			direction: 'pull',
			source: 'attio',
			entityType: 'client',
			recordId: record.id,
			attioRecordId: record.id,
			status: 'success',
			meta: JSON.stringify({ eventType, timestamp: eventTimestamp }),
		});

		if (collectionSlug === 'companies') {
			const name = record.name || 'Unknown';
			const email = record.emailAddresses?.[0]?.emailAddress || null;
			const attioRecordId = record.id;

			// Check for existing before insert to avoid requiring a unique index on attioRecordId
			const { eq } = await import('drizzle-orm');
			const existing = await db.select().from(clients).where(eq(clients.attioRecordId, attioRecordId));

			if (existing.length > 0) {
				await db.update(clients).set({ name, email }).where(eq(clients.attioRecordId, attioRecordId));
			} else {
				await db.insert(clients).values({
					id: crypto.randomUUID(),
					name,
					email,
					attioRecordId,
				});
			}
		}

		return new Response(JSON.stringify({ received: true }), { status: 200 });
	} catch (error) {
		await db.insert(crmSyncLog).values({
			direction: 'pull',
			source: 'attio',
			entityType: 'client',
			recordId: '',
			attioRecordId: null,
			status: 'error',
			error: String(error),
			meta: rawBody,
		});

		return new Response(JSON.stringify({ error: 'Webhook processing failed', details: String(error) }), { status: 500 });
	}
};
