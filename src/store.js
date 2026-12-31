const fs = require('node:fs');
const path = require('node:path');
const file = path.resolve(process.env.DATA_FILE || './data/items.json');
function read() { try { const value = JSON.parse(fs.readFileSync(file, 'utf8')); return Array.isArray(value) ? value : []; } catch (e) { if (e.code === 'ENOENT') return []; throw e; } }
function write(items) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(items, null, 2) + '\n', { mode: 0o600 }); }
module.exports = { read, write };
