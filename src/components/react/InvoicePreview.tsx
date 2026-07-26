import React, { useEffect, useState } from 'react';
import { PDFViewer } from '@react-pdf/renderer';
import { InvoiceTemplate } from './InvoiceTemplate';
import type { LineItem } from './InvoiceTemplate';

interface InvoicePreviewProps {
  invoiceId: string;
  clientName: string;
  clientEmail?: string;
  issuedAt: string;
  dueDate: string;
  lineItems: LineItem[];
  taxRate: number;
}

export default function InvoicePreview({
  invoiceId,
  clientName,
  clientEmail,
  issuedAt,
  dueDate,
  lineItems,
  taxRate
}: InvoicePreviewProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return <div className="p-8 text-slate-500 font-medium">Loading High-Fidelity PDF Engine...</div>;

  return (
    <div className="w-full h-[800px] rounded-xl overflow-hidden shadow-2xl border border-slate-200">
      <PDFViewer width="100%" height="100%">
        <InvoiceTemplate 
          invoiceId={invoiceId}
          clientName={clientName}
          clientAddress={clientEmail} // Using email in place of address for now
          issuedAt={issuedAt}
          dueDate={dueDate}
          lineItems={lineItems}
          taxRate={taxRate}
        />
      </PDFViewer>
    </div>
  );
}
