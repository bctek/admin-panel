import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper
} from '@tanstack/react-table';
import { format } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { FileText, CheckCircle, Clock, AlertCircle, Search, Plus, Trash2, X } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import ErrorBoundary from './ErrorBoundary';

interface Client { id: string; name: string; }
interface Invoice { id: string; clientId?: string; attioCompanyId?: string; amount: number; status: string; dueDate: string; }

const invoiceSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  taxRate: z.number().min(0),
  lineItems: z.array(z.object({
    description: z.string().min(1, "Required"),
    type: z.enum(['Labor', 'Material', 'Fee']),
    qty: z.number().min(1),
    rate: z.number().min(0)
  })).min(1, "At least one line item is required")
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

const COLORS = ['#2563eb', '#f59e0b', '#ef4444']; 

export default function InvoiceManager({ initialInvoices, initialClients }: { initialInvoices: Invoice[]; initialClients: Client[]; }) {
  const [showModal, setShowModal] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices || []);
  const [globalFilter, setGlobalFilter] = useState('');

  const { register, control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<InvoiceFormValues>({ 
      resolver: zodResolver(invoiceSchema),
      defaultValues: { taxRate: 0, lineItems: [{ description: '', type: 'Labor', qty: 1, rate: 0 }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lineItems" });
  
  // Auto-calculate modal total
  const watchedItems = watch("lineItems");
  const watchedTax = watch("taxRate");
  const currentSubtotal = (watchedItems || []).reduce((acc, item) => acc + ((item.qty || 0) * (item.rate || 0)), 0);
  const currentTotal = currentSubtotal + (currentSubtotal * (watchedTax || 0));

  useEffect(() => {
    document.body.style.overflow = showModal ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [showModal]);

  const onSubmit = async (data: InvoiceFormValues) => {
    try {
      const calculatedAmount = data.lineItems.reduce((acc, item) => acc + (item.qty * item.rate), 0) * (1 + data.taxRate);
      
      const payload = {
          clientId: data.clientId,
          amount: calculatedAmount,
          dueDate: data.dueDate,
          taxRate: data.taxRate,
          lineItems: JSON.stringify(data.lineItems),
          status: 'Pending'
      };

      const res = await fetch('/api/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const { id } = await res.json();
        setInvoices(prev => [{ id, clientId: data.clientId, amount: calculatedAmount, status: 'Pending', dueDate: data.dueDate }, ...prev]);
        setShowModal(false);
        reset();
        toast.success(`Invoice ${id} created successfully.`);
      } else {
        throw new Error('Server returned an error');
      }
    } catch (err) { 
        console.error(err);
        toast.error('Failed to create invoice.');
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
      const prevInvoices = [...invoices];
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: newStatus } : inv));
      
      try {
          const res = await fetch('/api/invoices/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: newStatus }) });
          if (!res.ok) throw new Error('API Error');
          toast.success('Status updated.');
      } catch (e) {
          setInvoices(prevInvoices);
          toast.error('Failed to update status. Reverting change.');
      }
  };

  const deleteInvoice = async (id: string) => {
      if (!confirm('Are you sure you want to delete this invoice?')) return;
      const prevInvoices = [...invoices];
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      
      try {
          const res = await fetch('/api/invoices/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
          if (!res.ok) throw new Error('API Error');
          toast.success('Invoice deleted.');
      } catch (e) {
          setInvoices(prevInvoices);
          toast.error('Failed to delete invoice. Reverting change.');
      }
  };

  // KPIs
  const totalRevenue = useMemo(() => invoices.filter(i => i.status === 'Paid').reduce((acc, curr) => acc + curr.amount, 0), [invoices]);
  const overdueAmount = useMemo(() => invoices.filter(i => i.status === 'Overdue').reduce((acc, curr) => acc + curr.amount, 0), [invoices]);
  const statusData = useMemo(() => {
    const paid = invoices.filter(i => i.status === 'Paid').reduce((acc, curr) => acc + curr.amount, 0);
    const pending = invoices.filter(i => i.status === 'Pending').reduce((acc, curr) => acc + curr.amount, 0);
    const overdue = invoices.filter(i => i.status === 'Overdue').reduce((acc, curr) => acc + curr.amount, 0);
    return [ { name: 'Paid', value: paid }, { name: 'Pending', value: pending }, { name: 'Overdue', value: overdue }].filter(d => d.value > 0);
  }, [invoices]);

  // Table setup
  const columnHelper = createColumnHelper<Invoice>();
  const columns = useMemo(() => [
    columnHelper.accessor('id', {
      header: 'Invoice ID',
      cell: info => <a href={`/invoices/${info.getValue()}`} className="font-bold text-blue-600 hover:text-blue-800 hover:underline transition-colors">{info.getValue()}</a>,
    }),
    columnHelper.accessor('clientId', {
      header: 'Client',
      cell: info => {
          const cId = info.getValue() || info.row.original.attioCompanyId;
          const client = initialClients.find(c => c.id === cId);
          return <span className="text-slate-600 font-medium">{client?.name || cId}</span>;
      },
    }),
    columnHelper.accessor('amount', {
      header: 'Amount',
      cell: info => <span className="font-bold text-slate-900">${info.getValue().toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const status = info.getValue();
        let colorClass = "text-amber-700 bg-amber-50 border-amber-200";
        if (status === 'Paid') colorClass = "text-blue-700 bg-blue-50 border-blue-200";
        if (status === 'Overdue') colorClass = "text-red-700 bg-red-50 border-red-200";
        
        return (
            <select 
                value={status} 
                onChange={(e) => updateStatus(info.row.original.id, e.target.value)}
                className={`flex items-center gap-1.5 border px-2.5 py-1 rounded-full w-max text-xs font-semibold appearance-none cursor-pointer outline-none ${colorClass}`}
            >
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
            </select>
        );
      },
    }),
    columnHelper.accessor('dueDate', {
      header: 'Due Date',
      cell: info => {
        const val = info.getValue();
        try { return val ? format(new Date(val), 'MMM d, yyyy') : 'N/A'; } catch { return val; }
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
            <a href={`/invoices/${row.original.id}/pdf`} className="flex items-center justify-center gap-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-3 py-1.5 rounded-md text-sm font-medium transition-colors">
            <FileText className="w-4 h-4" /> View PDF
            </a>
            <button onClick={() => deleteInvoice(row.original.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                <Trash2 className="w-4 h-4" />
            </button>
        </div>
      )
    })
  ], [initialClients]);

  const table = useReactTable({
    data: invoices,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <ErrorBoundary>
    <Toaster position="top-right" richColors />
    <div className="bg-slate-50 min-h-screen p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Invoice Dashboard</h1>
            <p className="text-slate-500 text-sm mt-1">Manage and track your financial health</p>
          </div>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-shadow shadow-sm shadow-blue-600/20">
            <Plus className="w-4 h-4" /> Create Invoice
          </button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center">
            <span className="text-slate-500 text-sm font-medium mb-1">Total Revenue (Paid)</span>
            <span className="text-3xl font-bold text-slate-900">${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center">
            <span className="text-slate-500 text-sm font-medium mb-1">Overdue Amount</span>
            <span className="text-3xl font-bold text-red-600">${overdueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center h-full min-h-[120px]">
            <div className="flex-1">
              <span className="block text-slate-500 text-sm font-medium mb-2">Revenue Split</span>
              <div className="flex flex-col gap-1 text-xs">
                {statusData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between pr-4">
                    <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>{d.name}</span>
                    <span className="font-semibold text-slate-700">${d.value.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="w-24 h-24">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={25} outerRadius={40} paddingAngle={2} dataKey="value">
                    {statusData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <RechartsTooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
            <h2 className="text-lg font-bold text-slate-900">All Invoices</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Client or ID..."
                value={globalFilter ?? ''}
                onChange={e => setGlobalFilter(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all w-full sm:w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id} className="bg-slate-50/50 border-b border-slate-200">
                    {headerGroup.headers.map(header => (
                      <th key={header.id} className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map(row => (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id} className="px-6 py-4 whitespace-nowrap text-sm">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-8 text-center text-slate-500 text-sm">
                      No invoices found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50/30">
            <span className="text-sm text-slate-500">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <div className="flex gap-2">
              <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="px-3 py-1.5 border border-slate-200 rounded-md text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Previous</button>
              <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="px-3 py-1.5 border border-slate-200 rounded-md text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Next</button>
            </div>
          </div>
        </div>

        {/* Create Invoice Modal with Line Items */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Create Field Invoice</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5"/></button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                <form id="invoice-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Client</label>
                        <select {...register('clientId')} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none bg-white">
                        <option value="">Select a client...</option>
                        {initialClients?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        {errors.clientId && <p className="text-red-500 text-xs mt-1.5 font-medium">{errors.clientId.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
                        <input type="date" {...register('dueDate')} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none" />
                        {errors.dueDate && <p className="text-red-500 text-xs mt-1.5 font-medium">{errors.dueDate.message}</p>}
                    </div>
                  </div>

                  {/* Line Items Section */}
                  <div className="pt-4 border-t border-slate-100">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold text-slate-900">Line Items</h4>
                        <button type="button" onClick={() => append({ description: '', type: 'Labor', qty: 1, rate: 0 })} className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1">
                            <Plus className="w-4 h-4"/> Add Item
                        </button>
                      </div>

                      <div className="space-y-3">
                          {fields.map((field, index) => (
                              <div key={field.id} className="flex gap-2 items-start">
                                  <div className="flex-1">
                                      <input {...register(`lineItems.${index}.description`)} placeholder="Description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-600 outline-none" />
                                  </div>
                                  <div className="w-28">
                                      <select {...register(`lineItems.${index}.type`)} className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm focus:ring-2 focus:ring-blue-600 outline-none bg-white">
                                          <option value="Labor">Labor</option>
                                          <option value="Material">Material</option>
                                          <option value="Fee">Fee</option>
                                      </select>
                                  </div>
                                  <div className="w-20">
                                      <input type="number" step="0.5" {...register(`lineItems.${index}.qty`, { valueAsNumber: true })} placeholder="Qty" className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm focus:ring-2 focus:ring-blue-600 outline-none" />
                                  </div>
                                  <div className="w-24">
                                      <input type="number" step="0.01" {...register(`lineItems.${index}.rate`, { valueAsNumber: true })} placeholder="Rate" className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm focus:ring-2 focus:ring-blue-600 outline-none" />
                                  </div>
                                  <button type="button" onClick={() => remove(index)} className="p-2 text-slate-400 hover:text-red-600 mt-1"><Trash2 className="w-4 h-4"/></button>
                              </div>
                          ))}
                      </div>
                      {errors.lineItems && <p className="text-red-500 text-xs mt-2 font-medium">{errors.lineItems.message}</p>}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                      <div className="w-32">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Tax Rate</label>
                        <select {...register('taxRate', { valueAsNumber: true })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-600 outline-none bg-white">
                            <option value="0">0%</option>
                            <option value="0.05">5%</option>
                            <option value="0.0825">8.25%</option>
                            <option value="0.10">10%</option>
                        </select>
                      </div>
                      <div className="text-right">
                          <p className="text-sm text-slate-500 mb-1">Total Due</p>
                          <p className="text-3xl font-bold text-blue-600">${currentTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                      </div>
                  </div>

                </form>
              </div>

              <div className="p-6 border-t border-slate-100 flex gap-3 bg-slate-50 rounded-b-2xl">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-slate-300 bg-white rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" form="invoice-form" disabled={isSubmitting} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors shadow-sm shadow-blue-600/20">{isSubmitting ? 'Processing...' : 'Generate Invoice'}</button>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
    </ErrorBoundary>
  );
}