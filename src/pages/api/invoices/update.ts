import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { eq } from 'drizzle-orm';
import { invoices } from '../../../db/schema';

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'DB absent' }), { status: 500 });

  try {
    const { id, status } = await request.json();
    if (!id || !status) return new Response(JSON.stringify({ error: 'id and status required' }), { status: 400 });

    const db = drizzle(env.DB);
    await db.update(invoices).set({ status }).where(eq(invoices.id, id));

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Update failed' }), { status: 500 });
  }
};
