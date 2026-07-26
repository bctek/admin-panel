import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { invoices } from '../../../db/schema';
import crypto from 'crypto';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'DB absent' }), { status: 500 });

  try {
    const data = await request.json();
    if (!data.clientId || !data.amount || !data.dueDate) {
      return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400 });
    }

    // Generate custom Invoice ID (e.g. INV-XXXX)
    const id = `INV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    
    const db = drizzle(env.DB);
    await db.insert(invoices).values({
      id,
      attioCompanyId: data.clientId, // Since schema uses attioCompanyId instead of clientId
      amount: data.amount,
      status: 'Pending',
      dueDate: data.dueDate
    });

    return new Response(JSON.stringify({ id, success: true }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: 'Create failed', message: e.message }), { status: 500 });
  }
};
