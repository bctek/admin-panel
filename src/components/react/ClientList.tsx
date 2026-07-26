import React, { useState } from 'react';

export default function ClientList({ initialClients }: { initialClients: any[] }) {
  const [search, setSearch] = useState('');
  const filtered = initialClients.filter((c: any) => c.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-bold">Clients</h2>
        <input 
          type="text" 
          placeholder="Search clients..." 
          className="border border-slate-300 p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr><th className="px-6 py-3 font-medium">Name</th><th className="px-6 py-3 font-medium">Email</th></tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr><td colSpan={2} className="px-6 py-8 text-center text-slate-500">No clients found.</td></tr>
          ) : filtered.map((c: any) => (
            <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50/50">
              <td className="px-6 py-4 font-medium text-slate-900">{c.name}</td>
              <td className="px-6 py-4 text-slate-500">{c.email || 'N/A'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
