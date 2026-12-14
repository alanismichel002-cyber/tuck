// Run: node knowledge/holiday-api-integrator/examples/bank-holidays.js
// Uses the saved real API response so it works offline.
const path = require('path');
const C = require(path.join(__dirname, '../../../public/js/tuck-core.js'));
const list = require(path.join(__dirname, '../../../tests/fixtures/nager-us-2026.json'));
const bank = C.bankHolidaySet(list);
console.log('Bank holidays in 2026:', [...bank].join(', '));
for (const payday of ['2026-12-25', '2026-07-03', '2026-08-15']) {
  const d = C.depositDate(payday, bank);
  console.log(payday, '->', d.date, d.moved ? '(' + d.reason + ')' : '(no change)');
}
if (bank.size !== 11) throw new Error('expected 11 bank holidays');
