# Current prototype: read START_HERE.md first

The instructions below describe the planned Next.js phase, not the dependency-free v0.1 prototype.

# LifeOS — Windows-only development and recovery guide

## 1. Non-negotiable rules

- Use the existing Windows 11 installation and PowerShell. No Ubuntu, WSL, Docker, virtual machines, dual boot, BIOS changes, driver changes, or OS reinstallation.
- Do not install software globally, request administrator privileges, change PATH permanently, change execution policy, disable antivirus/firewall, edit the registry, or create startup services without explicit approval.
- Keep all project files and project-specific tools inside one dedicated folder. Use an existing Node.js LTS runtime and Git if available; otherwise ask before obtaining official portable versions. Do not download or execute unreviewed scripts.
- Start with TypeScript, Next.js and browser-local IndexedDB. No PostgreSQL server, Supabase, Ollama or GPU tools required for the MVP. AI can be mocked initially; external services or local AI require separate approval.
- Bind the development server to localhost only. No deployment, public tunnel, cloud sync, paid API or telemetry containing personal data without approval.
- This is a planned workflow, not an installation or a verified recovery point. No changes to the laptop have been made by creating this guide.

## 2. Before starting

Open ordinary PowerShell (not Administrator). Check what already exists:

```powershell
Get-Command node.exe, npm.cmd, git.exe -ErrorAction SilentlyContinue
```

If a tool is missing, stop and decide whether to use an official portable distribution inside the project folder. Do not automatically install it. Keep the project outside OneDrive or other synchronized folders if possible. Example folder: `$HOME\LifeOS` (choose another if this already exists).

Save any unrelated work first. Back up important personal files separately using your existing backup method. Record the original state: project folder path, existing tools, versions, and any approved changes. Do not store passwords or API keys in this record.

## 3. Safe development routine

Once the starter code exists and Git is available, initialize version control if the folder is not already a repository:

```powershell
Set-Location -LiteralPath "$HOME\LifeOS"
git init
git status
```

Create `.gitignore` before staging anything. Include `node_modules/`, `.next/`, `coverage/`, `.env*` (except `.env.example`), local data exports and portable tools. Review files individually before staging. Never commit secrets or personal planner data.

Commit the known-good starter files (replace the example paths with actual reviewed files), then tag the baseline:

```powershell
git add -- README.md .gitignore package.json
# Add other reviewed source files and the lockfile explicitly before committing.
git diff --cached
git commit -m "Establish reviewed baseline"
git tag baseline-v0
```

Git may require a configured author identity; use repository-local configuration if necessary. Do not tag until the intended baseline is actually committed and tested. Before every feature, create a branch and commit tested changes in small steps. Keep a separate backup of the repository (including .git) and app data; Git alone is not a backup.

Use the project's lockfile and reviewed dependencies. For an npm project with a package-lock.json, `npm.cmd ci` installs pinned dependencies locally but can run package lifecycle scripts; review dependencies and scripts first. `npm.cmd ci --ignore-scripts` is an optional safer inspection step, not a guarantee that the application will work. Never run unknown commands as administrator.

Start the server only when the project is ready and its `dev` script has been reviewed (for a standard Next.js dev script):

```powershell
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Open `http://127.0.0.1:3000`. Stop the server with Ctrl+C in its terminal. Use a separate browser profile if desired, without installing another browser. Keep tests and AI experiments sequential to conserve the laptop's 16 GB RAM.

## 4. Recovery playbook

### A. App freezes, overheats, or becomes slow

Stop the development server with Ctrl+C. Close only the app's browser tab and any project-owned test processes. Check Task Manager for resource usage. Do not terminate unrelated Windows processes or change system settings. If Windows itself is unstable, save work if possible and restart normally. Persistent hardware or OS symptoms require separate diagnosis; rolling back application code may not fix them.

### B. A code change breaks the app

From the project directory:

```powershell
git status
git diff
git diff --cached
git log --oneline -10
```

Save uncommitted work before changing versions. `git stash push -u -m "Before recovery"` saves tracked and untracked changes, but not ignored files; back those up separately if important. A stash is not an independent backup. To inspect the original baseline without rewriting history, after saving work and confirming the tag exists:

```powershell
git tag --list baseline-v0
git switch -c recovery-baseline baseline-v0
```

