const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const store = require('./store');
const { parseDate, addCycle } = require('./dates');
const { dashboard } = require('./logic');
const root = path.resolve(__dirname, '../public');
const validTypes = ['subscription', 'bill', 'document', 'warranty'];
const validCycles = ['one-time', 'monthly', 'yearly'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function validate(input, prior = {}) {
  const item = { ...prior, ...input };
  if (!String(item.name || '').trim()) throw new Error('Name is required');
  if (!validTypes.includes(item.type)) throw new Error('Invalid item type');
  if (!validCycles.includes(item.cycle)) throw new Error('Invalid cycle');
  if (!Number.isFinite(Number(item.amount)) || Number(item.amount) < 0) throw new Error('Amount must be a non-negative number');
  parseDate(item.dueDate);
  const lead = Number(item.reminderDays ?? 7);
  if (!Number.isInteger(lead) || lead < 0 || lead > 365) throw new Error('Reminder lead days must be 0–365');
  if (item.lastUsedAt) parseDate(item.lastUsedAt); if (item.notUsedSince) parseDate(item.notUsedSince);
  const id = prior.id || item.id || randomUUID();
  if (typeof id !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(id)) throw new Error('Invalid item id');
  return { id, type: item.type, name: String(item.name).trim(), amount: Number(item.amount), dueDate: item.dueDate, cycle: item.cycle, reminderDays: lead, category: String(item.category || '').trim(), notes: String(item.notes || '').trim(), active: item.active !== false && item.active !== 'false', lastUsedAt: item.lastUsedAt || null, lastCheckIn: item.lastCheckIn || null, usageStatus: item.usageStatus || null, notUsedSince: item.notUsedSince || null };
}
function json(res, status, data) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); }
async function body(req) { let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 1e6) throw new Error('Request too large'); } return raw ? JSON.parse(raw) : {}; }
function parseCsv(raw) { const rows = [], row = []; let value = '', quoted = false; for (let i=0;i<raw.length;i++) { const c=raw[i]; if (quoted && c==='"' && raw[i+1]==='"') { value+='"'; i++; } else if (c==='"') quoted=!quoted; else if (!quoted && c===',') { row.push(value); value=''; } else if (!quoted && (c==='\n'||c==='\r')) { if (c==='\r'&&raw[i+1]==='\n') i++; row.push(value); rows.push(row.splice(0)); value=''; } else value+=c; } if (value||row.length) { row.push(value); rows.push(row); } const headers=(rows.shift()||[]).map(x=>x.trim()); return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??'']))).map(x=>({...x,amount:Number(x.amount),reminderDays:Number(x.reminderDays),active:x.active==='true',lastUsedAt:x.lastUsedAt||null,lastCheckIn:x.lastCheckIn||null})); }
async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost'), parts = url.pathname.split('/').filter(Boolean); let items;
  try {
    if (parts[0] === 'api') {
      if (req.method === 'GET' && url.pathname === '/api/meta') return json(res, 200, { demo: store.isDemoMode() });
      items = store.read();
      if (req.method === 'GET' && url.pathname === '/api/items') return json(res, 200, items);
      if (req.method === 'GET' && url.pathname === '/api/dashboard') return json(res, 200, dashboard(items, url.searchParams.get('today') || new Date().toISOString().slice(0, 10)));
      if (req.method === 'POST' && url.pathname === '/api/items') { const item = validate(await body(req)); items.push(item); store.write(items); return json(res, 201, item); }
      if (parts[1] === 'items' && parts[2]) {
        const i = items.findIndex(x => x.id === parts[2]); if (i < 0) return json(res, 404, { error: 'Item not found' });
        if (req.method === 'PUT' && parts.length === 3) { items[i] = validate(await body(req), items[i]); store.write(items); return json(res, 200, items[i]); }
        if (req.method === 'DELETE' && parts.length === 3) { items.splice(i, 1); store.write(items); return json(res, 200, { ok: true }); }
        if (req.method === 'POST' && parts[3] === 'paid') { items[i].dueDate = addCycle(items[i].dueDate, items[i].cycle); store.write(items); return json(res, 200, items[i]); }
        if (req.method === 'POST' && parts[3] === 'checkin') { const b = await body(req); if (!['used', 'not-used'].includes(b.status)) return json(res, 400, { error: 'Status must be used or not-used' }); items[i].lastCheckIn = new Date().toISOString().slice(0, 10); if (b.status === 'used') { items[i].lastUsedAt = items[i].lastCheckIn; items[i].notUsedSince = null; } else if (items[i].usageStatus !== 'not-used') items[i].notUsedSince = items[i].lastCheckIn; items[i].usageStatus = b.status; store.write(items); return json(res, 200, items[i]); }
      }
      if (req.method === 'GET' && url.pathname === '/api/export.json') return json(res, 200, { version: 1, items });
      if (req.method === 'GET' && url.pathname === '/api/export.csv') { const fields = ['id','type','name','amount','dueDate','cycle','reminderDays','category','notes','active','lastUsedAt','lastCheckIn','usageStatus','notUsedSince']; const csv = [fields.join(','), ...items.map(x => fields.map(k => `"${String(x[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n'); res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="renewal-radar.csv"' }); return res.end(csv); }
      if (req.method === 'POST' && url.pathname === '/api/import.csv') { let raw=''; for await (const chunk of req) { raw+=chunk; if (raw.length>1e6) throw new Error('Request too large'); } const checked=parseCsv(raw).map(x=>validate(x)); store.write(checked); return json(res,200,{imported:checked.length}); }
      if (req.method === 'POST' && url.pathname === '/api/import') { const b = await body(req), incoming = Array.isArray(b) ? b : b.items; if (!Array.isArray(incoming)) throw new Error('Import must contain an items array'); const checked = incoming.map(x => validate(x)); store.write(checked); return json(res, 200, { imported: checked.length }); }
      return json(res, 404, { error: 'Route not found' });
    }
    if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const target = path.resolve(root, requested); if (!target.startsWith(root + path.sep)) return json(res, 403, { error: 'Forbidden' });
    const data = fs.readFileSync(target); res.writeHead(200, { 'content-type': target.endsWith('.css') ? 'text/css' : target.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); return res.end(data);
  } catch (error) { return json(res, 400, { error: error.message }); }
}
function createServer() { return http.createServer(handler); }
if (require.main === module) { const server = createServer(); server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => console.log(`Renewal Radar running at http://localhost:${server.address().port}`)); }
module.exports = { createServer, validate, handler };
