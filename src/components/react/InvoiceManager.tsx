import React from 'react';

export default function InvoiceManager({ initialInvoices }: { initialInvoices: any[] }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-900">Invoice Manager</h2>
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors">
          Create Invoice
        </button>
      </div>
      {initialInvoices.length === 0 ? (
        <div className="text-center py-8 text-slate-500">No invoices generated yet.</div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {initialInvoices.map((inv: any) => (
            <li key={inv.id} className="py-4 flex items-center justify-between hover:bg-slate-50/50 px-4 rounded-lg">
              <div className="flex flex-col">
                <span className="font-medium text-slate-900">{inv.id}</span>
                <span className={`text-xs font-medium mt-1 ${
                  inv.status === 'Paid' ? 'text-emerald-600' :
                  inv.status === 'Overdue' ? 'text-red-600' :
                  'text-amber-600'
                }`}>{inv.status}</span>
              </div>
              <span className="font-bold text-slate-900">${inv.amount.toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
