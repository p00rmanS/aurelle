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
  school: '<path d="M3 8.5 12 4l9 4.5-9 4.5ZM7 11v5c3 2.5 7 2.5 10 0v-5"/>',
  baby: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M9 15c2 1.5 4 1.5 6 0M12 3c-2 2 0 4 2 3"/>',
  business: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
  fees: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6"/>',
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
  tx: [], bills: [], goals: [], deposits: [], plans: {}, sources: [], received: [], mode: '', mainId: '', lastUntil: '', wallets: [], moves: [], debts: [], lastWallet: '',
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
  const ref = (v) => (v ? id(v) : '');
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  const s = blank();
  if (CURRENCIES.includes(raw.currency)) s.currency = raw.currency;
  const cats = list(raw.categories).map((c) => ({ id: id(c.id), name: text(c.name), limit: num(c.limit) }));
  if (cats.length) s.categories = cats;
  s.tx = list(raw.tx).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.date))
    .map((t) => ({ id: id(t.id), date: t.date, amount: num(t.amount), cat: id(t.cat), note: text(t.note), bill: t.bill ? id(t.bill) : '', wallet: ref(t.wallet) }));
  s.bills = list(raw.bills).map((b) => ({ id: id(b.id), name: text(b.name), amount: num(b.amount), day: Math.min(31, Math.max(1, num(b.day))),
    auto: b.auto === true, since: /^\d{4}-\d{2}-\d{2}$/.test(b.since) ? b.since : '', posted: /^\d{4}-\d{2}$/.test(b.posted) ? b.posted : '', wallet: ref(b.wallet) }));
  s.goals = list(raw.goals).map((g) => ({ id: id(g.id), name: text(g.name), target: num(g.target), saved: num(g.saved), date: /^\d{4}-\d{2}-\d{2}$/.test(g.date) ? g.date : '' }));
  s.deposits = list(raw.deposits).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    .map((d) => ({ id: id(d.id), goal: id(d.goal), amount: num(d.amount), date: d.date }));
  for (const [k, p] of Object.entries(raw.plans || {})) {
    if (/^\d{4}-\d{2}$/.test(k) && p) s.plans[k] = { income: num(p.income), savings: num(p.savings) };
  }
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const day = (v) => Math.min(31, Math.max(1, num(v)));
  const source = (x) => ({ id: id(x.id), name: text(x.name), amount: num(x.amount),
    freq: ['weekly', 'biweekly', 'semi', 'monthly'].includes(x.freq) ? x.freq : 'monthly',
    weekday: x.weekday === undefined ? 5 : num(x.weekday) % 7, anchor: date(x.anchor) || today(), d1: day(x.d1), d2: day(x.d2), day: day(x.day),
    rule: ['firstfri', 'lastfri'].includes(x.rule) ? x.rule : 'date', early: x.early === true,
    since: date(x.since) || today().slice(0, 7) + '-01', until: date(x.until), wallet: ref(x.wallet) });
  if (Array.isArray(raw.sources)) {
    s.sources = list(raw.sources).map(source);
    s.mainId = raw.mainId ? id(raw.mainId) : '';
    if (raw.mode === 'daily' || raw.mode === 'irregular') s.mode = raw.mode;
    s.lastUntil = date(raw.lastUntil);
    s.received = list(raw.received).filter((r) => date(r.date)).map((r) => ({ id: id(r.id), date: r.date, amount: num(r.amount), note: text(r.note), wallet: ref(r.wallet) }));
  } else {
    const months = Object.keys(s.plans).filter((k) => s.plans[k].income).sort();
    const semi = raw.pay === 'semi';
    s.sources = months.map((k, i) => source({ name: 'Main pay', amount: semi ? Math.round(s.plans[k].income / 2) : s.plans[k].income,
      freq: semi ? 'semi' : 'monthly', d1: 15, d2: 30, day: 1, since: k + '-01', until: months[i + 1] ? months[i + 1] + '-01' : '' }));
    s.mainId = s.sources.at(-1)?.id || '';
    s.sources.push(...list(raw.incomes).map((x) => source({ ...x, freq: 'monthly' })));
  }
  const signed = (v) => (Number.isFinite(v) ? Math.round(v) : 0);
  s.wallets = list(raw.wallets).map((w) => ({ id: id(w.id), name: text(w.name), provider: text(w.provider), start: signed(w.start), since: isDate(w.since) ? w.since : today() }));
  s.moves = list(raw.moves).filter((m) => isDate(m.date)).map((m) => ({ id: id(m.id), from: id(m.from), to: id(m.to), amount: num(m.amount), date: m.date }));
  s.debts = list(raw.debts).filter((d) => isDate(d.date)).map((d) => ({ id: id(d.id), mine: d.mine === true, person: text(d.person), amount: num(d.amount), date: d.date,
    due: isDate(d.due) ? d.due : '', note: text(d.note), counted: d.counted === true, wallet: ref(d.wallet),
    payments: list(d.payments).filter((p) => isDate(p.date)).map((p) => ({ id: id(p.id), amount: num(p.amount), date: p.date, wallet: ref(p.wallet) })) }));
  s.lastWallet = ref(raw.lastWallet);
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

