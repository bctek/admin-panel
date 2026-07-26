import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { workOrders, workOrderComments, workOrderActivity } from '../../db/schema';
import { desc, eq, count, and } from 'drizzle-orm';

export const GET: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });

  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const priority = url.searchParams.get('priority');
  const search = url.searchParams.get('search');
  const labels = url.searchParams.get('labels');

  try {
    const db = drizzle(env.DB);

    const conditions: any[] = [];
    if (status && status !== 'all') {
      conditions.push(eq(workOrders.status, status));
    }
    if (priority && priority !== 'all') {
      conditions.push(eq(workOrders.priority, priority));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const query = whereClause
      ? db.select().from(workOrders).where(whereClause).orderBy(desc(workOrders.createdAt))
      : db.select().from(workOrders).orderBy(desc(workOrders.createdAt));

    const all = await query;

    let filtered = all;
    if (search) {
      const q = search.toLowerCase();
      filtered = all.filter(wo =>
        wo.title.toLowerCase().includes(q) ||
        (wo.description && wo.description.toLowerCase().includes(q)) ||
        (wo.assignedTo && wo.assignedTo.toLowerCase().includes(q))
      );
    }
    if (labels) {
      const labelList = labels.split(',');
      filtered = filtered.filter(wo => {
        const woLabels = (wo.labels as string[]) || [];
        return labelList.some(l => woLabels.includes(l));
      });
    }

    const commentCounts = await db
      .select({ workOrderId: workOrderComments.workOrderId, cnt: count() })
      .from(workOrderComments)
      .groupBy(workOrderComments.workOrderId);

    const countMap = new Map(commentCounts.map(c => [c.workOrderId, c.cnt]));

    const result = filtered.map(wo => ({
      ...wo,
      commentCount: countMap.get(wo.id) || 0,
    }));

    return new Response(JSON.stringify(result), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to fetch work orders' }), { status: 500 });
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });

  try {
    const body = await request.json();
    const { title, description, priority, labels, clientId, assignedTo } = body;

    if (!title) {
      return new Response(JSON.stringify({ error: 'title is required' }), { status: 400 });
    }

    const db = drizzle(env.DB);

    const result = await db.insert(workOrders).values({
      title,
      description: description || null,
      status: 'open',
      priority: priority || 'medium',
      labels: labels || [],
      clientId: clientId || null,
      assignedTo: assignedTo || null,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }).returning({ id: workOrders.id });

    const newId = result[0].id;

    await db.insert(workOrderActivity).values({
      workOrderId: newId,
      actor: userId,
      action: 'created',
      detail: 'Created this work order',
      createdAt: new Date().toISOString(),
    });

    return new Response(JSON.stringify({ id: newId }), { status: 201 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to create work order' }), { status: 500 });
  }
};
