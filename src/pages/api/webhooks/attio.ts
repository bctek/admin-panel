import { env } from 'cloudflare:workers';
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

		let payload: AttioWebhookPayload | null = null;
		try {
			payload = JSON.parse(rawBody);
		} catch (e) {
			return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
		}

		const { id, eventType, timestamp: eventTimestamp, collectionSlug, record } = payload;
		const attioRecordId = record.id;
		let internalClientId = '';

		if (collectionSlug === 'companies') {
			const name = record.name || 'Unknown';
			const email = record.emailAddresses?.[0]?.emailAddress || null;

			const { eq, or } = await import('drizzle-orm');
			
			// Find existing client by Attio ID OR Email to prevent duplication
			const existing = await db.select().from(clients).where(
				email 
					? or(eq(clients.attioRecordId, attioRecordId), eq(clients.email, email))
					: eq(clients.attioRecordId, attioRecordId)
			);

			if (existing.length > 0) {
				internalClientId = existing[0].id;
				await db.update(clients).set({ name, email, attioRecordId }).where(eq(clients.id, internalClientId));
			} else {
				internalClientId = crypto.randomUUID();
				await db.insert(clients).values({
					id: internalClientId,
					name,
					email,
					attioRecordId,
				});
			}
		}

		await db.insert(crmSyncLog).values({
			direction: 'pull',
			source: 'attio',
			entityType: 'client',
			recordId: internalClientId || 'unknown',
			attioRecordId: attioRecordId,
			status: 'success',
			meta: JSON.stringify({ eventType, timestamp: eventTimestamp }),
		});

		return new Response(JSON.stringify({ received: true }), { status: 200 });
	} catch (error) {
		let failedAttioId = null;
		try {
			const parsed = JSON.parse(rawBody);
			failedAttioId = parsed?.record?.id || null;
		} catch (e) {}

		await db.insert(crmSyncLog).values({
			direction: 'pull',
			source: 'attio',
			entityType: 'client',
			recordId: 'failed',
			attioRecordId: failedAttioId,
			status: 'error',
			error: String(error),
			meta: rawBody,
		});

		return new Response(JSON.stringify({ error: 'Webhook processing failed', details: String(error) }), { status: 500 });
	}
};
