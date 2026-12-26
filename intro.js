'use strict';
// Loading screen, swipe-through intro, and the sign up / log in popup.
(() => {
  const SEEN = 'aurelle.seen';
  const seen = () => { try { return localStorage.getItem(SEEN); } catch { return null; } };
  const hasData = () => state.tx.length || state.bills.length || Object.keys(state.plans).length;

  const SLIDES = [
    ['money', 'Tell us your money', 'Type how much money you get each month.'],
    ['add', 'Tap when you spend', 'Press the big + button, type the amount, choose what it was for.'],
    ['left', 'See what is left', 'Aurelle shows how much you can still spend today.'],
  ];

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
      <div class="stack"><button class="cta" data-intro="signup">Sign up <span aria-hidden="true">→</span></button>
      <button class="cta light" data-intro="login">Log in <span aria-hidden="true">→</span></button>
      <button class="link" data-intro="guest">Continue as guest</button></div></div>`;
  }

  function slides() {
    root.innerHTML = `<button class="link skip" data-intro="skip">Skip</button>
      <div class="track">${SLIDES.map(([icon, title, text]) => `<section><div class="badge">${pic(icon)}</div><h2>${title}</h2><p>${text}</p></section>`).join('')}</div>
      <div class="dots" aria-hidden="true">${SLIDES.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
      <div class="stack"><button class="cta" data-intro="next">Next <span aria-hidden="true">→</span></button></div>`;
    const track = root.querySelector('.track');
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      root.querySelectorAll('.dots i').forEach((dot, n) => dot.classList.toggle('on', n === i));
      root.querySelector('[data-intro=next]').firstChild.textContent = i === SLIDES.length - 1 ? 'Get started ' : 'Next ';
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
      <div class="stack"><button class="cta" disabled>${signup ? 'Sign up' : 'Log in'} <span aria-hidden="true">→</span></button>
      <button class="cta light" data-intro="guest">Continue as guest <span aria-hidden="true">→</span></button></div>`;
    popup.showModal();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-intro]');
    if (!el) return;
    const what = el.dataset.intro;
    if (what === 'signup' || what === 'login') account(what);
    if (what === 'dismiss') popup.close();
    if (what === 'guest') close();
    if (what === 'skip') welcome();
    if (what === 'next') {
      const track = root.querySelector('.track');
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i >= SLIDES.length - 1) welcome();
      else track.scrollTo({ left: (i + 1) * track.clientWidth, behavior: 'smooth' });
    }
    if (what === 'replay') { root.hidden = false; document.body.classList.add('locked'); slides(); }
  });

  document.body.classList.add('locked');
  setTimeout(() => {
    if (seen() || hasData()) { root.hidden = true; document.body.classList.remove('locked'); }
    else slides();
  }, 1200);
})();
