import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle as drizzleDb } from 'drizzle-orm/d1';
import { AttioSyncEngine } from '../../../crm/sync';

export const POST: APIRoute = async ({ request, locals }) => {
	const { userId } = (locals as any).auth();
	if (!userId) return new Response('Unauthorized', { status: 401 });

	
	if (!env?.DB) {
		return new Response(JSON.stringify({ error: 'Database not configured' }), { status: 500 });
	}

	const db = drizzleDb(env.DB);
	const attioApiKey = env.ATTIO_API_KEY as string | undefined;
	if (!attioApiKey) {
		return new Response(JSON.stringify({ error: 'ATTIO_API_KEY not configured' }), { status: 500 });
	}

	const body = await request.json().catch(() => ({}));

	try {
		const engine = new AttioSyncEngine(db, { attioApiKey });

		const count = await engine.pullClients();

		return new Response(JSON.stringify({ synced: count, entity: 'clients' }), { status: 200 });
	} catch (error) {
		return new Response(JSON.stringify({ error: 'Sync failed', details: String(error) }), { status: 500 });
	}
};
