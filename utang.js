'use strict';
// Utang: money lent and borrowed, with what has been paid back.
// mine: true means you owe them, false means they owe you.

const debtLeft = (d) => Math.max(0, d.amount - sum(d.payments));

// How utang changes what can be spent between two dates: repayments add; lending and paying take away.
// Borrowed money is not added, because it has to go back.
function debtFlow(from, to) {
  const inside = (x) => x.date >= from && x.date <= to;
  let n = 0;
  for (const d of state.debts) {
    const paid = sum(d.payments.filter(inside));
    n += d.mine ? -paid : paid - (d.counted && inside(d) ? d.amount : 0);
  }
  return n;
}
// Unpaid utang of yours that falls due by a date, to be kept aside like a bill.
const debtDue = (to) => state.debts.filter((d) => d.mine && d.due && d.due <= to).reduce((n, d) => n + debtLeft(d), 0);

function debtAlerts() {
  const soon = iso(addDays(new Date(), 2)), now = today();
  return state.debts.filter((d) => d.due && d.due <= soon && debtLeft(d)).map((d) => {
    const when = d.due < now ? 'is late' : d.due === now ? 'is due today' : `is due ${shortDate(d.due)}`;
    return d.mine ? `Your utang to ${d.person} ${when} (${money(debtLeft(d))})` : `${d.person}'s utang to you ${when} (${money(debtLeft(d))})`;
  });
}

const debtTotal = (mine) => state.debts.filter((d) => d.mine === mine).reduce((n, d) => n + debtLeft(d), 0);
const debtCard = (d) => `<div class="row debt"><button data-act="debt" data-id="${d.id}"><span>${esc(d.person)}</span>
  <small>${debtLeft(d) ? `${money(debtLeft(d))} of ${money(d.amount)} left` : `${money(d.amount)} · paid`}${d.due && debtLeft(d) ? ` · due ${shortDate(d.due)}` : ''}${d.note ? ` · ${esc(d.note)}` : ''}</small>
  <span class="bar"><i class="good" style="width:${d.amount ? Math.min(100, (sum(d.payments) / d.amount) * 100) : 0}%"></i></span></button>
  ${debtLeft(d) ? `<button class="btn" data-act="payDebt" data-id="${d.id}">${d.mine ? 'Pay' : 'Got paid'}</button>` : ''}</div>`;

function utangView() {
  const open = state.debts.filter((d) => debtLeft(d));
  const done = state.debts.filter((d) => !debtLeft(d));
  const list = (mine, title, empty) => `<h2>${title}</h2><div class="card">${open.filter((d) => d.mine === mine).map(debtCard).join('') || `<div class="empty">${empty}</div>`}</div>`;
  return `<h1 class="title">Utang</h1>
    <div class="card stats"><div><small class="muted">Owed to you</small><b class="kept">${money(debtTotal(false))}</b></div><div><small class="muted">You owe</small><b class="over">${money(debtTotal(true))}</b></div></div>
    <div class="actions"><button class="btn primary" data-act="debt" data-mine="">I lent money</button><button class="btn" data-act="debt" data-mine="1">I borrowed</button></div>
    ${list(false, 'Who owes you', 'Nobody owes you.')}${list(true, 'Whom you owe', 'You owe nothing.')}
    ${done.length ? `<h2>Paid off</h2><div class="card">${done.map(debtCard).join('')}</div>` : ''}`;
}

function utangGlance() {
  if (!state.debts.some((d) => debtLeft(d))) return '';
  return `<h2>Utang</h2><button class="card stats" data-act="open" data-view="utang"><div><small class="muted">Owed to you</small><b class="kept">${money(debtTotal(false))}</b></div><div><small class="muted">You owe</small><b class="over">${money(debtTotal(true))}</b></div></button>`;
}

function debtSheet(d, mine = false) {
  const owes = d ? d.mine : mine;
  sheet(d ? 'Edit utang' : owes ? 'I borrowed money' : 'I lent money',
    field(owes ? 'From whom?' : 'To whom?', 'person', d?.person, 'required maxlength="60"') + amountField('How much?', 'amount', d?.amount) +
    field('When is it due? (you can skip this)', 'due', d?.due, 'type="date"') + field('Note (you can skip this)', 'note', d?.note, 'maxlength="80"') +
    (d ? '' : walletField(owes ? 'Into which wallet?' : 'From which wallet?') +
      '<label class="check"><input type="checkbox" name="counted" checked> The money moved today (untick for an old utang)</label>'),
    (v) => {
      if (toMinor(v.amount) <= 0) return 'Type how much it is.';
      const counted = d ? d.counted : v.counted === 'on';
      upsert(state.debts, { id: d?.id || uid(), mine: owes, person: v.person.trim(), amount: toMinor(v.amount), due: v.due, note: v.note.trim(),
        date: d?.date || today(), counted, wallet: d ? d.wallet : counted ? v.wallet || '' : '', payments: d?.payments || [] });
      tab = 'utang';
    }, d && (() => remove('debts', d.id)));
}

function payDebtSheet(d) {
  sheet(d.mine ? `Pay ${esc(d.person)}` : `${esc(d.person)} paid you`,
    amountField('How much?', 'amount', debtLeft(d), 'amount') + walletField(d.mine ? 'From which wallet?' : 'Into which wallet?'),
    (v) => {
      const amount = toMinor(v.amount);
      if (amount <= 0) return 'Type how much it was.';
      if (amount > debtLeft(d)) return `Only ${money(debtLeft(d))} is left.`;
      d.payments.push({ id: uid(), amount, date: today(), wallet: v.wallet || '' });
    });
}
