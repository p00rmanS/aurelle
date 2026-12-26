'use strict';
// Wallets: where the money sits. A balance is what was typed in, plus everything recorded against it since.

// Name, initials, colour. Logos are each company's trademark; initials stand in where there is no clear icon.
const PROVIDERS = [
  ['Cash', '₱', '#5f7355'],
  ['GCash', 'GC', '#1668d8'], ['Maya', 'MY', '#14804a'], ['ShopeePay', 'SP', '#d8502a'], ['GrabPay', 'GP', '#0c7d46'], ['Coins.ph', 'CO', '#2b55c8'], ['PayPal', 'PP', '#1d4a8f'], ['Wise', 'WI', '#3d6b1f'], ['Payoneer', 'PO', '#b8461b'],
  ['MariBank', 'MB', '#d9561f'], ['GoTyme', 'GT', '#0b6f78'], ['Tonik', 'TK', '#7a36c4'], ['UnionDigital', 'UD', '#c4611a'], ['CIMB', 'CI', '#9c1c2b'],
  ['BDO', 'BD', '#123f8c'], ['BPI', 'BP', '#a5192e'], ['Land Bank', 'LB', '#1c6b35'], ['Metrobank', 'MT', '#14509a'], ['PNB', 'PN', '#0f3f86'], ['China Bank', 'CB', '#a32020'], ['RCBC', 'RC', '#1a5276'], ['Security Bank', 'SB', '#35702f'], ['UnionBank', 'UB', '#c65a14'],
  ['Other', '+', '#6d675a'],
];
const LOGOS = { 'Maya': 'maya', 'BDO': 'bdo', 'BPI': 'bpi', 'CIMB': 'cimb', 'GCash': 'gcash', 'GoTyme': 'gotyme', 'GrabPay': 'grabpay', 'Land Bank': 'landbank', 'MariBank': 'maribank', 'Metrobank': 'metrobank', 'PayPal': 'paypal', 'PNB': 'pnb', 'RCBC': 'rcbc', 'Security Bank': 'securitybank', 'ShopeePay': 'shopeepay', 'Tonik': 'tonik', 'UnionBank': 'unionbank', 'UnionDigital': 'uniondigital', 'Wise': 'wise' };
// Which group each place belongs to, and other words people might type to find it.
const GROUPS = {
  'E-wallets': ['GCash', 'Maya', 'ShopeePay', 'GrabPay', 'Coins.ph', 'PayPal', 'Wise', 'Payoneer'],
  'Digital banks': ['Maya', 'MariBank', 'GoTyme', 'Tonik', 'UnionDigital'],
  Banks: ['BDO', 'BPI', 'Land Bank', 'Metrobank', 'PNB', 'China Bank', 'RCBC', 'Security Bank', 'UnionBank', 'CIMB'],
};
const ALSO = { BPI: 'bank of the philippine islands', BDO: 'banco de oro', 'Land Bank': 'landbank lbp', ShopeePay: 'shopee', MariBank: 'seabank shopee', GrabPay: 'grab', Maya: 'paymaya', PNB: 'philippine national bank', Cash: 'wallet pitaka' };

