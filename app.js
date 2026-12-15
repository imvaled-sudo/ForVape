const CONFIG = {
  // Укажи URL своего Cloudflare Worker (рекомендуется для скрытия токена бота)
  // или задай TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID для прямого теста
  TELEGRAM_WORKER_URL: '',
  TELEGRAM_BOT_TOKEN: '9046861603:AAHgLomii7vjIWr7Cq9pACsbTyyoCUcnAS8',
  TELEGRAM_CHAT_ID: '-1005895674331',
  PICKUP_LABEL: 'Самовывоз — ForVape Центр (ул. Ленина, 14)',
  COURIER_PRICE: 300,
  STORAGE_KEY: 'forvape_cart_v1',
  PROMO_CODES: {
    FORVAPE10: { type: 'percent', value: 10, label: 'Скидка 10%' },
    SALE200: { type: 'fixed', value: 200, label: 'Скидка 200 ₽' }
  },
  TICKER_MESSAGES: [
    { prefix: 'Промокод', text: 'FORVAPE10 даёт скидку 10% на заказ в корзине' },
    { prefix: 'Бонус', text: 'SALE200 — скидка 200 ₽ при оформлении заказа' },
    { prefix: 'Самовывоз', text: 'Забирай на ул. Ленина, 14 — без доплаты за доставку' },
    { prefix: 'Оплата', text: 'Наличными (укажи нужную сдачу) или переводом после подтверждения' },
    { prefix: 'Новинки', text: 'Свежие вкусы одноразок, жидкостей и расходников уже в разделе Ассортимент' }
  ]
};

const PRODUCTS = [
  { id: 1, name: 'Elf Bar Pi9000 Арбузный лёд', category: 'Одноразки', price: 1350, hit: true, specs: ['До 9000 тяг', 'Холодок / лёд'], desc: 'Сочный спелый арбуз с освежающим кулером.' },
  { id: 2, name: 'Lost Mary BM6000 Виноград', category: 'Одноразки', price: 1190, hit: true, specs: ['До 6000 тяг', 'Ягоды'], desc: 'Насыщенный вкус тёмного винограда в компактном корпусе.' },
  { id: 3, name: 'Waka SoPro PA10000 Мята Лёд', category: 'Одноразки', price: 1490, hit: false, specs: ['До 10000 тяг', 'Мята / лёд'], desc: 'Чистая прохладная мята без лишней сладости.' },
  { id: 4, name: 'GeekBar Pulse X Персик Лёд', category: 'Одноразки', price: 1650, hit: true, specs: ['Дисплей', 'Фрукты / лёд'], desc: 'Спелый персик со льдом и стабильной тягой.' },
  { id: 5, name: 'Vaporesso XROS 4 Mini', category: 'POD-системы', price: 2290, hit: true, specs: ['1000 мАч', 'USB-C'], desc: 'Лёгкий корпус, точный обдув и быстрая зарядка.' },
  { id: 6, name: 'OXVA Xlim Pro 2', category: 'POD-системы', price: 2690, hit: true, specs: ['1300 мАч', 'Экран'], desc: 'Яркая вкусопередача, регулировка мощности и удобный картридж.' },
  { id: 7, name: 'Voopoo Argus G2', category: 'POD-системы', price: 2550, hit: false, specs: ['1000 мАч', '30 Вт'], desc: 'Стильный корпус с плавной настройкой тяги.' },
  { id: 8, name: 'Chaser Lux Мята Лимон', category: 'Жидкости', price: 590, hit: true, specs: ['30 мл', 'Цитрус + мята'], desc: 'Бодрящий лимон с морозной мятой для повседневного парения.' },
  { id: 9, name: 'Husky Double Ice Лесные ягоды', category: 'Жидкости', price: 620, hit: true, specs: ['30 мл', 'Ягодный микс'], desc: 'Яркий ягодный микс с выраженным холодком.' },
  { id: 10, name: 'Mad Liquid Кислая Вишня', category: 'Жидкости', price: 580, hit: false, specs: ['30 мл', 'Кисло-сладкий'], desc: 'Яркая вишня с лёгкой кислинкой.' },
  { id: 11, name: 'Brusko Виноград Энергетик', category: 'Жидкости', price: 540, hit: false, specs: ['30 мл', 'Энергетик'], desc: 'Знакомый вкус энергетика с виноградным акцентом.' },
  { id: 12, name: 'Картридж XROS 0.6 Ом (1 шт)', category: 'Расходники', price: 350, hit: true, specs: ['Mesh', 'RDL / MTL'], desc: 'Сменный картридж с сеткой для яркого вкуса.' },
  { id: 13, name: 'Картридж Xlim Top Fill 0.8 Ом', category: 'Расходники', price: 360, hit: false, specs: ['Top Fill', 'MTL'], desc: 'Удобная верхняя заправка без протечек.' },
  { id: 14, name: 'Испаритель GTX 0.6 Ом', category: 'Расходники', price: 290, hit: false, specs: ['Mesh', '20–26 Вт'], desc: 'Сменный испаритель с чистой передачей оттенков.' },
  { id: 15, name: 'Кабель USB Type-C плетёный', category: 'Аксессуары', price: 250, hit: false, specs: ['1 м', 'Быстрая зарядка'], desc: 'Надёжный кабель в тканевой оплётке.' },
  { id: 16, name: 'Шейный ремешок ForVape', category: 'Аксессуары', price: 220, hit: false, specs: ['Регулировка', 'Силикон'], desc: 'Удобный подвес, чтобы устройство всегда было под рукой.' }
];

