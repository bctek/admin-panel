import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { invoices } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  if (!env?.DB) return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });

  try {
    const { id, lineItems, amount, taxRate, dueDate } = await request.json();
    const db = drizzle(env.DB);

    await db.update(invoices).set({
        lineItems: JSON.stringify(lineItems),
        amount,
        taxRate,
        dueDate
    }).where(eq(invoices.id, id));

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
};
