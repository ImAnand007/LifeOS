# Checklist: LifeOS

Checked on 25 December 2026. Update a line when it changes, and check the whole list before you publish.

11 done, 7 to do, 0 need you, 22 not needed.

## Tests and releases

| | Item | Status | Note |
|---|---|---|---|
| [ ] | CI/CD | To do | No git repository or automatic checks yet. |
| [x] | Unit tests | Done | 29 server tests passed on 25 December on a free port. In the full run the only failure was that one file, because LifeOS was already open on port 3000. |
| [x] | Smoke tests | Done | The portfolio copy is opened by the portfolio test “projects”. |
| [x] | Regression tests | Done | 11 test files, run with npm test. Close LifeOS first. |
| [x] | Dependency audit | Done | Its one package has no known problems. |
| [ ] | Tested on several devices | To do | Not tested on a real phone or tablet. |
| [ ] | Tested on slow networks | To do | Not measured. |
| – | Staging environment | Not needed | Runs only on your PC. Needed once it is online. |
| [ ] | Rollback plan for bad deploys | To do | No git history. The 24 December backup in _backup_2026-12-24 is the only way back. |

## Security

| | Item | Status | Note |
|---|---|---|---|
| [x] | Auth on every endpoint | Done | Answers only this PC (127.0.0.1) and only a fixed list of files. |
| [x] | Secrets kept out of the project | Done | Searched for key patterns and .env files on 25 December: none found. |
| – | Leaked keys rotated | Not needed | No leaked key was found. |
| – | Rate limiting | Not needed | No online endpoint. |
| – | Email auth (SPF, DKIM, DMARC) | Not needed | Sends no email. |

## Running it

| | Item | Status | Note |
|---|---|---|---|
| – | Logging | Not needed | Prints errors in its window. The README rules out sending data anywhere. |
| – | Error tracking | Not needed | The README rules out sending data anywhere. |
| – | Alerting | Not needed | Nothing is running online. |
| – | Uptime monitoring | Not needed | Not online. |
| [ ] | Performance monitoring | To do | No measurements are kept. |
| – | Analytics | Not needed | Not online. |
| – | Spend caps and billing alerts | Not needed | Uses no paid service. |
| [x] | Database or data backup | Done | “Download a backup” and import, plus an automatic copy of the previous version. |
| [x] | Restore actually tested | Done | The 24 December project backup was unpacked on 25 December: all 390 files across all projects came back. Work done after that date is not in it. |
| – | Caching | Not needed | Not online. |
| – | Custom domain and SSL | Not needed | Not online. |

## AI

| | Item | Status | Note |
|---|---|---|---|
| – | Evals | Not needed | No AI model. |
| – | Prompt injection tests | Not needed | No AI model. |
| – | Fallback when the model is down | Not needed | No AI model. |
| – | Token limits and context overflow | Not needed | No AI model. |

## Pages and people

| | Item | Status | Note |
|---|---|---|---|
| [x] | 404, 500, empty and loading states | Done | 404 and 500 answers, empty views and a welcome screen. |
| [ ] | Accessibility | To do | No full keyboard or screen reader check. |
| – | SEO and AEO (sitemap, robots.txt, structured data) | Not needed | A private planner on your PC. |
| – | OG images and favicon | Not needed | Has an icon. A private planner needs no share image. |
| [x] | Optimised images | Done | Little to load. |
| – | Privacy policy and terms | Not needed | Everything stays on your PC. |
| – | Cookie consent | Not needed | Sets no cookies. |
| [ ] | People can delete their account and data | To do | Not checked: is there one button that erases everything? |
| – | Password reset | Not needed | No accounts. |
| – | Email verification | Not needed | No accounts. |
| [x] | README | Done | README.md and START_HERE.md |
