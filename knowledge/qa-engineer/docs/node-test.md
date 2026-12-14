# node:test

Source: https://nodejs.org/api/test.html
Notes written: 2026-12-14

- `const test = require('node:test'); const assert = require('node:assert/strict');`
- `node --test 'tests/*.test.*'` runs matching files; exit code is non-zero on failure.
- `test('name', async () => { ... })` supports async functions.
- Use `assert.deepEqual` for objects, `assert.rejects` for async errors.
