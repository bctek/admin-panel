import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Search, Plus, Filter, X, ChevronDown, MessageSquare,
  Circle, CircleDot, CheckCircle2, XCircle, Tag,
  AlertTriangle, ArrowUp, ArrowDown, Minus,
  Clock, User, Calendar, Send, ChevronLeft,
} from 'lucide-react';

interface Client { id: string; name: string; }

interface WorkOrder {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  labels: string[] | null;
  clientId: string | null;
  assignedTo: string | null;
  createdBy: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount?: number;
  comments?: Comment[];
  activity?: Activity[];
}

interface Comment {
  id: number;
  workOrderId: number;
  author: string;
  body: string;
  createdAt: string;
}

interface Activity {
  id: number;
  workOrderId: number;
  actor: string;
  action: string;
  detail: string | null;
  createdAt: string;
}

const ALL_LABELS = ['bug', 'feature', 'docs', 'infrastructure', 'billing', 'security', 'enhancement', 'question'];
const ALL_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const ALL_PRIORITIES = ['low', 'medium', 'high', 'critical'];

const LABEL_COLORS: Record<string, string> = {
  bug: 'bg-red-100 text-red-700 border-red-200',
  feature: 'bg-purple-100 text-purple-700 border-purple-200',
  docs: 'bg-blue-100 text-blue-700 border-blue-200',
  infrastructure: 'bg-orange-100 text-orange-700 border-orange-200',
  billing: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  security: 'bg-pink-100 text-pink-700 border-pink-200',
  enhancement: 'bg-teal-100 text-teal-700 border-teal-200',
  question: 'bg-cyan-100 text-cyan-700 border-cyan-200',
};

const STATUS_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  open: { icon: Circle, color: 'text-slate-500', bg: 'bg-slate-100', label: 'Open' },
  in_progress: { icon: CircleDot, color: 'text-blue-500', bg: 'bg-blue-100', label: 'In Progress' },
  resolved: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-100', label: 'Resolved' },
  closed: { icon: XCircle, color: 'text-slate-400', bg: 'bg-slate-100', label: 'Closed' },
};

const PRIORITY_CONFIG: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  low: { icon: ArrowDown, color: 'text-slate-400', label: 'Low' },
  medium: { icon: Minus, color: 'text-yellow-500', label: 'Medium' },
  high: { icon: ArrowUp, color: 'text-orange-500', label: 'High' },
  critical: { icon: AlertTriangle, color: 'text-red-500', label: 'Critical' },
};

