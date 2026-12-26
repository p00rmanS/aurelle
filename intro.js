'use strict';
// Loading screen, swipe-through intro, and the sign up / log in popup.
(() => {
  const SEEN = 'aurelle.seen';
  const seen = () => { try { return localStorage.getItem(SEEN); } catch { return null; } };
  const hasData = () => state.tx.length || state.bills.length || Object.keys(state.plans).length || state.sources.length || state.received.length || state.wallets.length || state.debts.length || state.mode;

  const SLIDES = [
    ['money', 'Tell us your money', 'Type how much money you get each month.'],
    ['add', 'Tap when you spend', 'Press the + button, type the amount, choose what it was for.'],
    ['left', 'See what is left', 'Aurelle shows how much you can still spend today.'],
  ];

  // A small tutorial over the home screen: shown once, replayable from Settings.
  const TOURED = 'aurelle.toured';
  const STEPS = [
    ['money', 'Welcome to Aurelle', 'It helps you see where your money goes. Start with “Edit plan” under your chart and type the money you get.'],
    ['add', 'Write down spending', 'Bought something? Tap +, pick what it was, and type the amount.'],
    ['c6', 'Read your chart', 'Home shows your spending. Tap Daily, Weekly or Monthly, then tap a bar.'],
    ['left', 'Stay on track', 'Add your bills and Aurelle keeps that money aside, so you know what you can spend.'],
  ];
  const tourBox = document.querySelector('#tour');
  let step = 0;
  function tour() {
    const [icon, title, text] = STEPS[step];
    const last = step === STEPS.length - 1;
    tourBox.innerHTML = `<button class="x" data-intro="tour-end" aria-label="Close">✕</button>
      <div class="badge small">${pic(icon)}</div><h2>${title}</h2><p>${text}</p>
      <div class="dots" aria-hidden="true">${STEPS.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-actions">${step ? '<button class="btn" data-intro="tour-back">Back</button>' : '<button class="btn" data-intro="tour-end">Skip</button>'}
      <button class="btn primary" data-intro="${last ? (totalIncome() || state.mode ? 'tour-end' : 'tour-income') : 'tour-next'}">${last ? (totalIncome() || state.mode ? 'Got it' : 'Add my income') : 'Next'}</button></div>`;
    if (!tourBox.open) tourBox.showModal();
  }
  function startTour() { step = 0; tour(); }
  tourBox.addEventListener('close', () => { try { localStorage.setItem(TOURED, '1'); } catch { /* storage unavailable */ } });
  const offerTour = () => {
    let done = null;
    try { done = localStorage.getItem(TOURED); } catch { /* storage unavailable */ }
    if (!done) startTour();
  };

  const root = document.querySelector('#intro');
  const popup = document.querySelector('#account');
  const close = () => {
    try { localStorage.setItem(SEEN, '1'); } catch { /* storage unavailable */ }
    popup.close();
    root.hidden = true;
    document.body.classList.remove('locked');
  };

  function welcome() {
    root.innerHTML = `<div class="welcome"><img src="icon.svg" alt="" width="96" height="96"><h1>Aurelle</h1>
      <p>Your money, made simple.</p>
      <div class="stack"><button class="cta" data-intro="signup">Sign up</button>
      <button class="cta light" data-intro="login">Log in</button>
      <button class="link" data-intro="guest">Continue as guest</button></div></div>`;
  }

  function slides() {
    root.innerHTML = `<button class="link skip" data-intro="skip">Skip</button>
      <div class="track">${SLIDES.map(([icon, title, text]) => `<section><div class="badge">${pic(icon)}</div><h2>${title}</h2><p>${text}</p></section>`).join('')}</div>
      <div class="dots" aria-hidden="true">${SLIDES.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
      <div class="stack"><button class="cta" data-intro="next">Next</button></div>`;
    const track = root.querySelector('.track');
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      root.querySelectorAll('.dots i').forEach((dot, n) => dot.classList.toggle('on', n === i));
      root.querySelector('[data-intro=next]').textContent = i === SLIDES.length - 1 ? 'Get started' : 'Next';
    });
  }

  // Accounts need a server, which does not exist yet: the fields stay disabled so nothing is collected.
  function account(mode) {
    const signup = mode === 'signup';
    popup.innerHTML = `<button class="x" data-intro="dismiss" aria-label="Close">✕</button>
      <h2>${signup ? 'Join Aurelle' : 'Welcome back'}</h2>
      <p class="soon">Accounts are coming soon. For now, use Aurelle as a guest. Your money list stays on this device.</p>
      <label class="field">Email<input type="email" disabled></label>
      <label class="field">Password<input type="password" disabled></label>
      <div class="stack"><button class="cta" disabled>${signup ? 'Sign up' : 'Log in'}</button>
      <button class="cta light" data-intro="guest">Continue as guest</button></div>`;
    popup.showModal();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-intro]');
    if (!el) return;
    const what = el.dataset.intro;
    if (what === 'signup' || what === 'login') account(what);
    if (what === 'dismiss') popup.close();
    if (what === 'guest') { const first = !root.hidden; close(); if (first) offerTour(); }
    if (what === 'tour-next') { step++; tour(); }
    if (what === 'tour-back') { step--; tour(); }
    if (what === 'tour-end') tourBox.close();
    if (what === 'tour-income') { tourBox.close(); actions.plan(); }
    if (what === 'skip') welcome();
    if (what === 'next') {
      const track = root.querySelector('.track');
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i >= SLIDES.length - 1) welcome();
      else track.scrollTo({ left: (i + 1) * track.clientWidth, behavior: 'smooth' });
    }
    if (what === 'replay') { tab = 'home'; render(); window.scrollTo(0, 0); startTour(); }
  });

  document.body.classList.add('locked');
  setTimeout(() => {
    if (seen() || hasData()) { root.hidden = true; document.body.classList.remove('locked'); offerTour(); }
    else slides();
  }, 1200);
})();
