import type { APIRoute } from 'astro';
import { Resend } from 'resend';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any).runtime?.env;
  const resend = new Resend(env?.RESEND_API_KEY || 'stub_key');

  try {
    const formData = await request.formData();
    const invoiceId = formData.get('invoiceId') as string;
    const pdfFile = formData.get('pdf') as File;

    if (!pdfFile) return new Response(JSON.stringify({ error: 'Missing PDF' }), { status: 400 });

    const buffer = Buffer.from(await pdfFile.arrayBuffer());

    const { data, error } = await resend.emails.send({
      from: 'Billing <billing@yourdomain.com>',
      to: ['client@example.com'], // In production, fetch client email from DB
      subject: `Your Invoice: ${invoiceId}`,
      text: `Please find attached your invoice: ${invoiceId}`,
      attachments: [{ filename: `invoice-${invoiceId}.pdf`, content: buffer }],
    });

    if (error) return new Response(JSON.stringify({ error }), { status: 500 });
    return new Response(JSON.stringify({ success: true, data }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Send failed' }), { status: 500 });
  }
};
