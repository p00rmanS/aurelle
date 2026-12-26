'use strict';
// When money arrives: pay schedules, "Money came in", and what can be spent today.

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FREQS = {
  daily: 'Every day', weekly: 'Every week', biweekly: 'Every two weeks',
  semi: 'Twice a month', monthly: 'Once a month', irregular: 'No fixed date',
};
const EXTRA_CATS = { school: 'School', baby: 'Baby', business: 'Business costs', fees: 'Fees' };

const parseDate = (s) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8)));
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const daysBetween = (a, b) => Math.round((b - a) / 864e5);
const shortDate = (s) => parseDate(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const monthStart = () => today().slice(0, 7) + '-01';

// A payday that lands on a weekend moves to the Friday before.
const beforeWeekend = (d) => (d.getDay() === 6 ? addDays(d, -1) : d.getDay() === 0 ? addDays(d, -2) : d);

// Every date the schedule falls on between two ISO dates (inclusive), whether or not it had started.
function scheduleDates(src, from, to) {
  const start = parseDate(from), end = parseDate(to), dates = [];
  if (src.freq === 'weekly' || src.freq === 'biweekly') {
    const step = src.freq === 'weekly' ? 7 : 14;
    const anchor = src.freq === 'weekly' ? new Date(2026, 0, 4 + src.weekday) : parseDate(src.anchor);
    let d = addDays(anchor, Math.ceil(daysBetween(anchor, start) / step) * step);
    for (; d <= end; d = addDays(d, step)) dates.push(iso(d));
    return dates;
  }
  for (let m = new Date(start.getFullYear(), start.getMonth() - 1, 1); m <= addDays(end, 31); m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const y = m.getFullYear(), mo = m.getMonth();
    let month;
    if (src.freq === 'semi') month = [dueDate(y, mo, src.d1), dueDate(y, mo, src.d2)];
    else if (src.rule === 'firstfri') month = [new Date(y, mo, 1 + ((12 - new Date(y, mo, 1).getDay()) % 7))];
    else if (src.rule === 'lastfri') {
      const last = new Date(y, mo + 1, 0);
      month = [addDays(last, -((last.getDay() + 2) % 7))];
    } else month = [dueDate(y, mo, src.day)];
    for (const d of month) {
      const date = iso(src.early ? beforeWeekend(d) : d);
      if (date >= from && date <= to && !dates.includes(date)) dates.push(date);
    }
  }
  return dates.sort();
}

const paydays = (src, from, to) => scheduleDates(src, from, to).filter((d) => d >= src.since && (!src.until || d < src.until));
const scheduledBetween = (from, to, skip) => state.sources.filter((s) => s !== skip)
  .reduce((n, s) => n + paydays(s, from, to).length * s.amount, 0);
const receivedBetween = (from, to) => sum(state.received.filter((r) => r.date >= from && r.date <= to));
const mainSource = () => (state.mode ? null : state.sources.find((s) => s.id === state.mainId && !s.until) || null);

// Money in for the month being viewed: its paydays plus everything logged as received.
function totalIncome() {
  const from = monthKey() + '-01', to = `${monthKey()}-${pad(daysIn())}`;
  return scheduledBetween(from, to) + receivedBetween(from, to);
}

// Bills falling due from one date up to another (inclusive). With unpaidOnly, paid ones are left out.
function billsBetween(from, to, unpaidOnly) {
  let total = 0;
  const start = parseDate(from);
  for (const b of state.bills) {
    for (let i = 0; i < 14; i++) {
      const date = iso(dueDate(start.getFullYear(), start.getMonth() + i, b.day));
      if (date > to) break;
      if (date < from) continue;
      const paid = state.tx.find((t) => t.bill === b.id && t.date.startsWith(date.slice(0, 7)));
      if (paid && unpaidOnly) continue;
      total += paid ? paid.amount : b.amount;
    }
  }
  return total;
}

const spendBetween = (from, to) => state.tx.filter((t) => !t.bill && t.date >= from && t.date <= to);
const savingsNow = () => {
  const k = Object.keys(state.plans).filter((m) => m <= today().slice(0, 7)).sort().pop();
  return k ? state.plans[k].savings : 0;
};

// What the top card of Home shows today. Null when there is no schedule to work from.
function payFigures() {
  const now = today(), date = parseDate(now);
  const spentToday = sum(spendBetween(now, now));
  const main = mainSource();

  if (state.mode === 'daily') {
    const earned = receivedBetween(now, now) + scheduledBetween(now, now);
    const month = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const share = Math.round(savingsNow() / month);
    const keep = Math.round(sum(state.bills) / month) + Math.max(share, depositsBetween(now, now));
    const left = earned - keep - spentToday + debtFlow(now, now);
    return {
      everyday: earned - keep, left, todayLeft: left,
      note: earned ? `Earned ${money(earned)} today, keeping ${money(keep)} for bills and savings` : 'Tap + then “Money came in” to add what you earned today',
      waiting: !earned && !spentToday,
    };
  }

  if (state.mode === 'irregular') {
    const first = state.received.map((r) => r.date).sort()[0];
    if (!first) return { everyday: 0, left: 0, todayLeft: 0, waiting: true, note: 'Tap + then “Money came in” when you get paid' };
    const expired = state.lastUntil < now;
    const until = expired ? iso(new Date(date.getFullYear(), date.getMonth() + 1, 0)) : state.lastUntil;
    const spent = sum(state.tx.filter((t) => t.date >= first && t.date <= now));
    const cash = receivedBetween(first, now) + scheduledBetween(first, now) - spent - depositsBetween(first, now) + debtFlow(first, now);
    const bills = billsBetween(monthStart(), until, true) + debtDue(until); // includes bills already late
    const owed = Math.max(0, savingsNow() - depositsBetween(monthStart(), now));
    const keep = bills + Math.min(owed, Math.max(0, cash - bills));
    const left = cash - keep;
    const days = daysBetween(date, parseDate(until)) + 1;
    return {
      everyday: left + spent, left, todayLeft: Math.floor((left + spentToday) / days) - spentToday,
      note: `${money(left)} to last until ${shortDate(until)}${expired ? '. Your date passed, so pick a new one in Edit plan' : ''}`,
    };
  }

  if (!main) return null;
  const dates = scheduleDates(main, iso(addDays(date, -45)), iso(addDays(date, 45)));
  const from = dates.filter((d) => d <= now).pop(), next = dates.find((d) => d > now);
  const last = iso(addDays(parseDate(next), -1));
  // Only money that has arrived counts; a payday still ahead is not spendable.
  const income = main.amount + scheduledBetween(from, now, main) + receivedBetween(from, now);
  const perPay = { weekly: 12 / 52, biweekly: 12 / 26, semi: 1 / 2, monthly: 1 }[main.freq];
  const everyday = income - Math.max(Math.round(savingsNow() * perPay), depositsBetween(from, now)) - billsBetween(from, last) - debtDue(last) + debtFlow(from, now);
  const spend = spendBetween(from, last);
  const left = everyday - sum(spend);
  const days = daysBetween(date, parseDate(next));
  return {
    everyday, left, todayLeft: Math.floor((left + spentToday) / days) - spentToday,
    note: `${money(left)} left until payday on ${shortDate(next)}`,
  };
}

function describe(s) {
  if (s.freq === 'weekly') return `Every ${WEEKDAYS[s.weekday]}`;
  if (s.freq === 'semi') return `Twice a month, on day ${s.d1} and day ${s.d2}`;
  if (s.freq === 'biweekly') return 'Every two weeks';
  if (s.rule === 'firstfri') return 'First Friday of the month';
  if (s.rule === 'lastfri') return 'Last Friday of the month';
  return s.day >= 31 ? 'Last day of the month' : `Every month on day ${s.day}`;
}

function sourceList() {
  const rows = state.sources.filter((s) => !s.until).map((s) => {
    const next = scheduleDates(s, iso(addDays(new Date(), 1)), iso(addDays(new Date(), 46)))[0];
    return `<button class="row" data-act="source" data-id="${s.id}"><div>${esc(s.name)}<small>${describe(s)}${next ? ` · next ${shortDate(next)}` : ''}</small></div><span class="num">${money(s.amount)}</span></button>`;
  }).join('');
  const mode = state.mode ? `<div class="row"><div>${FREQS[state.mode]}<small>${state.mode === 'daily' ? 'Add what you earn each day' : 'Add money when it arrives'}</small></div></div>` : '';
  return `<div class="card">${mode}${rows || (mode ? '' : '<div class="empty">No money source yet.</div>')}</div>
    <div class="actions"><button class="btn" data-act="received">${state.mode === 'daily' ? 'I earned today' : 'Money came in'}</button>
    <button class="btn" data-act="plan">Edit plan</button><button class="btn" data-act="source">Add money source</button></div>`;
}

const options = (map, selected) => Object.entries(map)
  .map(([k, v]) => `<option value="${k}" ${String(k) === String(selected) ? 'selected' : ''}>${v}</option>`).join('');
const select = (label, name, map, selected) => `<label class="field">${label}<select name="${name}">${options(map, selected)}</select></label>`;
const when = (freqs, html) => `<div data-for="${freqs}">${html}</div>`;

// One form for the main pay (isMain) and for any other money source.
function sourceSheet(src, isMain) {
  const freq = (isMain && state.mode) || src?.freq || 'semi';
  const days = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i + 1, i === 30 ? 'Last day' : `Day ${i + 1}`]));
  const freqs = Object.fromEntries(Object.entries(FREQS).filter(([k]) => isMain || !['daily', 'irregular'].includes(k)));
  const end = iso(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  sheet(isMain ? 'My money' : src ? 'Money source' : 'New money source',
    (isMain ? '' : field('What is it?', 'name', src?.name, 'maxlength="80"')) +
    select('When do you get money?', 'freq', freqs, freq) +
    when('weekly biweekly semi monthly', amountField('Money I get each payday', 'amount', src?.amount)) +
    when('weekly', select('Which day?', 'weekday', Object.fromEntries(WEEKDAYS.map((d, i) => [i, d])), src?.weekday ?? 5)) +
    when('biweekly', field('My next payday', 'anchor', src?.anchor || today(), 'type="date"')) +
    when('semi', select('First payday', 'd1', days, src?.d1 ?? 15) + select('Second payday', 'd2', days, src?.d2 ?? 30)) +
    when('monthly', select('Which day?', 'rule', { date: 'A date', firstfri: 'First Friday', lastfri: 'Last Friday' }, src?.rule ?? 'date') + select('Date (if you chose “A date”)', 'day', days, src?.day ?? 30)) +
    when('semi monthly', `<label class="check"><input type="checkbox" name="early" ${src?.early === false ? '' : 'checked'}> On a weekend, I am paid the Friday before</label>`) +
    when('irregular', field('Make my money last until', 'until', state.lastUntil >= today() ? state.lastUntil : end, 'type="date"')) +
    when('weekly biweekly semi monthly', walletField('Goes into', src ? src.wallet : undefined)) +
    (isMain ? amountField('Money I want to save each month', 'savings', savingsNow()) : ''),
    (d) => saveSource(d, src, isMain),
    !isMain && src && (() => endSource(src)));
  const show = () => {
    const chosen = $('#form [name=freq]').value;
    document.querySelectorAll('#form [data-for]').forEach((box) => { box.hidden = !box.dataset.for.split(' ').includes(chosen); });
  };
  $('#form [name=freq]').onchange = show;
  show();
}

