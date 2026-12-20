# Testnet proof

A real payment was executed on **Stellar testnet** (play money, no real funds)
by `scripts/testnet-payment.mjs` — the same flow the web page runs in the
browser. Reproduce it any time with:

```bash
npm install
npm run proof
```

## Recorded run

| Field | Value |
|---|---|
| Network | Stellar testnet (`https://horizon-testnet.stellar.org`) |
| Timestamp (UTC) | 2026-12-20T07:59:36Z |
| Sender (testnet) | `GDPISXB4GSSMBRD6J4C2SYVAAK3LCQVSC5BSBVZ5NQV7E3A6R6V745OU` |
| Receiver (testnet) | `GAVD73OLEJ73YT3UDIKZB7QE4GXJIMFXCP4PDBIPWPAK34S2VBEQDN5C` |
| Amount | 10 XLM (testnet) |
| Memo | `SendHome demo` |
| Receiver balance | 10,000.0000000 → 10,010.0000000 XLM |
| Fee charged | 100 stroops (0.00001 XLM) |
| Ledger | 6345984 |
| Successful | true |
| **Transaction hash** | `f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190` |

Verify it yourself:

- Explorer: https://stellar.expert/explorer/testnet/tx/f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190
- Horizon: https://horizon-testnet.stellar.org/transactions/f75ef8527b35ebb0c85cbd807838a9a326f1f4a600b6ede686b22b97fd25b190

Both accounts were created fresh for this run and funded by Friendbot, the
testnet faucet. Their secret keys were generated in memory, never written to
disk, and control nothing of value. Note that Stellar testnet is periodically
reset, so this hash may stop resolving after a reset — rerun `npm run proof`
to mint a fresh one.
