# v0.1.2 test report

- TypeScript compilation: passed.
- Node model, static UI contract and HTTP regression tests: 23 passed, 0 failed.
- Chromium interactive checks: blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR). No screenshot or verified rendering.
- Windows execution, actual mobile layout, accessibility and interactive backup/restore: pending.
- Not approved for deployment.

## Node output

```text
TAP version 13
# Subtest: empty state and score
ok 1 - empty state and score
  ---
  duration_ms: 1.063445
  type: 'test'
  ...
# Subtest: round trip
ok 2 - round trip
  ---
  duration_ms: 0.765919
  type: 'test'
  ...
# Subtest: score by day
ok 3 - score by day
  ---
  duration_ms: 1.098719
  type: 'test'
  ...
# Subtest: reject duplicate and malformed data
ok 4 - reject duplicate and malformed data
  ---
  duration_ms: 0.312519
  type: 'test'
  ...
# Subtest: leap year
ok 5 - leap year
  ---
  duration_ms: 0.114712
  type: 'test'
  ...
# Subtest: week starts Monday and crosses year boundary
ok 6 - week starts Monday and crosses year boundary
  ---
  duration_ms: 2.096155
  type: 'test'
  ...
# Subtest: Sunday belongs to previous Monday
ok 7 - Sunday belongs to previous Monday
  ---
  duration_ms: 0.192118
  type: 'test'
  ...
# Subtest: date navigation across leap day
ok 8 - date navigation across leap day
  ---
  duration_ms: 0.08691
  type: 'test'
  ...
# Subtest: legacy task backup stays compatible
ok 9 - legacy task backup stays compatible
  ---
  duration_ms: 0.625669
  type: 'test'
  ...
# Subtest: DOM IDs are unique and static references exist
ok 10 - DOM IDs are unique and static references exist
  ---
  duration_ms: 0.509094
  type: 'test'
  ...
# Subtest: local assets only and local noindex
ok 11 - local assets only and local noindex
  ---
  duration_ms: 0.267371
  type: 'test'
  ...
# Subtest: server routes ignore queries while preserving the allowlist
    # Subtest: /
    ok 1 - /
      ---
      duration_ms: 9.024952
      type: 'test'
      ...
    # Subtest: /?utm_source=chatgpt.com
    ok 2 - /?utm_source=chatgpt.com
      ---
      duration_ms: 2.014002
      type: 'test'
      ...
    # Subtest: /?x=1&y=2
    ok 3 - /?x=1&y=2
      ---
      duration_ms: 1.664828
      type: 'test'
      ...
    # Subtest: /app.js?v=2
    ok 4 - /app.js?v=2
      ---
      duration_ms: 1.306551
      type: 'test'
      ...
    # Subtest: /style.css?v=2
    ok 5 - /style.css?v=2
      ---
      duration_ms: 1.138869
      type: 'test'
      ...
    # Subtest: /model.js?v=2
    ok 6 - /model.js?v=2
      ---
      duration_ms: 1.07281
      type: 'test'
      ...
    # Subtest: reject /server.mjs?x=1
    ok 7 - reject /server.mjs?x=1
      ---
      duration_ms: 1.480341
      type: 'test'
      ...
    # Subtest: reject /missing?x=1
    ok 8 - reject /missing?x=1
      ---
      duration_ms: 1.473571
      type: 'test'
      ...
    # Subtest: reject /../server.mjs
    ok 9 - reject /../server.mjs
      ---
      duration_ms: 1.806781
      type: 'test'
      ...
    # Subtest: reject /%2e%2e/server.mjs
    ok 10 - reject /%2e%2e/server.mjs
      ---
      duration_ms: 1.324387
      type: 'test'
      ...
    # Subtest: reject POST
    ok 11 - reject POST
      ---
      duration_ms: 1.969195
      type: 'test'
      ...
    1..11
ok 12 - server routes ignore queries while preserving the allowlist
  ---
  duration_ms: 81.517534
  type: 'test'
  ...
1..12
# tests 23
# suites 0
# pass 23
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 158.643739

```
