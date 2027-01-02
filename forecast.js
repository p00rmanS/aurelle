'use strict';
// Needs attention (what is due within three days) and the money forecast on Home.

// Unpaid bills up to a date, counting this month's late ones and next month's early ones.
function billsDueBy(to) {
  const now = new Date(), due = [];
  for (let i = 0; i < 2; i++) {
    for (const b of state.bills) {
      const date = iso(dueDate(now.getFullYear(), now.getMonth() + i, b.day));
      if (date <= to && !state.tx.some((t) => t.bill === b.id && t.date.startsWith(date.slice(0, 7)))) due.push({ b, date });
    }
  }
  return due;
}

function attentionCard() {
  const now = today(), soon = iso(addDays(new Date(), 3));
  const when = (date) => (date < now ? 'Late' : date === now ? 'Today' : shortDate(date));
  const row = (date, title, amount, action) => ({ date, html: `<div class="row"><div>${esc(title)}
    <small class="${date <= now ? 'over' : ''}">${when(date)} · ${money(amount)}</small></div>${action}</div>` });
  const button = (act, id, label, date = '') => `<button class="btn" data-act="${act}" data-id="${id}" data-date="${date}">${label}</button>`;
  const items = [
    ...billsDueBy(soon).filter((x) => !x.b.auto).map(({ b, date }) => row(date, b.name, b.amount, button('pay', b.id, 'Mark paid', date))),
    ...state.debts.filter((d) => d.due && d.due <= soon && debtLeft(d) > 0).map((d) =>
      row(d.due, d.mine ? `Pay ${d.person}` : `${d.person} pays you`, debtLeft(d), button('payDebt', d.id, d.mine ? 'Pay' : 'Got paid'))),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return items.length ? `<h2>Needs attention</h2><div class="card">${items.map((i) => i.html).join('')}</div>` : '';
}

// What the wallets will hold after the bills and utang due in each stretch. Expected paydays are listed, not added.
function forecastCard() {
  if (!state.wallets.length) return '';
  const date = new Date(), have = walletTotal(), tomorrow = iso(addDays(date, 1));
  const spans = [['Next 7 days', iso(addDays(date, 7))], ['Next 14 days', iso(addDays(date, 14))],
    ['Until month end', iso(new Date(date.getFullYear(), date.getMonth() + 1, 0))]];
  const rows = spans.map(([label, to]) => {
    const out = sum(billsDueBy(to).map((x) => x.b)) + state.debts.filter((d) => d.mine && d.due && d.due <= to).reduce((n, d) => n + debtLeft(d), 0);
    const coming = state.sources.filter((s) => !s.until).reduce((n, s) => n + (to >= tomorrow ? scheduleDates(s, tomorrow, to).length * s.amount : 0), 0);
    return `<div class="row"><div>${label}<small>${out ? `${money(out)} to pay` : 'Nothing due'}${coming ? ` · ${money(coming)} payday expected` : ''}</small></div>
      <span class="num ${have - out < 0 ? 'over' : ''}">${money(have - out)}</span></div>`;
  }).join('');
  return `<h2>Will it last?</h2><div class="card">${rows}</div><p class="note">Your wallets now, less bills and utang due. Paydays are not added in.</p>`;
}