const CATEGORIES = ['Все', 'Одноразки', 'POD-системы', 'Жидкости', 'Расходники', 'Аксессуары'];

const state = {
  page: 'home',
  category: 'Все',
  search: '',
  onlyHits: false,
  sort: 'popular',
  cart: [],
  promo: null
};

function switchPage(pageName) {
  state.page = pageName;

  document.querySelectorAll('.page-section').forEach(sec => {
    sec.classList.toggle('active', sec.id === `page-${pageName}`);
  });

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === pageName);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openCatalogWithFilter(category, searchTerm) {
  state.category = category || 'Все';
  state.search = searchTerm || '';
  document.getElementById('searchInput').value = state.search;
  renderCategories();
  renderProducts();
  switchPage('catalog');
}

function renderTicker() {
  const track = document.getElementById('tickerTrack');
  if (!track) return;

  const itemsHtml = CONFIG.TICKER_MESSAGES.map(m => `
    <span class="ticker-item"><strong>${escapeHtml(m.prefix)}:</strong> ${escapeHtml(m.text)}</span>
  `).join('');

  // Дублируем контент для бесшовной бесконечной прокрутки
  track.innerHTML = itemsHtml + itemsHtml;
}

function renderHomeFeatured() {
  const grid = document.getElementById('homeFeaturedGrid');
  if (!grid) return;

  const featured = PRODUCTS.filter(p => p.hit).slice(0, 4);
  grid.innerHTML = featured.map(p => renderProductCardHtml(p)).join('');
}

function renderProductCardHtml(p) {
  return `
    <article class="product-card">
      <div>
        <div class="product-top-meta">
          <span class="product-cat">${p.category}</span>
          ${p.hit ? '<span class="badge-hit">ХИТ</span>' : ''}
        </div>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-specs">
          ${p.specs.map(s => `<span class="spec-pill">${s}</span>`).join('')}
        </div>
      </div>
      <div class="product-bottom">
        <span class="product-price">${p.price} ₽</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="addToCart(${p.id})">В корзину</button>
      </div>
    </article>
  `;
}

function saveCart() {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state.cart));
  } catch (_) {}
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      state.cart = parsed.filter(item =>
        item &&
        typeof item.id === 'number' &&
        typeof item.qty === 'number' &&
        item.qty > 0 &&
        PRODUCTS.some(p => p.id === item.id)
      ).map(item => {
        const prod = PRODUCTS.find(p => p.id === item.id);
        return { id: prod.id, name: prod.name, price: prod.price, qty: item.qty };
      });
    }
  } catch (_) {}
}

function isTelegramConfigured() {
  return Boolean(
    CONFIG.TELEGRAM_WORKER_URL ||
    (CONFIG.TELEGRAM_BOT_TOKEN && CONFIG.TELEGRAM_CHAT_ID)
  );
}

function updateTgBadge() {
  const label = document.getElementById('tgStatusLabel');
  const dot = document.getElementById('tgDot');
  const ready = isTelegramConfigured();

  label.textContent = ready ? 'TG: подключен' : 'TG: тест';
  dot.classList.toggle('live', ready);
}

function syncSubmitBtnVisibility() {
  const btn = document.getElementById('submitOrderBtn');
  if (!btn) return;
  const drawerOpen = document.getElementById('cartDrawer').classList.contains('open');
  const hasItems = state.cart.length > 0;
  btn.style.display = drawerOpen && hasItems ? 'inline-flex' : 'none';
}

