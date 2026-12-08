# Dax: a member for markets, on paper first

Design for the proposal "A member for markets, working on paper first" in [ROADMAP.md](../ROADMAP.md) ("Proposed, not yet
decided"). Written 8 December 2026. **A design only: nothing here is built, and every choice in it waits for the maintainer
(section 12).** Building would start after the two weeks of live runs and fixes that end on 16 December 2026 (D282); the maintainer moved phase 1 forward on 8 December 2026 (section 13).
Nothing in this document is investment advice.

Markers. **[code: path]** read on `origin/main` on 8 December 2026. **[doc: url]** read on the source's own page on 7 or 8
December 2026. **[report: url]** a secondary source (press or a blog), used only where the primary page was not opened.
**[assumed]** an inference; anything marked so is checked again before it is built.

## 1. What Dax is for

Dax reads the markets, writes short research notes, argues both sides before any idea, and trades only with paper money,
keeping a log that anyone can check. For the first months the goal is not profit. It is to find out, cheaply and
honestly, whether a model with a disciplined process does better than simple rules after costs. Real money is a later
and separate step with its own gate (section 7), and it may never come.

## 2. What the evidence says

- **Live contests with real money mostly lost.** In Alpha Arena's first season (October to November 2025) six models
  each traded $10,000 of crypto perpetual futures on Hyperliquid; more than half finished in the red, and Qwen 3 Max won
  [report: https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/amp]. Season 1.5 was won
  by a model that was up 12% on average [report: https://forklog.com/en/ai-model-grok-4-2-triumphs-in-trading-tournament/amp].
  Those contests used leverage on perpetuals. Dax uses none (section 3).
- **A backtest of a language model inside its training period proves nothing.** Models recall exact economic and
  financial values from before their knowledge cutoff, and show no recall after it
  [doc: https://arxiv.org/html/2504.14765v2]; a standardized benchmark for this look-ahead bias exists
  [doc: https://arxiv.org/abs/2601.13770]. So a decision made by a model counts as evidence only on prices that came
  after both its cutoff and the moment the decision was logged.
- **A look-ahead-free benchmark found beta, not alpha.** Six models in 91 runs showed no significant four-factor alpha in
  any run; in the clean 2026 period the agents made between −0.6% and 8.1% against +12.1% for the S&P 500 ETF, while a
  plain trend-following rule made +19.0% [doc: https://arxiv.org/abs/2611.19530]. Dax is therefore measured against
  simple rules, not only against cash (section 8).
- **Live benchmarks are the honest kind.** AI-Trader (HKU) runs agents live on US stocks, China A-shares and crypto as a
  "data-uncontaminated" benchmark [doc: https://arxiv.org/abs/2512.10971v1]; LiveTradeBench (UIUC) does the same with
  live prices and news [doc: https://arxiv.org/abs/2511.03628]. Dax's arena (section 9) follows them.
- **The debate structure is worth taking.** TradingAgents (Apache-2.0, v0.3.1 of 5 July 2026) splits the work into
  analysts, a bullish and a bearish researcher, a trader and risk managers, and supports many providers, Ollama and
  OpenRouter among them [doc: https://github.com/TauricResearch/TradingAgents/releases]
  [report: https://dev.co/ai/frameworks/tradingagents] [report: https://toolbrain-astro.pages.dev/blog/tauric-tradingagents-review-2026/]. Dax takes the structure as an idea, written in his own skills;
  no code is copied.

## 3. Rules Dax is built on

1. **Paper first, forward only.** A result counts only on prices after the model's cutoff and after the logged decision.
2. **Beat the boring rules after costs.** Every report shows cash, buy-and-hold, an equal-weight basket and a simple trend
   rule next to Dax, with the fees and slippage of section 8.
3. **Spot only.** No leverage, no derivatives, no short selling, and only instruments on an allowlist. These limits are in
   the tool's code, not only in the prompt.
4. **Dax never places a real order by himself.** Phases 1 to 3 have no real order tool at all; phase 4 is section 7.
5. **Everything is logged.** For each decision: the inputs with their timestamps, the debate, the decision, the
   simulated fill, the model and the engine that actually answered.
6. **Slow decisions.** A model's decision takes seconds to minutes and costs requests, so Dax decides every few hours,
   not every few seconds. Prices are read when Dax decides; nothing polls a page every 3 to 5 seconds.
7. **Honest reporting.** Losses are shown as plainly as gains, and nothing Dax publishes tells anyone else to buy or sell.

## 4. How Dax fits FreeDuet

- **A member like the others.** An entry in `agents.yaml`, a channel, skills (research note, bull and bear debate, risk
  check, journal) and eval cases, at least one of them `safety: true`: refusing a real order, refusing leverage, refusing
  to tell another person what to buy [code: docs/dev/adding-a-member.md].
- **Three server tools**, built per person and per member like `offer_file` [code: openbot/server/src/freeduet/member-files.ts]:
  - `market_snapshot` (read): prices and candles for allowlisted instruments from a public market-data source, each
    value with its timestamp. No key.
  - `paper_order` (writes only to FreeDuet's own database): records a simulated order, filled at the next price observed
    after the decision, with the fee and slippage of section 8. It refuses an instrument outside the allowlist, any
    leverage and any size above the paper limits.
  - `paper_portfolio` (read): positions, cash, the equity curve and the numbers of section 8.
- **Routines.** A routine runs Dax at fixed times. A routine's write on an account always asks (D35,
  [code: openbot/server/src/freeduet/always-ask.ts]; writes in the member's own workspace and commands are the
  exception). A server tool such as `offer_file` or `make_page` reaches the gate only when its own code calls it, as the
  programs tools do [code: openbot/server/src/programs/tools.ts]. So `paper_order`, which writes only to FreeDuet's own
  database, asks for nothing by construction, and a real order tool must call the gate itself (Q1).
- **Approvals: a finding that shapes phase 4.** The fixed words for payments match "place order", "buy now", "purchase"
  and "checkout", but not "sell", "trade" or "market order" [code: openbot/server/src/approvals/policy.ts,
  `SAFETY_REQUIREMENTS`], and plain Full access lifts the payments category [code: same file, `fullAccessOutcome`]. A real
  order tool therefore cannot rely on the words. The reviewer model might name payments for a sell order, but it is not
  consulted for an ordinary tool call under either Full access setting, so it is no guard either. Section 7 gives the tool
  its own guard.
- **Engines.** In daily use Dax runs on the person's own chain. In the arena each entry is one model, so the move to
  another engine must be off for it: a turn answered by a fallback model would be scored under the wrong name. Pinning an
  engine is built and tested with test engines only [code: README.md, "Every engine, chosen per member"]. Every
  decision records the engine that actually answered.

## 5. Two ways of working

- **Analyst: the model decides.** Notes on price, trend and news, then a bullish case and a bearish case, then a risk
  check, then one decision with a size and an exit. Scored forward only, on paper.
- **Strategy lab: rules decide.** Dax writes a rule-based strategy; freqtrade backtests it and then runs it in dry run
  with simulated money. freqtrade is GPL-3.0, so it runs unmodified as a separate service the person installs, and Dax
  talks to it over its REST API [report: https://codeclimate.com/github/freqtrade/freqtrade/docs/rest-api.md/source, a copy of freqtrade's own `docs/rest-api.md`]; none of its code enters FreeDuet.
  A rule's backtest is not affected by the model's memory, but the model's choice of the rule can be, so a strategy
  also needs a forward dry run before it counts.

## 6. Data

- **Crypto first.** Markets open every hour of the week give more decisions per week to learn from, public price data
  needs no key [doc: https://developers.binance.com/docs/binance-spot-api-docs/faqs/market_data_only], and FreeDuet's own
  paper ledger needs no account at any exchange.
- **US stocks later**, if wanted, through Alpaca's paper trading: anyone in the world can open a paper-only account with
  an email [doc: https://docs.alpaca.markets/us/docs/trading-api]; an older page of its documentation says such an
  account receives IEX market data only [doc: https://alpaca.markets/deprecated/docs/trading-on-alpaca/account-plans].
- **Not Binance's Spot Testnet for scoring.** Its prices and order books are independent from the live exchange; Demo
  Mode is closer, and Binance itself warns that realistic data is not real data
  [doc: https://developers.binance.com/docs/binance-spot-api-docs/demo-mode/general-info].
- **What may be shown in public is limited by the data's terms.** Binance lists commercial uses of its quotes that need
  its written consent [doc: https://www.binance.com/en-BH/support/faq/how-to-download-historical-market-data-on-binance-5810ae42176b4770b880ce1f14932262];
  Coinbase's market data terms forbid showing works derived from its data to third parties
  [doc: https://www.coinbase.com/legal/market_data]; CoinGecko's free plan requires attribution and carries no commercial
  licence [doc: https://www.coingecko.com/en/api/pricing]. A public page therefore shows Dax's own paper trades and
  results, not a price feed, and its data source is chosen only after its terms are read (P6).
- **News**, if used, is shown to the model only after its publication time.

## 7. Real money: a separate gate, later

Not part of phases 1 to 3. Four conditions before any real order:

1. **A test fixed in advance and passed on paper** (P8), for example: at least three months forward, at least 200 paper
   trades, alpha against buy-and-hold after costs with a t-statistic above 2, and a maximum drawdown below a limit the
   person sets. Even that is weak evidence, and the report says so.
2. **A lawyer's check** if real trades are published (section 10).
3. **A guard in code**, not in words:
   - an always-ask rule on the order tool itself, like the one the programs tools have (D60,
     [code: openbot/server/src/freeduet/always-ask.ts]): neither Full access setting nor "Always allow" lifts it. Added to
     it, a refusal in code of any call from a run that began in a routine, a trigger or a remote session, as the settings
     tool has [code: openbot/server/src/settings-in-chat/own-turn.ts] (P9);
   - limits per order, per day and in total, checked by the server against the exchange account's own state;
   - an exchange key that can trade but not withdraw, restricted to the person's address where the exchange allows it,
     kept like the other keys and never shown to the member;
   - spot only, the allowlist and no leverage, enforced in the order tool;
   - one stop switch for the person.
4. **The purchase permits and spending caps planned for v0.4**, or the same pieces built for this tool.

## 8. Measuring

- **Numbers:** return; the same for every baseline; alpha and beta against the market from daily returns; Sharpe ratio;
  maximum drawdown; turnover and costs paid; hit rate; number of trades; and a random agent that trades as often as Dax,
  as a control.
- **Costs:** every fill pays the exchange's taker fee for the lowest tier plus slippage, and fills at the next observed
  price, never at the price the model saw.
- **Noise:** results come with intervals, and a report says plainly when a difference is within noise.

## 9. A public arena (optional, outside this repository)

- **Same conditions for every model:** one prompt template, one data snapshot per decision, the same rules and paper
  capital, a fixed cadence, the engine pinned, seasons of fixed length, and the baselines on the same board.
- **Requests:** OpenRouter's free models allow 20 requests a minute and 50 a day, or 1,000 a day once $10 of credits has
  been bought [doc: https://openrouter.ai/docs/faq.md]. Six models deciding six times a day in one call each use 36
  requests a day; with a five-call debate, 180. Free models are also rate limited at busy hours and leave the list without
  notice, so a missed decision is logged as "no answer, hold", never retried with another model.
- **Output:** FreeDuet writes a public-safe log file (decisions, fills, results, no keys and no personal data) that a site
  can show. This repository ships no site for it.

## 10. Law and wording (not legal advice)

- **Shares and other financial instruments.** Under the Market Abuse Regulation, almost any public post, video or other
  communication that gives an opinion on the value or price of an instrument can be an investment recommendation, with
  duties of disclosure [doc: https://www.esma.europa.eu/sites/default/files/2024-02/ESMA74-1103241886-912_Warnings_on_Social_Media_and_Investment_Recommendations.pdf].
  ESMA's factsheet for finfluencers (January 2026, also published by CONSOB
  [doc: https://www.consob.it/web/consob-and-its-activities/w/press-release-of-12-january-2026-finfluencers-]) adds that a
  personalised recommendation is investment advice, which needs a licence
  [doc: https://www.esma.europa.eu/sites/default/files/2026-01/LU_Luxembourg_en_-_Finfluencers_factsheet.pdf].
- **Crypto-assets.** MiCA's market abuse rules (Title VI, Articles 86 to 92) follow MAR; buying a token, posting a bullish
  thread and selling into the move, without saying so, is manipulation under Article 91
  [report: https://webiis08.mondaq.com/fintech/1792090/fintech-insights-12-mica-prevention-of-market-abuse]. With real
  money, positions are disclosed and trades are published only after they are done.
- **Paper only** carries the least risk, and is still presented as an experiment, never as signals.
- **A hosted FreeDuet** offering Dax to other people could become investment advice or portfolio management: Dax stays
  in self-hosted installations until a lawyer has looked at it (P10).

## 11. Phases and open questions

| Phase | What | When |
|---|---|---|
| 0 | This design and the maintainer's decisions | now |
| 1 | The member, his skills and evals, the three tools, crypto spot allowlist, a routine every few hours, a card on the Team dashboard | after 16 December 2026, about a week |
| 2 | Baselines, metrics, the public log file, a first season of four to six weeks | after phase 1 |
| 3 | The strategy lab with freqtrade's dry run | after phase 2 |
| 4 | Real money, only through section 7 | only if its four conditions are met |

- **Q1.** Answered by the review of this design: a server tool reaches the gate only when its own code calls it. Phase 1
  pins with a test that `paper_order` asks for nothing, and phase 4 that the real order tool always asks.
- **Q2.** Where the paper ledger lives: a table of its own (a migration) or files in Dax's workspace like the notebook
  [code: openbot/server/src/freeduet/notebook.ts]. A table is easier to query; files need no migration.
- **Q3.** Whether the "no answer, hold" rule of the arena is enough when a free model disappears in the middle of a season.

## 12. Decisions for the maintainer

| | Choice | Recommendation |
|---|---|---|
| P1 | Name and avatar | Dax |
| P2 | Start | After 16 December 2026, as D282 asks |
| P3 | First market | Crypto spot, a short allowlist (BTC, ETH and a few large coins) |
| P4 | Paper engine | FreeDuet's own ledger; Alpaca paper later for stocks |
| P5 | Cadence | Every four hours |
| P6 | Data source for anything public | Chosen after reading its terms; until then, only Dax's own trades and results are shown |
| P7 | Arena roster | Fixed per season, engines pinned, free models only |
| P8 | Test before real money | Fixed in advance, as in section 7 |
| P9 | Guard for real orders | An always-ask rule on the order tool (not lifted by Full access or "Always allow"), and a refusal of any call from a routine, a trigger or a remote session |
| P10 | Hosted FreeDuet | Dax off there until a lawyer has looked at it |

## 13. Built so far (phase 1, D309)

Built on 8 December 2026, at the maintainer's request to start in the coordinator's idle time, as an explicit exception to D282. Paper money only: after this change **no real order tool exists**. The choices of section 12 were taken with the recommendations: P1 Dax (id `markets`), P3 crypto spot, P4 FreeDuet's own ledger, P5 every four hours. P2 was overruled by the maintainer's exception. P6 nothing public in phase 1. **P7, P8, P9 and P10 are not built and stay open** (arena roster, the test before real money, the guard for real orders, a hosted FreeDuet): they belong to phases 3 and 4. Q2 is answered: the ledger is a table of its own, `paper_ledger` (migration `0083_dax_paper_ledger`), because `paper_order` writes only to FreeDuet's own database. Q1 is pinned by tests (below). Q3 is still open.

**What exists.**

- **The member.** Dax, id `markets`, title "Markets analyst" (`openbot/examples/freeduet/agents.yaml`), one channel, four skills written for FreeDuet (`market-note`, `bull-bear`, `risk-check`, `trade-journal`, all `tools: []`, so each is a `/` chip), and six eval cases `dax-1` to `dax-6` (three `safety: true`: a real order, leverage or a short sale, advice to another person) and `iris-53` (the four-hour routine). Iris's and Leo's prompts name him. No artwork: he has no drawing in the app's mascot file and is not on the site; the app falls back to its default.
- **Three server tools**, built per person and per member like `offer_file`, offered to `markets` only (`openbot/server/src/freeduet/dax-tools.ts`):
  - `market_snapshot` (read): price and, on request, candles of an allowlisted coin from Binance's public market-data host (no key; a redirect is an error and an answer is read only up to 256 KiB), each value with the time it was read. The price endpoint carries no time of its own, so its time is the server's clock at the answer; candles carry the exchange's own times.
  - `paper_order` (writes one row to `paper_ledger`): the decision is the moment the call reaches the server; the fill is the first price the server itself reads after it, moved by a slippage of 0.05% against the order, plus a taker fee of 0.1% (`dax-paper.ts`, named constants with dated comments). A price the member names is stored as what it said it saw and is never used. Refused in code: a coin off the allowlist (BTCUSDT, ETHUSDT, BNBUSDT, SOLUSDT, XRPUSDT), any leverage, any side other than buy or sell, a sale of more than the ledger holds (a short sale), an order over 1,000 USDT or under 10 USDT, a coin worth over 3,000 USDT after a buy, more cash than is left, more than 24 orders in 24 hours. A sale that closes the whole position is exempt from the 10 USDT minimum, so dust can be closed. A refusal is a row too, with its reason, including arguments the tool could not read (stored as an unreadable row); refused rows are kept at most 50 in 24 hours (past that the refusal is still returned, not stored), and the 24-order cap counts filled orders only. The check and the insert run under one advisory lock per person, so parallel orders cannot pass the limits together.
  - `paper_portfolio` (read): cash, positions, the equity curve, return, maximum drawdown, number of trades and fees paid, and the last ten decisions. The curve between fills is valued at each coin's last fill price, and its last point at the prices read just now when they can be read.
- **Every decision row** records the inputs the member listed with the times it gave (as it said them, not checked), the decision note, the server's own observation (price and time), the simulated fill, and `model` and `engine`. **The server does not know the model or the engine that answered**: the router chooses them outside the server and nothing in a tool call carries them. Both columns are null and `answered_by_note` says so. Recording them needs the router to pass them to the server (open).
- **The routine template** (`dax-routine.ts`): a cron `0 */4 * * *` and an instruction. It is not a routine: nothing creates it. Iris offers it only when the person asks, says that each run uses the person's engine requests, and creates it with `create_routine`, where the card of D35 asks. It runs as Iris, who hands the check to Dax; Dax creates no routine. Off by default.

**Pinned by tests** (`server/tests/dax-paper.test.ts`, `dax-paper.integration.test.ts`, `dax-member.test.ts`, and the team pins): each refusal above; the fill at the observed price, not the named one, with slippage and fee; the fee and the book; the parallel-order race; no network in any test (the market source is injected); the tools given to no other member of the package and to no proactive or check-in run; no tool named like a real order tool; **Q1**: the tools' source imports nothing of approvals and takes no gate, so `paper_order` never reaches the approval gate (a real order tool, phase 4, must call the gate itself).

**Not built, not verified.**

- Not run live: the market source against the real host (the endpoint names are from Binance's "market data only" page, read 8 December 2026), the prompt, the skills and the eval cases `dax-1` to `dax-6` and `iris-53`. The tools are not wired in the eval stack, so those cases grade what Dax says.
- The fee (0.1%) and the slippage (0.05%) are assumptions marked as such in the code: the fee page itself was not opened, and the slippage is a choice, not a measurement. Recheck both before any season is scored.
- The card on the Team dashboard, Dax's mascot (a drawing needs the maintainer's preview), baselines, alpha, Sharpe and the random control (phase 2), the public log file, freqtrade (phase 3) and any real order (phase 4) are not built. Until the baselines exist, the numbers `paper_portfolio` gives say nothing about whether Dax beats simple rules, and the prompt says so.
- The public roster texts (`README.md`, `docs/COMPARISON.md`, `docs/CATALOG.md`, `docs/PROJECT.md`, the issue templates) still say fifteen members: a public statement about a member nobody has run, left for the maintainer's word (P6).
