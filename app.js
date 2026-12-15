const CONFIG = {
  // Можно указать прямой URL Cloudflare Worker (рекомендуется, чтобы скрыть токен бота)
  // или задать TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID для прямого теста
  TELEGRAM_WORKER_URL: '',
  TELEGRAM_BOT_TOKEN: '',
  TELEGRAM_CHAT_ID: '',
  COURIER_PRICE: 300,
  PROMO_CODES: {
    FORVAPE10: { type: 'percent', value: 10, label: 'Скидка 10%' },
    SALE200: { type: 'fixed', value: 200, label: 'Скидка 200 ₽' }
  }
};

const PRODUCTS = [
  { id: 1, name: 'Elf Bar Pi9000 Арбузный лёд', category: 'Одноразки', price: 1350, desc: 'До 9000 затяжек, освежающий арбуз с холодком.' },
  { id: 2, name: 'Lost Mary BM6000 Виноград', category: 'Одноразки', price: 1190, desc: 'Компактный формат, насыщенный вкус тёмного винограда.' },
  { id: 3, name: 'XROS 4 Mini POD-система', category: 'POD-системы', price: 2290, desc: 'Лёгкий корпус, регулировка обдува и быстрая зарядка.' },
  { id: 4, name: 'Chaser Lux Мята Лимон', category: 'Жидкости', price: 590, desc: 'Яркий цитрус с прохладной мятой, 30 мл.' },
  { id: 5, name: 'Husky Double Ice Ягоды', category: 'Жидкости', price: 620, desc: 'Лесные ягоды с морозным послевкусием, 30 мл.' },
  { id: 6, name: 'Картридж XROS 0.6 Ом', category: 'Расходники', price: 350, desc: 'Сменный картридж с сеткой для чистой вкусопередачи.' }
];

const CATEGORIES = ['Все', 'Одноразки', 'POD-системы', 'Жидкости', 'Расходники'];

const state = {
  category: 'Все',
  search: '',
  cart: [],
  promo: null
};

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

  const filtered = PRODUCTS.filter(p => {
    const matchCat = state.category === 'Все' || p.category === state.category;
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--muted);">По вашему запросу ничего не найдено.</p>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <article class="product-card">
      <div>
        <div class="product-cat">${p.category}</div>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
      </div>
      <div class="product-bottom">
        <span class="product-price">${p.price} ₽</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="addToCart(${p.id})">В корзину</button>
      </div>
    </article>
  `).join('');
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
  renderCart();
}

function changeQty(productId, delta) {
  const idx = state.cart.findIndex(item => item.id === productId);
  if (idx === -1) return;

  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }
  renderCart();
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

  const deliveryMethod = document.getElementById('deliveryMethod')?.value || 'pickup';
  const delivery = deliveryMethod === 'courier' && subtotal > 0 ? CONFIG.COURIER_PRICE : 0;
  const total = Math.max(0, subtotal - discount + delivery);

  return { subtotal, discount, delivery, total };
}

function renderCart() {
  const countEl = document.getElementById('cartCount');
  const container = document.getElementById('cartItemsContainer');
  const formWrapper = document.getElementById('checkoutFormWrapper');

  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  countEl.textContent = totalQty;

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

  const { subtotal, discount, delivery, total } = calculateTotals();
  document.getElementById('subtotalPrice').textContent = `${subtotal} ₽`;
  document.getElementById('discountPrice').textContent = discount > 0 ? `-${discount} ₽` : '0 ₽';
  document.getElementById('deliveryPrice').textContent = delivery > 0 ? `${delivery} ₽` : 'Бесплатно';
  document.getElementById('totalPrice').textContent = `${total} ₽`;

  syncSubmitBtnVisibility();
}

function syncDeliveryFields() {
  const method = document.getElementById('deliveryMethod')?.value;
  const addressBox = document.getElementById('deliveryAddressBox');
  const addressInput = document.getElementById('deliveryAddress');
  if (!addressBox || !addressInput) return;

  const isCourier = method === 'courier';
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
    `<b>Состав заказа:</b>`,
    itemsLines,
    order.discount > 0 ? `🏷 <b>Скидка:</b> -${order.discount} ₽` : null,
    `🚚 <b>Доставка:</b> ${order.delivery > 0 ? `${order.delivery} ₽` : 'Бесплатно'}`,
    `💰 <b>Итого:</b> ${order.total} ₽`,
    order.comment ? `\n📝 <b>Комментарий:</b> ${escapeHtml(order.comment)}` : null
  ].filter(Boolean);

  return lines.join('\n');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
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

  // Режим предпросмотра, если токен/чат ещё не вписаны
  console.log('Заказ для Telegram:\n', text);
  return { mode: 'demo', text };
}

async function handleOrderSubmit(e) {
  e.preventDefault();
  if (!state.cart.length) return;

  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  const tg = document.getElementById('customerTg').value.trim();
  const deliverySelect = document.getElementById('deliveryMethod');
  const deliveryMethod = deliverySelect.value;
  const deliveryLabel = deliverySelect.options[deliverySelect.selectedIndex].text;
  const address = deliveryMethod === 'courier'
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

  if (deliveryMethod === 'courier' && !address) {
    openStatusModal('Укажите адрес', 'Для доставки курьером необходимо заполнить адрес.');
    return;
  }

  const { subtotal, discount, delivery, total } = calculateTotals();
  const order = {
    id: `FV-${Date.now().toString().slice(-6)}`,
    name,
    phone,
    tg,
    deliveryMethod,
    deliveryLabel,
    address,
    paymentMethod,
    paymentLabel,
    changeFrom,
    comment,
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
        'Заявка передана в Telegram. Менеджер свяжется с вами для подтверждения.'
      );
    } else {
      openStatusModal(
        `Заказ #${order.id} сформирован (тест)`,
        'Токен или чат Telegram ещё не указаны в CONFIG.\n\nТекст заявки выведен в консоль браузера.'
      );
    }
  } catch (err) {
    openStatusModal('Ошибка отправки', err.message || 'Не удалось отправить заказ в Telegram.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить заказ';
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

  document.getElementById('openCartBtn').addEventListener('click', openCart);
  document.getElementById('applyPromoBtn').addEventListener('click', applyPromo);
  document.getElementById('deliveryMethod').addEventListener('change', syncDeliveryFields);
  document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', syncPaymentFields);
  });
  document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);

  updateTgBadge();
  renderCategories();
  renderProducts();
  renderCart();
  syncDeliveryFields();
  syncPaymentFields();
});
