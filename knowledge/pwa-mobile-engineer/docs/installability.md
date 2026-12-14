# Installability

Source: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable ; https://web.dev/articles/install-criteria
Notes written: 2026-12-14

- Chromium browsers require: served over HTTPS (or localhost), a web app manifest with `name` or `short_name`, `icons` including 192 px and 512 px, `start_url`, and `display` of `standalone`, `fullscreen`, `minimal-ui` or `window-controls-overlay`.
- iOS/iPadOS Safari has no automatic install prompt. Users add the site with Share > Add to Home Screen. Use `<link rel="apple-touch-icon">` (180 x 180) for the home screen icon.
- Provide a `maskable` icon so Android can crop it into a circle without cutting the logo.
- Most common mistake: wrong MIME type or path for the manifest, or icons that 404, which silently disables install.
