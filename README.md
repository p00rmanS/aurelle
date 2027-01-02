# Aurelle

A private budget tracker web app. No accounts, no server, works offline, installable.

## Run it

    python -m http.server 5173 --bind 127.0.0.1 --directory aurelle

Run that from the folder that contains `aurelle`, then open http://localhost:5173.

## Files

- `index.html`, `styles.css`, `app.js`: the app
- `intro.js`: loading screen, intro slides and the sign up / log in popup (accounts not built yet)
- `notify.js`: bill and daily reminders (only while the app is open)
- `insights.js`: feedback sharing, weekly and monthly recap, reminder offer
- `pay.js`: pay schedules, money received, and the amount for today
- `dreams.js`: the bucket list, its jars and money set aside
- `demo.js`: sample data to look around in, never saved
- `wallets.js`: where the money sits
- `utang.js`: money lent and borrowed
- `calendar.js`: the drop-down calendar under the month
- `forecast.js`: Needs attention and the money forecast
- `logos/`: website icons of e-wallets and banks (their trademarks)
- `manifest.json`, `sw.js`, icons: install and offline support

## Put it online

Upload this folder to any static host with HTTPS (Netlify, Vercel, Cloudflare Pages, GitHub Pages).

## Data

Everything is kept in the browser's local storage. Use Settings > Export backup to keep a copy.

## Credit

Feature ideas inspired by the Pearl template in github.com/bryllim/swiftui-app-templates (MIT). The code here is written from scratch.
