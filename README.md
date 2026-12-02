[![Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/hellix20/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/hellix20/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01)

# Token launch radar

A static dashboard that ranks the 40 pre-token protocols on the
[make.fun token-radar-01](https://make.fun/bounty/token-radar-01)
watchlist by implied value, with a farm plan for each.

## Model

Implied market cap is a fitted log-log curve on TVL, estimated from
the 128 labelled protocols in the snapshot that already have a token
and a market cap:

```
log10(mcap) = 3.0247 + 0.5223 * log10(TVL)
```

Held-out performance on those 128 protocols (walk-forward and
leave-one-out, tuning on training data only):

- leave-one-out median error: x3.40 (starter model: x5.11)
- walk-forward 70/30: x3.41; walk-forward 50/50: x3.01
- log R² 0.194; residual SD 0.902 dex

Each row shows an 80% error range of x11.43 either way: the empirical
leave-one-out error band, not a probability that a token lists. No
token odds are estimated, and growth and protocol age are not in the
model (both failed to improve held-out error). Category is shown as a
diagnostic only.

## Data

The snapshot is the competition's frozen DefiLlama fetch,
`as_of` 2026-11-14, 758 protocols, floor $50,000,000, watchlist 40.
The entry reads it as-is and derives the ranking, the farm plans and
the category diagnostics from it. No protocol is special-cased by
name.

## Run

Node 22 or newer, no network, no credentials:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

The build writes `board.json`, `data.js`, the dashboard and the
dossier (543,987 bytes). It is deterministic: two runs produce
identical bytes.

## Structure

- `main.ts` — entrypoint: reads the snapshot, scores 200 rows
  (40 watchlist + 160 early), writes the board and dossier
- `lib/model.ts` — the fitted model and its diagnostics
- `dashboard/` — the static dashboard (no network calls)
- `screenshots/` — the three dashboard screenshots (1440x900)
- `vendor/makefun-board.ts` — the kit's dossier builder, unchanged
- `.makefun/owner.json` — the claim file naming the account's wallet
