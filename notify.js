'use strict';
// Reminders for bills and daily logging. Without a server these can only fire while the app is open.
const REMIND = 'aurelle.remind';

const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };
const remindersOn = () => 'Notification' in window && Notification.permission === 'granted' && stored(REMIND) === 'on';

// Unpaid bills that are late, due today or due in the next two days. Automatic bills record themselves.
function billAlerts(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), start = new Date(y, m, now.getDate());
  const alerts = [];
  for (const b of state.bills.filter((x) => !x.auto)) {
    for (const offset of [0, 1]) {
      const due = dueDate(y, m + offset, b.day);
      const days = Math.round((due - start) / 864e5);
      const paid = state.tx.some((t) => t.bill === b.id && t.date.startsWith(iso(due).slice(0, 7)));
      if (paid || days > 2) continue;
      const when = days < 0 ? 'is late' : days === 0 ? 'is due today' : days === 1 ? 'is due tomorrow' : 'is due in 2 days';
      alerts.push(`${b.name} ${when} (${money(b.amount)})`);
      break;
    }
  }
  return alerts;
}

async function show(title, body) {
  const options = { body, icon: 'icon-192.png', tag: title };
  const worker = await navigator.serviceWorker?.getRegistration();
  if (worker) await worker.showNotification(title, options);
  else new Notification(title, options);
}

// Bill and logging reminders show at most once a day; each recap shows only once.
function remind() {
  if (!remindersOn()) return;
  const day = today();
  const once = (kind, title, body, stamp = day) => {
    if (stored(`${REMIND}.${kind}`) === stamp) return;
    remember(`${REMIND}.${kind}`, stamp);
    show(title, body).catch(() => { /* the browser refused to show it */ });
  };
  const summary = recap();
  if (summary) once('recap', summary.title, summary.text, summary.key);
  const bills = billAlerts();
  if (bills.length) once('bills', 'Bills to pay', bills.join('\n'));
  if (new Date().getHours() >= 18 && state.tx.length && !state.tx.some((t) => t.date === day)) {
    once('log', 'Did you spend today?', 'Add it now so your money stays right.');
  }
}

async function toggleReminders() {
  if (remindersOn()) {
    remember(REMIND, 'off');
  } else if (!('Notification' in window)) {
    alert('This browser cannot show notifications. On iPhone, add Aurelle to your Home Screen first.');
  } else if (await Notification.requestPermission() === 'granted') {
    remember(REMIND, 'on');
    remind();
  } else {
    alert('Notifications are blocked. You can allow them in your browser settings.');
  }
  render();
}

setInterval(remind, 15 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (postBills()) save(); remind(); } });
