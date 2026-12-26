# LifeOS — clean-room implementation plan

Historical research and architecture proposal; see current status and production scope below. Reference: https://notanotheragency.ai/planner (public product page, reviewed 2026-12-23). The alternate landing page was inaccessible. Paid application code, exact algorithms and private backend were not inspected. Do not copy original branding, assets, owner details or licensed code; do not use the supplied token.

## Public feature analysis and independent design

| Screen | Publicly advertised behavior | Proposed independent implementation |
|---|---|---|
| Today | Progress ring, 14 cards, tasks, brain dump, habits, wellness, reading, mood | Configurable widget registry, task CRUD, completion score, daily logs |
| Week | Natural-language event entry | Week grid, deterministic date parsing, confirm ambiguous dates |
| Year | Goals, steps, eight-area life wheel, daily heatmap | Goal/milestone records, configurable life ratings, computed daily scores |
| Notes | Notes screen | Searchable plain-text/Markdown notes, safe rendering |
| Me | Themes, targets, habits, visible cards | Settings, theme tokens, widget visibility and targets |
| Personalization | AI interview produces pasteable configuration; manual setup also works | Original provider-neutral prompt, versioned JSON schema, preview/diff and explicit apply; no API required |

Reference product is a single HTML download with browser-local data. Storage mechanism is unverified. LifeOS will initially be a local web app, not a clone of that distribution mechanism. All UI and scoring rules are independent design choices.

## Architecture

TypeScript, React, Next.js, Tailwind CSS, IndexedDB (Dexie), Zod, Vitest and Playwright. Start with existing Windows tools, no extra system software without approval; see README.md for recovery. No Docker, WSL, Ubuntu, database server, external API or paid service is needed for MVP. Use one dedicated folder, local Git, lockfile and loopback-only server. Future cloud and AI integration are separate approval gates.

Data model: Task(id, title, date, status, priority); Event(id, title, start, end, timezone); Habit(id, name, weekdays, target); HabitLog(habitId, localDate, value); Goal(id, title, milestones); WellnessLog(localDate, metric, value); Note(id, text, updatedAt); Settings(theme, targets, widgets); Backup(schemaVersion, exportedAt, records). IDs unique; local dates handled separately from UTC timestamps. IndexedDB migrations versioned and transactional. No secrets in browser storage. AI-generated configuration is data, never executable code.

## Delivery workflow

1. Read-only prerequisite check: existing Node, npm and Git, free disk space; select folder. Approval before obtaining missing tools. Record initial state.
2. Scaffold project and safe Git baseline; review dependency scripts and lockfile; add README, change log and ignore rules. Bind to 127.0.0.1 only.
3. Build storage, validated export/import, migration tests and recovery before real data. Test corrupt imports and restore using disposable data.
4. Implement Today, tasks, habit scheduling/streaks, wellness logs and progress. Define score using completed eligible items divided by eligible items; empty days unscored.
5. Implement Week, date parsing with preview, goals, life wheel, yearly heatmap, notes, themes and configurable widgets. Support arbitrary calendar years and responsive layouts.
6. Implement manual personalization and optional external-chat prompt producing JSON. Validate schema, reject unknown/unsafe fields, preview changes and back up before applying. No network calls in core MVP.
7. Run unit, integration, smoke, regression and end-to-end tests; accessibility, responsive, slow network/offline, timezone, leap year, recurrence, storage limits, backup/restore and rollback checks. Test production build; no claim of readiness until evidence recorded.
8. After successful local testing and user approval, private GitHub repository/CI, staging and production. Reassess authentication, authorization, cloud backups, monitoring, SEO/AEO, analytics, rate limiting, billing caps, security and deployment rollback. No external deployment before approval.

## Acceptance criteria

- All planned modules, including the 11 navigation modules from REFERENCE_AUDIT.md, work, data survives reload, task and habit calculations correct and no data is silently lost.
- Manual setup and validated configuration import work without AI account or payment.
- Backup round-trip and rollback tested; malformed import leaves existing data intact.
- No unexpected system-level changes, external telemetry or public network exposure.
- Maintain README.md and change log for every approved dependency or configuration change; all applicable release gates pass.

## Pending

See the current status below. The full module implementation, Windows/browser verification, private repository/CI and deployment remain pending.


## Production expansion — 2026-12-24

