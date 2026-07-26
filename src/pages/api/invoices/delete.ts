import type { APIRoute } from 'astro';
import { getDb } from '../../../db/client';
import { invoices } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const POST: APIRoute = async ({ request, locals }) => {
	const { userId } = locals.auth();
	if (!userId) return new Response('Unauthorized', { status: 401 });

	const env = locals.runtime?.env;
	if (!env?.DB) return new Response('DB missing', { status: 500 });
	
	try {
		const { id } = await request.json();
		const db = getDb(env.DB);
		await db.delete(invoices).where(eq(invoices.id, id));
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e: any) {
		return new Response(e.message, { status: 500 });
	}
};
