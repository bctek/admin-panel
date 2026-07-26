import React, { useState } from 'react';
import { Toaster, toast } from 'sonner';
import ErrorBoundary from './ErrorBoundary';

interface LineItem {
  description: string;
  type: string;
  qty: number;
  rate: number;
}

interface InvoicePortalProps {
  invoiceId: string;
  clientName: string;
  clientEmail: string;
  issuedAt: string;
  dueDate: string;
  lineItems: LineItem[];
  taxRate: number;
  amount: number;
  status: string;
}

export default function InvoicePortal({
  invoiceId,
  clientName,
  clientEmail,
  issuedAt,
  dueDate,
  lineItems,
  taxRate,
  amount,
  status: initialStatus
}: InvoicePortalProps) {
  const [status, setStatus] = useState(initialStatus);
  const [isSending, setIsSending] = useState(false);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editedItems, setEditedItems] = useState<LineItem[]>(lineItems);
  const [editedTax, setEditedTax] = useState(taxRate);
  const [editedDue, setEditedDue] = useState(dueDate);

  const subtotal = editedItems.reduce((acc, item) => acc + (item.qty * item.rate), 0);
  const taxAmount = subtotal * (editedTax / 100);
  const total = subtotal + taxAmount;

  const handleStatusUpdate = async (newStatus: string) => {
    const prevStatus = status;
    setStatus(newStatus);
    try {
        const res = await fetch('/api/invoices/update', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ id: invoiceId, status: newStatus }) 
        });
        if (!res.ok) throw new Error('Network error');
        toast.success(`Invoice marked as ${newStatus}`);
    } catch (e) {
        console.error("Failed to update status", e);
        setStatus(prevStatus);
        toast.error('Failed to update status. Reverting change.');
    }
  };

  const handleMarkPaid = () => handleStatusUpdate('Paid');
  const handleApprove = () => handleStatusUpdate('Approved');
  const handleUnlock = () => handleStatusUpdate('Pending');

  const handleSend = async () => {
    setIsSending(true);
    try {
        const res = await fetch('/api/invoices/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: invoiceId })
        });
        if (!res.ok) throw new Error('API Error');
        toast.success('Invoice dispatched successfully');
    } catch (e) {
        toast.error('Failed to dispatch email. API endpoint not configured.');
    } finally {
        setIsSending(false);
    }
  };

  const handleSaveEdit = async () => {
      setIsSending(true);
      try {
          const res = await fetch('/api/invoices/edit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  id: invoiceId,
                  lineItems: editedItems,
                  taxRate: editedTax,
                  amount: total,
                  dueDate: editedDue
              })
          });
          if (!res.ok) throw new Error('Failed to save');
          toast.success('Invoice updated successfully');
          setIsEditing(false);
      } catch (e) {
          toast.error('Failed to save edits');
      } finally {
          setIsSending(false);
      }
  };

  return (
    <ErrorBoundary>
    <Toaster position="top-right" richColors />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Main Invoice Document - Emulating BCTek Stark Design */}
      <div className="lg:col-span-2 bg-black text-white rounded-xl shadow-2xl border border-neutral-800 overflow-hidden font-sans">
        {/* Header */}
        <div className="p-10 border-b border-neutral-800 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tighter text-white">BCTEK</h1>
            <p className="text-blue-500 font-semibold tracking-widest text-xs mt-1 uppercase">Cloud Solutions</p>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
                {status === 'Approved' && (
                    <div className="flex items-center gap-1 text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md text-xs font-bold tracking-widest uppercase border border-emerald-500/20">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        Approved & Locked
                    </div>
                )}
                <h2 className="text-2xl font-light text-neutral-400">INVOICE</h2>
            </div>
            <p className="text-sm font-mono text-neutral-500 mt-1">#{invoiceId.substring(0, 8).toUpperCase()}</p>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-8 p-10 bg-[#0a0a0a]">
          <div>
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Billed To</p>
            <p className="font-medium text-lg">{clientName}</p>
            <p className="text-neutral-400 text-sm">{clientEmail}</p>
          </div>
          <div className="text-right">
            <div className="mb-4">
              <p className="text-xs text-neutral-500 uppercase tracking-wider mb-1">Date Issued</p>
              <p className="font-mono text-sm">{new Date(issuedAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs text-blue-500 uppercase tracking-wider mb-1">Due Date</p>
              {isEditing ? (
                  <input type="date" value={editedDue.split('T')[0]} onChange={e => setEditedDue(e.target.value)} className="bg-neutral-900 border border-neutral-700 text-white px-2 py-1 text-sm font-mono rounded" />
              ) : (
                  <p className="font-mono text-sm text-blue-100">{new Date(editedDue).toLocaleDateString()}</p>
              )}
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="p-10 min-h-[300px]">
          <div className="border-b border-neutral-800 pb-3 flex text-xs uppercase tracking-wider text-neutral-500">
            <div className="flex-1">Description</div>
            <div className="w-24 text-right">Qty</div>
            <div className="w-32 text-right">Rate</div>
            <div className="w-32 text-right text-blue-500">Amount</div>
          </div>
          
          <div className="py-4 space-y-4">
            {editedItems.map((item, i) => (
              <div key={i} className="flex text-sm items-center gap-2">
                {isEditing ? (
                  <>
                    <input type="text" value={item.description} onChange={e => { const newItems = [...editedItems]; newItems[i].description = e.target.value; setEditedItems(newItems); }} className="flex-1 bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-white outline-none" />
                    <input type="number" value={item.qty} onChange={e => { const newItems = [...editedItems]; newItems[i].qty = Number(e.target.value); setEditedItems(newItems); }} className="w-20 text-right bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-white font-mono outline-none" />
                    <input type="number" value={item.rate} onChange={e => { const newItems = [...editedItems]; newItems[i].rate = Number(e.target.value); setEditedItems(newItems); }} className="w-28 text-right bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-white font-mono outline-none" />
                  </>
                ) : (
                  <>
                    <div className="flex-1 font-medium">{item.description} <span className="ml-2 text-xs text-neutral-600 bg-neutral-900 px-2 py-0.5 rounded-full">{item.type}</span></div>
                    <div className="w-24 text-right font-mono text-neutral-400">{item.qty}</div>
                    <div className="w-32 text-right font-mono text-neutral-400">${item.rate.toFixed(2)}</div>
                  </>
                )}
                <div className="w-32 text-right font-mono font-medium">${(item.qty * item.rate).toFixed(2)}</div>
              </div>
            ))}
            
            {isEditing && (
                <button onClick={() => setEditedItems([...editedItems, { description: 'New Item', type: 'Labor', qty: 1, rate: 0 }])} className="text-xs text-blue-500 hover:text-blue-400">+ Add Line Item</button>
            )}
          </div>
        </div>

        {/* Totals */}
        <div className="p-10 bg-blue-600 text-white flex justify-end">
          <div className="w-72 space-y-2">
            <div className="flex justify-between text-blue-200 text-sm items-center">
              <span>Subtotal</span>
              <span className="font-mono">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-blue-200 text-sm items-center">
              <span>
                  Tax {isEditing ? (
                      <input type="number" value={editedTax * 100} onChange={e => setEditedTax(Number(e.target.value) / 100)} className="w-16 bg-blue-700 border border-blue-500 rounded px-1 ml-1 text-white text-right" />
                  ) : (
                      `(${(editedTax * 100).toFixed(2)}%)`
                  )}
              </span>
              <span className="font-mono">${taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-2xl pt-4 border-t border-blue-500 mt-4">
              <span>Total</span>
              <span className="font-mono">${total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Controls & Activity */}
      <div className="space-y-6">
        {/* Actions */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-slate-900">Portal Actions</h3>
            <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                status === 'Paid' ? 'bg-blue-100 text-blue-700' : 
                status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                status === 'Overdue' ? 'bg-red-100 text-red-700' :
                'bg-amber-100 text-amber-700'
            }`}>
              {status}
            </span>
          </div>
          
          <div className="space-y-3">
            <button 
              onClick={handleSend}
              disabled={isSending || status !== 'Approved'}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  status === 'Approved' 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
              title={status !== 'Approved' ? 'Invoice must be approved before sending' : ''}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              {isSending ? 'Sending Link...' : 'Send to Client'}
            </button>
            <a href={`/invoices/${invoiceId}/pdf`} className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-lg text-sm font-medium transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              Download High-Res PDF
            </a>
            
            {status !== 'Paid' && status !== 'Approved' && (
              <>
                  <button onClick={handleApprove} className="w-full flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 py-2.5 rounded-lg text-sm font-medium transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Approve & Lock Invoice
                  </button>
                  
                  {isEditing ? (
                      <button onClick={handleSaveEdit} disabled={isSending} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white border border-blue-700 py-2.5 rounded-lg text-sm font-medium transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                          Save Changes
                      </button>
                  ) : (
                      <button onClick={() => setIsEditing(true)} className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 py-2.5 rounded-lg text-sm font-medium transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          Edit Invoice Details
                      </button>
                  )}
              </>
            )}

            {status === 'Approved' && (
              <button onClick={handleUnlock} className="w-full flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 py-2.5 rounded-lg text-sm font-medium transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" /></svg>
                Unlock (Admin Only)
              </button>
            )}

            {(status === 'Approved' || status === 'Overdue') && (
              <button onClick={handleMarkPaid} className="w-full flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 py-2.5 rounded-lg text-sm font-medium transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                Mark as Paid
              </button>
            )}
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-6">Activity Timeline</h3>
          <div className="relative border-l-2 border-slate-100 ml-3 space-y-6">
            <div className="relative pl-6">
              <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-[7px] top-1.5 ring-4 ring-white"></div>
              <p className="text-sm font-medium text-slate-900">Invoice Drafted</p>
              <p className="text-xs text-slate-500 mt-0.5">{new Date(issuedAt).toLocaleString()}</p>
            </div>
            <div className="relative pl-6">
              <div className="absolute w-3 h-3 bg-slate-300 rounded-full -left-[7px] top-1.5 ring-4 ring-white"></div>
              <p className="text-sm font-medium text-slate-900">D1 Resources Linked</p>
              <p className="text-xs text-slate-500 mt-0.5">Automated Sync</p>
            </div>
            {isSending && (
              <div className="relative pl-6">
                <div className="absolute w-3 h-3 bg-blue-400 rounded-full -left-[7px] top-1.5 ring-4 ring-white animate-pulse"></div>
                <p className="text-sm font-medium text-blue-700">Dispatching Email...</p>
                <p className="text-xs text-slate-500 mt-0.5">Just now</p>
              </div>
            )}
            <div className={`relative pl-6 ${!isSending && 'opacity-50'}`}>
              <div className="absolute w-3 h-3 bg-slate-300 rounded-full -left-[7px] top-1.5 ring-4 ring-white"></div>
              <p className="text-sm font-medium text-slate-900">Viewed by Client</p>
              <p className="text-xs text-slate-500 mt-0.5">Pending</p>
            </div>
            {status === 'Approved' && (
              <div className="relative pl-6">
                <div className="absolute w-3 h-3 bg-emerald-500 rounded-full -left-[7px] top-1.5 ring-4 ring-white"></div>
                <p className="text-sm font-medium text-emerald-700">Invoice Approved & Locked</p>
                <p className="text-xs text-slate-500 mt-0.5">Ready for dispatch</p>
              </div>
            )}
            {status === 'Paid' && (
              <div className="relative pl-6">
                <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-[7px] top-1.5 ring-4 ring-white"></div>
                <p className="text-sm font-medium text-blue-700">Payment Received</p>
                <p className="text-xs text-slate-500 mt-0.5">Manual Entry</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </ErrorBoundary>
  );
}
