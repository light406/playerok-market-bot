const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor?.("#000000");
  tg.setBackgroundColor?.("#000000");
}

const state = {
  initData: tg?.initData || "",
  user: null,
  rates: { ton_rub: 80.81, stars_per_ton: 47.619 },
  depositWallet: "",
  activeTab: "market",
  market: {
    currency: "TON",
    sort: "price_asc",
    collection: "all",
    lots: [],
    collections: [],
  },
  offers: { segment: "sent", sent: [], incoming: [] },
  top: { segment: "deals", deals: [], buyers: [] },
  balance: { ton: 0, rub: 0, memo: "", history: [], swapFrom: "TON" },
  profile: { segment: "inventory", my_gifts: [], listed_gifts: [], favorites: [] },
};

const TAB_TITLES = {
  market: "Витрина",
  offers: "Офферы",
  top: "Топ",
  balance: "Баланс",
  profile: "Профиль",
};

function fmtNum(n) {
  return Number(n).toLocaleString("ru-RU", { maximumFractionDigits: 2 });
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
}

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    "X-Telegram-Init-Data": state.initData,
    ...(options.headers || {}),
  };
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Ошибка запроса");
  }
  return data;
}

function giftSvg(iconType) {
  const svgs = {
    snake_gold: `<svg viewBox="0 0 64 64" width="54" height="54"><circle cx="32" cy="24" r="14" fill="#ffd15c"/><path d="M22 22c0-7 20-7 20 0s-6 12-10 12-10-5-10-12z" fill="#ffae34"/><rect x="14" y="38" width="36" height="16" rx="8" fill="#46a3ff"/><text x="32" y="50" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">2025</text></svg>`,
    snake_purple: `<svg viewBox="0 0 64 64" width="54" height="54"><circle cx="32" cy="24" r="14" fill="#9a5bff"/><path d="M22 22c0-7 20-7 20 0s-6 12-10 12-10-5-10-12z" fill="#6f2dbd"/><rect x="14" y="38" width="36" height="16" rx="8" fill="#f59e0b"/><text x="32" y="50" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">2025</text></svg>`,
    lolpop: `<svg viewBox="0 0 64 64" width="54" height="54"><rect x="30" y="34" width="5" height="22" rx="2.5" fill="#d97706" transform="rotate(-30 32 45)"/><circle cx="28" cy="26" r="16" fill="#ec4899"/><circle cx="28" cy="26" r="11" fill="#facc15"/><circle cx="28" cy="26" r="6" fill="#22c55e"/></svg>`,
    bigyear: `<svg viewBox="0 0 64 64" width="54" height="54"><text x="32" y="38" text-anchor="middle" fill="#38bdf8" font-size="22" font-weight="900">06</text></svg>`,
    pepe: `<svg viewBox="0 0 64 64" width="48" height="48"><circle cx="32" cy="34" r="18" fill="#52b788"/><rect x="18" y="18" width="28" height="8" rx="4" fill="#7c3aed"/><circle cx="25" cy="22" r="4" fill="#fff"/><circle cx="39" cy="22" r="4" fill="#fff"/></svg>`,
    pepe_orange: `<svg viewBox="0 0 64 64" width="48" height="48"><circle cx="32" cy="34" r="18" fill="#40916c"/><rect x="18" y="18" width="28" height="8" rx="4" fill="#f97316"/><circle cx="25" cy="22" r="4" fill="#fff"/><circle cx="39" cy="22" r="4" fill="#fff"/></svg>`,
    sakura: `<svg viewBox="0 0 64 64" width="48" height="48"><circle cx="32" cy="18" r="9" fill="#fde047"/><circle cx="45" cy="28" r="9" fill="#fde047"/><circle cx="40" cy="44" r="9" fill="#fde047"/><circle cx="24" cy="44" r="9" fill="#fde047"/><circle cx="19" cy="28" r="9" fill="#fde047"/><circle cx="32" cy="32" r="9" fill="#fff"/></svg>`,
    lowrider: `<svg viewBox="0 0 64 64" width="48" height="48"><rect x="12" y="28" width="40" height="14" rx="5" fill="#fbbf24"/><rect x="18" y="20" width="24" height="10" rx="4" fill="#fde68a"/><circle cx="20" cy="44" r="5" fill="#111"/><circle cx="44" cy="44" r="5" fill="#111"/></svg>`,
    cap: `<svg viewBox="0 0 64 64" width="48" height="48"><path d="M16 36c0-10 8-18 18-18s16 8 16 18H16z" fill="#84cc16"/><rect x="12" y="34" width="34" height="7" rx="3.5" fill="#65a30d"/></svg>`,
    lootbag: `<svg viewBox="0 0 64 64" width="48" height="48"><rect x="16" y="22" width="32" height="28" rx="6" fill="#2563eb"/><path d="M24 22v-4a8 8 0 0116 0v4" fill="none" stroke="#fff" stroke-width="4"/><rect x="16" y="34" width="32" height="6" fill="#ef4444"/></svg>`,
    cup: `<svg viewBox="0 0 64 64" width="48" height="48"><path d="M20 14h24v16a12 12 0 01-24 0V14z" fill="#60a5fa"/><rect x="29" y="42" width="6" height="8" fill="#93c5fd"/><rect x="22" y="50" width="20" height="5" rx="2.5" fill="#bfdbfe"/></svg>`,
  };
  return svgs[iconType] || svgs.snake_gold;
}

