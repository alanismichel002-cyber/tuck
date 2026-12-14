const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/tuck-core.js');
const nager2026 = require('./fixtures/nager-us-2026.json');
const H = C.bankHolidaySet(nager2026);

test('bank holidays keep only nationwide Bank days', () => {
  assert.ok(H.has('2026-11-26'));            // Thanksgiving
  assert.ok(H.has('2026-10-12'));            // Columbus Day (Bank, global)
  assert.ok(!H.has('2026-04-03'));           // Good Friday is not a bank holiday
  assert.ok(!H.has('2026-02-12'));           // Lincoln's Birthday is regional
});

test('deposit moves to the business day before a weekend or holiday', () => {
  assert.deepEqual(C.depositDate('2026-12-25', H), { date: '2026-12-24', moved: true, reason: 'holiday' });
  assert.deepEqual(C.depositDate('2026-08-15', H), { date: '2026-08-14', moved: true, reason: 'weekend' }); // Saturday
  assert.deepEqual(C.depositDate('2026-12-18', H), { date: '2026-12-18', moved: false, reason: null });
  // Sunday Nov 1 -> Fri Oct 30
  assert.equal(C.depositDate('2026-11-01', H).date, '2026-10-30');
});

test('next scheduled payday for each frequency', () => {
  assert.equal(C.nextScheduledPayday('2026-12-04', 'biweekly', '2026-12-14'), '2026-12-18');
  assert.equal(C.nextScheduledPayday('2026-12-04', 'weekly', '2026-12-14'), '2026-12-18');
  assert.equal(C.nextScheduledPayday('2026-12-31', 'biweekly', '2026-12-14'), '2026-12-17'); // anchor in the future steps back
  assert.equal(C.nextScheduledPayday('2026-10-31', 'monthly', '2026-12-14'), '2026-12-31');
  assert.equal(C.nextScheduledPayday('2026-01-31', 'monthly', '2026-02-10'), '2026-02-28');
  assert.equal(C.nextScheduledPayday('2026-11-15', 'semimonthly', '2026-12-14'), '2026-12-15');
  assert.equal(C.nextScheduledPayday('2026-11-15', 'semimonthly', '2026-12-16'), '2026-12-31');
});

test('a payday pulled earlier than today rolls to the next one', () => {
  // Scheduled Sat Aug 15 lands Fri Aug 14. On Aug 15 that money already arrived.
  const d = C.nextDeposit('2026-08-01', 'biweekly', '2026-08-15', H);
  assert.equal(d.date, '2026-08-28');
});

test('bills between two dates, including short months', () => {
  const bills = [{ name: 'Rent', cents: 90000, dueDay: 1 }, { name: 'Phone', cents: 4500, dueDay: 31 }];
  const list = C.billsBetween(bills, '2026-02-10', '2026-03-05');
  assert.deepEqual(list.map(b => b.name + ' ' + b.date), ['Phone 2026-02-28', 'Rent 2026-03-01']);
});

test('safe to spend uses balance minus bills before payday over days left', () => {
  const plan = {
    balanceCents: 50000, paycheckCents: 120000, frequency: 'biweekly', anchorPayday: '2026-12-11',
    tuckPercent: 10,
    bills: [{ name: 'Phone', cents: 6000, dueDay: 20 }, { name: 'Rent', cents: 80000, dueDay: 1 }],
    nests: [{ name: 'Emergency fund', savedCents: 34000, targetCents: 100000 }]
  };
  const r = C.computePlan(plan, '2026-12-14', H);
  assert.equal(r.ok, true);
  // Scheduled Fri Dec 25 (Christmas) -> deposit Thu Dec 24
  assert.equal(r.deposit.scheduled, '2026-12-25');
  assert.equal(r.deposit.date, '2026-12-24');
  assert.equal(r.daysUntilPayday, 10);
  assert.equal(r.billsBeforePaydayCents, 6000);           // phone on the 20th
  assert.equal(r.safeToSpendTodayCents, Math.floor(44000 / 10));
  // Next cycle: Dec 24 .. Jan 7 includes rent on Jan 1
  assert.equal(r.split.billsCents, 80000);
  assert.equal(r.split.tuckCents, 12000);
  assert.equal(r.split.spendingCents, 28000);
  assert.equal(r.nests[0].percent, 34);
});

test('shortfall when bills exceed balance', () => {
  const r = C.computePlan({ balanceCents: 1000, paycheckCents: 50000, frequency: 'weekly', anchorPayday: '2026-12-18', tuckPercent: 0,
    bills: [{ name: 'Car', cents: 5000, dueDay: 15 }] }, '2026-12-14', H);
  assert.equal(r.safeToSpendTodayCents, 0);
  assert.equal(r.shortfallCents, 4000);
});

test('validation and money parsing', () => {
  assert.equal(C.computePlan({}, '2026-12-14', H).ok, false);
  assert.equal(C.toCents('$1,234.5'), 123450);
  assert.equal(C.toCents('12.345'), null);
  assert.equal(C.toCents('abc'), null);
  assert.equal(C.money(123456), '$1,234.56');
  assert.equal(C.money(-5), '-$0.05');
  assert.equal(C.parseDate('2026-02-31'), null);
});
