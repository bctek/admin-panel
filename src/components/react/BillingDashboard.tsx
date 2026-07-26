import React from 'react';

export default function BillingDashboard({ usage }: { usage: any[] }) {
  const total = usage.reduce((acc: number, curr: any) => acc + curr.cost, 0);
  
  return (
    <div className="bg-slate-900 p-8 rounded-xl border border-slate-800 shadow-lg text-white">
      <h2 className="text-xl font-semibold mb-2">AI API Usage & Billing</h2>
      <p className="text-sm text-slate-400 mb-6">Current billing cycle</p>
      
      <p className="text-5xl font-bold text-white mb-8">${total.toFixed(2)}</p>
      
      <div className="space-y-4">
        {usage.length === 0 ? (
          <p className="text-slate-500">No usage recorded yet.</p>
        ) : usage.map((u: any) => (
          <div key={u.id} className="flex justify-between items-center border-b border-slate-800 pb-3">
            <span className="text-slate-300 font-medium">{u.serviceName}</span>
            <span className="text-lg">${u.cost.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
