# netlify.toml

Source: https://docs.netlify.com/build/functions/configuration/ ; https://docs.netlify.com/build/configure-builds/file-based-configuration/
Notes written: 2026-12-14

- `[build] publish`, `command`; `[functions] directory`, `node_bundler = "esbuild"`, `included_files`, `external_node_modules`.
- Settings in netlify.toml override the UI. Functions directory must be outside the publish directory.
- Function defaults: region cmh (Ohio), 1024 MB, 60 s synchronous, 15 min background, 6 MB buffered payload, 20 MB streamed.
- Functions runtime follows the build's Node.js version.
- Environment variables are set in Project configuration > Environment variables; tick "Contains secret values" for keys. Trigger a new deploy after changing them.
