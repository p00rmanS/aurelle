'use strict';
// Bucket List: things being saved for, each shown as a jar that fills up.

const IDEAS = ['Trip to Japan', 'New phone', 'A house', 'Start a business', 'Emergency fund'];
const depositsBetween = (from, to) => sum(state.deposits.filter((d) => d.date >= from && d.date <= to));

// What to put in, and how often, to reach a dream by its date.
function dreamPlan(g) {
  const left = g.target - g.saved;
  if (left <= 0) return { text: 'Reached. Well done.' };
  if (!g.date) return { text: `${money(left)} to go` };
  if (g.date < today()) return { text: `${money(left)} to go. Your date passed, so pick a new one.` };
  const main = mainSource();
  const tomorrow = iso(addDays(new Date(), 1));
  // Paid on a schedule: split over the paydays left. Otherwise split by week.
  const paydaysLeft = main ? scheduleDates(main, tomorrow, g.date).length : 0;
  if (main && !paydaysLeft) return { amount: left, text: `${money(left)} to go by ${shortDate(g.date)}, with no payday before then` };
  const times = paydaysLeft || Math.max(1, Math.ceil(daysBetween(parseDate(today()), parseDate(g.date)) / 7));
  const amount = Math.min(left, Math.ceil(left / times / 100) * 100);
  return { amount, text: `Put in ${money(amount)} each ${main ? 'payday' : 'week'} to reach it by ${shortDate(g.date)}` };
}

function jar(g) {
  const part = g.target ? Math.min(1, g.saved / g.target) : 0;
  const body = 'M12 14h24a6 6 0 0 1 6 6v30a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V20a6 6 0 0 1 6-6Z';
  return `<svg class="jar" viewBox="0 0 48 62" aria-hidden="true"><clipPath id="jar-${g.id}"><path d="${body}"/></clipPath>
    <rect x="0" y="${58 - 44 * part}" width="48" height="${44 * part}" fill="var(--gold)" clip-path="url(#jar-${g.id})"/>
    <path d="${body}" fill="none" stroke="var(--soft)" stroke-width="2"/><rect x="12" y="4" width="24" height="7" rx="2" fill="none" stroke="var(--soft)" stroke-width="2"/></svg>`;
}

// The list at a glance on Home, under what can be spent today.
function dreamsGlance() {
  if (!state.goals.length) return '';
  const rows = state.goals.map((g) => `<button class="row" data-act="open" data-view="goals">${jar(g)}<div>${esc(g.name)}
    <small>${money(g.saved)} of ${money(g.target)}</small><div class="bar"><i style="width:${g.target ? Math.min(100, (g.saved / g.target) * 100) : 0}%"></i></div></div></button>`);
  return `<h2>Bucket List</h2><div class="card glance">${rows.slice(0, 3).join('')}${rows.length > 3 ? `<button class="row" data-act="open" data-view="goals">See all ${rows.length}</button>` : ''}</div>`;
}

function dreamsView() {
  const cards = state.goals.map((g) => `<div class="card pad dream">
    <div class="dream-top">${jar(g)}<div><strong>${esc(g.name)}</strong>
      <small>${money(g.saved)} of ${money(g.target)} · ${g.target ? Math.min(100, Math.floor((g.saved / g.target) * 100)) : 0}%</small>
      <small>${dreamPlan(g).text}</small></div></div>
    <div class="actions"><button class="btn primary" data-act="save" data-id="${g.id}">Add money</button><button class="btn" data-act="goal" data-id="${g.id}">Edit</button></div></div>`).join('');
  const start = `<div class="card pad"><strong>What are you saving for?</strong><p class="muted">Pick one or make your own.</p>
    <div class="actions">${IDEAS.map((name) => `<button class="btn" data-act="goal" data-name="${name}">${name}</button>`).join('')}</div></div>`;
  return `<h1 class="title">Bucket List</h1>${cards || start}<div class="actions"><button class="btn" data-act="goal">Add to list</button></div>`;
}

function dreamSheet(g, name = '') {
  sheet(g ? 'Edit item' : 'Add to your list',
    field('What is on your list?', 'name', g?.name ?? name, 'required maxlength="80"') + amountField('How much does it cost?', 'target', g?.target) +
    field('When do you want it? (you can skip this)', 'date', g?.date, 'type="date"') + amountField('Already saved', 'saved', g?.saved),
    (d) => {
      if (toMinor(d.target) <= 0) return 'Type how much it costs.';
      upsert(state.goals, { id: g?.id || uid(), name: d.name.trim(), target: toMinor(d.target), saved: toMinor(d.saved), date: d.date });
      tab = 'goals';
    }, g && (() => { remove('goals', g.id); state.deposits = state.deposits.filter((x) => x.goal !== g.id); }));
}

function depositSheet(id) {
  if (!state.goals.length) return dreamSheet();
  const chosen = state.goals.find((g) => g.id === id) || state.goals[0];
  sheet('Save to bucket list',
    select('What are you saving for?', 'goal', Object.fromEntries(state.goals.map((g) => [g.id, esc(g.name)])), chosen.id) +
    amountField('How much?', 'amount', dreamPlan(chosen).amount, 'amount') + '<p class="muted">Set this money aside. It comes out of what you can spend.</p>',
    (d) => {
      const amount = toMinor(d.amount);
      if (amount <= 0) return 'Type how much you are saving.';
      const g = state.goals.find((x) => x.id === d.goal);
      g.saved += amount;
      state.deposits.push({ id: uid(), goal: g.id, amount, date: today() });
    });
}

function takeBack(id) {
  const d = state.deposits.find((x) => x.id === id);
  const g = state.goals.find((x) => x.id === d.goal);
  if (!confirm(`Take ${money(d.amount)} back out of ${g?.name || 'this item'}?`)) return;
  if (g) g.saved = Math.max(0, g.saved - d.amount);
  remove('deposits', id);
  save();
}
