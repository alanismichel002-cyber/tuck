---
name: budget-math
description: The rules behind every number on Tuck's Payday Plan - Safe-to-Spend, the paycheck split, Bill Radar and Nests. Use when reading or changing money calculations.
---

# Budget math (public/js/tuck-core.js)

All amounts are integer **cents**; all dates are `YYYY-MM-DD` local dates.

1. **Next deposit** = next scheduled payday (from the anchor payday and frequency: weekly, biweekly, semimonthly on the 15th and last day, monthly) moved to the previous business day if needed. If that moved date is already in the past, use the following payday.
2. **Bills before payday** = monthly bills (due day 1-31, clamped to short months) due from today up to the day before the deposit.
3. **Safe to spend today** = (balance - bills before payday) / days until the deposit (minimum 1), rounded down. If negative, show 0 and the shortfall.
4. **Payday split** for the next paycheck: Bills (due between this deposit and the next), Auto-Tuck (`tuckPercent` of the paycheck, 0-50%), Spending (the rest; flag when negative).
5. **Bill Radar** = bills due in the next 14 days (today + 13).
6. **Nests** = saved / target as a percentage, capped at 100.

Every change needs a test in `tests/tuck-core.test.js`.