// Stops a source from today, keeping the money it has already brought in.
function endSource(src) {
  if (src.since < today()) src.until = today();
  else state.sources = state.sources.filter((s) => s !== src);
}

function saveSource(d, old, isMain) {
  const logged = d.freq === 'daily' || d.freq === 'irregular';
  const amount = toMinor(d.amount);
  if (!logged && amount <= 0) return 'Type how much you get each payday.';
  if (d.freq === 'semi' && d.d1 === d.d2) return 'Pick two different paydays.';
  if (d.freq === 'biweekly' && !d.anchor) return 'Pick your next payday.';
  if (d.freq === 'irregular' && !(d.until >= today())) return 'Pick today or a later date.';
  if (isMain) state.plans[today().slice(0, 7)] = { income: 0, savings: toMinor(d.savings) };
  if (logged) {
    if (old) endSource(old);
    state.mode = d.freq;
    state.mainId = '';
    if (d.freq === 'irregular') state.lastUntil = d.until;
    return;
  }
  const next = {
    id: old?.id || uid(), name: isMain ? old?.name || 'Main pay' : d.name.trim() || 'Other money', amount, freq: d.freq,
    weekday: Number(d.weekday), anchor: d.anchor || today(), d1: Number(d.d1), d2: Number(d.d2), day: Number(d.day),
    rule: d.rule, early: d.early === 'on', since: old?.since || monthStart(), until: '', wallet: d.wallet ?? old?.wallet ?? '',
  };
  const changed = old && ['amount', 'freq', 'weekday', 'd1', 'd2', 'day', 'rule'].some((k) => old[k] !== next[k]);
  // A change starts this month; earlier months keep what was true then.
  if (changed && old.since < monthStart()) {
    old.until = monthStart();
    next.id = uid();
    next.since = monthStart();
  }
  upsert(state.sources, next);
  if (isMain) {
    state.mode = '';
    state.mainId = next.id;
  }
}