Status: requirements added; implementation pending. Baseline remains LifeOS v0.1.2 (dependency-free TypeScript prototype, light/dark dashboard, local task storage and backup); its previous test report is retained. REFERENCE_AUDIT.md defines the expanded 11-module feature set. The earlier React/Next.js architecture is a future option, not an installed requirement. Preserve the existing ZIP and export planner data before any code update. This document supersedes the earlier deployment-provider recommendation.

### Experience and design

- Build an original, responsive public landing page with cinematic scroll-driven storytelling: hero, product overview, feature chapters, demo preview, privacy explanation and clear launch CTA. Use native scrolling, restrained parallax, scroll-linked sequences and animated typography; never trap scrolling or obscure essential content.
- Keep the private/local planner separate from marketing content. Dashboard animations should be short and functional; no compulsory video or expensive background effects in the workspace. Keep both light/dark themes, mobile navigation and keyboard-accessible controls.
- Establish design tokens, responsive typography, layout breakpoints, reusable components and original brand assets. Start with lightweight CSS and browser APIs; evaluate additional project-local dependencies only when justified and approved.
- Provide usable static fallbacks for reduced motion, no JavaScript (public content), weak networks and unsupported effects. Honor `prefers-reduced-motion`; no auto-playing audio. Video controls and captions/transcripts where required; text remains selectable and semantic.

### OpenArt media pipeline

1. Define art direction, visual style, original storyboard and asset list with aspect ratios and intended placements.
2. Set a user-approved credit/spending cap, review commercial-use rights and watermark requirements for the chosen plan/model, then generate images and short clips in OpenArt. No private planner data, original owner's assets or identifying information in prompts. No generation or purchases until account access and approval are available.
3. Review outputs for brand consistency, accuracy, rights and artifacts. Maintain a media manifest (prompt, model, generation date, license/usage restrictions, source, credit usage, alt text and derivatives).
4. Export responsive AVIF/WebP images and suitable MP4/WebM video derivatives with poster frames; keep large source files outside the deployed bundle. Compress and check quality, add fallbacks and load below-fold media lazily. Avoid downloading optional cinematic media on mobile/slow networks until needed.
5. Ship approved static assets with the website. OpenArt is a production-time creative tool, not a runtime dependency or automatic upload of user content. If automated generation is later requested, keep credentials server-side and rate/cost-limit calls.

### Three production modes (project delivery presets, not user subscription tiers)

| Mode | Experience | Media | Proposed budget/performance approach |
|---|---|---|---|
| Focused Budget | CSS transitions, typography, simple scroll reveals | Small set of optimized images; static posters; video optional | Lowest approved generation spend; target initial public page transfer ≤ 500 KB compressed |
| Studio | Cinematic chapters, layered motion, advanced typography | Custom OpenArt imagery and short compressed video sequences | Balanced; target initial transfer ≤ 1 MB compressed; lazy-load optional clips |
| Full Throttle | Flagship storytelling, complex motion and optional 3D | Custom image/video sequences and richer effects | Highest separately approved budget; target initial transfer ≤ 1.5 MB compressed; load advanced effects after initial content and opt out on constrained devices |

The transfer targets are proposed engineering budgets (initial route, cold cache, before optional/lazy media), not measured performance or vendor price quotes. All three modes retain the same core planner features and quality gates; none overrides reduced motion, accessible navigation or privacy. Default development mode: Focused Budget; recommended launch candidate: Studio, subject to measured results and spending approval. Full Throttle is optional, not an automatic purchase.

### Quality gates

- Local and staging: unit, integration, smoke, regression, browser end-to-end, mobile/tablet/desktop and throttled-network checks; verify routing, local persistence, migration, backup/restore and rollback. Keep Windows-only setup and no system changes without approval.
- Public site SEO/AEO: semantic HTML, unique titles/descriptions, canonical URLs, Open Graph metadata, sitemap, robots directives, truthful relevant structured data, valid links and crawlability; keep private planner content and staging out of search indexes. Robots directives are not security controls.
- Performance targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile when field data is available; use lab proxies for pre-launch checks and document devices/network profiles. Lighthouse mobile performance ≥ 90 as a proposed lab goal, not a guarantee. Measure initial transfer and asset weights, check slow-network fallbacks and avoid unnecessary JavaScript.
- Accessibility: target WCAG 2.2 AA, automate checks and manually verify keyboard, focus order, screen readers, contrast, responsive reflow and reduced motion. Verify animations cannot prevent access to functionality. Automated audit scores do not establish conformance.
- Security and reliability: dependency audit, safe text rendering, CSP/headers appropriate to deployment, no secrets or planner exports in public build, authorization and rate limiting for any future API, privacy-preserving analytics, monitoring/alerts, spend caps, backups, tested restore and release rollback. Explicitly record not-applicable items rather than claiming they passed.

