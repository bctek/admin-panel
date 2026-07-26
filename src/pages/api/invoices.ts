import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { invoices } from '../../db/schema';

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });
  }

  try {
    const body = await request.json();
    const { clientId, amount, dueDate } = body;

    if (!clientId || !amount) {
      return new Response(JSON.stringify({ error: 'clientId and amount are required' }), { status: 400 });
    }

    const db = drizzle(env.DB);
    const now = new Date().toISOString();
    const invoiceId = `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999)).padStart(3, '0')}`;

    await db.insert(invoices).values({
      id: invoiceId,
      clientId,
      amount: parseFloat(amount),
      status: 'Pending',
      issuedAt: now,
      dueDate: dueDate || null,
    });

    return new Response(JSON.stringify({ id: invoiceId, status: 'Pending' }), { status: 201 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to create invoice' }), { status: 500 });
  }
};