Use a different branch name if it already exists. Reinstall dependencies from the baseline lockfile if necessary, after reviewing scripts, and rerun tests. To undo one committed change while retaining history, use `git revert <commit-id>` (replace the placeholder with the actual commit ID). Resolve conflicts carefully or use `git revert --abort` if needed. Avoid `git reset --hard`, `git clean -fdx` and force pushes; they can destroy work.

### C. Dependencies or build cache break

Stop the server first. Verify the current directory with `Get-Location`. Inspect `node_modules` and `.next`; rename these generated folders to unused backup names if needed, rather than deleting immediately. Ensure sufficient disk space. Restore the known-good lockfile through Git and reinstall only after reviewing scripts. Do not delete source files, global caches, Windows folders, or personal files.

### D. Planner data becomes corrupted

Code rollback does NOT restore browser IndexedDB data. Build JSON export/import with schema validation, versioned migrations, and a tested restore before storing real user data. Export before every data migration and retain an independent copy outside the project folder. Test import in a separate browser profile or test database first. Do not clear browser site data until the export has been verified; doing so may permanently erase tasks, habits, goals and journals. If a migration cannot be safely reversed, recover the matching app version and backup together.

### E. Remove LifeOS entirely

1. Export and verify planner data; back up code and any needed configuration.
2. Stop the app and its own processes. Close project terminals and editors.
3. Verify the exact project folder path. Move or rename the entire folder to a quarantine/backup location first. Do not use recursive deletion commands on ambiguous paths.
4. Remove only LifeOS-specific browser site data if desired, after verifying the export. Other applications using the same localhost origin may share site data; inspect before clearing.
5. Remove only the portable tools obtained specifically for LifeOS, if any. Leave pre-existing Git, Node.js, editors and Windows settings alone.
6. Review the recorded changes and reverse only approved project-specific changes. Delete the quarantined folder manually when you no longer need it.

This removes project files, not necessarily every OS or browser cache entry. It cannot guarantee restoration of a damaged Windows installation or hardware. No system restore point is required for this project-only workflow; if future work requires system-level changes, stop and agree on a separate backup and recovery plan first.

## 5. Release gates — no deployment without approval

- [ ] Local feature tests, unit tests, integration tests, smoke tests and regression tests pass.
- [ ] Test mobile, tablet, desktop, slow networks and offline operation.
- [ ] Validate authorization on every protected endpoint; verify rate limits where applicable.
- [ ] Audit dependencies, exclude secrets, rotate exposed keys if any.
- [ ] Test backup and actual restore of planner data and any future database.
- [ ] Verify code rollback and data migration rollback procedures.
- [ ] Validate SEO/AEO, sitemap, robots.txt and structured data for public pages.
- [ ] Configure privacy-conscious analytics, error tracking, performance monitoring and alerting before public release.
- [ ] Configure spend caps and billing alerts before enabling paid infrastructure.
- [ ] Set up CI/CD, staging and deployment rollback before production.
- [ ] Obtain explicit user approval before external services or deployment.

Mark items not applicable with a reason; do not mark untested items as passed.

## 6. Change log template

| Date | Change | Files/tools affected | Test result | Rollback method |
|---|---|---|---|---|
| TBD | Initial setup | TBD | Not run | Remove project folder after backup |

Maintain this README in the repository and update it whenever a new dependency, data migration, external service or system change is proposed. Recovery must be tested, not merely documented.

## v0.1.2 visual refresh

Follow `START_HERE.md` for the current dependency-free prototype, safe upgrade, and rollback. The original application state schema remains unchanged. The new design does not require new installed software. Preserve the previous ZIP and export data before upgrading. See `TEST_REPORT.md` for tested and pending checks.

## v0.1.3 LifeForge recovery update
Read START_HERE.md for current launch and rollback instructions; those supersede older setup examples. Before an upgrade or downgrade, export and retain a backup. The new optional checkpoint in the version-1 state is ignored by earlier releases, which may discard it on a write. Completed tasks cannot be moved by LifeForge; undo fails safely if affected tasks have changed. Only one checkpoint is retained. No new runtime dependencies or system-wide changes.

## v0.5.0 all modules

The data layer in `src/store.ts` now drives the whole interface. Version 2 data is kept under `lifeos.workspace.v2`; version 1 data is read once and left in place. `ui.ts` holds DOM helpers and forms, `views.ts` the modules, `assistant.ts` the offline assistant, `sample.ts` the sample workspace. START_HERE.md has the launch and rollback steps.
