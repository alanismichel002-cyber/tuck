# Nager.Date public holidays

Source: https://date.nager.at/Api (response captured from https://date.nager.at/api/v3/PublicHolidays/2026/US)
Notes written: 2026-12-14

- `GET https://date.nager.at/api/v3/PublicHolidays/{year}/{countryCode}` returns a JSON array. No key, no sign-up.
- Each item: `date`, `localName`, `name`, `countryCode`, `fixed`, `global`, `counties` (null or list like `US-CA`), `launchYear`, `types` (e.g. `Public`, `Bank`, `School`, `Authorities`, `Optional`, `Observance`).
- Real 2026 US response (saved in tests/fixtures/nager-us-2026.json) has 11 nationwide `Bank` days: Jan 1, Jan 19, Feb 16, May 25, Jun 19, Jul 3, Sep 7, Oct 12, Nov 11, Nov 26, Dec 25.
- Columbus Day appears three times on 2026-10-12: Public (not global), Bank (global) and Indigenous Peoples' Day (Public, not global). The Bank rule picks exactly one.
- Good Friday (2026-04-03) is `Public`/`Optional` and not global: not a bank holiday.
