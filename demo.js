'use strict';
// Sample data: a filled-up Aurelle to look around in. It is never saved, and real data is set aside untouched.
let demo = false;
let realState = null;

// Three made-up households. Amounts are in pesos; the monthly pay is drawn from each range.
const SAMPLES = [
  { label: 'Starting out', pay: [20000, 30000], side: 0,
    items: [['Market', 350, 'c0'], ['Carinderia', 90, 'c1'], ['Jeep fare', 45, 'c2'], ['Tricycle', 40, 'c2'], ['3-in-1 coffee', 30, 'c1'], ['Load', 100, 'c7'], ['Vitamins', 150, 'c4'], ['Toiletries', 180, 'c6'], ['Fish ball', 25, 'c1'], ['Laundry soap', 90, 'c6'], ['Rice', 280, 'c0'], ['Haircut', 80, 'c6'], ['Computer shop', 40, 'c5']],
    bills: [['Boarding house', 0.18, 5], ['Electricity', 0.05, 12], ['Internet', 0.04, 18], ['Water', 0.015, 22]],
    goals: [['Emergency fund', 30000, 0.4, 0], ['New phone', 12000, 0.6, 3], ['Christmas fund', 8000, 0.5, 6], ['Motorcycle down payment', 20000, 0.35, 8], ['Tuition', 15000, 0.5, 4], ['Sari-sari store', 25000, 0.25, 10], ['Family outing', 6000, 0.7, 2]],
    wallets: [['GCash', 'GCash', 0.3], ['Cash on hand', 'Cash', 0.1], ['MariBank savings', 'MariBank', 0.8]],
    debts: [[false, 'Jun', 0.03, 9, 'Groceries'], [true, 'Marco', 0.02, 4, 'Lunch money']] },
  { label: 'Comfortable', pay: [40000, 80000], side: 0.12,
    items: [['Groceries', 1600, 'c0'], ['Lunch', 220, 'c1'], ['Grab ride', 210, 'c2'], ['Coffee', 180, 'c1'], ['Gas', 900, 'c2'], ['Cinema', 450, 'c5'], ['New shirt', 700, 'c6'], ['Pharmacy', 500, 'c4'], ['Milk tea', 150, 'c1'], ['Pizza night', 650, 'c1'], ['Parking', 80, 'c2'], ['School supplies', 600, 'c6'], ['Pet food', 450, 'c6']],
    bills: [['Rent', 0.2, 5], ['Electricity', 0.055, 12], ['Internet', 0.03, 18], ['Water', 0.012, 22], ['Credit card', 0.07, 25]],
    goals: [['Trip to Japan', 90000, 0.65, 5], ['House down payment', 500000, 0.2, 24], ['New phone', 45000, 0.85, 2], ['Emergency fund', 180000, 0.55, 0], ['Wedding', 250000, 0.3, 14], ['Laptop', 60000, 0.5, 3], ['Trip to Korea', 70000, 0.4, 6], ['Motorcycle', 95000, 0.6, 7]],
    wallets: [['BPI savings', 'BPI', 3.2], ['GCash', 'GCash', 0.25], ['Maya savings', 'Maya', 1.6], ['Cash on hand', 'Cash', 0.08]],
    debts: [[false, 'Jun', 0.04, 9, 'Groceries'], [false, 'Ate Liza', 0.09, 20, 'Tuition'], [true, 'Marco', 0.05, 3, 'Concert ticket']] },
  { label: 'High earner', pay: [100000, 250000], side: 0.25,
    items: [['Groceries', 5200, 'c0'], ['Restaurant', 2400, 'c1'], ['Grab ride', 450, 'c2'], ['Coffee', 280, 'c1'], ['Fuel', 2800, 'c2'], ['Golf or gym', 2500, 'c5'], ['Shopping', 6500, 'c6'], ['Clinic', 2200, 'c4'], ['Weekend trip', 5500, 'c5'], ['Spa', 1800, 'c5'], ['Wine', 1600, 'c1'], ['Kids activities', 3000, 'c6'], ['Home help', 1500, 'c6']],
    bills: [['Condo amortization', 0.18, 5], ['Car loan', 0.11, 10], ['Electricity', 0.04, 12], ['Internet', 0.015, 18], ['Insurance', 0.05, 20], ['Credit card', 0.1, 25]],
    goals: [['Europe trip', 450000, 0.6, 7], ['Lot', 2500000, 0.3, 30], ['New car', 800000, 0.4, 14], ['Emergency fund', 900000, 0.75, 0], ['Condo for rental', 1800000, 0.2, 24], ['Kids education', 1200000, 0.45, 48], ['Second branch', 650000, 0.35, 12], ['Trip to Japan', 250000, 0.8, 4]],
    wallets: [['BDO payroll', 'BDO', 2.5], ['BPI savings', 'BPI', 9], ['Maya savings', 'Maya', 4], ['Cash on hand', 'Cash', 0.1]],
    debts: [[false, 'Paolo', 0.08, 15, 'Business share'], [true, 'Tita Rose', 0.12, 6, 'Gadget']] },
];
let demoName = '';
let lastSample = -1;

