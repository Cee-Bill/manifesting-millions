# #ManifestingMillions

Lotto rotation, reminders, number picks and a money ledger for a group of friends. Free: GitHub Pages + GitHub Actions + Gmail.

## What's in here

| File | Job |
|---|---|
| `index.html` | The app (GitHub Pages serves it) |
| `scripts/remind.mjs` | Sends the reminder emails |
| `.github/workflows/remind.yml` | Runs the reminder check every 15 minutes |
| `access.json` | You add this in step 4. It unlocks your group's data with the passcode |

Without `access.json` the app opens with demo data, so you can look around first.

## Setup (about 15 minutes, once)

**1. Two repos**

- `manifesting-millions`: **public**. Upload everything in this folder (keep the `.github` and `scripts` folders).
- `mm-data`: **private**. Tick "Add a README" when creating it. Your names, emails and ledger live here.

**2. Turn on the site**

In `manifesting-millions`: Settings → Pages → Deploy from a branch → `main`, `/ (root)`. Your link is `https://<username>.github.io/manifesting-millions/`.

**3. Make a token for the data repo**

GitHub → Settings → Developer settings → Fine-grained tokens → Generate.
Repository access: **only `mm-data`**. Permissions: **Contents: Read and write**. Expiration: **No expiration**. Copy the token.

**4. Connect the app**

Open your link → **Set up** → enter `<username>/mm-data`, the token, and a long group passcode → **Download access.json** → upload that file to `manifesting-millions` (next to `index.html`).

**5. Email reminders**

Create a Gmail app password (Google Account → Security → 2-Step Verification → App passwords).
In `manifesting-millions`: Settings → Secrets and variables → Actions.

- Secrets: `DATA_TOKEN` (the token from step 3), `SMTP_USER` (the Gmail address), `SMTP_PASS` (the app password)
- Variables tab: `DATA_REPO` = `<username>/mm-data`

Test it: Actions → Reminders → Run workflow.

**6. Add your group**

Open the app, enter the passcode, go to **Settings**: add the five members and emails in buying order, set the first week, paste the app link, save. Share the link and passcode in the WhatsApp group.

## Everything is a setting

Reminder day and time, draw-day reminders, the everyone email and its time, draw days, price, small-win limit, numbers per pick, time zone, members and order. Change them in the app's Settings tab. No code edits.

## How the rules work

- **Rotation:** fixed order from the members list, so everyone buys equally often.
- **Swap:** tap Swap on two weeks to trade them.
- **Backup:** the next person in line. If they mark the week bought instead, their next turn goes to the person they covered, so spending stays equal.
- **Wins:** under the small-win limit go into the pot for extra tickets; bigger wins show the equal split.
- **Reminders:** the buyer is emailed on the reminder day, and again on each draw day if the week isn't marked bought. If it still isn't bought by the alert time on the first draw day, everyone is emailed. Anyone can mark it bought for someone else.
- **Group picks:** each member picks one number and the buyer adds the rest. If two people pick the same number, it's flagged as the lucky number and stays on the line.

## Good to know

- Time zone defaults to `America/Regina`, which matches Alberta's year-round UTC-6 clock.
- GitHub's scheduler can run a few minutes late, so a 9:30 reminder may land a little after.
- Nothing needs renewing. If you ever replace the token, repeat steps 4 and 5 (`DATA_TOKEN`).
- Anyone with the link *and* the passcode can edit. Keep the passcode long and inside the group.
- If GitHub ever emails that the Reminders workflow was disabled, open Actions and click Enable.