function LabelBadge({ label }: { label: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${LABEL_COLORS[label] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
      {label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${cfg.bg} ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

function timeAgo(dateStr: string) {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function formatBody(text: string) {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('- ')) return <li key={i} className="ml-4 list-disc">{line.slice(2)}</li>;
    if (line.startsWith('> ')) return <blockquote key={i} className="border-l-2 border-slate-300 pl-3 text-slate-500 italic">{line.slice(2)}</blockquote>;
    if (line.match(/^`{3}/)) return <pre key={i} className="bg-slate-100 rounded p-2 text-xs font-mono overflow-x-auto">{line}</pre>;
    return <p key={i} className="mb-1">{line || <br />}</p>;
  });
}

// ---- CREATE FORM ----
const createSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.string().min(1),
  clientId: z.string().optional(),
  assignedTo: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateForm({ clients, onClose, onCreated }: { clients: Client[]; onClose: () => void; onCreated: (wo: WorkOrder) => void }) {
  const [labels, setLabels] = useState<string[]>([]);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { priority: 'medium' } });

  const onSubmit = async (data: CreateValues) => {
    const res = await fetch('/api/work-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, labels }),
    });
    if (res.ok) {
      const { id } = await res.json();
      const now = new Date().toISOString();
      onCreated({ id, ...data, labels, status: 'open', createdBy: null, closedAt: null, createdAt: now, updatedAt: now, commentCount: 0 });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/40 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 mb-10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">New Issue</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          <div>
            <input {...register('title')} className="w-full text-lg font-semibold border-0 border-b-2 border-slate-200 focus:border-indigo-500 outline-none pb-2 px-1 placeholder:text-slate-300" placeholder="Title" />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <textarea {...register('description')} rows={6} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none font-mono" placeholder="Describe the issue... (supports markdown)&#10;&#10;- List items&#10;> Quotes&#10;`code`" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Priority</label>
              <select {...register('priority')} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Assign to</label>
              <input {...register('assignedTo')} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Optional" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Client</label>
            <select {...register('clientId')} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">None</option>
              {clients?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Labels</label>
            <div className="flex flex-wrap gap-2">
              {ALL_LABELS.map(l => (
                <button key={l} type="button" onClick={() => setLabels(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l])}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${labels.includes(l) ? LABEL_COLORS[l] + ' ring-2 ring-offset-1 ring-indigo-300' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">{isSubmitting ? 'Creating...' : 'Submit new issue'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---- DETAIL VIEW ----
function DetailView({ workOrder, clients, onBack, onUpdate }: { workOrder: WorkOrder; clients: Client[][]; onBack: () => void; onUpdate: (wo: WorkOrder) => void }) {
  const [wo, setWo] = useState<WorkOrder>(workOrder);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const client = (clients as unknown as Client[]).find(c => c.id === wo.clientId);

  const loadDetail = useCallback(async () => {
    const res = await fetch(`/api/work-orders/${wo.id}`);
    if (res.ok) {
      const data = await res.json();
      setWo(data);
    }
  }, [wo.id]);

  useEffect(() => { loadDetail(); }, []);

  const handleStatusChange = async (newStatus: string) => {
    const old = wo.status;
    setWo(prev => ({ ...prev, status: newStatus }));
    await fetch(`/api/work-orders/${wo.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: wo.id, status: newStatus }) });
    loadDetail();
  };

  const handlePriorityChange = async (newPriority: string) => {
    setWo(prev => ({ ...prev, priority: newPriority }));
    await fetch(`/api/work-orders/${wo.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: wo.id, priority: newPriority }) });
    loadDetail();
  };

  const handleAssign = async (person: string) => {
    setWo(prev => ({ ...prev, assignedTo: person }));
    await fetch(`/api/work-orders/${wo.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: wo.id, assignedTo: person }) });
    loadDetail();
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    setSubmitting(true);
    await fetch(`/api/work-orders/${wo.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: wo.id, action: 'comment', body: commentText }) });
    setCommentText('');
    setSubmitting(false);
    loadDetail();
  };

  const handleClose = async () => {
    await fetch(`/api/work-orders/${wo.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: wo.id, action: 'close' }) });
    loadDetail();
  };

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4">
        <ChevronLeft className="w-4 h-4" /> Back to issues
      </button>

      <div className="flex items-start gap-4 mb-6">
        <span className="text-sm font-mono text-slate-400 mt-1">#{wo.id}</span>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900">{wo.title}</h1>
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
            <StatusBadge status={wo.status} />
            <span>opened {timeAgo(wo.createdAt)}</span>
            {wo.assignedTo && <span>· assigned to <span className="font-medium text-slate-700">{wo.assignedTo}</span></span>}
            {client && <span>· <span className="font-medium text-slate-700">{client.name}</span></span>}
          </div>
          {wo.labels && wo.labels.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">{wo.labels.map(l => <LabelBadge key={l} label={l} />)}</div>
          )}
        </div>
        <button onClick={handleClose} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${wo.status === 'closed' ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
          {wo.status === 'closed' ? 'Reopen' : 'Close issue'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Description */}
          {wo.description && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-sm text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">{formatBody(wo.description)}</div>
            </div>
          )}

          {/* Comments */}
          {wo.comments && wo.comments.length > 0 && (
            <div className="space-y-3">
              {wo.comments.map(c => (
                <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold">{c.author.slice(0, 2).toUpperCase()}</div>
                    <span className="text-sm font-medium text-slate-900">{c.author.slice(0, 8)}</span>
                    <span className="text-xs text-slate-400">{timeAgo(c.createdAt)}</span>
                  </div>
                  <div className="text-sm text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">{formatBody(c.body)}</div>
                </div>
              ))}
            </div>
          )}

          {/* Comment box */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <textarea value={commentText} onChange={e => setCommentText(e.target.value)} rows={4} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none font-mono" placeholder="Leave a comment..." />
            <div className="flex justify-end mt-2">
              <button onClick={handleComment} disabled={submitting || !commentText.trim()} className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg disabled:opacity-50">
                <Send className="w-3.5 h-3.5" /> Comment
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Status</label>
              <select value={wo.status} onChange={e => handleStatusChange(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white">
                {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Priority</label>
              <select value={wo.priority} onChange={e => handlePriorityChange(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white">
                {ALL_PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Assignee</label>
              <input value={wo.assignedTo || ''} onChange={e => handleAssign(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm" placeholder="Unassigned" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Labels</label>
              <div className="flex flex-wrap gap-1">{wo.labels?.map(l => <LabelBadge key={l} label={l} />)}</div>
            </div>
          </div>

          {/* Activity */}
          {wo.activity && wo.activity.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Activity</h4>
              <div className="space-y-2">
                {wo.activity.map(a => (
                  <div key={a.id} className="flex items-start gap-2 text-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                    <div>
                      <span className="font-medium text-slate-700">{a.actor.slice(0, 8)}</span>{' '}
                      <span className="text-slate-500">{a.detail}</span>
                      <span className="text-slate-400 ml-1">{timeAgo(a.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- LIST VIEW ----
export default function WorkOrderApp({ initialWorkOrders, initialClients }: { initialWorkOrders: WorkOrder[]; initialClients: Client[] }) {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedWo, setSelectedWo] = useState<WorkOrder | null>(null);

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterLabel, setFilterLabel] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const fetchWorkOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterStatus !== 'all') params.set('status', filterStatus);
    if (filterPriority !== 'all') params.set('priority', filterPriority);
    if (filterLabel.length) params.set('labels', filterLabel.join(','));
    if (searchQuery) params.set('search', searchQuery);
    const res = await fetch(`/api/work-orders?${params}`);
    if (res.ok) setWorkOrders(await res.json());
  }, [filterStatus, filterPriority, filterLabel, searchQuery]);

  useEffect(() => { fetchWorkOrders(); }, [fetchWorkOrders]);

  const handleSelect = async (wo: WorkOrder) => {
    const res = await fetch(`/api/work-orders/${wo.id}`);
    if (res.ok) {
      setSelectedWo(await res.json());
      setSelectedId(wo.id);
    }
  };

  const openCounts = workOrders.filter(w => w.status === 'open').length;
  const inProgressCounts = workOrders.filter(w => w.status === 'in_progress').length;
  const resolvedCounts = workOrders.filter(w => w.status === 'resolved').length;
  const closedCounts = workOrders.filter(w => w.status === 'closed').length;

  if (selectedWo) {
    return <DetailView workOrder={selectedWo} clients={initialClients as any} onBack={() => { setSelectedId(null); setSelectedWo(null); fetchWorkOrders(); }} onUpdate={() => {}} />;
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white" placeholder="Search issues..." />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1.5 px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
          <Filter className="w-4 h-4" /> Filters
          {(filterStatus !== 'all' || filterPriority !== 'all' || filterLabel.length > 0) && (
            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          )}
        </button>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4" /> New Issue
        </button>
      </div>

      {/* Filter Bar */}
      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Status</label>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white">
                <option value="all">All statuses</option>
                {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Priority</label>
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white">
                <option value="all">All priorities</option>
                {ALL_PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Labels</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_LABELS.map(l => (
                <button key={l} type="button" onClick={() => setFilterLabel(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l])}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${filterLabel.includes(l) ? LABEL_COLORS[l] + ' ring-1 ring-offset-1 ring-indigo-200' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          {(filterStatus !== 'all' || filterPriority !== 'all' || filterLabel.length > 0) && (
            <button onClick={() => { setFilterStatus('all'); setFilterPriority('all'); setFilterLabel([]); }} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">Clear all filters</button>
          )}
        </div>
      )}

      {/* Status Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit">
        {[
          { key: 'all', label: 'All', count: workOrders.length },
          { key: 'open', label: 'Open', count: openCounts },
          { key: 'in_progress', label: 'In Progress', count: inProgressCounts },
          { key: 'resolved', label: 'Resolved', count: resolvedCounts },
          { key: 'closed', label: 'Closed', count: closedCounts },
        ].map(tab => (
          <button key={tab.key} onClick={() => setFilterStatus(tab.key)} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${filterStatus === tab.key ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab.label} <span className="ml-1 text-slate-400">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Issue List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {workOrders.length === 0 && (
          <div className="p-12 text-center text-slate-400 text-sm">
            <Circle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No issues found
          </div>
        )}
        {workOrders.map(wo => (
          <div key={wo.id} onClick={() => handleSelect(wo)} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 cursor-pointer transition-colors">
            <StatusBadge status={wo.status} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900 text-sm truncate">{wo.title}</span>
                {wo.labels && wo.labels.slice(0, 3).map(l => <LabelBadge key={l} label={l} />)}
                {wo.labels && wo.labels.length > 3 && <span className="text-[10px] text-slate-400">+{wo.labels.length - 3}</span>}
              </div>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400">
                <span>#{wo.id}</span>
                <span>{timeAgo(wo.createdAt)}</span>
                {wo.assignedTo && <span className="text-slate-500">{wo.assignedTo}</span>}
              </div>
            </div>
            {wo.commentCount && wo.commentCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <MessageSquare className="w-3.5 h-3.5" /> {wo.commentCount}
              </span>
            )}
            <PriorityBadge priority={wo.priority} />
          </div>
        ))}
      </div>

      {showCreate && <CreateForm clients={initialClients} onClose={() => setShowCreate(false)} onCreated={(wo) => { setWorkOrders(prev => [wo, ...prev]); setShowCreate(false); }} />}
    </div>
  );
}
