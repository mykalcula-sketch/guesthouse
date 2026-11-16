// Prints which business details are still missing in src/config/business.ts.
// Usage: npm run setup-check

import { business } from '../src/config/business.ts';
import { adminConfigProblems } from '../src/lib/env.ts';
import { setupChecklist } from '../src/lib/setup.ts';

const items = setupChecklist(business);
const missing = items.filter((i) => !i.done);
console.log('\nWebsite setup checklist (src/config/business.ts)\n');
for (const i of items) console.log(`  ${i.done ? '✔' : '✘'} ${i.label}${!i.done && i.hint ? `  — ${i.hint}` : ''}`);
const admin = adminConfigProblems();
console.log(`\nAdmin login (.env): ${admin.length ? 'NOT ready\n  - ' + admin.join('\n  - ') : 'ready'}`);
console.log(`\n${missing.length} of ${items.length} items still missing.\n`);
