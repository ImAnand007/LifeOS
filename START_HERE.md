# LifeOS v0.14

A planner that runs in your browser and keeps everything on this computer. No account, no installs beyond Node.js.

1. If you used an earlier version, export a backup from it first (Data & settings).
2. In this folder run `node server.mjs`, then open http://127.0.0.1:3000/ in the same browser as before.
3. Stop it with Ctrl+C.

Tasks from v0.1 appear automatically. Their original copy stays in the browser untouched until you clear site data.

## Modules

Dashboard, Today, Work (projects and tasks), Calendar (repeating events, .ics export), LifeForge (try a schedule before applying it), Self-care (habits, water, sleep, mood, energy, reflection), Fitness, Groceries, Notebook, Money, Goals, Vision board, Assistant (offline, fixed set of requests), Data & settings.

## Welcome and your routine

The first time you open LifeOS it asks for your name, age, profession, wake-up time, how you live now and the life you want. Then it builds a daily routine in three parts: have to do, good to do and not to do. The suggestions come from fixed rules on this computer. They are general and not medical advice.

Each floor of the apartment is one question, and its lights come on when you answer. The door stays locked until your name, age, work, life now and the life you want are filled in. "Skip setup" is the only way past it.

After that, LifeOS shows your routine each time you open it in a new tab. Press a window to tick off that part of the routine, a glass to fill or empty it, a tree to tick a habit, the sun or moon to switch the theme, and the door to go to the dashboard. Reloading the same tab does not show it again that day.

Add, edit or delete routine lines on the dashboard. Under Data & settings you can change your answers or turn this screen off. New answers rebuild the routine and keep the lines you wrote yourself.

## Fitness and walking

- Log a walk: on Fitness, type steps, kilometres or minutes and press Add walk. The + on the dashboard's Steps tile does the same. The other numbers are estimated at 0.75 m a step and 100 steps a minute.
- Log a workout: pick an activity and a length, then press Log. "Add details" is for sets, notes or another day.
- From a phone or watch: press Import from phone and open the file exported by Apple Health (export.zip), Samsung Health (pedometer_day_summary CSV), Google Fit (Takeout zip), or any CSV with a date and steps or distance. This is an import, not a live connection, so repeat it to update. Steps the device already counted are not added twice.

## Dashboard

The dashboard is a wall of coloured tiles. Every number comes from your own planner; with nothing entered, tiles show zero or say so.

- Say what you need to do in the box on the day clock, for example "Gym at 5, buy milk".
- Steps and Water have + buttons. Press a glass to fill up to it.
- Routine shows what to do beside what not to do. Tick lines or press + to add your own.
- Your day: drag a task onto a time, or press Plan my day.
- Movement switches between this week and last week. Week load marks your daily limit with a line.
- Press a habit to tick it, a mood to set it, and + on a goal to add one.
- Add item opens a menu for anything new.
- Press the round colour button, or Change colours in the menu, to move the whole app to the next set of colours. On a phone it is also under More. LifeOS remembers your choice.
- A refresh keeps you on the same page and at the same place. During setup it keeps your answers.

## 3D models

Every page has a model you can turn. Press a part to act on it.

- Work: a building opens its project. Calendar (choose 3D): a day opens.
- LifeForge: each row is a version of your plan and the red wire is your daily limit. Press a version to apply it, after a check. Press the current plan for a lighter day.
- Self-care: a tree ticks its habit. Fitness: a tower shows that week. Goals: a mountain adds one.
- Groceries: an item goes into the basket, or back to its crate. Money: a coin stack filters the entries.
- Notebook: a book opens its note. Longer notes make thicker books. Vision board: a frame opens its card.
- Assistant: a button asks that question. Data & settings: a drum opens the page for those records.

## The day model

Today shows your day as a 24-hour clock you can turn. Each building is a task or event, and each floor is 30 minutes. Drag a building to another hour to change its time, or to the pond to clear it. Trees are habits. Everything on the model is also in the Plan list beside it.

Ctrl+K searches pages, tasks, events, projects and notes.

## Good to know

- Data is not encrypted and not synced. Download backups and keep them somewhere private.
- Storage is limited to about 4.5 MB. Pictures are made smaller before they are saved.
- Changing the currency does not convert amounts.
- There are no reminders or notifications, and the interface is in English only.

## Development

`npm install`, `npm run build` (TypeScript in `src` to `public`), `npm test`. Port 3000 must be free for the tests.