function openCart() {
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
  syncDeliveryFields();
  syncPaymentFields();
  syncSubmitBtnVisibility();
}

function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
  syncSubmitBtnVisibility();
}

function openStatusModal(title, text) {
  document.getElementById('statusModalTitle').textContent = title;
  document.getElementById('statusModalText').textContent = text;
  document.getElementById('statusModal').classList.add('open');
}

function closeStatusModal() {
  document.getElementById('statusModal').classList.remove('open');
}

function renderCategories() {
  const list = document.getElementById('categoryList');
  list.innerHTML = CATEGORIES.map(cat => `
    <button
      type="button"
      class="cat-btn ${state.category === cat ? 'active' : ''}"
      onclick="selectCategory('${cat}')"
    >${cat}</button>
  `).join('');
}

function selectCategory(cat) {
  state.category = cat;
  renderCategories();
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const q = state.search.trim().toLowerCase();

  let list = PRODUCTS.filter(p => {
    const matchCat = state.category === 'Все' || p.category === state.category;
    const matchHits = !state.onlyHits || p.hit;
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.specs.some(s => s.toLowerCase().includes(q));
    return matchCat && matchHits && matchSearch;
  });

  if (state.sort === 'price-asc') {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (state.sort === 'price-desc') {
    list = [...list].sort((a, b) => b.price - a.price);
  } else if (state.sort === 'name-asc') {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  if (!list.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:40px 16px;color:var(--muted);">
        <p style="margin:0 0 12px;">Ничего не найдено под выбранные фильтры.</p>
        <button type="button" class="btn btn-outline btn-sm" onclick="openCatalogWithFilter('Все', '')">Сбросить фильтры</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(p => renderProductCardHtml(p)).join('');
}

function addToCart(productId) {
  const prod = PRODUCTS.find(p => p.id === productId);
  if (!prod) return;

  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: prod.id, name: prod.name, price: prod.price, qty: 1 });
  }
  saveCart();
  renderCart();
}

function changeQty(productId, delta) {
  const idx = state.cart.findIndex(item => item.id === productId);
  if (idx === -1) return;

  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }
  saveCart();
  renderCart();
}

function getDeliveryType() {
  return document.querySelector('input[name="deliveryType"]:checked')?.value || 'pickup';
}

function calculateTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  let discount = 0;
  if (subtotal > 0 && state.promo) {
    if (state.promo.type === 'percent') {
      discount = Math.round((subtotal * state.promo.value) / 100);
    } else if (state.promo.type === 'fixed') {
      discount = Math.min(subtotal, state.promo.value);
    }
  }

  const deliveryType = getDeliveryType();
  const delivery = deliveryType === 'courier' && subtotal > 0 ? CONFIG.COURIER_PRICE : 0;
  const total = Math.max(0, subtotal - discount + delivery);

  return { subtotal, discount, delivery, total };
}

function renderUpsell() {
  const upsellList = document.getElementById('upsellList');
  if (!upsellList) return;

  const candidates = PRODUCTS
    .filter(p => (p.category === 'Расходники' || p.category === 'Аксессуары') && !state.cart.some(c => c.id === p.id))
    .slice(0, 2);

  if (!candidates.length) {
    document.getElementById('upsellBox').style.display = 'none';
    return;
  }

  document.getElementById('upsellBox').style.display = 'block';
  upsellList.innerHTML = candidates.map(p => `
    <div class="upsell-item">
      <div>
        <strong>${p.name}</strong>
        <span>${p.price} ₽</span>
      </div>
      <button type="button" class="btn btn-outline btn-sm" onclick="addToCart(${p.id})">+ Добавить</button>
    </div>
  `).join('');
}

