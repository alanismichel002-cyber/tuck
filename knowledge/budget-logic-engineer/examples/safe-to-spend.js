// Run: node knowledge/budget-logic-engineer/examples/safe-to-spend.js
const path = require('path');
const C = require(path.join(__dirname, '../../../public/js/tuck-core.js'));
const H = C.bankHolidaySet(require(path.join(__dirname, '../../../tests/fixtures/nager-us-2026.json')));
const r = C.computePlan({
  balanceCents: C.toCents('500'), paycheckCents: C.toCents('1200'), frequency: 'biweekly',
  anchorPayday: '2026-12-11', tuckPercent: 10,
  bills: [{ name: 'Phone', cents: C.toCents('60'), dueDay: 20 }, { name: 'Rent', cents: C.toCents('800'), dueDay: 1 }],
  nests: [{ name: 'Emergency fund', savedCents: 34000, targetCents: 100000 }]
}, '2026-12-14', H);
console.log('Payday', r.deposit.scheduled, 'arrives', r.deposit.date, '(' + r.deposit.reason + ')');
console.log('Safe to spend today', C.money(r.safeToSpendTodayCents));
if (r.safeToSpendTodayCents !== 4400) throw new Error('expected $44.00');
