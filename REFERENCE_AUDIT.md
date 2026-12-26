# LifeOS — live reference audit and implementation specification

Reference: https://krishnagangwal-dailyplanner.netlify.app/#today
Audit scope: public interface, read-only. Original branding, identity, example records, assets and source code are excluded from our implementation. This is an independent feature specification, not a recovered codebase.

## Evidence and limitations

- The rendered Today screen and onboarding were retrieved successfully. Navigation contains 11 modules: Today, Work, Calendar, Groceries, Self-care, Fitness, Notebook, Money, Goals, Vision Board and Assistant.
- Attempts to retrieve each remaining module by its apparent hash route returned the Today screen. Those module names are verified; their individual controls and workflows are not. Exact route names beyond `#today` are unverified.
- The site is hosted on Netlify; browser metadata advertises mobile web app capability. The visible interface advertises local-device data, automatic saving, and no sign-up. The precise storage API, service worker, framework, backend, dependencies, assistant provider and actual privacy behavior remain unverified. No external AI calls, private data, account access or modifications were attempted.
- Reference onboarding supports a new planner, sample data or backup import; name, language (English/Hindi/Spanish) and currency (INR/USD/EUR) appear as choices. Use only synthetic records in our own demos.

## Today screen — observed functional requirements

| Component | Observed behavior | Independent acceptance criteria |
|---|---|---|
| Date header and week strip | Selected day and seven-day strip | Click any date; switch all daily records consistently; handle year boundaries and leap days |
| Aggregate completion | Overall percentage with five category counters | Count eligible records exactly once; omit empty groups from denominator; show unscored empty day |
| Module summaries | Work, fitness and self-care cards show completion, selected entries and a navigation control | Completion updates across views using shared records; navigation works after reload |
| Schedule | Timed daily blocks, add control and reusable schedule option | Add/edit/delete/complete a block; create a new-day template without changing historical days |
| Trackers | Water, supplements, mood and energy | Set targets and daily values; enforce sensible ranges; allow editing and clear labels |
| Upcoming events | Date/time preview with calendar navigation | Sort future events; use local dates; handle all-day items and timezone changes |
| Tasks and reminders | Category filters, times, completion and add | CRUD, completion toggles, stable IDs, optional reminders, selected-day consistency |
| Habits | Weekly completion grid, counts and add | Create habits, configure schedule, toggle eligible days, show weekly progress |
| Onboarding | Name, currency, sample/new/backup modes | Blank mode never injects sample data; sample mode clearly labeled; import validates before replacing |
| Save indicator | Visible saved status | Indicate success only after storage commit; clearly display failures |

One retrieved snapshot displayed group counts 9/11, 2/4, 15/21, 15/15 and 3/4. Their combined completion is 44/55 = 80%, matching the displayed overall score. This is consistent with pooled completion rather than an unweighted average; one snapshot does not establish the exact source algorithm. LifeOS adopts pooled completion with explicit de-duplication as an independent design choice. Mood and energy are informational by default unless the user explicitly defines completion criteria.

## Remaining modules — proposed, not verified behavior

| Module | Proposed LifeOS scope |
|---|---|
| Work | Task groups, projects, priorities, due dates, status and notes |
| Calendar | Month/week/day views, event CRUD, recurrence, optional ICS export |
| Groceries | Shopping categories, quantities, checkboxes, reusable lists |
| Self-care | Custom morning/evening routines and daily completion |
| Fitness | Workout plans, exercise logs, sets/reps/duration and progress |
| Notebook | Searchable notes, tags, journal entries and export |
| Money | Income/expense ledger, category budgets, currency-aware totals, no bank connection |
| Goals | Milestones, deadlines, progress, links to tasks |
| Vision Board | User-added local images, captions and links to goals, file limits |
| Assistant | Offline rules-based planning first; optional AI integration only after approval, preview changes before applying |

## Existing LifeOS baseline and gap

