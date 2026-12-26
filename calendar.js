'use strict';
// Drop-down calendar under the month in the header: move by month or year, tap a day to see what is on it.
const calendar = document.createElement('dialog');
calendar.id = 'cal';
calendar.setAttribute('aria-label', 'Calendar');
document.body.append(calendar);
let calDay = '';

// Everything dated in the shown month, by day.
function monthEvents(y, m) {
  const first = iso(new Date(y, m, 1)), last = iso(new Date(y, m + 1, 0));
  const days = {};
  const add = (date, kind, label, amount) => { if (date >= first && date <= last) (days[date] ||= []).push({ kind, label, amount }); };
  for (const s of state.sources) {
    for (const d of scheduleDates(s, first, last)) if ((!s.since || d >= s.since) && (!s.until || d <= s.until)) add(d, 'in', s.name, s.amount);
  }
  for (const r of state.received) add(r.date, 'in', r.note || 'Money came in', r.amount);
  // A bill already recorded shows once, as what was spent.
  for (const b of state.bills) {
    const date = iso(dueDate(y, m, b.day));
    if (!state.tx.some((t) => t.bill === b.id && t.date.slice(0, 7) === first.slice(0, 7))) add(date, 'due', `${b.name} due`, b.amount);
  }
  for (const d of state.debts) if (d.due && debtLeft(d) > 0) add(d.due, 'due', d.mine ? `Pay ${d.person}` : `${d.person} pays you`, debtLeft(d));
  for (const g of state.goals) if (g.date) add(g.date, 'goal', g.name, g.target);
  for (const t of state.tx) add(t.date, 'out', t.note || catName(t.cat), t.amount);
  return days;
}

function drawCalendar() {
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const days = monthEvents(y, m);
  const year = `<div class="calnav"><button type="button" data-cal="year" data-step="-1" aria-label="Previous year">‹</button>
    <b>${y}</b><button type="button" data-cal="year" data-step="1" aria-label="Next year">›</button></div>`;
  // All twelve months at once, so any of them is one tap away.
  const months = `<div class="calmonths">${Array.from({ length: 12 }, (_, i) => `<button type="button" data-month="${i}" aria-pressed="${i === m}">${new Date(y, i, 1).toLocaleDateString(undefined, { month: 'short' })}</button>`).join('')}</div>`;
  const cells = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
    const date = iso(new Date(y, m, i + 1));
    const dots = [...new Set((days[date] || []).map((e) => e.kind))].map((k) => `<i class="${k}"></i>`).join('');
    return `<button type="button" data-day="${date}" class="${date === today() ? 'now' : ''}" aria-pressed="${date === calDay}">${i + 1}<span>${dots}</span></button>`;
  }).join('');
  const list = (days[calDay] || []).map((e) => `<div class="row"><i class="${e.kind}"></i><div>${esc(e.label)}</div><span class="num">${money(e.amount)}</span></div>`).join('');
  calendar.innerHTML = `${year}${months}
    <div class="calgrid">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<small>${d}</small>`).join('')}${'<span></span>'.repeat(new Date(y, m, 1).getDay())}${cells}</div>
    <p class="calkey"><i class="in"></i>Money in <i class="due"></i>Due <i class="out"></i>Spent <i class="goal"></i>Bucket List</p>
    ${calDay ? `<div class="callist"><small class="muted">${shortDate(calDay)}</small>${list || '<div class="empty">Nothing on this day.</div>'}</div>` : ''}
    <div class="actions"><button type="button" class="btn" data-cal="today">Today</button><button type="button" class="btn" data-cal="close">Done</button></div>`;
}

// Moving the calendar moves the app to that month too.
function calendarGo(date) {
  cursor = new Date(date.getFullYear(), date.getMonth(), 1);
  render();
  drawCalendar();
}

calendar.addEventListener('click', (e) => {
  if (e.target === calendar) return calendar.close(); // the dimmed area outside
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.day) { calDay = b.dataset.day; return drawCalendar(); }
  if (b.dataset.month) { calDay = ''; return calendarGo(new Date(cursor.getFullYear(), Number(b.dataset.month), 1)); }
  const step = Number(b.dataset.step);
  if (b.dataset.cal === 'close') return calendar.close();
  if (b.dataset.cal === 'today') { calDay = today(); return calendarGo(new Date()); }
  calDay = '';
  calendarGo(new Date(cursor.getFullYear() + step, cursor.getMonth(), 1));
});

actions.calendar = () => {
  calDay = today().startsWith(monthKey()) ? today() : '';
  drawCalendar();
  calendar.showModal();
};
