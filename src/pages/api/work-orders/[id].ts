import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { drizzle } from 'drizzle-orm/d1';
import { workOrders, workOrderComments, workOrderActivity } from '../../../db/schema';
import { eq, desc } from 'drizzle-orm';

export const GET: APIRoute = async ({ params, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });

  const id = params?.id;
  if (!id) return new Response(JSON.stringify({ error: 'id required' }), { status: 400 });

  const numId = parseInt(id);
  if (isNaN(numId)) return new Response(JSON.stringify({ error: 'Invalid id' }), { status: 400 });

  try {
    const db = drizzle(env.DB);
    const wo = await db.select().from(workOrders).where(eq(workOrders.id, numId));
    if (!wo.length) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });

    const comments = await db.select().from(workOrderComments).where(eq(workOrderComments.workOrderId, numId)).orderBy(workOrderComments.createdAt);
    const activity = await db.select().from(workOrderActivity).where(eq(workOrderActivity.workOrderId, numId)).orderBy(desc(workOrderActivity.createdAt));

    return new Response(JSON.stringify({ ...wo[0], comments, activity }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to fetch work order' }), { status: 500 });
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const { userId } = (locals as any).auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const env = (locals as any).runtime?.env;
  if (!env?.DB) return new Response(JSON.stringify({ error: 'Database not available' }), { status: 500 });

  try {
    const body = await request.json();
    const { id: rawId, action, ...updates } = body;
    if (!rawId) return new Response(JSON.stringify({ error: 'id required' }), { status: 400 });

    const id = typeof rawId === 'string' ? parseInt(rawId) : rawId;
    if (isNaN(id)) return new Response(JSON.stringify({ error: 'Invalid id' }), { status: 400 });

    const db = drizzle(env.DB);
    const now = new Date().toISOString();

    if (action === 'comment') {
      if (!updates.body || !updates.body.trim()) {
        return new Response(JSON.stringify({ error: 'Comment body is required' }), { status: 400 });
      }
      await db.insert(workOrderComments).values({
        workOrderId: id,
        author: userId,
        body: updates.body,
        createdAt: now,
      });
      await db.insert(workOrderActivity).values({
        workOrderId: id,
        actor: userId,
        action: 'comment',
        detail: 'Added a comment',
        createdAt: now,
      });
      await db.update(workOrders).set({ updatedAt: now }).where(eq(workOrders.id, id));
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    if (action === 'close') {
      const wo = await db.select().from(workOrders).where(eq(workOrders.id, id));
      if (!wo.length) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      const newStatus = wo[0].status === 'closed' ? 'open' : 'closed';
      await db.update(workOrders).set({ status: newStatus, closedAt: newStatus === 'closed' ? now : null, updatedAt: now }).where(eq(workOrders.id, id));
      await db.insert(workOrderActivity).values({ workOrderId: id, actor: userId, action: 'status_change', detail: `${wo[0].status} → ${newStatus}`, createdAt: now });
      return new Response(JSON.stringify({ status: newStatus }), { status: 200 });
    }

    // Generic update
    const setValues: Record<string, any> = { updatedAt: now };
    const wo = await db.select().from(workOrders).where(eq(workOrders.id, id));
    if (!wo.length) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    const old = wo[0];

    if (updates.status && updates.status !== old.status) {
      setValues.status = updates.status;
      if (updates.status === 'closed') setValues.closedAt = now;
      await db.insert(workOrderActivity).values({ workOrderId: id, actor: userId, action: 'status_change', detail: `${old.status} → ${updates.status}`, createdAt: now });
    }
    if (updates.priority && updates.priority !== old.priority) {
      setValues.priority = updates.priority;
      await db.insert(workOrderActivity).values({ workOrderId: id, actor: userId, action: 'priority_change', detail: `${old.priority} → ${updates.priority}`, createdAt: now });
    }
    if (updates.assignedTo !== undefined && updates.assignedTo !== old.assignedTo) {
      setValues.assignedTo = updates.assignedTo;
      await db.insert(workOrderActivity).values({ workOrderId: id, actor: userId, action: 'assign', detail: updates.assignedTo ? `Assigned to ${updates.assignedTo}` : 'Unassigned', createdAt: now });
    }
    if (updates.title) setValues.title = updates.title;
    if (updates.description !== undefined) setValues.description = updates.description;
    if (updates.labels !== undefined) setValues.labels = updates.labels;
    if (updates.clientId !== undefined) setValues.clientId = updates.clientId;

    await db.update(workOrders).set(setValues).where(eq(workOrders.id, id));
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to update work order' }), { status: 500 });
  }
};