Inspected `/mnt/data/LifeOS_v0.1.1.zip`: `src/model.ts`, `src/app.ts` and `PROJECT_PLAN.md`. Current schema version 1 contains dated tasks only; browser app supports create, complete, delete, score, localStorage, JSON export/import and previous-import restore. The reference audit adds category filters, time blocks, trackers, habits, cross-view summaries, additional modules and onboarding. Do not overwrite the old ZIP or its data. Existing v1 data needs explicit migration, not a destructive reset.

## Independent implementation architecture

Keep TypeScript as the core language. First extend the existing dependency-free browser prototype with an original responsive shell, hash router and shared domain state. Keep the Node loopback server and the v0.1.1 query-string fix. Adopt IndexedDB for structured records and images after migration tests; use browser storage for small preferences only. React/Next.js is still a possible later migration, not a prerequisite for this milestone. No new system software, external API, cloud database or paid service for the local milestone. Any future installation must be separately reviewed and approved.

Suggested domain records (schema proposal, not source schema):
- Profile: id, displayName, locale, currency, timeZone, onboardingMode
- Task: id, title, date, time?, categoryId, projectId?, done, priority
- ScheduleBlock: id, date, startTime, endTime?, title, done, templateId?
- Event: id, title, start, end, allDay, timezone, recurrence?
- Habit and HabitLog: id, weekdays, target; habitId, localDate, value
- DailyTracker: date, water, supplementChecks, mood?, energy?
- Routine and RoutineLog: routineId, date, completedItemIds
- Workout and WorkoutLog; GroceryList and GroceryItem; Note; LedgerEntry; Budget; Goal and Milestone; VisionItem; Settings.

Use integer minor units for money with explicit currency; never sum unlike currencies without a defined conversion. Use local-date strings for day records, timestamp + timezone for timed events. Validate imported data, bound input sizes, render user text safely, and never execute imported code. Avoid logging notes, finances or wellness contents. Local storage is not encryption and is scoped to browser profile and origin.

## Release sequence

| Release | Deliverables | Exit gate |
|---|---|---|
| v0.2 | Original responsive dashboard, 11-route shell, category tasks, day/week navigation | Routing with query strings and hashes; no broken navigation; existing tasks preserved |
| v0.3 | Time blocks, events, habits, tracker values, synchronized summary cards | Cross-view consistency, correct progress, date and empty-state tests |
| v0.4 | Work, groceries, self-care, fitness, notebook | CRUD/persistence and functional tests per module |
| v0.5 | Money, goals, vision board, localization, onboarding | Currency and input tests, image limits, backup migration/restore |
| v0.6 | Offline assistant, optional user-approved external AI path | Validated action preview, no external data transfer by default |
| v0.9 | Browser and Windows validation, accessibility, offline, performance, security and recovery | All applicable production gates documented and passed |
| v1.0 | Private repository/CI and staging/production only with approval | Staging smoke tests, deploy/rollback and monitoring readiness |

## Safety and recovery gates

1. Preserve v0.1.1 ZIP and export user data before upgrading. Keep same trusted loopback origin when testing storage migration; different ports or browser profiles are distinct origins.
2. Build each release in a new project folder and maintain `README.md`, `CHANGELOG.md`, a migration guide and a tested rollback procedure. Never modify OS settings or install tools without approval.
3. Migration must validate and back up v1 before committing v2; retain old key until verified. Downgrade instructions must address newer data that cannot be read by v1. Invalid imports must leave current state intact. Warn before replacing or clearing anything.
4. Test unit, integration, smoke, regression, end-to-end, query and hash routes, stale tabs, quota/corruption, import/export, backup restore, leap years, DST, keyboard access, mobile layouts and slow/offline operation. Verify Windows execution separately.
5. Before deployment apply the agreed production checklist: CI/CD, auth/authorization if cloud features exist, rate limits, secrets audit, dependency audit, SEO/AEO for public pages, privacy-aware analytics, monitoring, alerts, spend caps, backups/restore and rollback. Explicitly mark nonapplicable items; do not claim completion without test evidence.

## Status

Reference dashboard audit complete within available read-only access; internal module workflows unverified. This specification adds no code, changes no existing files and makes no system changes. Local implementation and testing are pending; deployment remains gated by user approval.