function demoState() {
  const s = blank();
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const ago = (days) => iso(addDays(now, -days));
  const firstMonth = iso(new Date(y, m - 5, 1));
  s.currency = state.currency;

  // A different household from last time, every time.
  let which = Math.floor(Math.random() * (SAMPLES.length - (lastSample < 0 ? 0 : 1)));
  if (lastSample >= 0 && which >= lastSample) which++;
  lastSample = which;
  const p = SAMPLES[which];
  const between = (low, high) => low + Math.random() * (high - low);
  const cents = (pesos, to = 1) => Math.round(pesos / to) * to * 100;
  const pay = Math.round(between(...p.pay) / 1000) * 1000;
  const income = pay * (1 + p.side);
  const business = Math.random() < 0.5;
  const kind = business ? 'business profit' : 'salary';
  demoName = `${p.label}: ${kind} of about ${money(cents(pay))} a month`;
  const pick = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
  const items = pick(p.items, 8);
  if (business) items.push(['Supplies', p.items[0][1], 'c6']);

  // Everyday spending comes to roughly a third of what comes in (about 40 purchases a month).
  const scale = (income * between(0.3, 0.4)) / (40 * (items.reduce((t, i) => t + i[1], 0) / items.length));
  for (let back = 0; back < 175; back++) {
    for (let j = 0; j < (back % 3 === 0 ? 2 : 1); j++) {
      const [note, amount, cat] = items[Math.floor(Math.random() * items.length)];
      s.tx.push({ id: uid(), date: ago(back), amount: cents(amount * scale * between(0.7, 1.3), 5), cat, note, bill: '' });
    }
  }

  s.bills = p.bills.map(([name, share, day]) => ({ id: uid(), name, amount: cents(pay * share, 50), day, auto: false, since: '', posted: '' }));
  for (let back = 0; back < 6; back++) {
    for (const b of s.bills) {
      const date = iso(dueDate(y, m - back, b.day));
      if (date <= today()) s.tx.push({ id: uid(), date, amount: b.amount, cat: 'c3', note: b.name, bill: b.id });
    }
  }

  const salary = { id: uid(), name: business ? 'Business profit' : 'Salary', amount: cents(pay / 2), freq: 'semi', weekday: 5, anchor: today(), d1: 15, d2: 30, day: 30, rule: 'date', early: true, since: firstMonth, until: '' };
  s.sources = [salary];
  if (p.side) s.sources.push({ ...salary, id: uid(), name: 'Side income', amount: cents(pay * p.side, 500), freq: 'monthly', day: 10 });
  s.mainId = salary.id;
  s.plans[firstMonth.slice(0, 7)] = { income: 0, savings: cents(income * 0.15, 500) };

  s.goals = pick(p.goals, 3 + Math.floor(Math.random() * 2)).map(([name, target, part, months]) => ({ id: uid(), name, target: cents(target), saved: cents(target * part * between(0.85, 1.1), 500),
    date: months ? iso(new Date(y, m + months, 28)) : '' }));
  s.deposits = [[0, 0], [2, 1], [9, 1], [11, 0], [18, 2], [26, 1], [41, 0], [56, 2], [72, 1], [101, 0], [132, 2]]
    .map(([back, g]) => ({ id: uid(), goal: s.goals[g].id, amount: cents(income * between(0.02, 0.06), 100), date: ago(back) }));

  // Wallets hold at least what has been put aside for the goals.
  const aside = s.goals.reduce((t, g) => t + g.saved, 0);
  const parts = p.wallets.reduce((t, w) => t + w[2], 0);
  const held = Math.max(parts * pay * 100, aside * 1.15);
  s.wallets = p.wallets.map(([name, provider, part]) => ({ id: uid(), name, provider, start: Math.round((held * part) / parts / 100) * 100, since: today() }));
  s.debts = p.debts.map(([mine, person, share, due, note], i) => {
    const amount = cents(pay * share, 100);
    return { id: uid(), mine, person, amount, note, date: ago(20), due: iso(addDays(now, due)), counted: false, wallet: '',
      payments: i ? [{ id: uid(), amount: Math.round(amount / 300) * 100, date: ago(6), wallet: '' }] : [] };
  });
  [0.14, 0.08, 0.05].forEach((share, i) => { s.categories[i].limit = cents(pay * share, 500); });
  const mine = state;
  state = s;
  const short = cents(pay * between(0.06, 0.18), 100) - payFigures().left;
  if (short > 0) s.received.push({ id: uid(), date: today(), amount: short, note: business ? 'Extra sales' : 'Bonus', wallet: '' });
  // A heavy day today would open the preview on a warning, so leave today's shopping off then.
  if (payFigures().todayLeft <= 0) s.tx = s.tx.filter((t) => t.bill || t.date !== today());
  state = mine;
  return s;
}

function setDemo(on) {
  if (on === demo) return;
  if (on) {
    realState = state;
    state = demoState();
  } else {
    state = realState;
    realState = null;
  }
  demo = on;
  picked = null;
  query = '';
  cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  tab = 'home';
  render();
  window.scrollTo(0, 0);
}
