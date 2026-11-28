# deal-signal-bf26

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/SNNN-011/deal-signal-bf26/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/SNNN-011/deal-signal-bf26/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Deal Signal is a US Black Friday deal finder that shows what was checked, where a comparison price came from, and how much confidence to put in the advertised savings.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080 in Chrome.
# For the make.fun output: MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Built for [make.fun](https://make.fun/?ref=pszvrn2f&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>

## How to read the prices

Prices are timestamped USD observations for the named variants, not live quotes. The source links and offer conditions are shown with each deal. Retailer comparison prices and MSRP are labeled separately from independently observed history and do not prove an all-time low. Recheck the offer on the store page before buying.

## Tests

Run `node --test` with Node 22.18 or later. The site loads only local files; opening a product or evidence link leaves the site.
