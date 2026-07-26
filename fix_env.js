const fs = require('fs');
const files = [
  'src/pages/invoices/[id]/index.astro',
  'src/pages/invoices/[id]/pdf.astro',
  'src/pages/api/work-orders/[id].ts',
  'src/pages/api/invoices/send.ts',
  'src/pages/api/invoices/index.ts',
  'src/pages/api/invoices/update.ts',
  'src/pages/api/invoices/delete.ts',
  'src/pages/api/work-orders.ts',
  'src/pages/api/crm/sync.ts',
  'src/pages/api/webhooks/attio.ts',
  'src/pages/api/metrics.ts'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  
  // If already imported, just remove the local declaration
  if (content.includes('cloudflare:workers')) {
      content = content.replace(/const env\s*=\s*.*locals\.runtime\?\.env;/g, '');
  } else {
      if (file.endsWith('.astro')) {
          content = content.replace('---', "---\nimport { env } from 'cloudflare:workers';");
          content = content.replace(/const env\s*=\s*Astro\.locals\.runtime\?\.env;/g, '');
      } else {
          content = "import { env } from 'cloudflare:workers';\n" + content;
          content = content.replace(/const env\s*=\s*.*locals\.runtime\?\.env;/g, '');
      }
  }
  fs.writeFileSync(file, content);
  console.log('Fixed', file);
}
