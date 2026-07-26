import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font, Svg, Polygon, Rect } from '@react-pdf/renderer';

// Register custom premium font (Inter)
Font.register({
  family: 'Inter',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZJhjp-Ek-_EeA.woff' }, // Regular
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYAZJhjp-Ek-_EeA.woff', fontWeight: 'bold' } // Bold
  ]
});

// Premium Minimalist + Accent Blue
const ACCENT = '#2563EB'; // Electric Blue
const BLACK = '#000000';
const GRAY_TEXT = '#6B7280';
const LIGHT_BORDER = '#E5E7EB';

const styles = StyleSheet.create({
  page: { padding: 50, fontFamily: 'Inter', backgroundColor: '#FFFFFF' },
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 50, paddingBottom: 20, borderBottom: `2pt solid ${BLACK}` },
  
  companyName: { fontSize: 24, fontWeight: 'bold', color: BLACK },
  companyDetails: { fontSize: 10, color: GRAY_TEXT, marginTop: 4 },
  
  // Right side header
  headerRight: { alignItems: 'flex-end', position: 'relative', width: 200 },
  invoiceTitle: { fontSize: 28, fontWeight: 'bold', color: BLACK, letterSpacing: -1, marginTop: 60 },
  invoiceMeta: { fontSize: 10, color: GRAY_TEXT, marginTop: 4 },
  
  // The geometric seal
  sealContainer: { position: 'absolute', top: 0, right: 0 },

  billingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  billToTitle: { fontSize: 10, fontWeight: 'bold', color: ACCENT, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  clientName: { fontSize: 14, fontWeight: 'bold', color: BLACK },
  clientDetails: { fontSize: 10, color: GRAY_TEXT, marginTop: 4 },
  
  tableHeader: { flexDirection: 'row', backgroundColor: BLACK, padding: 10, borderRadius: 2, marginBottom: 10 },
  colDesc: { flex: 3, fontSize: 10, fontWeight: 'bold', color: '#FFFFFF' },
  colType: { flex: 1, fontSize: 10, fontWeight: 'bold', color: '#FFFFFF' },
  colQty: { flex: 1, fontSize: 10, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
  colRate: { flex: 1, fontSize: 10, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'right' },
  colTotal: { flex: 1, fontSize: 10, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'right' },
  
  tableRow: { flexDirection: 'row', padding: '12 10', borderBottom: `1pt solid ${LIGHT_BORDER}` },
  cellDesc: { flex: 3, fontSize: 10, color: BLACK },
  cellType: { flex: 1, fontSize: 9, color: GRAY_TEXT, textTransform: 'uppercase' },
  cellQty: { flex: 1, fontSize: 10, color: GRAY_TEXT, textAlign: 'center' },
  cellRate: { flex: 1, fontSize: 10, color: GRAY_TEXT, textAlign: 'right' },
  cellTotal: { flex: 1, fontSize: 10, fontWeight: 'bold', color: BLACK, textAlign: 'right' },
  
  totalsContainer: { marginTop: 20, alignItems: 'flex-end' },
  totalRow: { flexDirection: 'row', width: 200, justifyContent: 'space-between', marginBottom: 8 },
  totalLabel: { fontSize: 10, color: GRAY_TEXT },
  totalValue: { fontSize: 10, color: BLACK },
  grandTotalRow: { flexDirection: 'row', width: 200, justifyContent: 'space-between', paddingTop: 10, borderTop: `2pt solid ${ACCENT}`, marginTop: 4 },
  grandTotalLabel: { fontSize: 12, fontWeight: 'bold', color: BLACK },
  grandTotalValue: { fontSize: 14, fontWeight: 'bold', color: ACCENT },
  
  footer: { position: 'absolute', bottom: 50, left: 50, right: 50, borderTop: `1pt solid ${LIGHT_BORDER}`, paddingTop: 20 },
  footerText: { fontSize: 9, color: GRAY_TEXT, textAlign: 'center', lineHeight: 1.5 }
});

const BCTekLogo = () => (
  <View style={{ position: 'absolute', top: -5, right: 0, flexDirection: 'row' }}>
    <Text style={{ fontSize: 38, fontWeight: 'bold', color: BLACK, letterSpacing: -2 }}>BC</Text>
    <Text style={{ fontSize: 38, fontWeight: 'bold', color: ACCENT, letterSpacing: -1 }}>Tek</Text>
  </View>
);

export interface LineItem {
  description: string;
  type: 'Labor' | 'Material' | 'Fee';
  qty: number;
  rate: number;
}

export interface InvoiceTemplateProps {
  invoiceId: string;
  clientName: string;
  clientAddress?: string;
  issuedAt: string;
  dueDate: string;
  lineItems: LineItem[];
  taxRate?: number;
}

export const InvoiceTemplate = ({ invoiceId, clientName, clientAddress, issuedAt, dueDate, lineItems, taxRate = 0 }: InvoiceTemplateProps) => {
  const subtotal = lineItems.reduce((acc, item) => acc + (item.qty * item.rate), 0);
  const taxAmount = subtotal * taxRate;
  const grandTotal = subtotal + taxAmount;

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        
        {/* HEADER */}
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.companyName}>BCTek Field Services</Text>
            <Text style={styles.companyDetails}>123 Tech Boulevard, Suite 400</Text>
            <Text style={styles.companyDetails}>support@bctek.com | (555) 123-4567</Text>
          </View>
          <View style={styles.headerRight}>
            <BCTekLogo />
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceMeta}>#{invoiceId}</Text>
            <Text style={styles.invoiceMeta}>Date: {new Date(issuedAt).toLocaleDateString()}</Text>
          </View>
        </View>

        {/* BILLING INFO */}
        <View style={styles.billingRow}>
          <View>
            <Text style={styles.billToTitle}>Bill To</Text>
            <Text style={styles.clientName}>{clientName}</Text>
            {clientAddress && <Text style={styles.clientDetails}>{clientAddress}</Text>}
          </View>
          <View>
             <Text style={styles.billToTitle}>Terms</Text>
             <Text style={styles.clientDetails}>Due Date: {new Date(dueDate).toLocaleDateString()}</Text>
             <Text style={styles.clientDetails}>Net 30 Days</Text>
          </View>
        </View>

        {/* LINE ITEMS TABLE */}
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>DESCRIPTION</Text>
          <Text style={styles.colType}>TYPE</Text>
          <Text style={styles.colQty}>QTY</Text>
          <Text style={styles.colRate}>RATE</Text>
          <Text style={styles.colTotal}>AMOUNT</Text>
        </View>
        
        {lineItems.map((item, idx) => (
          <View key={idx} style={styles.tableRow}>
            <Text style={styles.cellDesc}>{item.description}</Text>
            <Text style={styles.cellType}>{item.type}</Text>
            <Text style={styles.cellQty}>{item.qty}</Text>
            <Text style={styles.cellRate}>${item.rate.toFixed(2)}</Text>
            <Text style={styles.cellTotal}>${(item.qty * item.rate).toFixed(2)}</Text>
          </View>
        ))}

        {/* TOTALS */}
        <View style={styles.totalsContainer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>${subtotal.toFixed(2)}</Text>
          </View>
          {taxRate > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax ({(taxRate * 100).toFixed(1)}%):</Text>
              <Text style={styles.totalValue}>${taxAmount.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>TOTAL DUE:</Text>
            <Text style={styles.grandTotalValue}>${grandTotal.toFixed(2)}</Text>
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Please make checks payable to BCTek Field Services.</Text>
          <Text style={styles.footerText}>Payment is due within 30 days. Thank you for your business!</Text>
        </View>

      </Page>
    </Document>
  );
};