// Light, dark, or whatever the phone is set to.
const THEMES = { auto: 'Same as phone', light: 'Light', dark: 'Dark' };
const phoneDark = matchMedia('(prefers-color-scheme: dark)');
let theme = 'auto';
try { const t = localStorage.getItem('aurelle.theme'); if (t in THEMES) theme = t; } catch { /* storage unavailable */ }
const isDark = () => theme === 'dark' || (theme === 'auto' && phoneDark.matches);
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]').content = isDark() ? '#0e0d0b' : '#f7f4ee';
}
function setTheme(next) {
  theme = next;
  try { localStorage.setItem('aurelle.theme', theme); } catch { /* storage unavailable */ }
  applyTheme();
  render();
}
applyTheme();
phoneDark.addEventListener('change', () => { applyTheme(); if (tab === 'settings') render(); });

let tab = 'home';
let period = 'day';
let picked = null; // selected bar; null means the latest
let query = '';
let cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

// The date a monthly item falls on; short months use their last day.
const dueDate = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
const billCat = () => state.categories.find((c) => c.name === 'Home')?.id || state.categories[0].id;

// Records automatic bills that have come due since they were switched on. Each month is recorded once,
// so deleting a recorded entry does not bring it back.
function postBills() {
  const now = today();
  let added = false;
  for (const b of state.bills.filter((x) => x.auto && x.since)) {
    let y = Number(b.since.slice(0, 4)), m = Number(b.since.slice(5, 7)) - 1;
    for (let d = dueDate(y, m, b.day); iso(d) <= now; d = dueDate(y, ++m, b.day)) {
      const date = iso(d), month = date.slice(0, 7);
      if (date < b.since || month <= b.posted) continue;
      if (!state.tx.some((t) => t.bill === b.id && t.date.startsWith(month))) {
        state.tx.push({ id: uid(), bill: b.id, amount: b.amount, cat: billCat(), note: b.name, date, wallet: b.wallet || '' });
      }
      b.posted = month;
      added = true;
    }
  }
  return added;
}

const save = () => {
  postBills();
  if (demo) return render();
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
  // Money put into the bucket list counts toward the savings plan; anything beyond it also leaves what can be spent.
  const aside = Math.max(plan().savings, depositsBetween(`${monthKey()}-01`, `${monthKey()}-31`));
  const everyday = totalIncome() - aside - billsPaid - billsDue - debtDue(`${monthKey()}-31`) + debtFlow(`${monthKey()}-01`, `${monthKey()}-31`);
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
    // The period before, cut at the same point if this one is still running, so the comparison is fair.
    const now = today();
    let pa, pb;
    if (period === 'month') {
      pa = new Date(from.getFullYear(), from.getMonth() - 1, 1);
      const length = new Date(from.getFullYear(), from.getMonth(), 0).getDate();
      pb = new Date(pa.getFullYear(), pa.getMonth(), now >= a && now <= b ? Math.min(Number(now.slice(8)), length) : length);
    } else {
      const days = period === 'day' ? 1 : 7;
      const passed = now >= a && now <= b ? (new Date().getDay() + 6) % 7 : days - 1;
      pa = new Date(from.getFullYear(), from.getMonth(), from.getDate() - days);
      pb = new Date(pa.getFullYear(), pa.getMonth(), pa.getDate() + (period === 'day' ? 0 : passed));
    }
    const prior = sum(state.tx.filter((t) => t.date >= iso(pa) && t.date <= iso(pb)));
    return { label, title, tx, total: sum(tx), saved: state.deposits.filter((s) => s.date >= a && s.date <= b), prior, running: now >= a && now <= b };
  });
}

