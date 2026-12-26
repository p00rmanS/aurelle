'use strict';
const KEY = 'aurelle.v1';
const CURRENCIES = ['PHP', 'USD', 'EUR', 'GBP', 'SGD', 'AUD', 'CAD', 'JPY'];
const CATS = ['Groceries', 'Eating out', 'Transport', 'Home', 'Health', 'Leisure', 'Shopping', 'Other'];
// Line icons on a 24px grid, drawn like the tab bar.
const ICONS = {
  c0: '<path d="M4 9h16l-1.5 10a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1ZM9 9l2-5M15 9l-2-5"/>',
  c1: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.5 1.5-3.5 4.5-3.5 9H17"/>',
  c2: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3M16 18v3M8.5 14.5h.01M15.5 14.5h.01"/>',
  c3: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
  c4: '<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 6.5 4.5 4.5 0 0 1 20.5 9c0 6-8.5 11-8.5 11Z"/>',
  c5: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4ZM14 6v12"/>',
  c6: '<path d="M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1ZM9 10V7a3 3 0 0 1 6 0v3"/>',
  c7: '<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6.5 12h.01M17.5 12h.01"/>',
  add: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  left: '<path d="M4 7a2 2 0 0 1 2-2h11v4M4 7v11a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2ZM16 14.5h.01"/>',
};
const pic = (id) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] || ICONS.c7}</svg>`;
const $ = (s) => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());

const blank = () => ({
  currency: 'PHP',
  categories: CATS.map((name, i) => ({ id: 'c' + i, name, limit: 0 })),
  tx: [], bills: [], goals: [], plans: {},
});

// Amounts are stored as integer hundredths, so sums never drift.
const toMinor = (v) => Math.round(Number(v || 0) * 100);
const money = (n) => new Intl.NumberFormat(undefined, { style: 'currency', currency: state.currency }).format(n / 100);

// Rebuilds stored or imported data field by field, dropping anything malformed.
function clean(raw) {
  if (!raw || !Array.isArray(raw.tx) || !Array.isArray(raw.categories)) throw new Error('Not an Aurelle backup');
  const id = (v) => String(v ?? '').replace(/[^\w-]/g, '') || uid();
  const text = (v) => String(v ?? '').slice(0, 80);
  const num = (v) => (Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  const s = blank();
  if (CURRENCIES.includes(raw.currency)) s.currency = raw.currency;
  const cats = list(raw.categories).map((c) => ({ id: id(c.id), name: text(c.name), limit: num(c.limit) }));
  if (cats.length) s.categories = cats;
  s.tx = list(raw.tx).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.date))
    .map((t) => ({ id: id(t.id), date: t.date, amount: num(t.amount), cat: id(t.cat), note: text(t.note), bill: t.bill ? id(t.bill) : '' }));
  s.bills = list(raw.bills).map((b) => ({ id: id(b.id), name: text(b.name), amount: num(b.amount), day: Math.min(31, Math.max(1, num(b.day))) }));
  s.goals = list(raw.goals).map((g) => ({ id: id(g.id), name: text(g.name), target: num(g.target), saved: num(g.saved) }));
  for (const [k, p] of Object.entries(raw.plans || {})) {
    if (/^\d{4}-\d{2}$/.test(k) && p) s.plans[k] = { income: num(p.income), savings: num(p.savings) };
  }
  return s;
}

let state = blank();
let loadError = '';
try {
  const stored = localStorage.getItem(KEY);
  if (stored) state = clean(JSON.parse(stored));
} catch (e) {
  loadError = 'Saved data could not be read. A copy was kept under "aurelle.broken".';
  try { localStorage.setItem('aurelle.broken', localStorage.getItem(KEY)); } catch { /* storage unavailable */ }
}

let tab = 'home';
let period = 'day';
let picked = null; // selected bar; null means the latest
let query = '';
let cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { alert('Could not save. Browser storage is full or blocked.'); }
  render();
};
const monthKey = () => iso(cursor).slice(0, 7);
const daysIn = () => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
// A month without its own plan inherits the latest earlier one.
const plan = () => {
  const k = Object.keys(state.plans).filter((m) => m <= monthKey()).sort().pop();
  return state.plans[k] || { income: 0, savings: 0 };
};
const monthTx = () => state.tx.filter((t) => t.date.startsWith(monthKey()));
const sum = (a) => a.reduce((n, t) => n + t.amount, 0);
const catName = (id) => state.categories.find((c) => c.id === id)?.name || 'Other';

function figures() {
  const tx = monthTx();
  const paid = new Set(tx.map((t) => t.bill).filter(Boolean));
  const billsPaid = sum(tx.filter((t) => t.bill));
  const billsDue = sum(state.bills.filter((b) => !paid.has(b.id)));
  const spend = tx.filter((t) => !t.bill);
  const everyday = plan().income - plan().savings - billsPaid - billsDue;
  const left = everyday - sum(spend);
  const now = today();
  let todayLeft = null;
  if (now.startsWith(monthKey())) {
    const daysLeft = daysIn() - Number(now.slice(8)) + 1;
    const share = Math.floor((everyday - sum(spend.filter((t) => t.date < now))) / daysLeft);
    todayLeft = share - sum(spend.filter((t) => t.date === now));
  }
  return { tx, spend, paid, everyday, left, todayLeft, spent: sum(tx) };
}

const txRow = (t) => `<button class="row" data-act="entry" data-id="${t.id}">
  ${pic(t.cat)}<div>${esc(t.note || catName(t.cat))}<small>${esc(catName(t.cat))} · ${t.date}</small></div><span class="num">${money(t.amount)}</span></button>`;

function catRows(f) {
  return state.categories.map((c) => {
    const used = sum(f.tx.filter((t) => t.cat === c.id));
    const over = c.limit && used > c.limit;
    const pct = c.limit ? Math.min(100, (used / c.limit) * 100) : 0;
    return `<button class="row" data-act="category" data-id="${c.id}">${pic(c.id)}<div>${esc(c.name)}
      <small class="${over ? 'over' : ''}">${c.limit ? (over ? `${money(used - c.limit)} over` : `${money(c.limit - used)} left`) : 'No limit set'}</small>
      <div class="bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div></div><span class="num">${money(used)}</span></button>`;
  }).join('');
}

