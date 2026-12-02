# KPI Web – 5-Week Roadmap

Web address: https://cryborg1211.github.io/cryborgrepo/

Static site to track KPI and view the lessons of the training roadmap (7 modules, 35 hours). Large text, big buttons, one column, few words.

- Home: KPI score, points still needed, 7 modules with progress and due dates, recent activity, save status.
- Module page: tick tasks done; rate work with 3 buttons (Not yet = 0, OK = 2, Good = 4); timed check (Fail = 0, Partial = 60, Full pass = 100); rule breach box (caps the module at 60).
- Lessons: Overview, M1, M2, Trello, M3, M4; go slide by slide with Previous / Next.
- Module score = 0.4 × tasks done + 0.4 × work quality + 0.2 × timed check; total KPI = weighted average.
- Every tick saves to GitHub; every change is logged with the KPI at that moment.

## Files

| File | Content |
| --- | --- |
| `index.html` | Page shell |
| `styles.css` | Styles |
| `data.js` | Roadmap content: modules, tasks, criteria, weights. Edit here when the roadmap changes |
| `lessons.js`, `img/` | Lessons, generated from the slide decks |
| `app.js` | Scoring, auto-save to GitHub, lessons |

## Where the data is saved

File `progress.json` on the **`data`** branch of this repository. The `data` branch is separate from `main`, so saving does not rebuild GitHub Pages.

- **Connected** device: about 1 second after each tick the page writes to GitHub. The sidebar shows "☁ Saved to GitHub at …". With no internet it retries after 15 seconds.
- **Not connected** device: can still open and view the scores saved on GitHub, but cannot save.
- The repository is Public, so anyone with the link can see `progress.json`.
- Opening the page loads the latest scores from GitHub. If two devices score at the same time, the later save wins.

## Connect a device (once per device and browser)

1. Sign in to GitHub with the repository owner account, open https://github.com/settings/personal-access-tokens/new (Fine-grained token).
2. **Token name**: KPI web. **Expiration**: choose a period, for example 1 year.
3. **Repository access**: Only select repositories, choose `cryborgrepo`.
4. **Permissions › Repository permissions › Contents**: Read and write.
5. Click **Generate token**, copy the code.
6. On the web: **How to use › Connect GitHub**, paste the code, click **Connect**.

The code is kept in that device's browser (localStorage, key `kpi-gh-token`), not in the repository. Never send the code to anyone. When it expires, create a new one and connect again. To revoke: delete the token on GitHub or click **Disconnect this device**.

## When the roadmap changes

Edit `data.js`. Renaming tasks or criteria does not affect saved ticks. Adding, removing or reordering tasks shifts the saved ticks (data is stored by task number).

## Several users (later)

One file per person (for example `progress-<name>.json`) on the `data` branch, or move to storage with login (Firebase, Supabase) if the data should not be public.
