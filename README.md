# LifeOS

LifeOS is a personal planner that runs on your computer. It brings tasks, projects, calendar events, routines, habits, notes and goals into a single browser workspace.

## Run it

Install Node.js, open a terminal in the repository root and run:

```sh
node server.mjs
```

Open [127.0.0.1:3000](http://127.0.0.1:3000/). Press Ctrl+C in the terminal to stop the server. The repository includes the browser build, so installing npm packages is optional if you only want to use the app.

## Plan a day

1. Go through the welcome questions to create a routine, or choose **Skip setup** to go straight to the dashboard.
2. Use **Work** to add a project and its tasks. Open **Today** to drag tasks to a time, or edit them in the plan list. Press Ctrl+K to find a task, event or note.
3. Use **LifeForge** to preview a schedule and review it before applying it. The built-in assistant responds to a fixed set of local requests.
4. Use **Data & settings** to export a backup before upgrading or clearing browser data.

Your records are stored in this browser for this address. There is no account or cloud sync. Keep exported backups somewhere private and use the same browser and local address to return to your planner.

## Development

```sh
npm ci
npm run build
npm test
```

TypeScript source lives in [src](src) and builds into [public](public). Leave port 3000 free when running tests. See [START_HERE.md](START_HERE.md) for all modules, supported fitness imports and details about local storage.
