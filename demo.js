'use strict';
// Sample data: a filled-up Aurelle to look around in. It is never saved, and real data is set aside untouched.
let demo = false;
let realState = null;

function demoState() {
  const s = blank();
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const ago = (days) => iso(addDays(now, -days));
  const firstMonth = iso(new Date(y, m - 5, 1));
  s.currency = state.currency;

  const items = [['Market', 62000, 'c0'], ['Lunch', 18000, 'c1'], ['Grab ride', 16000, 'c2'], ['Jeep fare', 4500, 'c2'], ['Coffee', 17500, 'c1'],
    ['Vitamins', 48000, 'c4'], ['Cinema', 42000, 'c5'], ['New shirt', 65000, 'c6'], ['Load', 10000, 'c7']];
  for (let back = 0; back < 175; back++) {
    for (let j = 0; j < (back % 3 === 0 ? 2 : 1); j++) {
      const [note, amount, cat] = items[(back * 5 + j * 3) % items.length];
      s.tx.push({ id: uid(), date: ago(back), amount: Math.round(amount * (0.7 + ((back * 7 + j) % 6) / 10)), cat, note, bill: '' });
    }
  }

  s.bills = [['Rent', 900000, 5], ['Electricity', 240000, 12], ['Internet', 169900, 18], ['Water', 60000, 22]]
    .map(([name, amount, day]) => ({ id: uid(), name, amount, day, auto: false, since: '', posted: '' }));
  for (let back = 0; back < 6; back++) {
    for (const b of s.bills) {
      const date = iso(dueDate(y, m - back, b.day));
      if (date <= today()) s.tx.push({ id: uid(), date, amount: b.amount, cat: 'c3', note: b.name, bill: b.id });
    }
  }

  const salary = { id: uid(), name: 'Salary', amount: 2250000, freq: 'semi', weekday: 5, anchor: today(), d1: 15, d2: 30, day: 30, rule: 'date', early: true, since: firstMonth, until: '' };
  s.sources = [salary, { ...salary, id: uid(), name: 'Sideline', amount: 600000, freq: 'monthly', day: 10 }];
  s.mainId = salary.id;
  s.plans[firstMonth.slice(0, 7)] = { income: 0, savings: 800000 };

  s.goals = [['japan', 'Trip to Japan', 6000000, 4100000, iso(new Date(y + 1, 4, 1))], ['house', 'House down payment', 30000000, 6400000, iso(new Date(y + 2, 11, 31))],
    ['phone', 'New phone', 4500000, 3900000, iso(new Date(y, m + 2, 28))], ['fund', 'Emergency fund', 10000000, 5500000, '']]
    .map(([id, name, target, saved, date]) => ({ id, name, target, saved, date }));
  s.deposits = [[0, 'japan', 150000], [2, 'phone', 100000], [9, 'house', 300000], [11, 'japan', 300000], [18, 'fund', 200000], [26, 'house', 300000],
    [41, 'japan', 300000], [56, 'fund', 250000], [72, 'house', 300000], [101, 'japan', 250000], [132, 'phone', 200000]]
    .map(([back, goal, amount]) => ({ id: uid(), goal, amount, date: ago(back) }));

  s.wallets = [['Salary account', 'BPI', 6850000], ['GCash', 'GCash', 624000], ['Maya savings', 'Maya', 18200000], ['Cash on hand', 'Cash', 185000]]
    .map(([name, provider, start]) => ({ id: uid(), name, provider, start, since: today() }));
  s.debts = [[false, 'Jun', 250000, 0, 9, 'Groceries'], [false, 'Ate Liza', 500000, 200000, 20, 'Tuition'], [true, 'Marco', 300000, 100000, 1, 'Concert ticket']]
    .map(([mine, person, amount, paid, due, note]) => ({ id: uid(), mine, person, amount, note, date: ago(20), due: iso(addDays(now, due)), counted: false, wallet: '',
      payments: paid ? [{ id: uid(), amount: paid, date: ago(6), wallet: '' }] : [] }));
  [900000, 500000, 300000].forEach((limit, i) => { s.categories[i].limit = limit; });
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
