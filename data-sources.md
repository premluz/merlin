# Data sources: what is connected, and what is left

Register of every live data plug, written 2026-11-28 (after Phase 34).
Read this before ordering data work. Update it in the same change that adds
or connects a source.

**Privacy rule (standing, STATE.md).** The gateway is only ever asked for
public lists that cover the whole universe. Valuation, FX conversion, risk
figures and portfolio answers are worked out in the browser. No symbol,
quantity, cost or question about the user's holdings is ever sent to the
gateway. A new source that would break this needs Prem's ruling first.

## 1. Connected (built, and served by the gateway)

| Gateway route | Upstream | Key (env) | Used by |
|---|---|---|---|
| `/data/assets` (crypto) | CoinGecko | none (free tier, rate-limited) | Discover, Screener, Watchlist, Portfolio prices |
| `/data/assets` (equities), `/data/asset/:id` | Finnhub; Twelve Data for price history; SEC EDGAR for filings | `FINNHUB_API_KEY`, `TWELVE_DATA_API_KEY`, `SEC_USER_AGENT` | Same pages, plus Entity Detail |
| `/data/fundamentals` | Finnhub | `FINNHUB_API_KEY` | Portfolio sectors (allocation, Risk sector gauge), dividend yields |
| `/data/news/:symbol`, `/data/market-news` | Yahoo Finance RSS | none | Entity Detail, Market Pulse |
| `/data/fx` | ECB daily reference rates (EUR base, restated to USD) | none | Converting non-USD costs to dollars |
| `/data/earnings-calendar` | Finnhub per-ticker calendar (shared cache) | `FINNHUB_API_KEY` | Portfolio "Upcoming earnings" panel |
| `/data/scene`, `/data/synthesis` | OpenAI (default), Anthropic, Ollama | `AI_KEY`, `ANTHROPIC_API_KEY`, `OLLAMA_URL` | Generated scenes, synthesis |
| `/data/favicon` | Site favicons | none | News source icons |
| `/data/health` | Gateway itself | none | Settings: what each source reports |

The Risk tab needs only prices and fundamentals. It fetches nothing of its own.

## 2. Built but not yet switched on

- [ ] **Restart the local gateway.** The process started on 2026-11-19 on
      :8787 predates `/data/fx` and `/data/earnings-calendar`, so both
      answer 404 (checked 2026-11-28). Stop the old process (`kill <pid>`,
      or Ctrl+C in its terminal), then start the gateway again. Until then
      the live page leaves the earnings panel out and shows non-USD gains
      as unavailable, without raising an error.
- [ ] **Check the live Portfolio in a real browser** after the restart:
      Overview, Risk and List against real prices; the earnings panel
      appears; a EUR-cost position shows "converted" with a gain. Neither
      route has been seen through the page yet, only called directly.
- [ ] **Hosted (Fly.io, Phase 29, open at its deploy step).** Prem runs
      `fly auth login` and `fly secrets set` (`AI_KEY`, `FINNHUB_API_KEY`,
      `TWELVE_DATA_API_KEY`, `SEC_USER_AGENT`, `MCP_TOKEN`). Then confirm
      that Yahoo, CoinGecko, ECB and Finnhub all answer from the Fly
      machine; shared cloud IPs are rate-limited or blocked more often.

## 3. Known limits of the connected data

- FX uses today's rate for every cost, not the rate on the purchase date.
- Ledger figures (value bridge, book value, income) need a ledger that is
  entirely in USD and covers every position (`ledgerCoversPositions`).
- Sectors and yields exist only for equities in the gateway's universe. A
  holding outside it counts as "Other" and has no yield.
- Risk has no volatility, beta, drawdown or VaR, because the gateway does
  not serve price history for many holdings at once.

## 4. Not built: each needs a decision from Prem

| Plug | What it would add | Why it is waiting |
|---|---|---|
| CSV transaction histories (non-IBKR brokers) | Ledger panels for more brokers | The verified exports identify assets by ISIN and are in EUR. This needs an ISIN-to-ticker map and non-USD ledger support. |
| Wallet balances (on-chain) | Crypto held in self-custody | Needs an RPC or indexer provider and an API key, which is a new dependency or service. A user's address would also reach a third party. |
| Market-value history and benchmark | A value-over-time line and comparison with an index | Per-holding history would mean sending held symbols, which breaks the privacy rule. Fetching the whole universe's history instead is heavy. |
| Insider filings | Insider buys and sells for held stocks | No verified source yet. SEC EDGAR Form 4 is the candidate, behind the existing `SEC_USER_AGENT`. |
| Price history in bulk | Volatility, beta and drawdown on the Risk tab | Same privacy and payload question as market-value history. |
