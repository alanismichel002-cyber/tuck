// Payday Plan screen. All math lives in tuck-core.js (TuckCore).
(async function () {
  var C = window.TuckCore;
  var LOCAL_KEY = 'tuck-plan-v1';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('plan-form'), msg = $('form-msg');
  var user = await getUser();
  var holidaysList = [];
  var holidayStatus = '';

  // ---------- storage ----------
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeLocal(plan) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(plan)); } catch (e) { /* private mode */ }
  }
  async function loadPlan() {
    if (user && sb) {
      var res = await sb.from('budgets').select('data').eq('user_id', user.id).maybeSingle();
      if (!res.error && res.data) return { plan: res.data.data, where: 'account' };
      var local = readLocal();
      if (local) return { plan: local, where: 'device' };
      return { plan: null, where: 'account' };
    }
    return { plan: readLocal(), where: 'device' };
  }
  async function savePlan(plan) {
    writeLocal(plan);
    if (user && sb) {
      var res = await sb.from('budgets').upsert({ user_id: user.id, data: plan, updated_at: new Date().toISOString() });
      if (res.error) return 'Saved on this device. Could not save to your account: ' + res.error.message;
      return 'Saved to your account.';
    }
    return 'Saved on this device. Log in to keep it on every device.';
  }

  // ---------- holidays (Nager.Date) ----------
  async function holidaysFor(year) {
    var key = 'tuck-holidays-' + year;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { /* ignore */ }
    if (cached && Date.now() - cached.at < 30 * 86400000) return cached.list;
    try {
      var r = await fetch('https://date.nager.at/api/v3/PublicHolidays/' + year + '/US');
      if (!r.ok) throw new Error(r.status);
      var list = await r.json();
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), list: list })); } catch (e) { /* ignore */ }
      return list;
    } catch (e) {
      if (cached) return cached.list;
      throw e;
    }
  }
  async function loadHolidays(today) {
    var y = Number(today.slice(0, 4));
    var years = [y];
    if (Number(today.slice(5, 7)) >= 11) years.push(y + 1); // paydays near New Year
    try {
      var lists = await Promise.all(years.map(holidaysFor));
      holidaysList = [].concat.apply([], lists);
      holidayStatus = 'Bank holidays from Nager.Date (' + years.join(' and ') + ').';
    } catch (e) {
      holidaysList = [];
      holidayStatus = 'Holiday data unavailable right now, so only weekends move your payday.';
    }
  }

  // ---------- form <-> plan ----------
  function money2(c) { return (c / 100).toFixed(2); }
  function billRow(b) {
    var row = document.createElement('div');
    row.className = 'row-item';
    row.innerHTML =
      '<label class="sr">Bill name<input class="b-name" maxlength="40" placeholder="Rent" autocomplete="off"></label>' +
      '<label class="sr">Amount<input class="b-amt" inputmode="decimal" placeholder="0.00"></label>' +
      '<label class="sr">Due day<input class="b-day" inputmode="numeric" placeholder="1-31" maxlength="2"></label>' +
      '<button type="button" class="icon-btn" aria-label="Remove bill">×</button>';
    row.querySelector('.b-name').value = b ? b.name : '';
    row.querySelector('.b-amt').value = b ? money2(b.cents) : '';
    row.querySelector('.b-day').value = b ? b.dueDay : '';
    row.querySelector('button').addEventListener('click', function () { row.remove(); });
    return row;
  }
  function nestRow(n) {
    var row = document.createElement('div');
    row.className = 'row-item';
    row.innerHTML =
      '<label class="sr">Nest name<input class="n-name" maxlength="40" placeholder="Emergency fund" autocomplete="off"></label>' +
      '<label class="sr">Saved so far<input class="n-saved" inputmode="decimal" placeholder="Saved"></label>' +
      '<label class="sr">Goal<input class="n-target" inputmode="decimal" placeholder="Goal"></label>' +
      '<button type="button" class="icon-btn" aria-label="Remove nest">×</button>';
    row.querySelector('.n-name').value = n ? n.name : '';
    row.querySelector('.n-saved').value = n ? money2(n.savedCents) : '';
    row.querySelector('.n-target').value = n ? money2(n.targetCents) : '';
    row.querySelector('button').addEventListener('click', function () { row.remove(); });
    return row;
  }
  function fillForm(p) {
    $('balance').value = p ? money2(p.balanceCents) : '';
    $('paycheck').value = p ? money2(p.paycheckCents) : '';
    $('frequency').value = p ? p.frequency : 'biweekly';
    $('payday').value = p ? p.anchorPayday : '';
    $('tuck').value = p ? String(p.tuckPercent || 0) : '10';
    $('bills').innerHTML = '';
    $('nests').innerHTML = '';
    ((p && p.bills) || []).forEach(function (b) { $('bills').appendChild(billRow(b)); });
    ((p && p.nests) || []).forEach(function (n) { $('nests').appendChild(nestRow(n)); });
    if (!p) { $('bills').appendChild(billRow()); $('nests').appendChild(nestRow()); }
  }
  function readForm() {
    var errors = [];
    var plan = {
      version: 1,
      balanceCents: C.toCents($('balance').value),
      paycheckCents: C.toCents($('paycheck').value),
      frequency: $('frequency').value,
      anchorPayday: $('payday').value,
      tuckPercent: Number($('tuck').value || 0),
      bills: [], nests: []
    };
    if (plan.balanceCents === null) errors.push('Enter your checking balance, like 250 or 250.75.');
    if (plan.paycheckCents === null) errors.push('Enter your take-home pay for one paycheck.');
    document.querySelectorAll('#bills .row-item').forEach(function (r, i) {
      var name = r.querySelector('.b-name').value.trim(), amt = r.querySelector('.b-amt').value.trim(), day = r.querySelector('.b-day').value.trim();
      if (!name && !amt && !day) return;
      var cents = C.toCents(amt), d = Number(day);
      if (!name || cents === null || cents < 0 || !(d >= 1 && d <= 31) || String(d) !== String(Number(day))) {
        errors.push('Bill ' + (i + 1) + ': add a name, an amount, and the day of the month it is due (1-31).');
      } else plan.bills.push({ name: name, cents: cents, dueDay: d });
    });
    document.querySelectorAll('#nests .row-item').forEach(function (r, i) {
      var name = r.querySelector('.n-name').value.trim(), s = r.querySelector('.n-saved').value.trim(), t = r.querySelector('.n-target').value.trim();
      if (!name && !s && !t) return;
      var sc = C.toCents(s || '0'), tc = C.toCents(t);
      if (!name || sc === null || tc === null || tc <= 0) errors.push('Nest ' + (i + 1) + ': add a name and a goal amount.');
      else plan.nests.push({ name: name, savedCents: sc, targetCents: tc });
    });
    if (!errors.length) errors = C.validatePlan(plan);
    return { plan: plan, errors: errors };
  }

  // ---------- render ----------
  var fmtDay = function (s) {
    var d = C.parseDate(s);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  };
  function li(text, sub) {
    var el = document.createElement('li');
    var a = document.createElement('span'); a.textContent = text; el.appendChild(a);
    if (sub) { var b = document.createElement('span'); b.className = 'muted'; b.textContent = sub; el.appendChild(b); }
    return el;
  }
  function render(plan) {
    var today = C.todayLocal();
    var bank = C.bankHolidaySet(holidaysList);
    $('holiday-status').textContent = holidayStatus;
    if (!plan) { $('results').hidden = true; $('empty').hidden = false; return; }
    var r = C.computePlan(plan, today, bank);
    if (!r.ok) { $('results').hidden = true; $('empty').hidden = false; return; }
    $('empty').hidden = true;
    $('results').hidden = false;

    $('safe').textContent = C.money(r.safeToSpendTodayCents);
    var days = r.daysUntilPayday;
    $('payday-line').textContent = 'Payday ' + fmtDay(r.deposit.date) + ' · ' + (days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in ' + days + ' days');
    var why = $('payday-why');
    if (r.deposit.moved) {
      var name = r.deposit.reason === 'holiday' ? (C.holidayName(holidaysList, r.deposit.scheduled) || 'a bank holiday') : 'a weekend';
      why.textContent = 'Your payday is ' + fmtDay(r.deposit.scheduled) + ', which is ' + name + ', so the deposit usually arrives ' + fmtDay(r.deposit.date) + '.';
      why.hidden = false;
    } else why.hidden = true;
    $('set-aside').textContent = r.billsBeforePaydayCents
      ? C.money(r.billsBeforePaydayCents) + ' for bills before payday is already set aside.'
      : 'No bills are due before payday.';
    var short = $('shortfall');
    if (r.shortfallCents > 0) {
      short.textContent = 'Heads up: bills before payday are ' + C.money(r.shortfallCents) + ' more than your balance. Cover the soonest bill first, and call the company if you need a few extra days.';
      short.hidden = false;
    } else short.hidden = true;

    // Payday split
    var s = r.split, total = Math.max(1, plan.paycheckCents);
    $('split-bills').textContent = C.money(s.billsCents);
    $('split-tuck').textContent = C.money(s.tuckCents);
    $('split-spend').textContent = C.money(s.spendingCents);
    $('bar-bills').style.width = Math.min(100, s.billsCents * 100 / total) + '%';
    $('bar-tuck').style.width = Math.min(100, s.tuckCents * 100 / total) + '%';
    $('split-note').textContent = s.overCommitted
      ? 'Bills and Auto-Tuck add up to more than one paycheck. Try a lower Auto-Tuck for this payday.'
      : 'From your next ' + C.money(plan.paycheckCents) + ' paycheck.';

    // Bill Radar
    var radar = $('radar'); radar.innerHTML = '';
    if (!r.radar.length) radar.appendChild(li('Nothing due in the next 14 days.'));
    r.radar.forEach(function (b) {
      var d = C.daysBetween(today, b.date);
      radar.appendChild(li(b.name + ' · ' + C.money(b.cents), d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : 'due ' + fmtDay(b.date)));
    });

    // Nests
    var nests = $('nest-list'); nests.innerHTML = '';
    if (!r.nests.length) nests.appendChild(li('Add a Nest below, like an emergency fund.'));
    r.nests.forEach(function (n) {
      var el = li(n.name, C.money(n.savedCents) + ' of ' + C.money(n.targetCents));
      var bar = document.createElement('div'); bar.className = 'bar'; bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuenow', n.percent); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
      bar.setAttribute('aria-label', n.name + ' ' + n.percent + '%');
      var fill = document.createElement('i'); fill.style.width = n.percent + '%'; bar.appendChild(fill);
      el.appendChild(bar);
      nests.appendChild(el);
    });
  }

  // ---------- wire up ----------
  $('add-bill').addEventListener('click', function () { $('bills').appendChild(billRow()); });
  $('add-nest').addEventListener('click', function () { $('nests').appendChild(nestRow()); });
  $('demo').addEventListener('click', function () {
    var today = C.todayLocal();
    fillForm({
      balanceCents: 48250, paycheckCents: 118000, frequency: 'biweekly', anchorPayday: C.addDays(today, 3), tuckPercent: 10,
      bills: [{ name: 'Rent', cents: 85000, dueDay: 1 }, { name: 'Phone', cents: 4500, dueDay: 18 }, { name: 'Streaming', cents: 1599, dueDay: 22 }],
      nests: [{ name: 'Emergency fund', savedCents: 34000, targetCents: 100000 }, { name: 'Spring break', savedCents: 21500, targetCents: 60000 }]
    });
    showMsg(msg, 'Sample numbers filled in. Change anything, then press Save my plan.', 'ok');
  });
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var r = readForm();
    if (r.errors.length) { showMsg(msg, r.errors[0], 'error'); return; }
    $('save').disabled = true;
    var where = await savePlan(r.plan);
    $('save').disabled = false;
    render(r.plan);
    showMsg(msg, where, 'ok');
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  $('signed-in-note').textContent = user
    ? 'Signed in: your plan is saved to your account.'
    : 'Not signed in: your plan stays on this device.';

  var loaded = await loadPlan();
  await loadHolidays(C.todayLocal());
  fillForm(loaded.plan);
  $('setup').open = !loaded.plan;
  render(loaded.plan);
})();
