'use strict';
// Bucket List: things being saved for, each shown as a jar that fills up.

const IDEAS = ['Emergency fund', 'Trip to Japan', 'New phone', 'Motorcycle', 'House down payment', 'Wedding', 'Concert', 'Start a business'];
const depositsBetween = (from, to) => sum(state.deposits.filter((d) => d.date >= from && d.date <= to));

// Things people commonly save for, by category, with other words they might type.
const DREAMS = {
  Popular: ['Emergency fund', 'New phone', 'Trip to Japan', 'House down payment', 'Engagement ring', 'Wedding', 'Motorcycle', 'Car', 'Start a business', 'Concert'].map((n) => [n, '']),
  'Security': [['Emergency fund', 'ipon rainy day'], ['Tuition', 'school college matrikula'], ['Health check-up', 'hospital medical'], ['Dental braces', 'dentist teeth'], ['Eye glasses or LASIK', 'salamin eyes'], ['Christmas fund', 'pasko aguinaldo'], ['Retirement', 'pension'], ['Insurance premium', 'life health'], ['Family emergency', ''], ['Pet care', 'vet dog cat'], ['Debt payoff', 'utang loan'], ['Moving out', 'lipat'], ['Legal and documents', 'passport visa papers'], ['Board exam review', 'reviewer prc']],
  'Travel': [['Trip to Japan', 'tokyo osaka'], ['Trip to Korea', 'seoul'], ['Trip to Hong Kong', 'disneyland'], ['Trip to Singapore', ''], ['Trip to Taiwan', 'taipei'], ['Trip to Thailand', 'bangkok phuket'], ['Trip to Vietnam', 'danang hanoi'], ['Trip to Bali', 'indonesia'], ['Trip to China', 'shanghai beijing'], ['Trip to Dubai', 'uae'], ['Trip to Australia', 'sydney melbourne'], ['Trip to USA', 'america'], ['Trip to Canada', ''], ['Europe trip', 'paris italy schengen'], ['Boracay', 'beach'], ['Palawan', 'el nido coron'], ['Siargao', 'surf'], ['Bohol', 'chocolate hills panglao'], ['Cebu', 'oslob moalboal'], ['Baguio', ''], ['Batanes', ''], ['Sagada', ''], ['La Union', 'elyu surf'], ['Davao', ''], ['Plane ticket', 'flight'], ['Cruise', 'ship'], ['Staycation', 'hotel'], ['Road trip', '']],
  'Home': [['House down payment', 'bahay lot'], ['Condo', 'unit'], ['Lot', 'lupa land'], ['Home renovation', 'repair paint'], ['Aircon', 'cooling'], ['Refrigerator', 'ref fridge'], ['Washing machine', 'laundry'], ['Television', 'tv'], ['Furniture', 'sofa table'], ['Bed and mattress', 'kama'], ['Kitchen upgrade', 'stove oven'], ['Solar panels', ''], ['Water heater', 'shower'], ['CCTV and security', 'camera'], ['Gate or fence', ''], ['Roof repair', 'bubong']],
  'Gadgets and wheels': [['New phone', 'iphone android samsung'], ['Laptop', 'computer macbook'], ['Desktop PC', 'computer gaming'], ['Tablet', 'ipad'], ['Gaming console', 'playstation ps5 switch xbox'], ['Camera', 'gopro dslr'], ['Drone', ''], ['Headphones', 'earphones airpods'], ['Smartwatch', 'watch'], ['Motorcycle', 'motor scooter'], ['Car', 'sasakyan kotse'], ['Bicycle', 'bike'], ['E-bike', 'ebike'], ['Car repair', 'maintenance'], ['Driving lessons and license', 'lto']],
  'Family and milestones': [['Wedding', 'kasal'], ['Engagement ring', 'proposal'], ['Honeymoon', ''], ['Baby', 'birth newborn panganganak'], ['Christening', 'binyag'], ['Debut', '18th birthday'], ['Birthday party', 'handaan'], ['Graduation', ''], ['Anniversary', ''], ['Family vacation', 'outing'], ['Gift for parents', 'nanay tatay mama papa'], ['Parents allowance fund', 'sustento'], ['Kids education', 'anak school'], ['Fiesta or reunion', '']],
  'Experiences': [['Concert', 'tickets kpop'], ['Music festival', ''], ['Ski trip', 'skiing snow'], ['Special dinner', 'restaurant date'], ['Skydiving', ''], ['Diving course', 'scuba freediving'], ['Surf lessons', ''], ['Hike Mt. Pulag', 'mountain'], ['Marathon', 'running'], ['Gym membership', 'fitness workout'], ['Sports gear', 'basketball badminton pickleball'], ['Theme park', 'enchanted kingdom disneyland'], ['Cooking class', 'baking'], ['Language course', 'japanese korean english'], ['Music lessons', 'guitar piano'], ['Online course', 'training certification']],
  'Style and hobbies': [['New shoes', 'sneakers sapatos'], ['Bag', ''], ['Watch', 'relo'], ['Jewelry or gold', 'alahas ginto'], ['Skincare and beauty', 'derma salon'], ['Tattoo', ''], ['Wardrobe refresh', 'clothes damit'], ['Collectibles', 'toys figures cards'], ['Aquarium', 'fish'], ['Garden and plants', 'plantita'], ['Art supplies', 'drawing'], ['Instrument', 'guitar keyboard']],
  'Business and investing': [['Start a business', 'negosyo capital puhunan'], ['Sari-sari store', 'tindahan'], ['Online shop', 'reselling'], ['Food cart', 'franchise'], ['Milk tea or coffee shop', 'cafe'], ['Carinderia', 'eatery food'], ['Laundry shop', ''], ['Water refilling station', ''], ['Piso WiFi', ''], ['Farm or livestock', 'manok baboy'], ['Delivery motorcycle', 'rider'], ['Work equipment', 'va freelance setup'], ['Investment fund', 'stocks uitf'], ['Pag-IBIG MP2', 'savings'], ['Cryptocurrency fund', 'crypto']],
};

