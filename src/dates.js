const DAY = 86400000;
const iso = d => d.toISOString().slice(0, 10);
function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Date must use YYYY-MM-DD');
  const d = new Date(`${value}T00:00:00.000Z`);
  if (iso(d) !== value) throw new Error('Invalid calendar date');
  return d;
}
function addCycle(value, cycle) {
  const d = parseDate(value), day = d.getUTCDate();
  if (cycle === 'one-time') return value;
  if (cycle === 'monthly') {
    const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    const end = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(day, end)); return iso(first);
  }
  if (cycle === 'yearly') {
    const year = d.getUTCFullYear() + 1;
    const end = new Date(Date.UTC(year, d.getUTCMonth() + 1, 0)).getUTCDate();
    return iso(new Date(Date.UTC(year, d.getUTCMonth(), Math.min(day, end))));
  }
  throw new Error('Cycle must be one-time, monthly, or yearly');
}
function daysUntil(value, today = iso(new Date())) { return Math.round((parseDate(value) - parseDate(today)) / DAY); }
function isOverdue(item, today) { return item.active && daysUntil(item.dueDate, today) < 0; }
function inWindow(item, days, today) { const delta = daysUntil(item.dueDate, today); return item.active && delta >= 0 && delta <= days; }
module.exports = { parseDate, addCycle, daysUntil, isOverdue, inWindow };
