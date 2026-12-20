# SendHome — see what actually arrives home

A remittance checker for Nigerians sending and receiving dollars. It compares
a traditional transfer against a Stellar path payment with **every number
editable**, then proves the Stellar leg with a **real payment on Stellar
testnet** that runs in your browser.

Built for [Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail).

> **Testnet only.** This demo never touches mainnet, real money, or real keys.
> Accounts are generated locally and funded by Friendbot, Stellar's testnet
> faucet. Testnet XLM has no value.

## The problem

Nigeria is one of the world's largest remittance receivers. When someone sends
$200 home, the advertised fee is only half the price — the exchange rate
quietly takes the rest through an FX spread most senders never see. The
recipient gets less, days later, and nobody can say exactly what the transfer
cost.

SendHome makes the full cost visible **before** you send: fee, spread, rate
applied, total cost versus the mid-market rate, and the naira that actually
lands — for both routes, side by side.

On the default assumptions ($200 at ₦1,550/$):

| Route | Recipient gets | Total cost |
|---|---|---|
| Traditional (fee $7.99, 3% spread) | ₦288,687 | 6.89% |
| Stellar (0.5% ramp, 0.3% spread, 0.00001 XLM network fee) | ₦307,525 | 0.80% |

That is **₦18,838 more** in the recipient's hands. Defaults are labelled
assumptions, not live quotes — edit any input to match a quote you were
given, and the verdict updates honestly, including when the traditional route
wins.

## How it works

1. **Compare.** `calc.js` is a pure, tested model of both routes:
   - Traditional: fixed + percentage fee, then conversion at
     `midRate × (1 − spread)`.
   - Stellar: anchor on/off-ramp fee + one network fee (100 stroops =
     0.00001 XLM), then a path payment at `midRate × (1 − path spread)`.
   - Total cost is measured against the ideal `amount × midRate`, so the FX
     spread can no longer hide.
2. **Prove.** One button creates two fresh testnet accounts in the browser,
   funds them via Friendbot, and submits a real 10 XLM payment with a memo
   through Horizon testnet using the Stellar JS SDK. You get the transaction
   hash, before/after balances, and explorer links to verify it yourself.
3. **The production picture** (what this prototypes): dollars enter as a
   stablecoin through an anchor, a Stellar path payment converts at the best
   on-chain rate in about five seconds, and a local anchor pays out naira.
   The network fee for the whole conversion is a fraction of a cent; the
   remaining costs are the ramp fee and spread — which is why SendHome shows
   them separately instead of burying them.

## Run it

No build step. The web app is static HTML/CSS/JS; the Stellar SDK loads from
CDN.

```bash
# Option A: any static server
npx serve .            # then open the printed URL

# Option B: Python
python3 -m http.server 4173
```

Then open the page, edit the numbers, and click **Run live testnet payment**.
(Opening `index.html` directly as a file also works in most browsers, but a
local server is recommended.)

Headless proof and tests (Node 18+):

```bash
npm install
npm test        # unit checks for the remittance maths in calc.js
npm run proof   # creates testnet accounts, sends a real testnet payment,
                # prints the tx hash and explorer links as JSON
```

## Testnet proof

Recorded run, 2026-12-20 — full details in [PROOF.md](PROOF.md):

- **Tx hash:** `f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190`
- **Explorer:** https://stellar.expert/explorer/testnet/tx/f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190
- **Horizon:** https://horizon-testnet.stellar.org/transactions/f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190
- 10 XLM (testnet), memo `SendHome demo`, ledger 6345984, fee charged
  100 stroops, receiver balance 10,000 → 10,010 XLM.

Testnet is periodically reset; if the hash stops resolving, `npm run proof`
mints a fresh one.

## Project layout

```
index.html                  page structure
styles.css                  styling (no framework)
calc.js                     pure remittance maths — runs in browser and Node
app.js                      UI wiring + browser testnet payment flow
scripts/test-calc.mjs       unit checks for calc.js
scripts/testnet-payment.mjs headless testnet payment proof
PROOF.md                    recorded testnet transaction
package.json                @stellar/stellar-sdk pin + npm scripts
LICENSE                     MIT
```

## How this maps to the judging criteria

- **Working product (30):** a live, usable comparison tool plus a real
  Stellar testnet payment executed in-browser and headlessly, with a public
  tx hash anyone can verify. No mocks, no screenshots of a product that
  doesn't run.
- **Innovation (25):** the insight is cost transparency — measuring both
  routes against the mid-market ideal so the FX spread, the biggest and least
  visible cost, is priced in the open. The demo then settles the Stellar leg
  for real instead of asserting it.
- **Market fit (25):** built for a specific, large, underserved flow —
  dollar remittances into Nigeria — by a Nigerian fintech writer who covers
  CBN rules, stablecoins, and dollar payments. Presets ($50 family support,
  $200 rent, $1,000 school fees) match how people actually send.
- **Code quality (20):** zero-build static app, pure tested calculation
  module shared between browser and Node, pinned SDK version, clear
  testnet-only safety boundaries, and reproducible proof via `npm run proof`.

## Safety and honesty notes

- Testnet only: there is no mainnet code path, no real keys, and no real
  funds anywhere in this repository.
- Secret keys are generated in memory (browser tab or Node process), never
  transmitted or written to disk.
- Default rates and fees are editable assumptions for comparison, not live
  quotes from any provider, and not financial advice.
- SendHome is a checker and prototype, not a money-transfer service.

## License

MIT — see [LICENSE](LICENSE).
