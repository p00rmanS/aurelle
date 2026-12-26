'use strict';
// Feedback, the weekly and monthly recap, and a one-time offer to turn reminders on.

// What happened in the last full month (first week of a month) or else the last full week.
function recap(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const monday = d - ((now.getDay() + 6) % 7);
  const monthly = d <= 7;
  const at = (month, day) => iso(new Date(y, month, day));
  const [from, to, beforeFrom, beforeTo] = monthly
    ? [at(m - 1, 1), at(m, 0), at(m - 2, 1), at(m - 1, 0)]
    : [at(m, monday - 7), at(m, monday - 1), at(m, monday - 14), at(m, monday - 8)];
  const between = (a, b) => state.tx.filter((t) => t.date >= a && t.date <= b);
  const tx = between(from, to);
  const listed = depositsBetween(from, to);
  if (!tx.length && !listed) return null;
  const total = sum(tx), prior = sum(between(beforeFrom, beforeTo));
  const [top] = state.categories.map((c) => [c.name, sum(tx.filter((t) => t.cat === c.id))]).sort((a, b) => b[1] - a[1]);
  const pct = prior ? Math.round(((total - prior) / prior) * 100) : null;
  const change = pct === null ? '' : pct === 0 ? ', the same as before' : `, ${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'} than before`;
  return {
    key: `${monthly ? 'm' : 'w'}${from}`,
    title: monthly ? 'Your month in short' : 'Your week in short',
    text: [tx.length ? `You spent ${money(total)}${change}. Most went to ${top[0]}.` : '',
      listed ? `You put ${money(listed)} toward your bucket list.` : ''].filter(Boolean).join(' '),
  };
}

function recapCard() {
  const r = monthKey() === today().slice(0, 7) ? recap() : null;
  if (!r || demo || stored('aurelle.recap') === r.key) return '';
  return `<div class="alert recap"><div><b>${r.title}</b><br>${esc(r.text)}</div>
    <button class="x-inline" data-act="hideRecap" data-key="${r.key}" aria-label="Hide">✕</button></div>`;
}

function ask(html) {
  const box = document.querySelector('#ask');
  box.innerHTML = html;
  if (!box.open) box.showModal();
}
const closeAsk = () => document.querySelector('#ask').close();

// Offered once, right after the first expense, when a reminder is most useful.
function offerReminders() {
  if (demo || stored('aurelle.offered') || !('Notification' in window) || Notification.permission !== 'default') return;
  remember('aurelle.offered', '1');
  ask(`<h3>Saved. Want a reminder?</h3><p class="muted">Aurelle can remind you about bills and logging while it is open.</p>
    <div class="actions"><button class="btn primary" data-act="acceptReminders">Enable reminders</button><button class="btn" data-act="closeAsk">Not now</button></div>`);
}

function feedbackForm() {
  ask(`<h3>Send feedback</h3><label class="field">What was hard, or what is missing?<textarea id="feedback" rows="5" maxlength="1000"></textarea></label>
    <p class="muted">You choose where to send it. Your money records are not included.</p>
    <div class="actions"><button class="btn primary" data-act="sendFeedback">Share</button><button class="btn" data-act="closeAsk">Cancel</button></div>`);
}

// Without a server, the message goes through the phone's share menu, or is copied to paste elsewhere.
async function sendFeedback() {
  const message = document.querySelector('#feedback').value.trim();
  if (!message) return alert('Type your feedback first.');
  const text = `Aurelle feedback: ${message}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      alert('Copied. Paste it into a message to the person who shared Aurelle with you.');
    }
    closeAsk();
  } catch (e) {
    if (e.name !== 'AbortError') alert('Could not share. Please select your text and copy it.');
  }
}
