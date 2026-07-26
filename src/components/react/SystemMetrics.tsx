import React, { useState, useEffect } from 'react';

interface BillingByService {
	service: string;
	total: number;
}

interface Metrics {
	projects: number;
	totalInvoiced: number;
	pendingInvoices: number;
	billingByService: BillingByService[];
}

export default function SystemMetrics() {
	const [metrics, setMetrics] = useState<Metrics | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const fetchMetrics = async () => {
			try {
				const res = await fetch('/api/metrics');
				if (res.ok) {
					const data = await res.json();
					const sanitized: Metrics = {
						projects: data.projects ?? 0,
						totalInvoiced: data.totalInvoiced ?? 0,
						pendingInvoices: data.pendingInvoices ?? 0,
						billingByService: (data.billingByService ?? []).map((b: any) => ({
							service: b.service,
							total: b.total ?? 0,
						})),
					};
					setMetrics(sanitized);
				}
			} catch {
				setMetrics(null);
			} finally {
				setLoading(false);
			}
		};
		fetchMetrics();
		const int = setInterval(fetchMetrics, 10000);
		return () => clearInterval(int);
	}, []);

	const totalBilling = metrics?.billingByService.reduce((s, b) => s + b.total, 0) ?? 0;
	const projectCount = metrics?.projects ?? 0;
	const invoiced = metrics?.totalInvoiced ?? 0;

	return (
		<div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
			<div className="flex items-center justify-between mb-6">
				<h2 className="text-xl font-bold text-slate-900">System Metrics</h2>
				<span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
					<span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
					Live
				</span>
			</div>

			{loading && !metrics ? (
				<div className="text-center py-8 text-slate-500">Loading metrics...</div>
			) : (
				<div className="space-y-6">
					<div>
						<div className="flex justify-between text-sm mb-2">
							<span className="font-medium text-slate-700">Active Projects</span>
							<span className="text-slate-500 font-medium">{projectCount}</span>
						</div>
						<div className="w-full bg-slate-100 rounded-full h-3">
							<div className="bg-blue-500 h-3 rounded-full transition-all duration-700" style={{ width: `${Math.min(projectCount * 10, 100)}%` }}></div>
						</div>
					</div>

					<div>
						<div className="flex justify-between text-sm mb-2">
							<span className="font-medium text-slate-700">Total Invoiced</span>
							<span className="text-slate-500 font-medium">${invoiced.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
						</div>
					</div>

					<div>
						<div className="flex justify-between text-sm mb-2">
							<span className="font-medium text-slate-700">AI API Spend</span>
							<span className="text-slate-500 font-medium">${totalBilling.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
						</div>
					</div>

					{metrics?.billingByService && metrics.billingByService.length > 0 && (
						<div className="pt-4 border-t border-slate-100 space-y-2">
							<span className="text-xs font-medium text-slate-500 uppercase tracking-wide">By Service</span>
							{metrics.billingByService.map((b) => (
								<div key={b.service} className="flex justify-between text-sm">
									<span className="text-slate-600">{b.service}</span>
									<span className="font-medium text-slate-900">${b.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
								</div>
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
}