// A search box and group tabs above the tiles.
function pickProvider() {
  const tiles = $('#form .providers>div');
  tiles.tabIndex = -1; // a scrolling list otherwise takes focus and draws a box round itself
  tiles.blur();
  const bar = document.createElement('section'); // not a div: the tile grid styles those
  bar.innerHTML = `<input class="search" type="search" placeholder="Type to find a bank or e-wallet" aria-label="Find a bank or e-wallet">
    <div class="suggest tabs">${['All', ...Object.keys(GROUPS)].map((g) => `<button type="button" aria-pressed="${g === 'All'}">${g}</button>`).join('')}</div>`;
  tiles.before(bar);
  const search = bar.querySelector('input');
  let group = 'All';
  const show = () => {
    const q = search.value.trim().toLowerCase();
    for (const label of tiles.children) {
      const name = label.querySelector('input').value;
      // Typing looks everywhere; otherwise the chosen group applies.
      label.hidden = name !== 'Other' && (q ? !`${name} ${ALSO[name] || ''}`.toLowerCase().includes(q) : group !== 'All' && !GROUPS[group].includes(name));
    }
    // Nothing matches: choose "Add your own" and carry the typing over.
    if (q && [...tiles.children].every((l) => l.hidden || l.querySelector('input').value === 'Other')) {
      const other = tiles.querySelector('input[value=Other]');
      other.checked = true;
      $('#form [name=custom]').value = search.value.trim();
      other.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  bar.onclick = (e) => {
    if (e.target.tagName !== 'BUTTON') return;
    group = e.target.textContent;
    search.value = '';
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === e.target));
    show();
  };
  search.addEventListener('input', show);
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
}

const known = (provider) => provider !== 'Other' && PROVIDERS.some((p) => p[0] === provider);
// A bank of your own gets the first letters of its name.
const initialsOf = (name) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
};
const badge = (provider) => {
  if (LOGOS[provider]) return `<img class="wbadge logo" src="logos/${LOGOS[provider]}.png" alt="">`;
  const [, initials, colour] = PROVIDERS.find((p) => p[0] === provider) || [provider, esc(initialsOf(provider)), '#6d675a'];
  return `<span class="wbadge" style="background:${colour}">${initials}</span>`;
};

const walletName = (id) => state.wallets.find((w) => w.id === id)?.name || '';
const defaultWallet = () => (state.wallets.some((w) => w.id === state.lastWallet) ? state.lastWallet : state.wallets[0]?.id || '');
const walletChoices = () => ({ ...Object.fromEntries(state.wallets.map((w) => [w.id, esc(w.name)])), '': 'Not tracked' });
// Asks which wallet, only once there are wallets to pick from.
const walletField = (label, chosen) => (state.wallets.length ? select(label, 'wallet', walletChoices(), chosen ?? defaultWallet()) : '');

function walletBalance(w) {
  const mine = (x) => x.wallet === w.id && x.date >= w.since;
  let n = w.start + sum(state.received.filter(mine)) - sum(state.tx.filter(mine));
  for (const s of state.sources.filter((x) => x.wallet === w.id)) n += paydays(s, iso(addDays(parseDate(w.since), 1)), today()).length * s.amount;
  for (const m of state.moves.filter((x) => x.date >= w.since)) n += (m.to === w.id ? m.amount : 0) - (m.from === w.id ? m.amount : 0);
  for (const d of state.debts) {
    const sign = d.mine ? 1 : -1; // borrowing brings money in, lending sends it out
    if (d.counted && mine(d)) n += sign * d.amount;
    n -= sign * sum(d.payments.filter(mine));
  }
  return n;
}
const walletTotal = () => state.wallets.reduce((n, w) => n + walletBalance(w), 0);

const walletRow = (w) => `<button class="row" data-act="wallet" data-id="${w.id}">${badge(w.provider)}<div>${esc(w.name)}<small>${esc(w.provider)}</small></div><span class="num">${money(walletBalance(w))}</span></button>`;

// What the money in the wallets is already meant for.
function split() {
  const month = today().slice(0, 7);
  const paid = new Set(state.tx.filter((t) => t.date.startsWith(month)).map((t) => t.bill).filter(Boolean));
  const rows = [['Bucket list', sum(state.goals.map((g) => ({ amount: g.saved })))], ['Bills still due this month', sum(state.bills.filter((b) => !paid.has(b.id)))],
    ['Utang you owe', sum(state.debts.filter((d) => d.mine).map((d) => ({ amount: debtLeft(d) })))]].filter(([, n]) => n);
  const free = walletTotal() - rows.reduce((n, [, v]) => n + v, 0);
  return `<div class="card">${rows.map(([name, n]) => `<div class="row"><div>${name}</div><span class="num">${money(n)}</span></div>`).join('')}
    <div class="row"><div><strong>Free after these</strong></div><strong class="num ${free < 0 ? 'over' : ''}">${money(free)}</strong></div></div>`;
}

