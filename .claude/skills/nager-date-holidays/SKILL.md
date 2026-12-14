---
name: nager-date-holidays
description: How Tuck calls the free Nager.Date public holiday API and turns US bank holidays into the day a paycheck really arrives. Use for any holiday or business-day logic.
---

# Nager.Date holidays

- Endpoint: `GET https://date.nager.at/api/v3/PublicHolidays/{year}/US`. Free, no key, CORS enabled, JSON array.
- Fields used: `date` (YYYY-MM-DD), `name`, `global` (true = nationwide), `types` (array, e.g. `["Public","Bank"]`).
- **Bank holiday rule:** `global === true && types.includes("Bank")`. Good Friday (Public, not global) and Lincoln's Birthday (regional) are ignored.
- **Deposit rule:** a payday on a Saturday, Sunday or bank holiday arrives the business day before (`TuckCore.depositDate`).
- **Caching:** store each year in `localStorage` under `tuck-holidays-<year>` with the fetch time; refetch after 30 days. Without data, fall back to weekends only and show "Holiday data unavailable - weekends only".
- **Years:** fetch the current year and the next one when the next payday is within 45 days of January 1.
- **Known gap (decision for the owner):** when July 4 falls on a Saturday (2026), Nager lists Independence Day on Friday July 3 as a Bank holiday, but the Federal Reserve does not close on a Friday for a Saturday holiday. Tuck currently follows Nager (pays Thursday July 2). See `knowledge/holiday-api-integrator/docs/edge-cases.md`.
