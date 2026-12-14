# Safe-to-Spend method

Source: https://www.consumerfinance.gov/consumer-tools/budgeting/ ; https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER
Notes written: 2026-12-14

- The CFPB budgeting tools recommend planning bills against each paycheck ("bill calendar") and paying bills that come due before the next payday from the current balance. Tuck automates that: bills before payday are set aside first.
- Floating point cannot represent most cents exactly (0.1 + 0.2 !== 0.3). Tuck stores money as integer cents; integers are exact up to Number.MAX_SAFE_INTEGER, far above any budget.
- Daily number = (balance - bills before payday) / days until deposit, rounded down so the user never sees more than they really have.
- Today counts as a spending day; on payday-eve days = 1.