function change(sel) {
  const before = `${sel.running && period !== 'day' ? 'this time ' : ''}${period === 'day' ? 'the day before' : `last ${period}`}`;
  if (!sel.prior) return `<small>${sel.total ? `Nothing spent ${before}` : '&nbsp;'}</small>`;
  const pct = Math.round(((sel.total - sel.prior) / sel.prior) * 100);
  if (!pct) return `<small>Same as ${before}</small>`;
  return `<small><b class="pill ${pct > 0 ? 'up' : 'down'}">${pct > 0 ? '+' : '−'}${Math.abs(pct)}%</b> spending ${pct > 0 ? 'more' : 'less'} than ${before}</small>`;
}

// Shares of this month's income, and whether everyday spending is keeping pace with the calendar.
function statistics(f) {
  const { savings } = plan();
  const income = totalIncome();
  if (!income) return '';
  const share = (n) => Math.round((n / income) * 100);
  const listed = depositsBetween(`${monthKey()}-01`, `${monthKey()}-31`);
  const kept = income - f.spent - listed;
  const used = sum(f.spend);
  const now = today().slice(0, 7);
  const passed = monthKey() < now ? 1 : monthKey() > now ? 0 : Number(today().slice(8)) / daysIn();
  const [tone, word, why] = state.mode
    ? (f.spent > income ? ['up', 'Over', 'You have spent more than you received this month.'] : ['down', 'Good', 'You have spent less than you received.'])
    : used > f.everyday
    ? ['up', 'Over budget', 'You have spent more than you planned for. Pause extra buying.']
    : used > f.everyday * passed * 1.1
      ? ['warn', 'Be careful', 'You are spending faster than the month is passing.']
      : ['down', 'Good', 'Your spending is on pace.'];
  const line = (name, amount, cls) => `<div class="row"><div><div class="split"><span>${name}</span><b class="num">${share(amount)}%</b></div>
    <div class="bar"><i class="${cls}" style="width:${Math.min(100, Math.max(0, share(amount)))}%"></i></div><small>${money(amount)} of ${money(income)}</small></div></div>`;
  return `<h2>How am I doing?</h2><div class="card"><div class="row"><div><b class="pill ${tone}">${word}</b><small>${why}</small></div></div>
    ${line('Spent', f.spent, '')}${listed ? line('Bucket list', listed, 'good') : ''}${line('Not spent yet', kept, 'good')}${line('Plan to save', savings, 'good')}
    <div class="row"><small>A common guide is to save 20% of your money. ${share(savings) >= 20 ? 'Your plan meets it.' : `Your plan is ${share(savings)}%.`}</small></div></div>`;
}

function charts() {
    const list = buckets();
    const i = picked ?? list.length - 1;
    const sel = list[i];
    const max = Math.max(...list.map((b) => b.total), 1);
      const cats = state.categories.map((c) => ({ name: c.name, total: sum(sel.tx.filter((t) => t.cat === c.id)) }))
      .filter((c) => c.total).sort((a, b) => b.total - a.total);
    return `<div class="seg">${[['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']].map(([k, n]) =>
        `<button data-act="period" data-period="${k}" aria-pressed="${k === period}">${n}</button>`).join('')}</div>
      <div class="hero"><small>${sel.title}</small><div class="big">${money(sel.total)}</div>
      ${change(sel)}${sel.saved.length ? `<small class="kept">${money(sum(sel.saved))} put toward your bucket list</small>` : ''}</div>
      <div class="bars">${list.map((b, n) => `<button data-act="pick" data-i="${n}" aria-pressed="${n === i}" aria-label="${b.title}: ${money(b.total)}">
        <span><i style="height:${(b.total / max) * 100}%"></i></span>${b.label}</button>`).join('')}</div>
      <h2>Where it went</h2><div class="card">${cats.map((c) => `<div class="row"><div>${esc(c.name)}<div class="bar"><i style="width:${(c.total / sel.total) * 100}%"></i></div></div><span class="num">${money(c.total)}</span></div>`).join('') || '<div class="empty">No spending in this period.</div>'}</div>
      ${sel.saved.length ? `<h2>Bucket list</h2><div class="card">${state.goals.map((g) => [g, sum(sel.saved.filter((s) => s.goal === g.id))]).filter(([, n]) => n)
        .map(([g, n]) => `<button class="row" data-act="open" data-view="goals">${pic('left')}<div>${esc(g.name)}<small>${money(g.saved)} of ${money(g.target)}</small></div><span class="num">${money(n)}</span></button>`).join('')}</div>` : ''}
      ${sel.tx.length ? `<h2>Entries</h2><div class="card">${sel.tx.map(txRow).join('')}</div>` : ''}`;
  }