// What to put in, and how often, to reach a dream by its date.
function dreamPlan(g) {
  const left = g.target - g.saved;
  if (left <= 0) return { text: 'Reached. Well done.' };
  if (!g.date) return { text: `${money(left)} to go` };
  if (g.date < today()) return { text: `${money(left)} to go. Your date passed, so pick a new one.` };
  const main = mainSource();
  const tomorrow = iso(addDays(new Date(), 1));
  // Paid on a schedule: split over the paydays left. Otherwise split by week.
  const paydaysLeft = main ? scheduleDates(main, tomorrow, g.date).length : 0;
  if (main && !paydaysLeft) return { amount: left, text: `${money(left)} to go by ${shortDate(g.date)}, with no payday before then` };
  const times = paydaysLeft || Math.max(1, Math.ceil(daysBetween(parseDate(today()), parseDate(g.date)) / 7));
  const amount = Math.min(left, Math.ceil(left / times / 100) * 100);
  return { amount, text: `Put in ${money(amount)} each ${main ? 'payday' : 'week'} to reach it by ${shortDate(g.date)}` };
}

function jar(g) {
  const part = g.target ? Math.min(1, g.saved / g.target) : 0;
  const body = 'M12 14h24a6 6 0 0 1 6 6v30a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V20a6 6 0 0 1 6-6Z';
  return `<svg class="jar" viewBox="0 0 48 62" aria-hidden="true"><clipPath id="jar-${g.id}"><path d="${body}"/></clipPath>
    <rect x="0" y="${58 - 44 * part}" width="48" height="${44 * part}" fill="var(--gold)" clip-path="url(#jar-${g.id})"/>
    <path d="${body}" fill="none" stroke="var(--soft)" stroke-width="2"/><rect x="12" y="4" width="24" height="7" rx="2" fill="none" stroke="var(--soft)" stroke-width="2"/></svg>`;
}

