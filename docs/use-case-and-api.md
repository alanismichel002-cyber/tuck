# Use case and API

**Idea in one sentence:** for people living paycheck to paycheck, show one number, *Safe to spend today*, after bills and savings are set aside, and get the payday right even when it lands on a weekend or bank holiday.

## Who it's for
Students and hourly workers who check their balance before every purchase, pay overdraft fees when a bill and a payday collide, and want to save without a spreadsheet.

## The API: Nager.Date (free, no key)
- Found on the [Vibe Coding API Directory](https://mcp-api.netlify.app/) with the "No key needed" and "Beginner friendly" filters.
- `GET https://date.nager.at/api/v3/PublicHolidays/{year}/US` returns every US holiday for the year as JSON. CORS is enabled, so the browser calls it directly. ([docs](https://date.nager.at/Api))
- A real response for 2026 is saved in `tests/fixtures/nager-us-2026.json` and drives the tests.

## How the payday is decided
1. From one payday and the pay frequency (weekly, every two weeks, twice a month, monthly), find the next scheduled payday.
2. Keep only nationwide bank holidays: `global === true` and `types` contains `"Bank"`. In 2026 that is 11 days; Good Friday and Lincoln's Birthday are correctly ignored.
3. If the payday is a Saturday, Sunday or bank holiday, the deposit usually arrives the business day before (the common rule for direct deposit; the [Federal Reserve holiday schedule](https://www.federalreserve.gov/aboutthefed/k8.htm) decides which days banks settle).
4. Example: a payday on Friday Dec 25, 2026 (Christmas) shows as Thursday Dec 24.

## How the number is calculated
Safe to spend today = (balance − bills due before the deposit) ÷ days until the deposit, rounded down. All money is in integer cents. See `.claude/skills/budget-math/SKILL.md`.

## Sources
- Nager.Date API: https://date.nager.at/Api
- CFPB budgeting tools (bill calendar method): https://www.consumerfinance.gov/consumer-tools/budgeting/
- Federal Reserve holidays: https://www.federalreserve.gov/aboutthefed/k8.htm