function tonIcon(size = 13) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4.5 6.5L12 19.5L19.5 6.5C19.8 5.9 19.4 5.2 18.7 5.2H5.3C4.6 5.2 4.2 5.9 4.5 6.5Z"/><path d="M12 5.2V19.5"/></svg>`;
}

/* Navigation */
function switchTab(tab) {
  state.activeTab = tab;
  document.getElementById("header-subtitle").textContent = TAB_TITLES[tab] || "";
  document.querySelectorAll(".tab-view").forEach((s) => s.classList.remove("active"));
  document.getElementById(`tab-${tab}`).classList.add("active");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));

  if (tab === "market") loadMarket();
  if (tab === "offers") loadOffers();
  if (tab === "top") loadTop();
  if (tab === "balance") loadBalance();
  if (tab === "profile") loadProfile();
}

/* Auth & Header */
async function initAuth() {
  const data = await api("/api/auth", { method: "POST" });
  state.user = data.user;
  state.rates = data.rates;
  state.depositWallet = data.deposit_wallet;
  if (data.user.display_currency) {
    state.market.currency = data.user.display_currency;
  }
  updateHeaderBalance();
}

function updateHeaderBalance() {
  if (!state.user) return;
  document.getElementById("header-ton-balance").textContent = fmtNum(state.user.ton_balance);
}

/* Market Tab */
async function loadMarket() {
  const q = new URLSearchParams({
    collection: state.market.collection,
    sort: state.market.sort,
  });
  const data = await api(`/api/market?${q.toString()}`);
  state.market.lots = data.lots;
  state.market.collections = data.collections;
  renderMarket();
}

