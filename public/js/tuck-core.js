/*
 * Tuck core budgeting logic. Pure functions, no DOM and no network,
 * so the same file runs in the browser (window.TuckCore) and in Node tests.
 *
 * Dates are plain 'YYYY-MM-DD' strings in the user's local calendar.
 * Money is handled in cents (integers) to avoid floating point drift.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TuckCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FREQUENCIES = { weekly: 7, biweekly: 14, semimonthly: 'semi', monthly: 'month' };

  // ---- Dates ---------------------------------------------------------------
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 ? d : null; // rejects 2026-02-31
  }
  function fmtDate(d) {
    return d.toISOString().slice(0, 10);
  }
  function addDays(s, n) {
    var d = parseDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return fmtDate(d);
  }
  function daysBetween(a, b) {
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
  }
  function lastDayOfMonth(y, m0) {
    return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
  }
  function addMonths(s, n, dayOfMonth) {
    var d = parseDate(s);
    var y = d.getUTCFullYear(), m0 = d.getUTCMonth() + n;
    y += Math.floor(m0 / 12); m0 = ((m0 % 12) + 12) % 12;
    var day = Math.min(dayOfMonth || d.getUTCDate(), lastDayOfMonth(y, m0));
    return fmtDate(new Date(Date.UTC(y, m0, day)));
  }
  function todayLocal(now) {
    var d = now || new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function weekday(s) { return parseDate(s).getUTCDay(); } // 0 Sun .. 6 Sat

  // ---- Holidays (Nager.Date) -------------------------------------------------
  // Keep only nationwide holidays that banks observe. Nager.Date marks these
  // with global === true and "Bank" in types. Returns a Set of 'YYYY-MM-DD'.
  function bankHolidaySet(nagerList) {
    var out = new Set();
    (nagerList || []).forEach(function (h) {
      if (h && h.global === true && Array.isArray(h.types) && h.types.indexOf('Bank') !== -1 && parseDate(h.date)) {
        out.add(h.date);
      }
    });
    return out;
  }
  function holidayName(nagerList, date) {
    var h = (nagerList || []).find(function (x) { return x.date === date && x.global; });
    return h ? h.name : null;
  }
  function isBusinessDay(s, holidays) {
    var w = weekday(s);
    return w !== 0 && w !== 6 && !(holidays && holidays.has(s));
  }
  // Direct deposits scheduled on a weekend or bank holiday usually arrive the
  // business day BEFORE. Returns { date, moved, reason }.
  function depositDate(scheduled, holidays) {
    var d = scheduled, steps = 0;
    while (!isBusinessDay(d, holidays) && steps < 10) { d = addDays(d, -1); steps++; }
    var reason = null;
    if (d !== scheduled) {
      var w = weekday(scheduled);
      reason = (w === 0 || w === 6) ? 'weekend' : 'holiday';
    }
    return { date: d, moved: d !== scheduled, reason: reason };
  }

  // ---- Paydays ---------------------------------------------------------------
  // Next scheduled payday on or after `today`, from an anchor payday the user entered.
  function nextScheduledPayday(anchor, frequency, today) {
    if (!parseDate(anchor) || !FREQUENCIES[frequency]) return null;
    var d = anchor, guard = 0;
    var anchorDay = parseDate(anchor).getUTCDate();
    function step(s, dir) {
      if (frequency === 'weekly') return addDays(s, 7 * dir);
      if (frequency === 'biweekly') return addDays(s, 14 * dir);
      if (frequency === 'monthly') return addMonths(s, dir, anchorDay);
      // semimonthly: the 15th and the last day of the month
      var x = parseDate(s), y = x.getUTCFullYear(), m0 = x.getUTCMonth(), day = x.getUTCDate();
      var last = lastDayOfMonth(y, m0);
      if (dir > 0) return day < 15 ? fmtDate(new Date(Date.UTC(y, m0, 15))) : (day < last ? fmtDate(new Date(Date.UTC(y, m0, last))) : fmtDate(new Date(Date.UTC(y, m0 + 1, 15))));
      return day > 15 ? fmtDate(new Date(Date.UTC(y, m0, 15))) : fmtDate(new Date(Date.UTC(y, m0, 0)));
    }
    if (frequency === 'semimonthly') {
      // snap the anchor to the 15th or last day
      var a = parseDate(anchor), last = lastDayOfMonth(a.getUTCFullYear(), a.getUTCMonth());
      d = a.getUTCDate() <= 15 ? fmtDate(new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 15))) : fmtDate(new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), last)));
    }
    while (d < today && guard++ < 2000) d = step(d, 1);
    while (guard++ < 4000) { var prev = step(d, -1); if (prev >= today) d = prev; else break; }
    return d;
  }

  // The next deposit that has not happened yet: if this period's payday is
  // moved earlier to a date before today, the money has already landed and
  // the next one counts.
  function nextDeposit(anchor, frequency, today, holidays) {
    var sched = nextScheduledPayday(anchor, frequency, today);
    if (!sched) return null;
    var dep = depositDate(sched, holidays);
    var guard = 0;
    while (dep.date < today && guard++ < 5) {
      sched = nextScheduledPayday(anchor, frequency, addDays(sched, 1));
      dep = depositDate(sched, holidays);
    }
    return { scheduled: sched, date: dep.date, moved: dep.moved, reason: dep.reason };
  }

  // ---- Bills -----------------------------------------------------------------
  // Next due date of a monthly bill (dueDay 1-31) on or after `from`.
  function nextBillDate(dueDay, from) {
    var f = parseDate(from), y = f.getUTCFullYear(), m0 = f.getUTCMonth();
    var day = Math.min(dueDay, lastDayOfMonth(y, m0));
    var d = fmtDate(new Date(Date.UTC(y, m0, day)));
    if (d < from) {
      m0 += 1; if (m0 > 11) { m0 = 0; y += 1; }
      d = fmtDate(new Date(Date.UTC(y, m0, Math.min(dueDay, lastDayOfMonth(y, m0)))));
    }
    return d;
  }
  // Bills due from `from` up to and including `until`.
  function billsBetween(bills, from, until) {
    var out = [];
    (bills || []).forEach(function (b) {
      var d = nextBillDate(b.dueDay, from), guard = 0;
      while (d <= until && guard++ < 24) {
        out.push({ name: b.name, cents: b.cents, date: d });
        d = nextBillDate(b.dueDay, addDays(d, 1));
      }
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  // ---- Safe to spend ---------------------------------------------------------
  /*
   * plan = {
   *   balanceCents, paycheckCents, frequency, anchorPayday,
   *   tuckPercent (0-50), bills: [{name, cents, dueDay}], nests: [{name, savedCents, targetCents}]
   * }
   * Returns everything the Plan screen shows.
   */
  function computePlan(plan, today, holidays) {
    var errors = validatePlan(plan);
    if (errors.length) return { ok: false, errors: errors };
    var dep = nextDeposit(plan.anchorPayday, plan.frequency, today, holidays);
    // Bills due before the next deposit must be paid from today's balance.
    var beforePayday = billsBetween(plan.bills, today, addDays(dep.date, -1));
    var billsCents = beforePayday.reduce(function (s, b) { return s + b.cents; }, 0);
    var daysLeft = Math.max(1, daysBetween(today, dep.date)); // today counts as a spending day
    var spendable = plan.balanceCents - billsCents;
    var safePerDay = spendable > 0 ? Math.floor(spendable / daysLeft) : 0;

    // Payday split for the next paycheck: bills due before the payday after next,
    // then the Auto-Tuck savings share, then the rest is spending money.
    var following = nextDeposit(plan.anchorPayday, plan.frequency, addDays(dep.scheduled, 1), holidays);
    var nextCycleBills = billsBetween(plan.bills, dep.date, addDays(following.date, -1));
    var nextBillsCents = nextCycleBills.reduce(function (s, b) { return s + b.cents; }, 0);
    var tuckCents = Math.floor(plan.paycheckCents * (plan.tuckPercent || 0) / 100);
    var spendingCents = plan.paycheckCents - nextBillsCents - tuckCents;

    return {
      ok: true,
      today: today,
      deposit: dep,
      daysUntilPayday: daysBetween(today, dep.date),
      billsBeforePayday: beforePayday,
      billsBeforePaydayCents: billsCents,
      shortfallCents: spendable < 0 ? -spendable : 0,
      safeToSpendTodayCents: safePerDay,
      split: { billsCents: nextBillsCents, tuckCents: tuckCents, spendingCents: spendingCents, overCommitted: spendingCents < 0 },
      radar: billsBetween(plan.bills, today, addDays(today, 13)),
      nests: (plan.nests || []).map(function (n) {
        var pct = n.targetCents > 0 ? Math.min(100, Math.round(n.savedCents * 100 / n.targetCents)) : 0;
        return { name: n.name, savedCents: n.savedCents, targetCents: n.targetCents, percent: pct };
      })
    };
  }

  function validatePlan(p) {
    var e = [];
    if (!p) return ['Missing plan.'];
    if (!Number.isInteger(p.balanceCents)) e.push('Enter your current checking balance.');
    if (!Number.isInteger(p.paycheckCents) || p.paycheckCents <= 0) e.push('Enter your take-home pay per paycheck.');
    if (!FREQUENCIES[p.frequency]) e.push('Pick how often you get paid.');
    if (!parseDate(p.anchorPayday)) e.push('Enter a recent or upcoming payday.');
    if (p.tuckPercent != null && (p.tuckPercent < 0 || p.tuckPercent > 50)) e.push('Auto-Tuck must be between 0% and 50%.');
    (p.bills || []).forEach(function (b, i) {
      if (!b.name || !Number.isInteger(b.cents) || b.cents < 0 || !(b.dueDay >= 1 && b.dueDay <= 31)) e.push('Bill ' + (i + 1) + ' needs a name, an amount and a due day from 1 to 31.');
    });
    return e;
  }

  // ---- Money helpers -----------------------------------------------------------
  function toCents(input) {
    var s = String(input == null ? '' : input).replace(/[$,\s]/g, '');
    if (!/^-?\d+(\.\d{0,2})?$/.test(s)) return null;
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var parts = s.split('.');
    var cents = parseInt(parts[0], 10) * 100 + (parts[1] ? parseInt((parts[1] + '0').slice(0, 2), 10) : 0);
    return neg ? -cents : cents;
  }
  function money(cents) {
    var neg = cents < 0, c = Math.abs(cents);
    var s = '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0');
    return neg ? '-' + s : s;
  }

  return {
    parseDate: parseDate, addDays: addDays, daysBetween: daysBetween, todayLocal: todayLocal,
    bankHolidaySet: bankHolidaySet, holidayName: holidayName, isBusinessDay: isBusinessDay, depositDate: depositDate,
    nextScheduledPayday: nextScheduledPayday, nextDeposit: nextDeposit,
    nextBillDate: nextBillDate, billsBetween: billsBetween,
    computePlan: computePlan, validatePlan: validatePlan, toCents: toCents, money: money,
    FREQUENCIES: Object.keys(FREQUENCIES)
  };
});