function renderCart() {
  const countEl = document.getElementById('cartCount');
  const subtitleEl = document.getElementById('drawerSummaryHint');
  const container = document.getElementById('cartItemsContainer');
  const formWrapper = document.getElementById('checkoutFormWrapper');

  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  countEl.textContent = totalQty;
  subtitleEl.textContent = totalQty > 0 ? `Товаров в заказе: ${totalQty} шт.` : 'Добавьте товары для оформления';

  if (!state.cart.length) {
    container.innerHTML = `<p style="color:var(--muted);text-align:center;padding:40px 0;">Корзина пока пуста. Добавьте товары из каталога.</p>`;
    formWrapper.style.display = 'none';
    syncSubmitBtnVisibility();
    return;
  }

  formWrapper.style.display = 'block';
  container.innerHTML = state.cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <span>${item.price * item.qty} ₽ (${item.price} ₽/шт)</span>
      </div>
      <div class="qty-controls">
        <button type="button" class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
        <strong>${item.qty}</strong>
        <button type="button" class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
      </div>
    </div>
  `).join('');

  renderUpsell();

  const { subtotal, discount, delivery, total } = calculateTotals();
  document.getElementById('subtotalPrice').textContent = `${subtotal} ₽`;
  document.getElementById('discountPrice').textContent = discount > 0 ? `-${discount} ₽` : '0 ₽';
  document.getElementById('deliveryPrice').textContent = delivery > 0 ? `${delivery} ₽` : 'Бесплатно';
  document.getElementById('totalPrice').textContent = `${total} ₽`;

  syncSubmitBtnVisibility();
}

function syncDeliveryFields() {
  const deliveryType = getDeliveryType();
  const addressBox = document.getElementById('deliveryAddressBox');
  const addressInput = document.getElementById('deliveryAddress');
  if (!addressBox || !addressInput) return;

  const isCourier = deliveryType === 'courier';
  addressBox.style.display = isCourier ? 'block' : 'none';
  addressInput.required = isCourier;

  if (state.cart.length > 0) {
    const { subtotal, discount, delivery, total } = calculateTotals();
    document.getElementById('subtotalPrice').textContent = `${subtotal} ₽`;
    document.getElementById('discountPrice').textContent = discount > 0 ? `-${discount} ₽` : '0 ₽';
    document.getElementById('deliveryPrice').textContent = delivery > 0 ? `${delivery} ₽` : 'Бесплатно';
    document.getElementById('totalPrice').textContent = `${total} ₽`;
  }
}

function syncPaymentFields() {
  const selected = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cash';
  const cashBox = document.getElementById('cashChangeBox');
  const transferBox = document.getElementById('transferNoteBox');

  if (cashBox) {
    cashBox.style.display = selected === 'cash' ? 'block' : 'none';
  }
  if (transferBox) {
    transferBox.style.display = selected === 'transfer' ? 'block' : 'none';
  }
}

function applyPromo() {
  const input = document.getElementById('promoInput');
  const msg = document.getElementById('promoMessage');
  const code = input.value.trim().toUpperCase();

  if (!code) {
    state.promo = null;
    msg.textContent = '';
    msg.className = 'promo-msg';
    renderCart();
    return;
  }

  const found = CONFIG.PROMO_CODES[code];
  if (!found) {
    state.promo = null;
    msg.textContent = 'Промокод не найден';
    msg.className = 'promo-msg err';
    renderCart();
    return;
  }

  state.promo = { code, ...found };
  msg.textContent = `Применён промокод ${code} (${found.label})`;
  msg.className = 'promo-msg ok';
  renderCart();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function formatTelegramMessage(order) {
  const itemsLines = order.items
    .map(item => `• ${item.name} × ${item.qty} — ${item.price * item.qty} ₽`)
    .join('\n');

  const lines = [
    `🆕 <b>Новый заказ #${order.id}</b>`,
    `👤 <b>Имя:</b> ${escapeHtml(order.name)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(order.phone)}`,
    order.tg ? `💬 <b>Telegram:</b> ${escapeHtml(order.tg)}` : null,
    `📦 <b>Получение:</b> ${escapeHtml(order.deliveryLabel)}`,
    order.address ? `📍 <b>Адрес:</b> ${escapeHtml(order.address)}` : null,
    `💳 <b>Оплата:</b> ${escapeHtml(order.paymentLabel)}`,
    order.paymentMethod === 'cash'
      ? `💵 <b>Сдача с:</b> ${escapeHtml(order.changeFrom || 'Без сдачи')}`
      : null,
    ``,
    `<b>Товары:</b>`,
    itemsLines,
    order.discount > 0 ? `🏷 <b>Скидка (${escapeHtml(order.promoCode)}):</b> -${order.discount} ₽` : null,
    `🚚 <b>Доставка:</b> ${order.delivery > 0 ? `${order.delivery} ₽` : 'Бесплатно'}`,
    `💰 <b>Итого:</b> ${order.total} ₽`,
    order.comment ? `\n📝 <b>Комментарий:</b> ${escapeHtml(order.comment)}` : null
  ].filter(Boolean);

  return lines.join('\n');
}