function renderMarket() {
  document.getElementById("market-count").textContent = `${state.market.lots.length} лотов`;
  document.querySelectorAll("#market-currency-switch .curr-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.curr === state.market.currency);
  });

  const grid = document.getElementById("market-grid");
  if (!state.market.lots.length) {
    grid.innerHTML = `<div class="empty-text" style="grid-column:span 2">Лоты не найдены</div>`;
    return;
  }

  grid.innerHTML = state.market.lots
    .map((lot) => {
      let mainPrice = `${tonIcon(13)} ${fmtNum(lot.price_ton)}`;
      if (state.market.currency === "STARS") mainPrice = `★ ${fmtNum(lot.price_stars)}`;
      if (state.market.currency === "RUB") mainPrice = `₽ ${fmtNum(lot.price_rub)}`;

      return `
      <div class="lot-card" data-lot-id="${lot.id}">
        <div class="lot-art" style="background: ${lot.bg_gradient}">
          <div class="lot-pattern"></div>
          ${giftSvg(lot.icon_type)}
          <button class="lot-fav-btn ${lot.is_favorite ? "active" : ""}" data-fav-id="${lot.id}" aria-label="Избранное">
            ${lot.is_favorite ? "♥" : "♡"}
          </button>
        </div>
        <div class="lot-body">
          <div class="lot-title">${lot.name} <span class="lot-num">#${lot.number}</span></div>
          <button class="lot-buy-btn" data-buy-id="${lot.id}">${mainPrice}</button>
          <div class="lot-subprices">★ ${fmtNum(lot.price_stars)} · ₽ ${fmtNum(lot.price_rub)}</div>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll("[data-fav-id]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const id = Number(btn.dataset.favId);
      const res = await api("/api/market/favorite", {
        method: "POST",
        body: JSON.stringify({ gift_id: id }),
      });
      btn.classList.toggle("active", res.is_favorite);
      btn.textContent = res.is_favorite ? "♥" : "♡";
    });
  });

  grid.querySelectorAll(".lot-card").forEach((card) => {
    card.addEventListener("click", () => {
      const id = Number(card.dataset.lotId);
      const lot = state.market.lots.find((l) => l.id === id);
      if (lot) openLotModal(lot);
    });
  });
}

function openLotModal(lot) {
  openModal(`${lot.name} #${lot.number}`, `
    <div class="lot-art" style="background:${lot.bg_gradient}; border-radius:16px; height:180px;">
      <div class="lot-pattern"></div>
      ${giftSvg(lot.icon_type)}
    </div>
    <div class="copy-card">
      <div class="copy-row"><span>Коллекция</span><strong>${lot.collection}</strong></div>
      <div class="copy-row mt-14"><span>Цена</span><strong>${fmtNum(lot.price_ton)} TON (≈ ${fmtNum(lot.price_rub)} ₽)</strong></div>
    </div>
    <button class="btn-peach mt-14" id="modal-buy-ton">Купить за ${fmtNum(lot.price_ton)} TON</button>
    <button class="btn-dark mt-14" id="modal-make-offer">Предложить свою цену (оффер)</button>
  `);

  document.getElementById("modal-buy-ton").onclick = async () => {
    try {
      const res = await api("/api/market/buy", {
        method: "POST",
        body: JSON.stringify({ gift_id: lot.id, currency: "TON" }),
      });
      state.user = res.user;
      updateHeaderBalance();
      closeModal();
      showToast("Подарок куплен и добавлен в профиль!");
      loadMarket();
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById("modal-make-offer").onclick = () => {
    openCreateOfferModal(lot.id);
  };
}

/* Offers Tab */
async function loadOffers() {
  const data = await api("/api/offers");
  state.offers.sent = data.sent;
  state.offers.incoming = data.incoming;
  renderOffers();
}

function renderOffers() {
  const list = document.getElementById("offers-list");
  const items = state.offers[state.offers.segment] || [];
  if (!items.length) {
    list.innerHTML = `<div class="empty-text">${
      state.offers.segment === "sent" ? "Ты ещё не отправлял офферов." : "Входящих офферов пока нет."
    }</div>`;
    return;
  }

  list.innerHTML = items
    .map((o) => `
      <div class="offer-card">
        <div>
          <div class="top-name">${o.gift_name} #${o.gift_number}</div>
          <div class="top-sub">Оффер: ${fmtNum(o.amount_ton)} TON · Статус: ${o.status}</div>
        </div>
        <div>
          ${
            o.status === "pending" && state.offers.segment === "sent"
              ? `<button class="btn-copy" data-offer-cancel="${o.id}">Отменить</button>`
              : o.status === "pending" && state.offers.segment === "incoming"
              ? `<button class="btn-copy" data-offer-accept="${o.id}">Принять</button>`
              : ""
          }
        </div>
      </div>
    `)
    .join("");

  list.querySelectorAll("[data-offer-cancel]").forEach((b) => {
    b.onclick = async () => {
      await api(`/api/offers/${b.dataset.offerCancel}/action`, {
        method: "POST",
        body: JSON.stringify({ action: "cancel" }),
      });
      loadOffers();
    };
  });
  list.querySelectorAll("[data-offer-accept]").forEach((b) => {
    b.onclick = async () => {
      try {
        await api(`/api/offers/${b.dataset.offerAccept}/action`, {
          method: "POST",
          body: JSON.stringify({ action: "accept" }),
        });
        showToast("Оффер принят!");
        loadOffers();
      } catch (err) {
        showToast(err.message);
      }
    };
  });
}

async function openCreateOfferModal(preselectedGiftId = null) {
  if (!state.market.lots.length) {
    await loadMarket();
  }
  const options = state.market.lots
    .map((l) => `<option value="${l.id}" ${l.id === preselectedGiftId ? "selected" : ""}>${l.name} #${l.number} (${l.price_ton} TON)</option>`)
    .join("");

  openModal("Создать оффер", `
    <div class="copy-label">Выберите подарок</div>
    <div class="modal-input-box">
      <select id="offer-gift-select" class="modal-input" style="background:transparent;color:#fff;">${options}</select>
    </div>
    <div class="copy-label mt-14">Ваша цена (TON)</div>
    <div class="modal-input-box">
      <input id="offer-amount-input" type="number" step="0.01" min="0.1" placeholder="5.00" class="modal-input" />
      <span>TON</span>
    </div>
    <button class="btn-peach mt-14" id="btn-submit-offer">Отправить оффер</button>
  `);

  document.getElementById("btn-submit-offer").onclick = async () => {
    const giftId = Number(document.getElementById("offer-gift-select").value);
    const amount = Number(document.getElementById("offer-amount-input").value);
    try {
      await api("/api/offers", {
        method: "POST",
        body: JSON.stringify({ gift_id: giftId, amount_ton: amount }),
      });
      closeModal();
      showToast("Оффер отправлен!");
      loadOffers();
    } catch (err) {
      showToast(err.message);
    }
  };
}

/* Top Tab */
async function loadTop() {
  const data = await api("/api/top");
  state.top.deals = data.deals;
  state.top.buyers = data.buyers;
  renderTop();
}

function renderTop() {
  const list = document.getElementById("top-list");
  if (state.top.segment === "deals") {
    list.innerHTML = state.top.deals
      .map(
        (d, idx) => `
      <div class="top-card">
        <div class="top-rank">${idx + 1}</div>
        <div class="top-thumb" style="background: ${d.bg_gradient}">${giftSvg(d.icon_type)}</div>
        <div class="top-info">
          <div class="top-name">${d.gift_name} <span class="lot-num">#${d.gift_number}</span></div>
          <div class="top-sub">Купил: ${d.buyer_name} · ${d.deal_date}</div>
        </div>
        <div class="top-prices">
          <div class="top-ton">${tonIcon(12)} ${fmtNum(d.price_ton)}</div>
          <div class="top-rub">≈ ${fmtNum(d.approx_rub)} ₽</div>
        </div>
      </div>`
      )
      .join("");
  } else {
    list.innerHTML = state.top.buyers
      .map(
        (b, idx) => `
      <div class="top-card">
        <div class="top-rank">${idx + 1}</div>
        <div class="top-info">
          <div class="top-name">${b.buyer_name}</div>
          <div class="top-sub">${b.purchases_count} покупок</div>
        </div>
        <div class="top-prices">
          <div class="top-ton">${tonIcon(12)} ${fmtNum(b.total_ton)}</div>
          <div class="top-rub">≈ ${fmtNum(b.approx_rub)} ₽</div>
        </div>
      </div>`
      )
      .join("");
  }
}

/* Balance & Swap Tab */
async function loadBalance() {
  const data = await api("/api/balance");
  state.balance.ton = data.ton_balance;
  state.balance.rub = data.rub_balance;
  state.balance.memo = data.deposit_memo;
  state.balance.history = data.history;
  if (state.user) {
    state.user.ton_balance = data.ton_balance;
    state.user.rub_balance = data.rub_balance;
  }
  updateHeaderBalance();
  renderBalance();
}

function renderBalance() {
  document.getElementById("bal-ton-value").textContent = `${fmtNum(state.balance.ton)} TON`;
  document.getElementById("bal-rub-value").textContent = `${fmtNum(state.balance.rub)} ₽`;
  document.getElementById("swap-rate-text").textContent = `1 TON = ${fmtNum(state.rates.ton_rub)} ₽`;

  const fromCurr = state.balance.swapFrom;
  const maxVal = fromCurr === "TON" ? state.balance.ton : state.balance.rub;
  document.getElementById("swap-from-curr").textContent = fromCurr;
  document.getElementById("swap-max-btn").textContent = `из ${fmtNum(maxVal)}`;

  const fromIcon = document.getElementById("swap-from-icon");
  const toIcon = document.getElementById("swap-to-icon");
  if (fromCurr === "TON") {
    fromIcon.className = "swap-circle swap-circle-ton";
    fromIcon.innerHTML = tonIcon(18);
    toIcon.className = "swap-circle swap-circle-rub";
    toIcon.textContent = "₽";
  } else {
    fromIcon.className = "swap-circle swap-circle-rub";
    fromIcon.textContent = "₽";
    toIcon.className = "swap-circle swap-circle-ton";
    toIcon.innerHTML = tonIcon(18);
  }

  recalcSwap();

  const histEl = document.getElementById("history-list");
  if (!state.balance.history.length) {
    histEl.innerHTML = `<div class="empty-text">Здесь появятся пополнения, покупки и продажи.</div>`;
  } else {
    histEl.innerHTML = state.balance.history
      .map((h) => {
        const amtText = h.amount_ton
          ? `${h.amount_ton > 0 ? "+" : ""}${fmtNum(h.amount_ton)} TON`
          : `${h.amount_rub > 0 ? "+" : ""}${fmtNum(h.amount_rub)} ₽`;
        return `
        <div class="history-item">
          <div>
            <div class="history-title">${h.title}</div>
            <div class="history-sub">${h.subtitle || h.created_at}</div>
          </div>
          <div class="history-amt">${amtText}</div>
        </div>`;
      })
      .join("");
  }
}

function recalcSwap() {
  const raw = Number(document.getElementById("swap-from-input").value || 0);
  const outEl = document.getElementById("swap-to-value");
  const btn = document.getElementById("btn-do-swap");

  if (raw <= 0) {
    outEl.textContent = "0";
    btn.disabled = true;
    return;
  }
  const out =
    state.balance.swapFrom === "TON"
      ? raw * state.rates.ton_rub
      : raw / state.rates.ton_rub;
  outEl.textContent = fmtNum(out);
  btn.disabled = false;
}

/* Deposit & Withdraw Modals */
function openDepositModal(defaultMethod = "STARS") {
  let activeMethod = defaultMethod;

  const renderDepositBody = () => {
    const tabsHtml = `
      <div class="segmented-control" id="deposit-method-tabs">
        <button class="seg-btn ${activeMethod === "TON" ? "active" : ""}" data-m="TON">${tonIcon(12)} TON</button>
        <button class="seg-btn ${activeMethod === "STARS" ? "active" : ""}" data-m="STARS">★ Stars</button>
        <button class="seg-btn ${activeMethod === "RUB" ? "active" : ""}" data-m="RUB">₽ Рубли</button>
      </div>
    `;

    let contentHtml = "";
    if (activeMethod === "TON") {
      const tonLink = `ton://transfer/${state.depositWallet}?text=${encodeURIComponent(state.balance.memo || "GM41PK015")}`;
      contentHtml = `
        <p style="color:var(--text-muted); font-size:13.5px; margin:14px 0 0;">
          Отправьте TON на этот адрес и обязательно укажите комментарий — по нему мы поймём, что перевод ваш.
        </p>
        <div class="copy-card">
          <div class="copy-label">Адрес кошелька</div>
          <div class="copy-row">
            <div class="copy-val">${state.depositWallet}</div>
            <button class="btn-copy" id="copy-wallet-btn">Копировать</button>
          </div>
          <div class="settings-divider" style="margin:12px 0;"></div>
          <div class="copy-label">Комментарий к переводу</div>
          <div class="copy-row">
            <div class="copy-val">${state.balance.memo || "GM41PK015"}</div>
            <button class="btn-copy" id="copy-memo-btn">Копировать</button>
          </div>
        </div>
        <div class="warn-box">Без комментария мы не сможем определить, чей это перевод.</div>
        <a href="${tonLink}" class="btn-peach mt-14" style="text-decoration:none;">Открыть в кошельке</a>
        <div class="section-caption">Баланс пополнится после поступления платежа.</div>
      `;
    } else if (activeMethod === "STARS") {
      contentHtml = `
        <div class="modal-input-box">
          <input id="stars-input" type="number" min="1" value="100" class="modal-input" />
          <span>★</span>
        </div>
        <div class="quick-pills">
          <button class="quick-pill" data-stars="100">100</button>
          <button class="quick-pill" data-stars="500">500</button>
          <button class="quick-pill" data-stars="1000">1 000</button>
          <button class="quick-pill" data-stars="5000">5 000</button>
        </div>
        <div id="stars-ton-preview" class="lots-count">Зачислится на счёт TON ≈ 2.1 TON</div>
        <button class="btn-peach" id="btn-pay-stars">Оплатить 100 ★</button>
      `;
    } else {
      contentHtml = `
        <div class="modal-input-box">
          <input id="rub-input" type="number" min="10" value="1000" class="modal-input" />
          <span>₽</span>
        </div>
        <div class="quick-pills">
          <button class="quick-pill" data-rub="500">500 ₽</button>
          <button class="quick-pill" data-rub="1000">1 000 ₽</button>
          <button class="quick-pill" data-rub="5000">5 000 ₽</button>
        </div>
        <button class="btn-peach mt-14" id="btn-pay-rub">Пополнить через СБП</button>
      `;
    }

    document.getElementById("modal-body").innerHTML = tabsHtml + contentHtml;

    document.querySelectorAll("#deposit-method-tabs .seg-btn").forEach((b) => {
      b.onclick = () => {
        activeMethod = b.dataset.m;
        renderDepositBody();
      };
    });

    if (activeMethod === "TON") {
      document.getElementById("copy-wallet-btn").onclick = () => {
        navigator.clipboard?.writeText(state.depositWallet);
        showToast("Адрес скопирован");
      };
      document.getElementById("copy-memo-btn").onclick = () => {
        navigator.clipboard?.writeText(state.balance.memo || "GM41PK015");
        showToast("Комментарий скопирован");
      };
    } else if (activeMethod === "STARS") {
      const inp = document.getElementById("stars-input");
      const updateStars = () => {
        const s = Math.max(0, Number(inp.value || 0));
        const ton = (s / state.rates.stars_per_ton).toFixed(2);
        document.getElementById("stars-ton-preview").textContent = `Зачислится на счёт TON ≈ ${ton} TON`;
        document.getElementById("btn-pay-stars").textContent = `Оплатить ${fmtNum(s)} ★`;
      };
      inp.oninput = updateStars;
      document.querySelectorAll("[data-stars]").forEach((p) => {
        p.onclick = () => {
          inp.value = p.dataset.stars;
          updateStars();
        };
      });
      document.getElementById("btn-pay-stars").onclick = async () => {
        const stars = Number(inp.value || 0);
        try {
          const res = await api("/api/balance/stars-invoice", {
            method: "POST",
            body: JSON.stringify({ stars }),
          });
          if (res.mode === "telegram_invoice" && tg?.openInvoice) {
            tg.openInvoice(res.invoice_url, (status) => {
              if (status === "paid") {
                showToast("Оплата получена!");
                closeModal();
                loadBalance();
              }
            });
          } else {
            showToast(`Зачислено +${res.ton_amount} TON`);
            closeModal();
            loadBalance();
          }
        } catch (err) {
          showToast(err.message);
        }
      };
    } else {
      const inp = document.getElementById("rub-input");
      document.querySelectorAll("[data-rub]").forEach((p) => {
        p.onclick = () => { inp.value = p.dataset.rub; };
      });
      document.getElementById("btn-pay-rub").onclick = async () => {
        try {
          await api("/api/balance/deposit-rub", {
            method: "POST",
            body: JSON.stringify({ amount_rub: Number(inp.value || 0) }),
          });
          showToast("Баланс RUB пополнен!");
          closeModal();
          loadBalance();
        } catch (err) {
          showToast(err.message);
        }
      };
    }
  };

  openModal("Пополнение", "");
  renderDepositBody();
}

function openWithdrawModal() {
  openModal("Вывод средств", `
    <div class="copy-label">Валюта</div>
    <div class="segmented-control" id="wd-curr-seg">
      <button class="seg-btn active" data-c="TON">TON</button>
      <button class="seg-btn" data-c="RUB">Рубли</button>
    </div>
    <div class="modal-input-box">
      <input id="wd-amount" type="number" step="any" min="0" placeholder="Сумма" class="modal-input" />
    </div>
    <div class="modal-input-box">
      <input id="wd-dest" type="text" placeholder="Адрес кошелька / номер карты" class="modal-input" style="font-size:14px;" />
    </div>
    <button class="btn-peach mt-14" id="btn-submit-wd">Создать заявку</button>
  `);

  let curr = "TON";
  document.querySelectorAll("#wd-curr-seg .seg-btn").forEach((b) => {
    b.onclick = () => {
      curr = b.dataset.c;
      document.querySelectorAll("#wd-curr-seg .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
    };
  });

  document.getElementById("btn-submit-wd").onclick = async () => {
    try {
      await api("/api/balance/withdraw", {
        method: "POST",
        body: JSON.stringify({
          currency: curr,
          amount: Number(document.getElementById("wd-amount").value || 0),
          destination: document.getElementById("wd-dest").value,
        }),
      });
      closeModal();
      showToast("Заявка на вывод создана!");
      loadBalance();
    } catch (err) {
      showToast(err.message);
    }
  };
}

/* Profile Tab */
async function loadProfile() {
  const data = await api("/api/profile");
  state.user = data.user;
  state.profile.my_gifts = data.my_gifts;
  state.profile.listed_gifts = data.listed_gifts;
  state.profile.favorites = data.favorites;
  renderProfile();
}

function renderProfile() {
  const u = state.user;
  if (!u) return;

  const avatarEl = document.getElementById("profile-avatar");
  if (u.photo_url) {
    avatarEl.innerHTML = `<img src="${u.photo_url}" alt="avatar" />`;
  } else {
    avatarEl.textContent = (u.first_name || "U")[0].toUpperCase();
  }

  document.getElementById("profile-name").textContent = u.first_name || "User";
  document.getElementById("profile-username").textContent = u.username ? `@${u.username}` : `id${u.telegram_id}`;
  document.getElementById("stat-bought").textContent = u.bought_count;
  document.getElementById("stat-sold").textContent = u.sold_count;
  document.getElementById("stat-turnover").textContent = `${fmtNum(u.turnover_ton)} TON`;
  document.getElementById("profile-balance-summary").textContent = `${fmtNum(u.ton_balance)} TON · ${fmtNum(u.rub_balance)} ₽`;
  document.getElementById("setting-lang-val").textContent = u.language === "system" ? "Как в Telegram" : u.language === "ru" ? "Русский" : "English";
  document.getElementById("setting-curr-val").textContent = u.display_currency || "TON";

  const banner = document.getElementById("profile-add-banner");
  banner.style.display = state.profile.segment === "inventory" ? "block" : "none";

  const container = document.getElementById("profile-gifts-container");
  const listMap = {
    inventory: state.profile.my_gifts,
    listed: state.profile.listed_gifts,
    favorites: state.profile.favorites,
  };
  const items = listMap[state.profile.segment] || [];

  if (!items.length) {
    const emptyMsg =
      state.profile.segment === "inventory"
        ? "На складе пока нет твоих подарков."
        : state.profile.segment === "listed"
        ? "У тебя нет выставленных подарков."
        : "В избранном пока пусто.";
    container.innerHTML = `<div class="empty-text">${emptyMsg}</div>`;
    return;
  }

  container.innerHTML = `<div class="market-grid mt-14">${items
    .map(
      (g) => `
    <div class="lot-card">
      <div class="lot-art" style="background: ${g.bg_gradient}">
        <div class="lot-pattern"></div>
        ${giftSvg(g.icon_type)}
      </div>
      <div class="lot-body">
        <div class="lot-title">${g.name} <span class="lot-num">#${g.number}</span></div>
        ${
          state.profile.segment === "inventory"
            ? `<button class="lot-buy-btn" data-list-gift="${g.id}">Выставить</button>`
            : state.profile.segment === "listed"
            ? `<button class="lot-buy-btn" data-unlist-gift="${g.id}">Снять (${fmtNum(g.price_ton)} TON)</button>`
            : `<button class="lot-buy-btn" data-open-fav="${g.id}">${tonIcon(12)} ${fmtNum(g.price_ton)}</button>`
        }
      </div>
    </div>`
    )
    .join("")}</div>`;

  container.querySelectorAll("[data-list-gift]").forEach((b) => {
    b.onclick = () => openListGiftModal(Number(b.dataset.listGift));
  });
  container.querySelectorAll("[data-unlist-gift]").forEach((b) => {
    b.onclick = async () => {
      await api("/api/profile/gift/list", {
        method: "POST",
        body: JSON.stringify({ gift_id: Number(b.dataset.unlistGift), action: "unlist" }),
      });
      showToast("Подарок снят с продажи");
      loadProfile();
    };
  });
}

function openListGiftModal(giftId) {
  openModal("Выставить подарок", `
    <div class="copy-label">Цена продажи в TON</div>
    <div class="modal-input-box">
      <input id="list-price-input" type="number" step="0.01" min="0.1" placeholder="10.00" class="modal-input" />
      <span>TON</span>
    </div>
    <button class="btn-peach mt-14" id="btn-confirm-list">Выставить на витрину</button>
  `);
  document.getElementById("btn-confirm-list").onclick = async () => {
    try {
      await api("/api/profile/gift/list", {
        method: "POST",
        body: JSON.stringify({
          gift_id: giftId,
          price_ton: Number(document.getElementById("list-price-input").value || 0),
          action: "list",
        }),
      });
      closeModal();
      showToast("Подарок выставлен на витрину!");
      loadProfile();
    } catch (err) {
      showToast(err.message);
    }
  };
}

/* Modal Helpers */
function openModal(title, html) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = html;
  document.getElementById("modal-backdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
}

/* Wire Events */
function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("modal-close").onclick = closeModal;
  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });

  document.getElementById("btn-header-deposit").onclick = () => openDepositModal("TON");
  document.getElementById("btn-open-deposit").onclick = () => openDepositModal("STARS");
  document.getElementById("btn-open-withdraw").onclick = openWithdrawModal;

  document.querySelectorAll("#market-currency-switch .curr-btn").forEach((b) => {
    b.onclick = () => {
      state.market.currency = b.dataset.curr;
      renderMarket();
    };
  });

  document.getElementById("btn-sort-modal").onclick = () => {
    openModal("Сортировка", `
      <button class="btn-dark mt-14" data-s="price_asc">Сначала дешевле</button>
      <button class="btn-dark mt-14" data-s="price_desc">Сначала дороже</button>
      <button class="btn-dark mt-14" data-s="newest">Сначала новые</button>
    `);
    document.querySelectorAll("[data-s]").forEach((b) => {
      b.onclick = () => {
        state.market.sort = b.dataset.s;
        closeModal();
        loadMarket();
      };
    });
  };

  document.getElementById("btn-collection-modal").onclick = () => {
    const btns = ["all", ...state.market.collections]
      .map((c) => `<button class="btn-dark mt-14" data-col="${c}">${c === "all" ? "Все коллекции" : c}</button>`)
      .join("");
    openModal("Коллекция", btns);
    document.querySelectorAll("[data-col]").forEach((b) => {
      b.onclick = () => {
        state.market.collection = b.dataset.col;
        document.getElementById("collection-label").textContent =
          b.dataset.col === "all" ? "Коллекция" : b.dataset.col;
        closeModal();
        loadMarket();
      };
    });
  };

  document.querySelectorAll("#offers-segment .seg-btn").forEach((b) => {
    b.onclick = () => {
      state.offers.segment = b.dataset.seg;
      document.querySelectorAll("#offers-segment .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderOffers();
    };
  });
  document.getElementById("btn-create-offer").onclick = () => openCreateOfferModal();

  document.querySelectorAll("#top-segment .seg-btn").forEach((b) => {
    b.onclick = () => {
      state.top.segment = b.dataset.seg;
      document.querySelectorAll("#top-segment .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderTop();
    };
  });

  document.getElementById("swap-from-input").addEventListener("input", recalcSwap);
  document.getElementById("swap-max-btn").onclick = () => {
    const maxVal = state.balance.swapFrom === "TON" ? state.balance.ton : state.balance.rub;
    document.getElementById("swap-from-input").value = maxVal;
    recalcSwap();
  };
  document.getElementById("btn-swap-dir").onclick = () => {
    state.balance.swapFrom = state.balance.swapFrom === "TON" ? "RUB" : "TON";
    renderBalance();
  };
  document.getElementById("btn-do-swap").onclick = async () => {
    const amount = Number(document.getElementById("swap-from-input").value || 0);
    try {
      await api("/api/balance/swap", {
        method: "POST",
        body: JSON.stringify({ from_currency: state.balance.swapFrom, amount }),
      });
      document.getElementById("swap-from-input").value = "";
      showToast("Обмен выполнен!");
      loadBalance();
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById("btn-profile-to-balance").onclick = () => switchTab("balance");
  document.querySelectorAll("#profile-segment .seg-btn").forEach((b) => {
    b.onclick = () => {
      state.profile.segment = b.dataset.seg;
      document.querySelectorAll("#profile-segment .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderProfile();
    };
  });
  document.getElementById("btn-add-gift").onclick = async () => {
    await api("/api/profile/gift/add-demo", {
      method: "POST",
      body: JSON.stringify({ name: "Lunar Snake", collection: "Lunar Snake", icon_type: "snake_gold" }),
    });
    showToast("Подарок добавлен на склад!");
    loadProfile();
  };

  document.getElementById("btn-setting-lang").onclick = () => {
    openModal("Язык", `
      <button class="btn-dark mt-14" data-lang="system">Как в Telegram</button>
      <button class="btn-dark mt-14" data-lang="ru">Русский</button>
      <button class="btn-dark mt-14" data-lang="en">English</button>
    `);
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.onclick = async () => {
        await api("/api/profile/settings", {
          method: "POST",
          body: JSON.stringify({ language: b.dataset.lang }),
        });
        closeModal();
        loadProfile();
      };
    });
  };

  document.getElementById("btn-setting-curr").onclick = () => {
    openModal("Валюта", `
      <button class="btn-dark mt-14" data-cur="TON">TON</button>
      <button class="btn-dark mt-14" data-cur="STARS">Stars (★)</button>
      <button class="btn-dark mt-14" data-cur="RUB">Рубли (₽)</button>
    `);
    document.querySelectorAll("[data-cur]").forEach((b) => {
      b.onclick = async () => {
        state.market.currency = b.dataset.cur;
        await api("/api/profile/settings", {
          method: "POST",
          body: JSON.stringify({ display_currency: b.dataset.cur }),
        });
        closeModal();
        loadProfile();
      };
    });
  };
}

(async function bootstrap() {
  bindEvents();
  try {
    await initAuth();
    await loadMarket();
  } catch (err) {
    showToast(err.message);
  }
})();
