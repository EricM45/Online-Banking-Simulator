// ── State ──────────────────────────────────────────────────────────────────

const DEMO_USER = { username: 'john_doe', password: 'password123', name: 'John' };

const state = {
  accounts: { checking: 2540.00, savings: 8125.50 },
  transactions: [
    { id: 1, type: 'deposit',  account: 'checking', amount: 500,   desc: 'Initial deposit',    date: new Date(Date.now() - 86400000 * 5) },
    { id: 2, type: 'deposit',  account: 'savings',  amount: 2000,  desc: 'Initial deposit',    date: new Date(Date.now() - 86400000 * 4) },
    { id: 3, type: 'withdraw', account: 'checking', amount: 120.5, desc: 'Grocery store',       date: new Date(Date.now() - 86400000 * 2) },
    { id: 4, type: 'transfer', account: 'checking', amount: 300,   desc: 'Transfer → Savings', date: new Date(Date.now() - 86400000 * 1) },
    { id: 5, type: 'transfer', account: 'savings',  amount: 300,   desc: 'Transfer ← Checking',date: new Date(Date.now() - 86400000 * 1) },
  ],
  nextId: 6,
};

// ── Helpers ────────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function fmtDate(d) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function showMsg(el, text, type) {
  el.textContent = text;
  el.className = `status-msg ${type}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3500);
}

function txIcon(type) {
  const icons = { deposit: '↓', withdraw: '↑', transfer: '⇄' };
  return icons[type] || '•';
}

function addTransaction(type, account, amount, desc) {
  state.transactions.unshift({ id: state.nextId++, type, account, amount, desc, date: new Date() });
}

// ── Render ─────────────────────────────────────────────────────────────────

function renderBalances() {
  $('checking-balance').textContent = fmt(state.accounts.checking);
  $('savings-balance').textContent  = fmt(state.accounts.savings);
}

function buildTxItem(tx) {
  const li = document.createElement('li');
  li.className = 'tx-item';
  const isCredit = tx.type === 'deposit' || (tx.type === 'transfer' && tx.desc.startsWith('Transfer ←'));
  const sign = isCredit ? '+' : '-';
  const amtClass = isCredit ? 'positive' : 'negative';
  li.innerHTML = `
    <div class="tx-icon ${tx.type}">${txIcon(tx.type)}</div>
    <div class="tx-info">
      <div class="tx-desc">${tx.desc}</div>
      <div class="tx-meta">${tx.account.charAt(0).toUpperCase() + tx.account.slice(1)} · ${fmtDate(tx.date)}</div>
    </div>
    <div class="tx-amount ${amtClass}">${sign}${fmt(tx.amount)}</div>
  `;
  return li;
}

function renderRecent() {
  const list = $('recent-list');
  list.innerHTML = '';
  state.transactions.slice(0, 5).forEach(tx => list.appendChild(buildTxItem(tx)));
}

function renderHistory() {
  const filter = $('history-filter').value;
  const list   = $('history-list');
  const empty  = $('history-empty');
  list.innerHTML = '';
  const filtered = filter === 'all'
    ? state.transactions
    : state.transactions.filter(tx => tx.account === filter);
  if (filtered.length === 0) {
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    filtered.forEach(tx => list.appendChild(buildTxItem(tx)));
  }
}

function renderAll() {
  renderBalances();
  renderRecent();
  renderHistory();
}

// ── Navigation ─────────────────────────────────────────────────────────────

function showPanel(id) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  $(id).classList.add('active');
  document.querySelector(`[data-panel="${id}"]`).classList.add('active');
  if (id === 'panel-history') renderHistory();
  if (id === 'panel-overview') renderRecent();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showPanel(btn.dataset.panel));
});

// ── Login ──────────────────────────────────────────────────────────────────

$('login-btn').addEventListener('click', () => {
  const user = $('login-user').value.trim();
  const pass = $('login-pass').value;
  const err  = $('login-error');

  if (user === DEMO_USER.username && pass === DEMO_USER.password) {
    $('login-screen').classList.remove('active');
    $('dashboard-screen').classList.add('active');
    $('greeting-name').textContent = DEMO_USER.name;
    renderAll();
  } else {
    err.textContent = 'Invalid username or password.';
    err.classList.remove('hidden');
  }
});

$('login-pass').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('login-btn').click();
});

// ── Logout ─────────────────────────────────────────────────────────────────

$('logout-btn').addEventListener('click', () => {
  $('dashboard-screen').classList.remove('active');
  $('login-screen').classList.add('active');
  $('login-user').value = '';
  $('login-pass').value = '';
  $('login-error').classList.add('hidden');
});

// ── Deposit ────────────────────────────────────────────────────────────────

$('deposit-btn').addEventListener('click', () => {
  const account = $('deposit-account').value;
  const amount  = parseFloat($('deposit-amount').value);
  const msg     = $('deposit-msg');

  if (!amount || amount <= 0) return showMsg(msg, 'Please enter a valid amount.', 'error');

  state.accounts[account] += amount;
  addTransaction('deposit', account, amount, `Deposit to ${account.charAt(0).toUpperCase() + account.slice(1)}`);
  renderAll();
  $('deposit-amount').value = '';
  showMsg(msg, `${fmt(amount)} deposited to your ${account} account.`, 'success');
});

// ── Withdraw ───────────────────────────────────────────────────────────────

$('withdraw-btn').addEventListener('click', () => {
  const account = $('withdraw-account').value;
  const amount  = parseFloat($('withdraw-amount').value);
  const msg     = $('withdraw-msg');

  if (!amount || amount <= 0) return showMsg(msg, 'Please enter a valid amount.', 'error');
  if (amount > state.accounts[account]) return showMsg(msg, 'Insufficient funds.', 'error');

  state.accounts[account] -= amount;
  addTransaction('withdraw', account, amount, `Withdrawal from ${account.charAt(0).toUpperCase() + account.slice(1)}`);
  renderAll();
  $('withdraw-amount').value = '';
  showMsg(msg, `${fmt(amount)} withdrawn from your ${account} account.`, 'success');
});

// ── Transfer ───────────────────────────────────────────────────────────────

$('transfer-btn').addEventListener('click', () => {
  const from   = $('transfer-from').value;
  const to     = $('transfer-to').value;
  const amount = parseFloat($('transfer-amount').value);
  const msg    = $('transfer-msg');

  if (from === to) return showMsg(msg, 'Please select two different accounts.', 'error');
  if (!amount || amount <= 0) return showMsg(msg, 'Please enter a valid amount.', 'error');
  if (amount > state.accounts[from]) return showMsg(msg, 'Insufficient funds.', 'error');

  state.accounts[from] -= amount;
  state.accounts[to]   += amount;

  const fromLabel = from.charAt(0).toUpperCase() + from.slice(1);
  const toLabel   = to.charAt(0).toUpperCase() + to.slice(1);
  addTransaction('transfer', from, amount, `Transfer → ${toLabel}`);
  addTransaction('transfer', to,   amount, `Transfer ← ${fromLabel}`);
  renderAll();
  $('transfer-amount').value = '';
  showMsg(msg, `${fmt(amount)} transferred from ${fromLabel} to ${toLabel}.`, 'success');
});

// ── History filter ─────────────────────────────────────────────────────────

$('history-filter').addEventListener('change', renderHistory);
