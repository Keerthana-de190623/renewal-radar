const test = require('node:test'); const assert = require('node:assert/strict'); const fs=require('node:fs'); const os=require('node:os'); const path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'radar-')); process.env.DATA_FILE=path.join(dir,'items.json'); const {createServer}=require('../src/server'); let server,base;
test.before(async()=>{server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;});
test.after(()=>{server.close();fs.rmSync(dir,{recursive:true,force:true});});
test('create, list, dashboard, update, check in, renew, export, import, delete',async()=>{
 const item={type:'subscription',name:'Sample',amount:12,dueDate:'2026-01-31',cycle:'monthly',reminderDays:7,category:'Demo',notes:'',active:true};
 let r=await fetch(base+'/api/items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(item)});assert.equal(r.status,201);let saved=await r.json();
 r=await fetch(base+'/api/items');assert.equal((await r.json()).length,1);
 r=await fetch(base+`/api/items/${saved.id}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({...item,name:'Updated'})});assert.equal((await r.json()).name,'Updated');
 r=await fetch(base+`/api/items/${saved.id}/checkin`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({status:'used'})});assert.equal((await r.json()).lastUsedAt,new Date().toISOString().slice(0,10));
 r=await fetch(base+`/api/items/${saved.id}/paid`,{method:'POST'});assert.equal((await r.json()).dueDate,'2026-02-28');
 r=await fetch(base+'/api/dashboard?today=2026-02-01');assert.equal((await r.json()).annualCost,144);
 r=await fetch(base+'/api/export.csv');const csv=await r.text();assert.match(csv,/Updated/);r=await fetch(base+'/api/import.csv',{method:'POST',headers:{'content-type':'text/csv'},body:csv});assert.equal((await r.json()).imported,1);
 r=await fetch(base+'/api/export.json');const backup=await r.json();r=await fetch(base+'/api/import',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(backup)});assert.equal((await r.json()).imported,1);
 r=await fetch(base+`/api/items/${saved.id}`,{method:'DELETE'});assert.equal(r.status,200);
});
test('rejects malformed item data',async()=>{const r=await fetch(base+'/api/items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'subscription',name:'Bad',amount:1,dueDate:'2026-02-30',cycle:'monthly'})});assert.equal(r.status,400);});
test('rejects invalid type, cycle, amount, reminder days, unsafe id, and invalid usage date',async()=>{
 const valid={type:'bill',name:'Valid',amount:1,dueDate:'2026-12-31',cycle:'monthly'};
 const invalid=[{...valid,type:'unknown'},{...valid,cycle:'weekly'},{...valid,amount:-1},{...valid,name:'  '},{...valid,reminderDays:366},{...valid,reminderDays:1.5},{...valid,id:'"><script>'},{...valid,lastUsedAt:'2026-02-30'}];
 for(const payload of invalid){const r=await fetch(base+'/api/items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});assert.equal(r.status,400);assert.ok((await r.json()).error);}
 assert.equal((await (await fetch(base+'/api/items')).json()).length,0);
});
test('returns 404 for unknown routes and items, and 403 for path traversal',async()=>{
 assert.equal((await fetch(base+'/api/nope')).status,404);
 assert.equal((await fetch(base+'/api/items/missing-id',{method:'DELETE'})).status,404);
 assert.equal((await fetch(base+'/%2e%2e%2fpackage.json')).status,403);
});
test('CSV import handles quoted commas, escaped quotes, and inactive flags',async()=>{
 const csv='id,type,name,amount,dueDate,cycle,reminderDays,category,notes,active\ncsv-1,subscription,"Music, video",15,2026-12-31,monthly,7,Demo,"Note with ""quotes""",true\ncsv-2,bill,Paused bill,5,2026-12-31,one-time,3,Home,,false\n';
 let r=await fetch(base+'/api/import.csv',{method:'POST',headers:{'content-type':'text/csv'},body:csv});assert.equal((await r.json()).imported,2);
 const rows=await (await fetch(base+'/api/items')).json();
 assert.equal(rows.find(x=>x.id==='csv-1').name,'Music, video');
 assert.equal(rows.find(x=>x.id==='csv-1').notes,'Note with "quotes"');
 assert.equal(rows.find(x=>x.id==='csv-1').active,true);
 assert.equal(rows.find(x=>x.id==='csv-2').active,false);
 const dash=await (await fetch(base+'/api/dashboard?today=2026-12-31')).json();
 assert.equal(dash.overdue.length,0);assert.equal(dash.soon[7].length,1);assert.equal(dash.annualCost,180);
 await fetch(base+'/api/import',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:[]})});
});
test('serves static UI assets with clean UTF-8 text',async()=>{
 const html=await (await fetch(base+'/')).text();
 assert.match(html,/\+ Add item/);assert.match(html,/we'll/);
 assert.ok(!/[\u00ef\u00bc\u008b\u00e2\u0080\u0099\u00c3\u0097\u00e2\u0080\u00a6]/.test(html));
 assert.equal((await fetch(base+'/style.css')).status,200);
 assert.equal((await fetch(base+'/app.js')).status,200);
});
test('not-used check-in sets a stable stale window and used check-in clears it',async()=>{
 const item={id:'checkin-1',type:'subscription',name:'Check',amount:10,dueDate:'2027-01-15',cycle:'monthly',reminderDays:7};
 let r=await fetch(base+'/api/items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(item)});assert.equal(r.status,201);
 r=await fetch(base+'/api/items/checkin-1/checkin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({status:'nope'})});assert.equal(r.status,400);
 r=await fetch(base+'/api/items/checkin-1/checkin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({status:'not-used'})});const first=await r.json();assert.ok(first.notUsedSince);
 r=await fetch(base+'/api/items/checkin-1/checkin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({status:'not-used'})});assert.equal((await r.json()).notUsedSince,first.notUsedSince);
 r=await fetch(base+'/api/items/checkin-1/checkin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({status:'used'})});const used=await r.json();assert.equal(used.notUsedSince,null);assert.equal(used.usageStatus,'used');
 await fetch(base+'/api/items/checkin-1',{method:'DELETE'});
});
