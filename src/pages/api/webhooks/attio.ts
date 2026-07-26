import type { APIRoute } from 'astro';
import { clients, crmSyncLog } from '../../../db/schema';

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

async function verifySignature(secret: string, timestamp: string, body: string, signature: string): Promise<boolean> {
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const data = encoder.encode(`${timestamp}.${body}`);
	const signatureBuffer = await crypto.subtle.sign('HMAC', key, data);
	const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
		.map(b => b.toString(16).padStart(2, '0'))
		.join('');
	return signature === expectedSignature;
}

export const POST: APIRoute = async ({ request, locals }) => {
	const env = locals.runtime?.env;
	if (!env?.DB) {
		return new Response(JSON.stringify({ error: 'Database not configured' }), { status: 500 });
	}

	const { drizzle } = await import('drizzle-orm/d1');
	const db = drizzle(env.DB);

	const rawBody = await request.text();
	const signature = request.headers.get('x-attio-signature');
	const timestamp = request.headers.get('x-attio-timestamp');

	if (!signature || !timestamp) {
		return new Response(JSON.stringify({ error: 'Missing signature headers' }), { status: 400 });
	}

	const webhookSecret = env.ATTIO_WEBHOOK_SECRET as string | undefined;
	if (!webhookSecret) {
		return new Response(JSON.stringify({ error: 'Webhook secret not configured' }), { status: 500 });
	}

	try {
		const isValid = await verifySignature(webhookSecret, timestamp, rawBody, signature);
		if (!isValid) {
			return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 401 });
		}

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
