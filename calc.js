/**
 * SendHome remittance maths.
 *
 * Pure functions, no DOM, no network — the same file runs in the browser
 * (window.SendHomeCalc) and in Node (require) so the numbers on screen are
 * the numbers under test.
 *
 * Model
 * -----
 * Traditional route (wire / money-transfer operator):
 *   feeUsd        = fixedFeeUsd + amountUsd * feePct
 *   convertedUsd  = amountUsd - feeUsd              (fee taken from the send)
 *   appliedRate   = midRate * (1 - spreadPct)       (FX spread vs mid-market)
 *   recipientNgn  = convertedUsd * appliedRate
 *
 * Stellar route (stablecoin in, path payment, local anchor out):
 *   rampFeeUsd    = amountUsd * rampFeePct          (on/off-ramp anchor fee)
 *   networkFeeUsd = networkFeeXlm * xlmPriceUsd     (one Stellar transaction)
 *   convertedUsd  = amountUsd - rampFeeUsd - networkFeeUsd
 *   appliedRate   = midRate * (1 - pathSpreadPct)   (path-payment spread)
 *   recipientNgn  = convertedUsd * appliedRate
 *
 * "Total cost" is measured against the ideal: amountUsd * midRate.
 * Every input is user-editable in the UI; defaults are labelled assumptions,
 * not live quotes.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SendHomeCalc = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DEFAULTS = {
    amountUsd: 200,
    midRate: 1550, // NGN per USD — editable assumption, not a live quote
    traditional: {
      fixedFeeUsd: 4.99,
      feePct: 1.5, // percent of amount
      spreadPct: 3.0, // percent worse than mid-market
      arrival: '1–3 business days'
    },
    stellar: {
      rampFeePct: 0.5, // anchor on/off-ramp, percent of amount
      pathSpreadPct: 0.3, // path-payment spread vs mid-market, percent
      networkFeeXlm: 0.00001, // Stellar base fee: 100 stroops
      xlmPriceUsd: 0.12, // editable assumption for valuing the network fee
      arrival: 'About 5 seconds to settle, then anchor payout'
    }
  };

  function num(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  function compare(input) {
    input = input || {};
    var t = input.traditional || {};
    var s = input.stellar || {};

    var amountUsd = num(input.amountUsd, DEFAULTS.amountUsd);
    var midRate = num(input.midRate, DEFAULTS.midRate) || DEFAULTS.midRate;

    var tradFeeUsd =
      num(t.fixedFeeUsd, DEFAULTS.traditional.fixedFeeUsd) +
      (amountUsd * num(t.feePct, DEFAULTS.traditional.feePct)) / 100;
    var tradRate = midRate * (1 - num(t.spreadPct, DEFAULTS.traditional.spreadPct) / 100);
    var tradRecipientNgn = Math.max(0, amountUsd - tradFeeUsd) * tradRate;

    var rampFeeUsd = (amountUsd * num(s.rampFeePct, DEFAULTS.stellar.rampFeePct)) / 100;
    var networkFeeUsd =
      num(s.networkFeeXlm, DEFAULTS.stellar.networkFeeXlm) *
      num(s.xlmPriceUsd, DEFAULTS.stellar.xlmPriceUsd);
    var stellarFeeUsd = rampFeeUsd + networkFeeUsd;
    var stellarRate = midRate * (1 - num(s.pathSpreadPct, DEFAULTS.stellar.pathSpreadPct) / 100);
    var stellarRecipientNgn = Math.max(0, amountUsd - stellarFeeUsd) * stellarRate;

    var idealNgn = amountUsd * midRate;

    function route(recipientNgn, feeUsd, appliedRate) {
      var costNgn = idealNgn - recipientNgn;
      return {
        recipientNgn: recipientNgn,
        feeUsd: feeUsd,
        appliedRate: appliedRate,
        totalCostNgn: costNgn,
        totalCostUsd: midRate > 0 ? costNgn / midRate : 0,
        totalCostPct: idealNgn > 0 ? (costNgn / idealNgn) * 100 : 0
      };
    }

    var traditional = route(tradRecipientNgn, tradFeeUsd, tradRate);
    var stellar = route(stellarRecipientNgn, stellarFeeUsd, stellarRate);
    stellar.rampFeeUsd = rampFeeUsd;
    stellar.networkFeeUsd = networkFeeUsd;

    var savingsNgn = stellarRecipientNgn - tradRecipientNgn;

    return {
      amountUsd: amountUsd,
      midRate: midRate,
      idealNgn: idealNgn,
      traditional: traditional,
      stellar: stellar,
      savingsNgn: savingsNgn,
      savingsUsd: midRate > 0 ? savingsNgn / midRate : 0,
      winner: savingsNgn > 0.005 ? 'stellar' : savingsNgn < -0.005 ? 'traditional' : 'tie'
    };
  }

  return { DEFAULTS: DEFAULTS, compare: compare };
});
