const fs = require('node:fs');
const path = require('node:path');
const { demoItems } = require('./demo-data');

// Vercel serverless functions have a read-only/ephemeral filesystem. When no
// DATA_FILE is configured there, serve seeded fictitious data from memory.
const demoMode = process.env.DEMO_MODE === '1' || (process.env.VERCEL === '1' && !process.env.DATA_FILE);
const file = path.resolve(process.env.DATA_FILE || './data/items.json');
let memory = demoMode ? demoItems() : null;

function isDemoMode() { return demoMode; }
function read() {
  if (demoMode) return memory.map(x => ({ ...x }));
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(value) ? value : [];
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}
function write(items) {
  if (demoMode) { memory = items.map(x => ({ ...x })); return; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(items, null, 2) + '\n', { mode: 0o600 });
}
module.exports = { read, write, isDemoMode };
