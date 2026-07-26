import React, { useState, useEffect } from 'react';

export default function SystemMetrics() {
  const [cpu, setCpu] = useState(42);
  const [memory, setMemory] = useState(68);
  const [requests, setRequests] = useState(1240500);
  
  // Simulate live data stream
  useEffect(() => {
    const int = setInterval(() => {
      setCpu(Math.floor(Math.random() * 20) + 30);
      setMemory(Math.floor(Math.random() * 10) + 60);
      setRequests(prev => prev + Math.floor(Math.random() * 50));
    }, 3000);
    return () => clearInterval(int);
  }, []);

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-900">Live System Metrics</h2>
        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Live (WebSockets)
        </span>
      </div>
      
      <div className="space-y-6">
        {/* CPU */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-slate-700">CPU Usage (Edge)</span>
            <span className="text-slate-500 font-medium">{cpu}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3">
            <div className="bg-indigo-500 h-3 rounded-full transition-all duration-1000 ease-out" style={{ width: `${cpu}%` }}></div>
          </div>
        </div>
        
        {/* Memory */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-slate-700">Memory (Edge)</span>
            <span className="text-slate-500 font-medium">{memory}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3">
            <div className="bg-amber-500 h-3 rounded-full transition-all duration-1000 ease-out" style={{ width: `${memory}%` }}></div>
          </div>
        </div>

        {/* Requests */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-slate-700">Total Requests</span>
            <span className="text-slate-500 font-medium">{requests.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
