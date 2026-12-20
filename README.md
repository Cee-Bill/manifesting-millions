# #ManifestingMillions

Lotto rotation, reminders, number picks 

## COntent

| File | Job |
|---|---|
| `index.html` | The app |
| `scripts/remind.mjs` | Sends the email reminders |
| `.github/workflows/remind.yml` | Runs the reminder check every 15 minutes |
| `access.json` | 



## How the rules work

- **Rotation:** fixed order from the members list, so everyone buys equally often.
- **Swap:** tap Swap on two weeks to trade them.
- **Backup:** the next person in line. If they mark the week bought instead, their next turn goes to the person they covered, so spending stays equal.
- **Wins:** under the small-win limit go into the pot for extra tickets; bigger wins show the equal split.
- **Reminders:** the buyer is emailed on the reminder day, and again on each draw day if the week isn't marked bought. If it still isn't bought by the alert time on the first draw day, everyone is emailed. Anyone can mark it bought for someone else.
- **Group picks:** each member picks one number and the buyer adds the rest. If two people pick the same number, it's flagged as the lucky number and stays on the line.