function walletsGlance() {
  if (!state.wallets.length) return `<h2>Wallets</h2><div class="card pad"><p class="muted">Add where your money is kept: cash, e-wallet or bank.</p><div class="actions"><button class="btn" data-act="wallet">Add wallet</button></div></div>`;
  return `<h2>Wallets</h2><div class="card">${state.wallets.slice(0, 3).map(walletRow).join('')}<button class="row" data-act="open" data-view="wallets"><div>All wallets</div><span class="num">${money(walletTotal())}</span></button></div>`;
}

function walletsView() {
  return `<button class="back" data-act="open" data-view="home">‹ Home</button><h1 class="title">Wallets</h1>
    ${state.wallets.length ? `<div class="hero"><small>In all your wallets</small><div class="big">${money(walletTotal())}</div></div>
      <div class="card">${state.wallets.map(walletRow).join('')}</div>` : '<div class="card"><div class="empty">No wallets yet.</div></div>'}
    <div class="actions"><button class="btn primary" data-act="wallet">Add wallet</button>${state.wallets.length > 1 ? '<button class="btn" data-act="move">Move money</button>' : ''}</div>
    ${state.wallets.length ? `<h2>Where it is meant to go</h2>${split()}<p class="note">Balances are worked out from what you record. Aurelle is not connected to any bank.</p>` : ''}`;
}

function walletSheet(w) {
  const chosen = !w ? 'GCash' : known(w.provider) ? w.provider : 'Other';
  sheet(w ? 'Edit wallet' : 'Add wallet',
    `<fieldset class="providers"><legend>Where is it?</legend><div>${PROVIDERS.map(([n]) => `<label><input type="radio" name="provider" value="${n}" ${n === chosen ? 'checked' : ''}><span>${badge(n)}${n === 'Other' ? 'Add your own' : n}</span></label>`).join('')}</div></fieldset>` +
    `<div id="ownBank">${field('Name of your bank or wallet', 'custom', w && !known(w.provider) && w.provider !== 'Other' ? w.provider : '', 'maxlength="40"')}</div>` +
    field('Your name for it (you can skip this)', 'name', w?.name, 'maxlength="40"') +
    field('Amount', 'balance', w ? walletBalance(w) / 100 : '', 'type="number" inputmode="decimal" step="0.01" required'),
    (d) => {
      const balance = toMinor(d.balance);
      const provider = d.provider === 'Other' ? d.custom.trim() : d.provider;
      if (!provider) return 'Type the name of your bank or wallet.';
      const next = { id: w?.id || uid(), provider, name: d.name.trim() || provider, start: w?.start || 0, since: w?.since || today() };
      next.start = w ? w.start + balance - walletBalance(w) : balance;
      upsert(state.wallets, next);
    }, w && (() => remove('wallets', w.id)));
  pickProvider();
  const own = () => { $('#ownBank').hidden = $('#form [name=provider]:checked')?.value !== 'Other'; };
  $('#form .providers').addEventListener('change', own);
  own();
}

function moveSheet() {
  const names = Object.fromEntries(state.wallets.map((w) => [w.id, esc(w.name)]));
  sheet('Move money', select('From', 'from', names, defaultWallet()) + select('To', 'to', names, state.wallets.find((w) => w.id !== defaultWallet()).id) +
    amountField('How much?', 'amount', 0, 'amount') + '<p class="muted">For cash-ins, withdrawals and transfers. It is not counted as spending.</p>',
    (d) => {
      if (d.from === d.to) return 'Pick two different wallets.';
      if (toMinor(d.amount) <= 0) return 'Type how much you moved.';
      state.moves.push({ id: uid(), from: d.from, to: d.to, amount: toMinor(d.amount), date: today() });
    });
}
