import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { getDb } from '../../../db/client';
import { invoices } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const POST: APIRoute = async ({ request, locals }) => {
	const { userId } = (locals as any).auth();
	if (!userId) return new Response('Unauthorized', { status: 401 });

	const env = (locals as any).runtime?.env;
	if (!env?.DB) return new Response('DB missing', { status: 500 });
	
	try {
		const { id } = await request.json();
		if (!id) return new Response(JSON.stringify({ error: 'id required' }), { status: 400 });
		const db = getDb(env.DB);
		await db.delete(invoices).where(eq(invoices.id, id));
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
		return new Response(JSON.stringify({ error: 'Delete failed' }), { status: 500 });
	}
};