### Hostinger deployment (approval-gated)

- Continue building and testing on the existing local environment. No software installation, hosting purchase, domain purchase, public tunnel or production deployment without explicit approval.
- Prefer a static frontend build/upload for the local-first MVP: publish only reviewed public HTML/CSS/JS/media, not source backups, private data, `.env` files or the loopback-only development server. If later server-side functionality is approved, evaluate Hostinger's managed Node.js hosting and supported runtime/build configuration; do not expose the development server directly.
- Stage a verified build on a temporary/staging domain with appropriate access controls and noindex. Test HTTPS, headers, asset paths, routes, caching, mobile, SEO, accessibility, performance and migration/backup instructions.
- Browser storage is origin-scoped: moving from localhost to Hostinger does not automatically move user data. Export the verified local backup, validate and import into the intended new origin only with user consent; retain local backup and previous build. Local-first data is not a server backup.
- After release checks and separate user approval, publish the approved build to the production domain. Record the deployment identifier/artifact, previous stable version, DNS and hosting changes, rollback steps and monitoring. Rehearse rollback on staging; restore compatible data separately if necessary.
- Confirm current hosting plan eligibility, charges, usage limits, media rights and any integration requirements before purchase. Use GitHub CI/CD only after the repository and deployment workflow are approved; require a manual production gate.

### Revised delivery order

1. Verify v0.1.2 on Windows and retain rollback baseline; finish planner navigation and core local modules per REFERENCE_AUDIT.md.
2. Build the marketing landing page and design system in Focused Budget mode; test responsive and reduced-motion behavior.
3. Review the Studio storyboard and budget; generate approved OpenArt media, integrate and optimize. Consider Full Throttle only if explicitly selected and viable.
4. Complete remaining planner features, migration and recovery; run the full production-readiness checklist, including SEO/AEO, performance and accessibility.
5. With user approval, create private repository and staging release on Hostinger; verify build and data recovery. Production deployment requires separate final approval.

### References for deployment and asset rights

- OpenArt help, generation features and plan-dependent use rights: https://openart.ai/help/
- Hostinger static and Node.js hosting options: https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/
- Hostinger managed Node.js deployment and rollback: https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/

No OpenArt media has been generated; no Hostinger account has been accessed, purchased or deployed to. This update changes project documentation only, not the v0.1.2 app, test report or personal system. The mode definitions and proposed performance budgets are initial design decisions subject to review. The project source upload remains a manual action if needed.

## LifeForge — flagship differentiator (v0.1.3)
Selected launch art direction: Full Throttle, subject to performance/accessibility gates and separately approved media spend. Production modes are development presets, not subscription tiers.

LifeForge borrows the concepts of version control and controlled experiments for personal planning. Phase 1 (implemented): compare original task dates with two editable draft branches, keep or defer unfinished tasks, see destination-day task counts, confirm an apply, and undo the most recent applied move transaction if affected records are unchanged and unfinished. Drafts are transient; the last applied checkpoint is persisted with the version-1 backup. No predicted outcomes, durations or AI are used in this release.

Next phases: task duration estimates and protected calendar blocks; dependency-aware capacity checks; explicit trade-off diffs across work, habits, goals and discretionary time; saved branch graph with selective merge, conflict checks, multiple checkpoints and replay; optional timed experiments with actual observations and calibrated estimates (no causal claims from uncontrolled observations); explainable weekly review and one-tap proposal for next week. Keep actual completed activity separate from hypothetical branches. No automatic application or upload of personal data. Insufficient data must be shown as unknown. Test conflicts, backup compatibility, date boundaries, storage failures, accessibility and mobile layouts.

Market scan: https://yukihq.com/features/what-if (scenario comparisons); https://www.morgen.so/ai-planner (AI scheduling); https://karthikshabari.github.io/PersonalPlanner/ (planned/actual and experiments). Individual capabilities exist; full workflow differentiation is a design hypothesis, not a worldwide-first or patent claim.
