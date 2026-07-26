import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { invoices } from '../../../db/schema';
import crypto from 'crypto';

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'DB absent' }), { status: 500 });

  try {
    const data = await request.json();
    if (!data.clientId || !data.amount || !data.dueDate) {
      return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400 });
    }

    const id = `INV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    
    const db = drizzle(env.DB);
    await db.insert(invoices).values({
      id,
      clientId: data.clientId,
      amount: data.amount,
      status: 'Pending',
      dueDate: data.dueDate
    });

    return new Response(JSON.stringify({ id, success: true }), { status: 201 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Create failed' }), { status: 500 });
  }
};