// The list at a glance on Home, under what can be spent today.
function dreamsGlance() {
  if (!state.goals.length) return '';
  const rows = state.goals.map((g) => `<button class="row" data-act="open" data-view="goals">${jar(g)}<div>${esc(g.name)}
    <small>${money(g.saved)} of ${money(g.target)}</small><div class="bar"><i style="width:${g.target ? Math.min(100, (g.saved / g.target) * 100) : 0}%"></i></div></div></button>`);
  return `<h2>Bucket List</h2><div class="card glance">${rows.slice(0, 3).join('')}${rows.length > 3 ? `<button class="row" data-act="open" data-view="goals">See all ${rows.length}</button>` : ''}</div>`;
}

function dreamsView() {
  const cards = state.goals.map((g) => `<div class="card pad dream">
    <div class="dream-top">${jar(g)}<div><strong>${esc(g.name)}</strong>
      <small>${money(g.saved)} of ${money(g.target)} · ${g.target ? Math.min(100, Math.floor((g.saved / g.target) * 100)) : 0}%</small>
      <small>${dreamPlan(g).text}</small></div></div>
    <div class="actions"><button class="btn primary" data-act="save" data-id="${g.id}">Add money</button><button class="btn" data-act="goal" data-id="${g.id}">Edit</button></div></div>`).join('');
  const start = `<div class="card pad"><strong>What are you saving for?</strong><p class="muted">Pick one or make your own.</p>
    <div class="actions">${IDEAS.map((name) => `<button class="btn" data-act="goal" data-name="${name}">${name}</button>`).join('')}</div></div>`;
  return `<h1 class="title">Bucket List</h1>${cards || start}<div class="actions"><button class="btn" data-act="goal">Add to list</button></div>`;
}

function dreamSheet(g, name = '') {
  sheet(g ? 'Edit item' : 'Add to your list',
    field('What is on your list?', 'name', g?.name ?? name, 'required maxlength="80"') + amountField('How much does it cost?', 'target', g?.target) +
    field('When do you want it? (you can skip this)', 'date', g?.date, 'type="date"') + amountField('Already saved', 'saved', g?.saved),
    (d) => {
      if (toMinor(d.target) <= 0) return 'Type how much it costs.';
      upsert(state.goals, { id: g?.id || uid(), name: d.name.trim(), target: toMinor(d.target), saved: toMinor(d.saved), date: d.date });
      tab = 'goals';
    }, g && (() => { remove('goals', g.id); state.deposits = state.deposits.filter((x) => x.goal !== g.id); }));
  if (!g) suggest('name', DREAMS);
}

function depositSheet(id) {
  if (!state.goals.length) return dreamSheet();
  const chosen = state.goals.find((g) => g.id === id) || state.goals[0];
  sheet('Save to bucket list',
    select('What are you saving for?', 'goal', Object.fromEntries(state.goals.map((g) => [g.id, esc(g.name)])), chosen.id) +
    amountField('How much?', 'amount', dreamPlan(chosen).amount, 'amount') + '<p class="muted">Set this money aside. It comes out of what you can spend.</p>',
    (d) => {
      const amount = toMinor(d.amount);
      if (amount <= 0) return 'Type how much you are saving.';
      const g = state.goals.find((x) => x.id === d.goal);
      g.saved += amount;
      state.deposits.push({ id: uid(), goal: g.id, amount, date: today() });
    });
}

function takeBack(id) {
  const d = state.deposits.find((x) => x.id === id);
  const g = state.goals.find((x) => x.id === d.goal);
  if (!confirm(`Take ${money(d.amount)} back out of ${g?.name || 'this item'}?`)) return;
  if (g) g.saved = Math.max(0, g.saved - d.amount);
  remove('deposits', id);
  save();
}
