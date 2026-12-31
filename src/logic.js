const { daysUntil, isOverdue, inWindow } = require('./dates');
function annualCost(items) { return items.filter(x => x.active && x.cycle !== 'one-time').reduce((sum, x) => sum + Number(x.amount) * (x.cycle === 'monthly' ? 12 : 1), 0); }
function stale(x, today) { const dates = [x.lastUsedAt, x.notUsedSince].filter(Boolean).sort(); return dates.length && daysUntil(today, dates[0]) >= 30; }
function savings(items, today) { return items.filter(x => x.active && x.type === 'subscription' && stale(x, today)).reduce((sum, x) => sum + Number(x.amount) * (x.cycle === 'monthly' ? 12 : 1), 0); }
function dashboard(items, today) {
  return { overdue: items.filter(x => isOverdue(x, today)), soon: { 7: items.filter(x => inWindow(x, 7, today)), 30: items.filter(x => inWindow(x, 30, today)), 60: items.filter(x => inWindow(x, 60, today)) }, annualCost: annualCost(items), potentialSavings: savings(items, today), cancelCandidates: items.filter(x => x.active && x.type === 'subscription' && stale(x, today)) };
}
module.exports = { annualCost, savings, dashboard, stale };
