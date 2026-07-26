import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { projects, invoices, billingUsage } from '../../db/schema';
import { count, sum } from 'drizzle-orm';

export const GET: APIRoute = async ({ locals }) => {
	const { userId } = (locals as any).auth();
	if (!userId) return new Response('Unauthorized', { status: 401 });

	const env = (locals as any).runtime?.env;
	if (!env?.DB) {
		return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });
	}

	try {
		const db = drizzle(env.DB);

		const projectCount = await db.select({ value: count() }).from(projects);
		const totalInvoiced = await db.select({ value: sum(invoices.amount) }).from(invoices);
		const pendingTotal = await db.select({ value: sum(invoices.amount) }).from(invoices).where(
			(cols, { eq }) => eq(invoices.status, 'Pending')
		);
		const billingByService = await db
			.select({ service: billingUsage.serviceName, total: sum(billingUsage.cost) })
			.from(billingUsage)
			.groupBy(billingUsage.serviceName);

		return new Response(JSON.stringify({
			projects: projectCount[0]?.value ?? 0,
			totalInvoiced: totalInvoiced[0]?.value ?? 0,
			pendingInvoices: pendingTotal[0]?.value ?? 0,
			billingByService: billingByService.map((b) => ({
				service: b.service,
				total: b.total ?? 0,
			})),
		}), { status: 200 });
	} catch (e) {
		return new Response(JSON.stringify({ error: 'Failed to fetch metrics' }), { status: 500 });
	}
};
