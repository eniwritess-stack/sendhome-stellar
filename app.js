'use strict';

/* ---------- Remittance comparison ---------- */

const $ = (id) => document.getElementById(id);

const ngn = new Intl.NumberFormat('en-NG', {
  style: 'currency', currency: 'NGN', maximumFractionDigits: 0
});
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2
});
const rateFmt = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 });

function readInputs() {
  return {
    amountUsd: $('amountUsd').value,
    midRate: $('midRate').value,
    traditional: {
      fixedFeeUsd: $('tradFixedFee').value,
      feePct: $('tradFeePct').value,
      spreadPct: $('tradSpreadPct').value
    },
    stellar: {
      rampFeePct: $('stellarRampPct').value,
      pathSpreadPct: $('stellarSpreadPct').value,
      networkFeeXlm: $('stellarNetworkFeeXlm').value,
      xlmPriceUsd: $('xlmPriceUsd').value
    }
  };
}

function render() {
  const r = window.SendHomeCalc.compare(readInputs());

  $('tradRecipient').textContent = ngn.format(r.traditional.recipientNgn);
  $('stellarRecipient').textContent = ngn.format(r.stellar.recipientNgn);

  const max = Math.max(r.traditional.recipientNgn, r.stellar.recipientNgn, 1);
  $('tradBar').style.width = `${(r.traditional.recipientNgn / max) * 100}%`;
  $('stellarBar').style.width = `${(r.stellar.recipientNgn / max) * 100}%`;

  $('tradFees').textContent = usd.format(r.traditional.feeUsd);
  $('stellarFees').textContent =
    `${usd.format(r.stellar.feeUsd)} (network part: $${r.stellar.networkFeeUsd.toFixed(6)})`;
  $('tradRate').textContent = `₦${rateFmt.format(r.traditional.appliedRate)} / $1`;
  $('stellarRate').textContent = `₦${rateFmt.format(r.stellar.appliedRate)} / $1`;
  $('tradCost').textContent =
    `${ngn.format(r.traditional.totalCostNgn)} (${r.traditional.totalCostPct.toFixed(2)}%)`;
  $('stellarCost').textContent =
    `${ngn.format(r.stellar.totalCostNgn)} (${r.stellar.totalCostPct.toFixed(2)}%)`;

  const verdict = $('verdict');
  if (r.winner === 'stellar') {
    verdict.innerHTML =
      `On these numbers, the Stellar route puts <strong>${ngn.format(r.savingsNgn)} more</strong> ` +
      `(about ${usd.format(r.savingsUsd)}) in the recipient's hands on a ${usd.format(r.amountUsd)} send — ` +
      `and settles in seconds instead of days.`;
  } else if (r.winner === 'traditional') {
    verdict.innerHTML =
      `On these numbers, the traditional route wins by <strong>${ngn.format(-r.savingsNgn)}</strong>. ` +
      `That is the point of showing every input: check the ramp fee and spread you were quoted.`;
  } else {
    verdict.textContent = 'On these numbers, both routes deliver the same amount.';
  }
}

document.querySelectorAll('#inputs input').forEach((el) => {
  el.addEventListener('input', () => {
    document.querySelectorAll('.preset').forEach((p) => p.classList.remove('is-active'));
    render();
  });
});

document.querySelectorAll('.preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('amountUsd').value = btn.dataset.amount;
    document.querySelectorAll('.preset').forEach((p) => p.classList.toggle('is-active', p === btn));
    render();
  });
});

render();

/* ---------- Live Stellar TESTNET payment ---------- */
/*
 * Safety: this only ever talks to Horizon TESTNET and Friendbot. Keys are
 * generated in this browser tab, are never sent anywhere, and control testnet
 * play money only. There is no mainnet code path in this file.
 */

const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';
const FRIENDBOT = 'https://friendbot.stellar.org';

function logStep(html) {
  const li = document.createElement('li');
  li.innerHTML = html;
  $('demoSteps').appendChild(li);
  return li;
}

async function friendbotFund(publicKey) {
  const res = await fetch(`${FRIENDBOT}/?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`Friendbot returned HTTP ${res.status}`);
  return res.json();
}

async function xlmBalance(server, publicKey) {
  const account = await server.loadAccount(publicKey);
  const native = account.balances.find((b) => b.asset_type === 'native');
  return native ? native.balance : '0';
}

async function runTestnetPayment() {
  const button = $('runDemo');
  const result = $('demoResult');
  button.disabled = true;
  button.textContent = 'Running on testnet…';
  $('demoSteps').innerHTML = '';
  result.hidden = true;
  result.className = 'demo-result';

  try {
    if (typeof StellarSdk === 'undefined') {
      throw new Error('Stellar SDK failed to load from CDN. Check your connection and retry.');
    }
    const server = new StellarSdk.Horizon.Server(HORIZON_TESTNET);

    const sender = StellarSdk.Keypair.random();
    const receiver = StellarSdk.Keypair.random();
    logStep(`Created testnet sender <code>${sender.publicKey()}</code>`).classList.add('done');
    logStep(`Created testnet receiver <code>${receiver.publicKey()}</code>`).classList.add('done');

    const fundStep = logStep('Funding both accounts from Friendbot (testnet faucet)…');
    await Promise.all([friendbotFund(sender.publicKey()), friendbotFund(receiver.publicKey())]);
    fundStep.innerHTML = 'Funded both accounts from Friendbot (10,000 testnet XLM each).';
    fundStep.classList.add('done');

    const before = await xlmBalance(server, receiver.publicKey());
    logStep(`Receiver balance before: <code>${before} XLM</code> (testnet)`).classList.add('done');

    const account = await server.loadAccount(sender.publicKey());
    const tx = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET
    })
      .addOperation(StellarSdk.Operation.payment({
        destination: receiver.publicKey(),
        asset: StellarSdk.Asset.native(),
        amount: '10'
      }))
      .addMemo(StellarSdk.Memo.text('SendHome demo'))
      .setTimeout(60)
      .build();
    tx.sign(sender);

    const submitStep = logStep('Submitting 10 XLM payment with memo “SendHome demo”…');
    const submitted = await server.submitTransaction(tx);
    submitStep.innerHTML = 'Payment confirmed by Horizon testnet.';
    submitStep.classList.add('done');

    const after = await xlmBalance(server, receiver.publicKey());
    logStep(`Receiver balance after: <code>${after} XLM</code> (testnet)`).classList.add('done');

    result.hidden = false;
    result.innerHTML =
      `<strong>Real testnet payment settled.</strong><br>` +
      `Transaction hash: <code>${submitted.hash}</code><br>` +
      `<a href="https://stellar.expert/explorer/testnet/tx/${submitted.hash}" target="_blank" rel="noopener">View on stellar.expert (testnet)</a>` +
      ` · <a href="${HORIZON_TESTNET}/transactions/${submitted.hash}" target="_blank" rel="noopener">View on Horizon testnet</a>`;
  } catch (err) {
    result.hidden = false;
    result.classList.add('error');
    result.textContent =
      `Testnet demo hit a snag: ${err && err.message ? err.message : err}. ` +
      'Nothing of value was involved — you can safely run it again.';
  } finally {
    button.disabled = false;
    button.textContent = 'Run live testnet payment again';
  }
}

$('runDemo').addEventListener('click', runTestnetPayment);