const group = (title, rows, note = '') =>
  `${title ? `<h2>${title}</h2>` : ''}<div class="group">${rows}</div>${note ? `<p class="note">${note}</p>` : ''}`;
const navRow = (label, attrs, value = '') => `<button class="set" ${attrs}><span>${label}</span><small>${value}</small><b aria-hidden="true">›</b></button>`;
const toggleRow = (label, text, key, on, off = false) =>
  `<label class="set ${off ? 'dim' : ''}"><span>${label}<small>${text}</small></span><input type="checkbox" role="switch" class="switch" data-pref="${key}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`;

const wide = matchMedia('(min-width: 960px)');
wide.addEventListener('change', () => render());

const views = {
  home() {
    const f = figures();
    const due = state.bills.filter((b) => !f.paid.has(b.id)).sort((a, b) => a.day - b.day);
    const started = totalIncome() || state.tx.length || state.bills.length || state.received.length || state.mode || state.sources.length;
    const pay = f.todayLeft === null ? null : payFigures();
    const v = pay || f;
    const title = v.waiting ? 'Waiting for your money' : v.todayLeft === null ? 'Money left this month' : v.todayLeft < 0 ? 'Too much today, over by' : 'You can spend today';
    const amount = v.todayLeft === null ? v.left : Math.abs(v.todayLeft);
    const bad = !v.waiting && (v.left < 0 || (v.todayLeft ?? 0) < 0);
    const bar = v.everyday > 0 ? Math.min(100, Math.max(0, ((v.everyday - v.left) / v.everyday) * 100)) : v.waiting ? 0 : 100;
    const top = started
      ? `<div class="card pad"><div class="split"><span>${title}</span><b class="${bad ? 'over' : ''}">${money(amount)}</b></div>
        <div class="bar thick"><i class="${bad ? 'over' : ''}" style="width:${bar}%"></i></div>
        <small class="muted">${pay ? pay.note : `${money(v.left)} left this month`}</small></div>`
      : '';
    const lead = `${attentionCard()}${recapCard()}${top}`;
    const glances = `${walletsGlance()}${forecastCard()}${utangGlance()}${dreamsGlance()}`;
    const report = `${charts()}${statistics(f)}`;
    const records = `
      <h2>My money</h2>
      <div class="card stats"><div><small class="muted">Money in</small><b>${money(totalIncome())}</b></div>
      <div><small class="muted">Spent</small><b>${money(f.spent)}</b></div><div><small class="muted">To save</small><b>${money(plan().savings)}</b></div></div>
      <h2>Money sources</h2>${sourceList()}
      <h2>Bills to pay</h2><div class="card">${due.map((b) => `<div class="row"><div>${esc(b.name)}<small>Day ${b.day} · ${money(b.amount)}${b.auto ? ' · automatic' : ''}</small></div>
        <button class="btn" data-act="bill" data-id="${b.id}">Edit</button><button class="btn" data-act="pay" data-id="${b.id}">Mark paid</button></div>`).join('') || '<div class="empty">No bills to pay.</div>'}</div>
      <div class="actions"><button class="btn" data-act="bill">New bill</button></div>`;
    // A wide screen puts the report on the left and the rest beside it, so neither column is left half empty.
    return wide.matches ? `<div class="home"><div>${lead}${report}</div><div>${glances}${records}</div></div>` : lead + glances + report + records;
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
      <h2>Tap a category to set its limit</h2><div class="card">${catRows(f)}</div><div class="actions"><button class="btn" data-act="newCategory">Add category</button></div>`;
  },
  goals() { return dreamsView(); },
  utang() { return utangView(); },
  wallets() { return walletsView(); },
  settings() {
    return `<h1 class="title">Settings</h1>
      ${group('Account', navRow('Sign up', 'data-intro="signup"', 'Guest') + navRow('Log in', 'data-intro="login"'))}
      ${group('My money', navRow('Pay schedule and savings', 'data-act="plan"'))}
      ${group('Preview', toggleRow('Sample data', 'Made-up money, a different income each time', 'demo', demo), 'Your own data is set aside and comes back when you switch this off.')}
      ${group('Preferences', toggleRow('Notifications', 'Bills, payday and reminders', 'all', remindersOn()) +
        navRow('Choose alerts', 'data-act="open" data-view="notifications"') +
        toggleRow('Dark mode', 'Easier on the eyes at night', 'dark', isDark()) +
        toggleRow('Match my phone', 'Follow its light or dark setting', 'auto', theme === 'auto') +
        `<label class="set"><span>Currency</span><select id="currency">${CURRENCIES.map((c) => `<option ${c === state.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`,
        'Changing currency changes the symbol only.')}
      ${group('Help', navRow('Take the tour', 'data-intro="replay"') + navRow('Send feedback', 'data-act="feedback"'))}
      ${demo ? '' : group('Your data', navRow('Back up data', 'data-act="export"') +
        '<label class="set"><span>Restore backup</span><b aria-hidden="true">›</b><input type="file" id="import" accept=".json,application/json" hidden></label>' +
        '<button class="set danger" data-act="wipe"><span>Delete all data</span></button>',
        'Stored only in this browser. Back it up now and then.')}`;
  },
  notifications() {
    const on = remindersOn();
    const prefs = notifyPrefs();
    return `<button class="back" data-act="open" data-view="settings">‹ Settings</button><h1 class="title">Notifications</h1>
      ${group('', toggleRow('Allow notifications', 'Turn all reminders on or off', 'all', on))}
      ${group('Tell me about', NOTICES.map(([key, name, text]) => toggleRow(name, text, key, on && prefs[key], !on)).join(''),
        'These appear while Aurelle is open. Bills that are due also show on Home.')}`;
  },
};

// Utang and transfers for the month being viewed.
function moneyTrail(q) {
  const rows = [];
  for (const d of state.debts) {
    rows.push([d.date, d.mine ? `Borrowed from ${d.person}` : `Lent to ${d.person}`, d.amount]);
    for (const p of d.payments) rows.push([p.date, d.mine ? `Paid ${d.person}` : `${d.person} paid you`, p.amount]);
  }
  for (const m of state.moves) rows.push([m.date, `Moved ${walletName(m.from) || 'wallet'} to ${walletName(m.to) || 'wallet'}`, m.amount]);
  const list = rows.filter(([date, name]) => date.startsWith(monthKey()) && (!q || name.toLowerCase().includes(q))).sort((a, b) => b[0].localeCompare(a[0]));
  return list.length ? `<h2>Utang and transfers</h2><div class="card">${list.map(([date, name, amount]) => `<div class="row"><div>${esc(name)}<small>${date}</small></div><span class="num">${money(amount)}</span></div>`).join('')}</div>` : '';
}

function results() {
  const q = query.trim().toLowerCase();
  const list = monthTx().filter((t) => !q || `${t.note} ${catName(t.cat)} ${t.amount / 100}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  const got = state.received.filter((r) => r.date.startsWith(monthKey()) && (!q || r.note.toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  const put = state.deposits.filter((d) => d.date.startsWith(monthKey()) && !q).sort((a, b) => b.date.localeCompare(a.date));
  const dreams = put.length ? `<h2>Saved to bucket list · ${money(sum(put))}</h2><div class="card">${put.map((d) => `<button class="row" data-act="deposit" data-id="${d.id}">${pic('left')}<div>${esc(state.goals.find((g) => g.id === d.goal)?.name || 'Bucket list')}<small>${d.date}</small></div><span class="num">${money(d.amount)}</span></button>`).join('')}</div>` : '';
  return `${moneyTrail(q)}${dreams}${got.length ? `<h2>Money received · ${money(sum(got))}</h2><div class="card">${got.map((r) => `<button class="row" data-act="received" data-id="${r.id}">${pic('money')}<div>${esc(r.note || 'Money received')}<small>${r.date}</small></div><span class="num">+${money(r.amount)}</span></button>`).join('')}</div>` : ''}<h2>${list.length} entries · ${money(sum(list))}</h2><div class="card">${list.map(txRow).join('') || '<div class="empty">Nothing here.</div>'}</div>`;
}

function render() {
  $('#monthName').textContent = cursor.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  $('#view').innerHTML = (demo ? `<div class="demo"><span>Sample data. Nothing here is saved.</span><button data-act="exitDemo">Exit</button></div>` : '') + (loadError ? `<p class="over">${loadError}</p>` : '') + views[tab]();
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === ({ notifications: 'settings', wallets: 'home' }[tab] || tab) ? 'page' : 'false'));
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

// Common bills by category, each with other words people might type for it.
const BILLS = {
  Utilities: [['Electricity', 'electric kuryente light meralco veco davao'], ['Water', 'tubig maynilad manila water'], ['Internet', 'wifi pldt converge globe sky'],
    ['Phone plan', 'mobile postpaid load globe smart dito'], ['LPG', 'gas gasul']],
  'Cards and pay later': [['Credit card', 'bpi bdo metrobank rcbc card visa mastercard'], ['SPayLater', 'shopee pay later shopeepay'], ['SLoan', 'shopee loan shopeepay'],
    ['LazPayLater', 'lazada pay later'], ['TikTok PayLater', 'tiktok shop'], ['GCash loan', 'ggives gloan gcredit'], ['Maya Credit', 'maya loan easy'],
    ['BillEase', 'installment loan'], ['Atome', 'pay later installment'], ['Home Credit', 'installment appliance phone']],
  'Home and school': [['Rent', 'house apartment upa boarding'], ['Association dues', 'condo hoa'], ['Tuition', 'school matrikula'],
    ['Motorcycle or car', 'motor hulog installment amortization'], ['Loan', 'utang bank salary loan']],
  Subscriptions: [['Netflix', 'streaming'], ['YouTube Premium', 'video'], ['Disney+', 'disney plus streaming'], ['Spotify', 'music'], ['Viu', 'kdrama streaming'],
    ['Prime Video', 'amazon streaming'], ['HBO Max', 'streaming'], ['Vivamax', 'vmx streaming'], ['iWant', 'abs-cbn streaming'], ['Crunchyroll', 'anime'],
    ['Apple Music', 'music'], ['iCloud storage', 'apple'], ['Google One', 'storage drive'], ['ChatGPT', 'ai'], ['Canva Pro', 'design'], ['Microsoft 365', 'office word excel'],
    ['CapCut Pro', 'video editing'], ['PlayStation Plus', 'games ps5'], ['Xbox Game Pass', 'games'], ['Gym membership', 'fitness workout'], ['Yoga or pilates', 'fitness class']],
  'Government and insurance': [['SSS', 'contribution'], ['Pag-IBIG', 'contribution housing loan'], ['PhilHealth', 'contribution'], ['Insurance', 'life health vul']],
};

// How many single-letter slips separate two words.
function slips(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Exact matches first (every typed word appears); failing that, near-misses for typos.
function matches(all, q) {
  const typed = q.split(/\s+/);
  const text = ([label, words]) => `${label} ${words}`.toLowerCase();
  const exact = all.filter((c) => typed.every((t) => text(c).includes(t)));
  if (exact.length) return { found: exact.slice(0, 8), guess: false };
  const near = (t, word) => t.length >= 3 && slips(t, word) <= (t.length >= 6 ? 2 : 1);
  return { found: all.filter((c) => text(c).split(/\s+/).some((word) => typed.some((t) => near(t, word)))).slice(0, 5), guess: true };
}

// Tap-to-fill suggestions under a text box: pick a category, or type and matches from all of them appear.
function suggest(name, groups) {
  const input = $(`#form [name=${name}]`);
  const box = document.createElement('div');
  input.closest('label').after(box);
  const all = [...new Map(Object.values(groups).flat()).entries()];
  let group = Object.keys(groups)[0];
  const chip = (label, attrs = '') => `<button type="button" ${attrs}>${esc(label)}</button>`;
  const show = () => {
    const q = input.value.trim().toLowerCase();
    const typed = q && !all.some(([label]) => label.toLowerCase() === q);
    const { found, guess } = typed ? matches(all, q) : { found: groups[group], guess: false };
    const hint = !typed || (found.length && !guess) ? '' : `<p class="note hint">${found.length ? 'Did you mean:' : `No match for “${esc(input.value.trim())}”. Save to keep it as your own.`}</p>`;
    box.innerHTML = (typed ? '' : `<div class="suggest tabs">${Object.keys(groups).map((g) => chip(g, `data-group="${g}" aria-pressed="${g === group}"`)).join('')}</div>`) +
      `${hint}<div class="suggest">${found.map(([label]) => chip(label, `aria-pressed="${label.toLowerCase() === q}"`)).join('')}</div>`;
  };
  box.onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.group) group = button.dataset.group;
    else input.value = button.textContent;
    show();
  };
  input.addEventListener('input', show);
  show();
}

const upsert = (list, item) => {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) list.push(item); else list[i] = item;
};
const remove = (key, id) => { state[key] = state[key].filter((x) => x.id !== id); };

function showQuick(open) {
  const box = $('#quick');
  const uses = (id) => state.tx.filter((t) => t.cat === id && !t.bill).length;
  const last = [...state.tx].reverse().find((t) => !t.bill);
  const tile = (attrs, icon, label) => `<button ${attrs}>${pic(icon)}<span>${label}</span></button>`;
  const again = last ? `<button class="again" data-act="entry" data-cat="${last.cat}" data-amount="${last.amount}" data-note="${esc(last.note)}">${pic(last.cat)}<span>Again: ${esc(last.note || catName(last.cat))}</span><b>${money(last.amount)}</b></button>` : '';
  const top = [...state.categories].sort((a, b) => uses(b.id) - uses(a.id)).slice(0, 5);
  box.innerHTML = open ? `<h3>I spent on</h3><div class="tiles">${top.map((c) => tile(`data-act="entry" data-cat="${c.id}"`, c.id, esc(c.name))).join('')}${tile('data-act="entry"', 'c7', 'Something else')}</div>${again}
    <h3>Money</h3><div class="tiles">${tile('data-act="received"', 'money', 'Came in')}${tile('data-act="save"', 'left', 'Save it')}${tile('data-act="debt"', 'money', 'I lent')}</div>` : '';
  box.hidden = !open;
  $('.fab').classList.toggle('open', open);
  $('.fab').setAttribute('aria-expanded', String(open));
}

const actions = {
  feedback() { feedbackForm(); },
  sendFeedback() { sendFeedback(); },
  closeAsk() { closeAsk(); },
  acceptReminders() { closeAsk(); toggleReminders(); },
  hideRecap(el) { remember('aurelle.recap', el.dataset.key); render(); },
  quick() { showQuick($('#quick').hidden); },
  open(el) { tab = el.dataset.view; render(); window.scrollTo(0, 0); },
  period(el) { period = el.dataset.period; picked = null; render(); },
  pick(el) { picked = Number(el.dataset.i); render(); },
  month(el) { cursor = new Date(cursor.getFullYear(), cursor.getMonth() + Number(el.dataset.step), 1); picked = null; render(); },
  close() { $('#sheet').close(); },
  entry(el) {
    const t = state.tx.find((x) => x.id === el.dataset.id);
    const date = t?.date || (today().startsWith(monthKey()) ? today() : monthKey() + '-01');
    sheet(t ? 'Change spending' : 'What did you spend?',
      amountField('How much?', 'amount', t?.amount || Number(el.dataset.amount) || 0, 'amount') +
      `<fieldset class="chips"><legend>What was it for?</legend>${state.categories.map((c) => `<label><input type="radio" name="cat" value="${c.id}" ${c.id === (t?.cat || el.dataset.cat || state.categories[0].id) ? 'checked' : ''}><span>${pic(c.id)}${esc(c.name)}</span></label>`).join('')}</fieldset>` +
      walletField('Paid from', t ? t.wallet : undefined) + field('Note (you can skip this)', 'note', t?.note ?? el.dataset.note ?? '', 'maxlength="80"') + field('When?', 'date', date, 'type="date" required'),
      (d) => {
        const amount = toMinor(d.amount);
        if (amount <= 0) return 'Type how much it was.';
        upsert(state.tx, { id: t?.id || uid(), bill: t?.bill || '', amount, cat: d.cat, note: d.note.trim(), date: d.date, wallet: d.wallet || '' });
        if (d.wallet) state.lastWallet = d.wallet;
        cursor = new Date(Number(d.date.slice(0, 4)), Number(d.date.slice(5, 7)) - 1, 1);
        if (!t) setTimeout(offerReminders);
      }, t && (() => remove('tx', t.id)));
  },
  plan() { sourceSheet(mainSource(), true); },
  source(el) {
    const src = state.sources.find((x) => x.id === el.dataset.id);
    // With nothing set up yet, the first source is the main one.
    if (!src && !mainSource() && !state.mode) return sourceSheet(null, true);
    sourceSheet(src, !!src && src === mainSource());
  },
  received(el) { receivedSheet(state.received.find((r) => r.id === el.dataset.id)); },
  newCategory() { categorySheet(); },
  category(el) {
    const c = state.categories.find((x) => x.id === el.dataset.id);
    sheet('Category', field('Name', 'name', c.name, 'required maxlength="40"') + amountField('Monthly limit (blank for none)', 'limit', c.limit),
      (d) => { c.name = d.name.trim() || c.name; c.limit = toMinor(d.limit); });
  },
  bill(el) {
    const b = state.bills.find((x) => x.id === el.dataset.id);
    sheet(b ? 'Edit bill' : 'New bill', field('Name', 'name', b?.name, 'required maxlength="80"') + amountField('Amount', 'amount', b?.amount) +
      field('Due day of month', 'day', b?.day || 1, 'type="number" min="1" max="31" required') + walletField('Paid from', b ? b.wallet : undefined) +
      `<label class="check"><input type="checkbox" name="auto" ${b?.auto ? 'checked' : ''}> Record it as paid by itself on that day</label>`,
      (d) => {
        if (toMinor(d.amount) <= 0) return 'Type how much it was.';
        upsert(state.bills, { id: b?.id || uid(), name: d.name.trim(), amount: toMinor(d.amount), day: Number(d.day), auto: d.auto === 'on', since: d.auto === 'on' ? (b?.auto && b.since) || today() : '', posted: b?.posted || '', wallet: d.wallet || '' });
      }, b && (() => remove('bills', b.id)));
    if (!b) suggest('name', BILLS);
  },
  pay(el) {
    const b = state.bills.find((x) => x.id === el.dataset.id);
    // From Needs attention the button carries its due date, whichever month is on screen.
    const due = el.dataset.date;
    const date = due ? (due.startsWith(today().slice(0, 7)) ? today() : due) : today().startsWith(monthKey()) ? today() : `${monthKey()}-${pad(Math.min(b.day, daysIn()))}`;
    state.tx.push({ id: uid(), bill: b.id, amount: b.amount, cat: state.categories.find((c) => c.name === 'Home')?.id || state.categories[0].id, note: b.name, date, wallet: b.wallet || defaultWallet() });
    save();
  },
  goal(el) { dreamSheet(state.goals.find((x) => x.id === el.dataset.id), el.dataset.name); },
  save(el) { depositSheet(el.dataset.id); },
  wallet(el) { walletSheet(state.wallets.find((w) => w.id === el.dataset.id)); },
  move() { moveSheet(); },
  debt(el) { debtSheet(state.debts.find((d) => d.id === el.dataset.id), el.dataset.mine === '1'); },
  payDebt(el) { payDebtSheet(state.debts.find((d) => d.id === el.dataset.id)); },
  deposit(el) { takeBack(el.dataset.id); },
  exitDemo() { setDemo(false); },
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
  if (a?.dataset.act !== 'quick') showQuick(false);
  if (a) actions[a.dataset.act](a);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showQuick(false); });
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { query = e.target.value; $('#results').innerHTML = results(); }
});
document.addEventListener('change', async (e) => {
  const pref = e.target.dataset.pref;
  if (pref === 'all') toggleReminders();
  else if (pref === 'demo') setDemo(e.target.checked);
  else if (pref === 'dark') setTheme(e.target.checked ? 'dark' : 'light');
  else if (pref === 'auto') setTheme(e.target.checked ? 'auto' : isDark() ? 'dark' : 'light');
  else if (pref) { setNotifyPref(pref, e.target.checked); remind(); }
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

// Wait for the other scripts: rendering uses the reminders in notify.js.
document.addEventListener('DOMContentLoaded', () => { if (postBills()) save(); render(); remind(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