function receivedSheet(entry) {
  sheet(entry ? 'Change money received' : 'Money came in',
    amountField('How much did you get?', 'amount', entry?.amount, 'amount') + field('From what? (you can skip this)', 'note', entry?.note, 'maxlength="80"') +
    walletField('Into which wallet?', entry ? entry.wallet : undefined) + field('When?', 'date', entry?.date || today(), 'type="date" required') + '<p class="muted">Only add money you already have.</p>',
    (d) => {
      const amount = toMinor(d.amount);
      if (amount <= 0) return 'Type how much you got.';
      if (d.date > today()) return 'Add it once it arrives.';
      upsert(state.received, { id: entry?.id || uid(), date: d.date, amount, note: d.note.trim(), wallet: d.wallet || '' });
    }, entry && (() => remove('received', entry.id)));
}

function categorySheet() {
  const unused = Object.fromEntries(Object.entries(EXTRA_CATS).filter(([id]) => !state.categories.some((c) => c.id === id)));
  sheet('New category', select('Pick one', 'preset', { ...unused, own: 'My own' }, '') + field('Name, if you chose “My own”', 'name', '', 'maxlength="40"'),
    (d) => {
      const name = d.preset === 'own' ? d.name.trim() : EXTRA_CATS[d.preset];
      if (!name) return 'Type a name.';
      state.categories.push({ id: d.preset === 'own' ? uid() : d.preset, name, limit: 0 });
    });
}
