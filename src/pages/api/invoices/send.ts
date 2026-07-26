import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { eq } from 'drizzle-orm';
import { invoices, clients } from '../../../db/schema';
import { Resend } from 'resend';

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'DB absent' }), { status: 500 });
  const resend = new Resend(env?.RESEND_API_KEY || 'stub_key');

  try {
    const formData = await request.formData();
    const invoiceId = formData.get('invoiceId') as string;
    const pdfFile = formData.get('pdf') as File;

    if (!invoiceId) return new Response(JSON.stringify({ error: 'invoiceId required' }), { status: 400 });
    if (!pdfFile) return new Response(JSON.stringify({ error: 'Missing PDF' }), { status: 400 });

    const db = drizzle(env.DB);
    const invoice = await db.select().from(invoices).where(eq(invoices.id, invoiceId));
    if (!invoice.length) return new Response(JSON.stringify({ error: 'Invoice not found' }), { status: 404 });

    let clientEmail = 'client@example.com';
    const clientId = invoice[0].clientId;
    if (clientId) {
      const client = await db.select().from(clients).where(eq(clients.id, clientId));
      if (client.length && client[0].email) clientEmail = client[0].email;
    }

    const buffer = Buffer.from(await pdfFile.arrayBuffer());

    const { data, error } = await resend.emails.send({
      from: 'Billing <billing@yourdomain.com>',
      to: [clientEmail],
      subject: `Your Invoice: ${invoiceId}`,
      text: `Please find attached your invoice: ${invoiceId}`,
      attachments: [{ filename: `invoice-${invoiceId}.pdf`, content: buffer }],
    });

    if (error) return new Response(JSON.stringify({ error: 'Email send failed' }), { status: 500 });
    return new Response(JSON.stringify({ success: true, data }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Send failed' }), { status: 500 });
  }
};