// The last few days, weeks (Monday first) or months, ending today or at the end of the viewed month.
function buckets() {
  const end = today().startsWith(monthKey()) ? new Date() : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  const y = end.getFullYear(), m = end.getMonth(), d = end.getDate();
  const short = (x) => x.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const count = period === 'day' ? 7 : 6;
  return Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i;
    let from, to, label, title;
    if (period === 'day') {
      from = to = new Date(y, m, d - back);
      label = from.toLocaleDateString(undefined, { weekday: 'short' });
      title = from.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    } else if (period === 'week') {
      from = new Date(y, m, d - ((end.getDay() + 6) % 7) - back * 7);
      to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
      label = short(from);
      title = `${short(from)} to ${short(to)}`;
    } else {
      from = new Date(y, m - back, 1);
      to = new Date(y, m - back + 1, 0);
      label = from.toLocaleDateString(undefined, { month: 'short' });
      title = from.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    const a = iso(from), b = iso(to);
    const tx = state.tx.filter((t) => t.date >= a && t.date <= b).sort((p, q) => q.date.localeCompare(p.date));
    return { label, title, tx, total: sum(tx) };
  });
}

const views = {
  reports() {
    const list = buckets();
    const i = picked ?? list.length - 1;
    const sel = list[i];
    const max = Math.max(...list.map((b) => b.total), 1);
    const diff = i > 0 ? sel.total - list[i - 1].total : null;
    const cats = state.categories.map((c) => ({ name: c.name, total: sum(sel.tx.filter((t) => t.cat === c.id)) }))
      .filter((c) => c.total).sort((a, b) => b.total - a.total);
    return `<div class="seg">${[['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']].map(([k, n]) =>
        `<button data-act="period" data-period="${k}" aria-pressed="${k === period}">${n}</button>`).join('')}</div>
      <div class="hero"><small>${sel.title}</small><div class="big">${money(sel.total)}</div>
      <small>${diff === null ? '&nbsp;' : diff === 0 ? `Same as the ${period} before` : `${money(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than the ${period} before`}</small></div>
      <div class="bars">${list.map((b, n) => `<button data-act="pick" data-i="${n}" aria-pressed="${n === i}" aria-label="${b.title}: ${money(b.total)}">
        <span><i style="height:${(b.total / max) * 100}%"></i></span>${b.label}</button>`).join('')}</div>
      <h2>Where it went</h2><div class="card">${cats.map((c) => `<div class="row"><div>${esc(c.name)}<div class="bar"><i style="width:${(c.total / sel.total) * 100}%"></i></div></div><span class="num">${money(c.total)}</span></div>`).join('') || '<div class="empty">No spending in this period.</div>'}</div>
      ${sel.tx.length ? `<h2>Entries</h2><div class="card">${sel.tx.map(txRow).join('')}</div>` : ''}`;
  },
  home() {
    const f = figures();
    if (!plan().income && !state.tx.length && !state.bills.length) {
      return `<div class="hero"><div class="big">Hello</div><p class="muted">Let us start. It takes one minute.</p></div>
        <div class="card"><div class="row"><b class="step">1</b><div>Type the money you get each month</div></div>
        <div class="row"><b class="step">2</b><div>Tap “Add spending” every time you buy something</div></div>
        <div class="row"><b class="step">3</b><div>See how much money is left</div></div></div>
        <div class="actions center"><button class="btn primary" data-act="plan">Start: type my money</button>
        <button class="btn" data-act="sample">Show me an example</button></div>`;
    }
    const due = state.bills.filter((b) => !f.paid.has(b.id)).sort((a, b) => a.day - b.day);
    const used = f.everyday > 0 ? Math.min(100, Math.max(0, ((f.everyday - f.left) / f.everyday) * 100)) : 100;
    const main = f.todayLeft === null
      ? ['Money left this month', f.left]
      : f.todayLeft < 0 ? ['Too much today, over by', -f.todayLeft] : ['You can spend today', f.todayLeft];
    return `<div class="hero"><small>${main[0]}</small><div class="big ${f.left < 0 || (f.todayLeft ?? 0) < 0 ? 'over' : ''}">${money(main[1])}</div></div>
      <div class="card pad"><div class="split"><span>Left this month</span><b class="${f.left < 0 ? 'over' : ''}">${money(f.left)}</b></div>
      <div class="bar thick"><i class="${f.left < 0 ? 'over' : ''}" style="width:${used}%"></i></div></div>
      <div class="card stats"><div><small class="muted">Money in</small><b>${money(plan().income)}</b></div>
      <div><small class="muted">Spent</small><b>${money(f.spent)}</b></div><div><small class="muted">To save</small><b>${money(plan().savings)}</b></div></div>
      <div class="actions"><button class="btn" data-act="plan">Change my money</button></div>
      <h2>Bills to pay</h2><div class="card">${due.map((b) => `<div class="row"><div>${esc(b.name)}<small>Day ${b.day} · ${money(b.amount)}</small></div>
        <button class="btn" data-act="bill" data-id="${b.id}">Edit</button><button class="btn" data-act="pay" data-id="${b.id}">Paid ✓</button></div>`).join('') || '<div class="empty">No bills to pay.</div>'}</div>
      <div class="actions"><button class="btn" data-act="bill">Add a bill</button></div>
      <h2>Latest spending</h2><div class="card">${[...f.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(txRow).join('') || '<div class="empty">Nothing yet. Tap “Add spending”.</div>'}</div>`;
  },
  activity() {
    return `<input class="search" type="search" id="search" placeholder="Search note or category" value="${esc(query)}" aria-label="Search entries">
      <div id="results">${results()}</div>`;
  },
  budgets() {
    const f = figures();
    const total = sum(f.tx);
    let offset = 25;
    const shades = [1, .82, .66, .52, .4, .3, .22, .15];
    const arcs = state.categories.map((c, i) => {
      const pct = total ? (sum(f.tx.filter((t) => t.cat === c.id)) / total) * 100 : 0;
      const arc = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--gold)" stroke-opacity="${shades[i % 8]}" stroke-width="3" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"/>`;
      offset -= pct;
      return arc;
    }).join('');
    return `<svg class="ring" viewBox="0 0 42 42" role="img" aria-label="Spending by category"><circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--line)" stroke-width="3"/>${arcs}
      <text x="21" y="22.5" text-anchor="middle" font-size="4" font-family="Georgia" fill="var(--ink)">${esc(money(total))}</text></svg>
      <h2>Tap a category to set its limit</h2><div class="card">${catRows(f)}</div>`;
  },
  goals() {
    return `<h2>Savings goals</h2><div class="card">${state.goals.map((g) => `<button class="row" data-act="goal" data-id="${g.id}"><div>${esc(g.name)}
      <small>${money(g.saved)} of ${money(g.target)}</small><div class="bar"><i style="width:${g.target ? Math.min(100, (g.saved / g.target) * 100) : 0}%"></i></div></div></button>`).join('') || '<div class="empty">No goals yet.</div>'}</div>
      <div class="actions"><button class="btn primary" data-act="goal">New goal</button></div>`;
  },
  settings() {
    return `<h2>Account</h2><p class="muted">You are using Aurelle as a guest.</p><div class="actions"><button class="btn" data-intro="signup">Sign up</button><button class="btn" data-intro="login">Log in</button><button class="btn" data-intro="replay">How it works</button></div>
      <h2>Currency</h2><select class="search" id="currency" aria-label="Currency">${CURRENCIES.map((c) => `<option ${c === state.currency ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <p class="muted">Changes the symbol only. Amounts are not converted.</p>
      <h2>Your data</h2><p class="muted">Stored only in this browser. Clearing browser data erases it, so export a backup now and then.</p>
      <div class="actions"><button class="btn" data-act="export">Export backup</button><label class="btn">Import backup<input type="file" id="import" accept=".json,application/json" hidden></label>
      <button class="btn danger" data-act="wipe">Erase everything</button></div>`;
  },
};

function results() {
  const q = query.trim().toLowerCase();
  const list = monthTx().filter((t) => !q || `${t.note} ${catName(t.cat)} ${t.amount / 100}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  return `<h2>${list.length} entries · ${money(sum(list))}</h2><div class="card">${list.map(txRow).join('') || '<div class="empty">Nothing here.</div>'}</div>`;
}

function render() {
  $('#monthName').textContent = cursor.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  $('#view').innerHTML = (loadError ? `<p class="over">${loadError}</p>` : '') + views[tab]();
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
}

const field = (label, name, value = '', attrs = '') =>
  `<label class="field">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const amountField = (label, name, minor, cls = '') =>
  field(label, name, minor ? minor / 100 : '', `type="number" inputmode="decimal" min="0" step="0.01" class="${cls}"`);

let submit = () => {};
function sheet(title, body, onSave, onDelete) {
  $('#form').innerHTML = `<h3>${title}</h3>${body}<div class="actions"><button class="btn primary">Save</button>
    <button type="button" class="btn" data-act="close">Cancel</button>${onDelete ? '<button type="button" class="btn danger" id="del">Delete</button>' : ''}</div>`;
  submit = onSave;
  if (onDelete) $('#del').onclick = () => { if (confirm('Delete this?')) { onDelete(); $('#sheet').close(); save(); } };
  $('#sheet').showModal();
}

const upsert = (list, item) => {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) list.push(item); else list[i] = item;
};
const remove = (key, id) => { state[key] = state[key].filter((x) => x.id !== id); };

const actions = {
  period(el) { period = el.dataset.period; picked = null; render(); },
  pick(el) { picked = Number(el.dataset.i); render(); },
  month(el) { cursor = new Date(cursor.getFullYear(), cursor.getMonth() + Number(el.dataset.step), 1); picked = null; render(); },
  close() { $('#sheet').close(); },
  entry(el) {
    const t = state.tx.find((x) => x.id === el.dataset.id);
    const date = t?.date || (today().startsWith(monthKey()) ? today() : monthKey() + '-01');
    sheet(t ? 'Change spending' : 'What did you spend?',
      amountField('How much?', 'amount', t?.amount, 'amount') +
      `<fieldset class="chips"><legend>What was it for?</legend>${state.categories.map((c, i) => `<label><input type="radio" name="cat" value="${c.id}" ${(t ? c.id === t.cat : i === 0) ? 'checked' : ''}><span>${pic(c.id)}${esc(c.name)}</span></label>`).join('')}</fieldset>` +
      field('Note (you can skip this)', 'note', t?.note, 'maxlength="80"') + field('When?', 'date', date, 'type="date" required'),
      (d) => {
        const amount = toMinor(d.amount);
        if (amount <= 0) return 'Type how much it was.';
        upsert(state.tx, { id: t?.id || uid(), bill: t?.bill || '', amount, cat: d.cat, note: d.note.trim(), date: d.date });
        cursor = new Date(Number(d.date.slice(0, 4)), Number(d.date.slice(5, 7)) - 1, 1);
      }, t && (() => remove('tx', t.id)));
  },
  plan() {
    sheet('My money this month', amountField('Money I get each month', 'income', plan().income) + amountField('Money I want to save', 'savings', plan().savings),
      (d) => { state.plans[monthKey()] = { income: toMinor(d.income), savings: toMinor(d.savings) }; });
  },
  category(el) {
    const c = state.categories.find((x) => x.id === el.dataset.id);
    sheet('Category', field('Name', 'name', c.name, 'required maxlength="40"') + amountField('Monthly limit (blank for none)', 'limit', c.limit),
      (d) => { c.name = d.name.trim() || c.name; c.limit = toMinor(d.limit); });
  },
  bill(el) {
    const b = state.bills.find((x) => x.id === el.dataset.id);
    sheet(b ? 'Edit bill' : 'New bill', field('Name', 'name', b?.name, 'required maxlength="80"') + amountField('Amount', 'amount', b?.amount) +
      field('Due day of month', 'day', b?.day || 1, 'type="number" min="1" max="31" required'),
      (d) => {
        if (toMinor(d.amount) <= 0) return 'Type how much it was.';
        upsert(state.bills, { id: b?.id || uid(), name: d.name.trim(), amount: toMinor(d.amount), day: Number(d.day) });
      }, b && (() => remove('bills', b.id)));
  },
  pay(el) {
    const b = state.bills.find((x) => x.id === el.dataset.id);
    const date = today().startsWith(monthKey()) ? today() : `${monthKey()}-${pad(Math.min(b.day, daysIn()))}`;
    state.tx.push({ id: uid(), bill: b.id, amount: b.amount, cat: state.categories.find((c) => c.name === 'Home')?.id || state.categories[0].id, note: b.name, date });
    save();
  },
  goal(el) {
    const g = state.goals.find((x) => x.id === el.dataset.id);
    sheet(g ? 'Edit goal' : 'New goal', field('Name', 'name', g?.name, 'required maxlength="80"') + amountField('Target', 'target', g?.target) + amountField('Saved so far', 'saved', g?.saved),
      (d) => {
        if (toMinor(d.target) <= 0) return 'Enter a target above zero.';
        upsert(state.goals, { id: g?.id || uid(), name: d.name.trim(), target: toMinor(d.target), saved: toMinor(d.saved) });
      }, g && (() => remove('goals', g.id)));
  },
  sample() {
    const day = (n) => `${monthKey()}-${pad(Math.max(1, Math.min(n, new Date().getDate())))}`;
    state.plans[monthKey()] = { income: 4500000, savings: 800000 };
    [['Rent', 1200000, 5], ['Internet', 169900, 15], ['Electricity', 240000, 28]].forEach(([name, amount, d]) => state.bills.push({ id: uid(), name, amount, day: d }));
    [['Weekend market', 185000, 'c0', 3], ['Lunch with friends', 64000, 'c1', 8], ['Ride home', 21000, 'c2', 12], ['Pharmacy', 43000, 'c4', 18], ['Cinema', 52000, 'c5', 21], ['Coffee', 18500, 'c1', 25]]
      .forEach(([note, amount, cat, d]) => state.tx.push({ id: uid(), note, amount, cat, date: day(d), bill: '' }));
    state.categories[0].limit = 800000;
    state.categories[1].limit = 400000;
    state.goals.push({ id: uid(), name: 'Emergency fund', target: 10000000, saved: 2500000 });
    save();
  },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `aurelle-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  wipe() { if (confirm('Erase all Aurelle data on this device? This cannot be undone.')) { state = blank(); save(); } },
};

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
  const a = e.target.closest('[data-act]');
  if (a) actions[a.dataset.act](a);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { query = e.target.value; $('#results').innerHTML = results(); }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'currency') { state.currency = e.target.value; save(); }
  if (e.target.id === 'import' && e.target.files[0]) {
    try {
      const next = clean(JSON.parse(await e.target.files[0].text()));
      if (confirm('Replace the data on this device with this backup?')) { state = next; save(); }
    } catch { alert('That file is not a valid Aurelle backup.'); }
    e.target.value = '';
  }
});
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const error = submit(Object.fromEntries(new FormData(e.target)));
  if (error) return alert(error);
  $('#sheet').close();
  save();
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
