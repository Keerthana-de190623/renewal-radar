const { write } = require('../src/store');
const { demoItems } = require('../src/demo-data');
const items = demoItems();
write(items);
console.log(`Wrote ${items.length} demo items to ${require('../src/store').isDemoMode() ? 'demo memory' : 'local data'}.`);
