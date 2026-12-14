# OWASP notes for Tuck

Source: https://owasp.org/Top10/ ; https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html
Notes written: 2026-12-14

- Broken access control is the top web risk: check authorisation on the server for every request, never trust the UI hiding a button.
- Security misconfiguration: set Content-Security-Policy, X-Content-Type-Options nosniff, Referrer-Policy and frame-ancestors none.
- CSP: list every script, style, font, image and connect source explicitly; avoid inline scripts so `script-src` needs no `'unsafe-inline'`.
- Injection: never build HTML from untrusted text; use textContent.