async function sendOrderToTelegram(order) {
  const text = formatTelegramMessage(order);

  if (CONFIG.TELEGRAM_WORKER_URL) {
    const res = await fetch(CONFIG.TELEGRAM_WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order, text })
    });
    if (!res.ok) {
      throw new Error('Ошибка отправки через Worker');
    }
    return { mode: 'live' };
  }

  if (CONFIG.TELEGRAM_BOT_TOKEN && CONFIG.TELEGRAM_CHAT_ID) {
    const url = `https://api.telegram.org/bot${CONFIG.TELEGRAM_BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CONFIG.TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML'
      })
    });
    if (!res.ok) {
      throw new Error('Telegram API вернул ошибку');
    }
    return { mode: 'live' };
  }

  console.log('Заказ для Telegram:\n', text);
  return { mode: 'demo', text };
}

async function handleOrderSubmit(e) {
  e.preventDefault();
  if (!state.cart.length) return;

  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  const tg = document.getElementById('customerTg').value.trim();
  const deliveryType = getDeliveryType();
  const deliveryLabel = deliveryType === 'courier'
    ? `Доставка курьером (+${CONFIG.COURIER_PRICE} ₽)`
    : CONFIG.PICKUP_LABEL;
  const address = deliveryType === 'courier'
    ? document.getElementById('deliveryAddress').value.trim()
    : '';
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cash';
  const paymentLabel = paymentMethod === 'cash' ? 'Наличными' : 'Перевод';
  const changeFrom = paymentMethod === 'cash'
    ? document.getElementById('changeFromInput').value.trim()
    : '';
  const comment = document.getElementById('orderComment').value.trim();

  if (!name || !phone) {
    openStatusModal('Заполните данные', 'Укажите имя и телефон для связи по заказу.');
    return;
  }

  if (deliveryType === 'courier' && !address) {
    openStatusModal('Укажите адрес', 'Для доставки курьером укажите адрес.');
    return;
  }

  const { subtotal, discount, delivery, total } = calculateTotals();
  const order = {
    id: `FV-${Date.now().toString().slice(-6)}`,
    name,
    phone,
    tg,
    deliveryType,
    deliveryLabel,
    address,
    paymentMethod,
    paymentLabel,
    changeFrom,
    comment,
    promoCode: state.promo ? state.promo.code : '',
    items: state.cart.map(i => ({ ...i })),
    subtotal,
    discount,
    delivery,
    total
  };

  const submitBtn = document.getElementById('submitOrderBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправка...';

  try {
    const result = await sendOrderToTelegram(order);

    state.cart = [];
    state.promo = null;
    saveCart();
    document.getElementById('promoInput').value = '';
    document.getElementById('promoMessage').textContent = '';
    document.getElementById('orderForm').reset();
    syncDeliveryFields();
    syncPaymentFields();
    renderCart();
    closeCart();

    if (result.mode === 'live') {
      openStatusModal(
        `Заказ #${order.id} отправлен`,
        'Заявка ушла в Telegram. Менеджер свяжется с вами для подтверждения.'
      );
    } else {
      openStatusModal(
        `Заказ #${order.id} оформлен (тест)`,
        'Токен или чат Telegram ещё не указаны в CONFIG.\n\nТекст заявки выведен в консоль браузера.'
      );
    }
  } catch (err) {
    openStatusModal('Ошибка отправки', err.message || 'Не удалось отправить заказ в Telegram.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить заказ в Telegram';
    syncSubmitBtnVisibility();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('forvape_age_ok') === '1') {
    document.getElementById('ageBanner').classList.add('hidden');
  }

  document.getElementById('ageConfirmBtn').onclick = () => {
    localStorage.setItem('forvape_age_ok', '1');
    document.getElementById('ageBanner').classList.add('hidden');
  };

  document.getElementById('ageDeclineBtn').onclick = () => {
    window.location.href = 'https://google.com';
  };

  document.getElementById('searchInput').addEventListener('input', e => {
    state.search = e.target.value;
    renderProducts();
  });

  document.getElementById('onlyHitsToggle').addEventListener('change', e => {
    state.onlyHits = e.target.checked;
    renderProducts();
  });

  document.getElementById('sortSelect').addEventListener('change', e => {
    state.sort = e.target.value;
    renderProducts();
  });

  document.getElementById('openCartBtn').addEventListener('click', openCart);
  document.getElementById('applyPromoBtn').addEventListener('click', applyPromo);

  document.querySelectorAll('input[name="deliveryType"]').forEach(radio => {
    radio.addEventListener('change', syncDeliveryFields);
  });

  document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', syncPaymentFields);
  });

  document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);

  renderTicker();
  renderHomeFeatured();
  loadCart();
  updateTgBadge();
  renderCategories();
  renderProducts();
  renderCart();
  syncDeliveryFields();
  syncPaymentFields();
});
