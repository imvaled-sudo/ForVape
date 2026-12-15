/* ============================================================================
 * 1. КОНФИГУРАЦИЯ ПЛАТЁЖНЫХ ШЛЮЗОВ И TELEGRAM-БОТА (ВСТАВЛЯТЬ КЛЮЧИ СЮДА)
 * ========================================================================== */
const DEFAULT_KEYS = {
  // Выбор платёжки: 'DEMO' | 'YOOKASSA' | 'CLOUDPAYMENTS' | 'ROBOKASSA'
  ACTIVE_GATEWAY: 'DEMO',

  // URL вашего серверного обработчика (Cloudflare Worker / Node.js / PHP)
  // Нужен для ЮKassa и Robokassa, чтобы не светить секретные ключи в браузере
  BACKEND_PAYMENT_ENDPOINT: 'https://your-worker.workers.dev/create-payment',

  // Публичные идентификаторы платёжных систем
  YOOKASSA_SHOP_ID: '',          // Например: '123456'
  CLOUDPAYMENTS_PUBLIC_ID: '',   // Например: 'pk_1234567890abcdef'
  ROBOKASSA_MERCHANT_LOGIN: '',  // Например: 'forvape_shop'

  // Настройки Telegram-бота для получения оплаченных заказов
  TELEGRAM_BOT_TOKEN: '',        // Токен от @BotFather: '1234567890:AAH...'
  TELEGRAM_CHAT_ID: ''           // ID вашего чата или группы: '-1001234567890'
};

// Загружаем сохранённые через интерфейс настройки поверх дефолтных
let CONFIG = {
  ...DEFAULT_KEYS,
  ...JSON.parse(localStorage.getItem('forvape_config') || '{}')
};

/* ============================================================================
 * 2. КАТАЛОГ ТОВАРОВ
 * ========================================================================== */
const PRODUCTS = [
  { id: 1, category: 'pods', brand: 'Voopoo', name: 'Voopoo Vmate Pro', desc: 'Компактный POD, 900 мАч, экран, регулировка затяжки', price: 2190, oldPrice: 2590, badge: 'ХИТ', badgeType: 'hit', emoji: '🔋' },
  { id: 2, category: 'pods', brand: 'Vaporesso', name: 'Vaporesso XROS 4', desc: 'Алюминиевый корпус, картриджи Corex 2.0, быстрая зарядка', price: 2490, oldPrice: null, badge: 'НОВИНКА', badgeType: 'new', emoji: '⚡' },
  { id: 3, category: 'pods', brand: 'Smoant', name: 'Smoant Pasito 2', desc: 'Мощность до 80 Вт, аккумулятор 2500 мАч, RBA-база', price: 3190, oldPrice: 3690, badge: '-14%', badgeType: 'sale', emoji: '🎛️' },
  { id: 4, category: 'liquids', brand: 'Brusko', name: 'Brusko Salt Ягодный микс 30мл', desc: 'Насыщенный вкус лесных ягод с лёгким холодком, 20 мг', price: 450, oldPrice: 550, badge: 'АКЦИЯ', badgeType: 'sale', emoji: '🫐' },
  { id: 5, category: 'liquids', brand: 'Husky', name: 'Husky Double Ice Манго 30мл', desc: 'Двойной лёд и спелое тропическое манго', price: 520, oldPrice: null, badge: 'ХИТ', badgeType: 'hit', emoji: '🥭' },
  { id: 6, category: 'liquids', brand: 'Aroma Loot', name: 'Aroma Loot Клубника-Киви 30мл', desc: 'Сбалансированный кисло-сладкий микс на каждый день', price: 490, oldPrice: null, badge: null, badgeType: null, emoji: '🍓' },
  { id: 7, category: 'disposables', brand: 'Lost Mary', name: 'Lost Mary BM6000 Виноград', desc: 'До 6000 затяжек, индикатор жидкости и заряда Type-C', price: 1190, oldPrice: 1390, badge: 'АКЦИЯ', badgeType: 'sale', emoji: '🍇' },
  { id: 8, category: 'disposables', brand: 'Elf Bar', name: 'Elf Bar Pi9000 Арбузный лёд', desc: '9000 затяжек, мягкий мундштук, сетчатый испаритель', price: 1350, oldPrice: null, badge: 'НОВИНКА', badgeType: 'new', emoji: '🍉' },
  { id: 9, category: 'coils', brand: 'Vaporesso', name: 'Картридж XROS Series 0.6 Ом', desc: 'Верхняя заправка, объём 2 мл, защита от протечек SSS', price: 350, oldPrice: null, badge: null, badgeType: null, emoji: '🧩' },
  { id: 10, category: 'coils', brand: 'Voopoo', name: 'Картридж Vmate V2 0.7 Ом', desc: 'Объём 3 мл, улучшенная передача вкуса', price: 370, oldPrice: 420, badge: 'АКЦИЯ', badgeType: 'sale', emoji: '🔧' }
];

const PROMOCODES = {
  FORVAPE10: { type: 'percent', value: 10, label: 'Скидка 10% по промокоду FORVAPE10' },
  VAPE200: { type: 'fixed', value: 200, label: 'Скидка 200 ₽ по промокоду VAPE200' }
};

/* ============================================================================
 * 3. СОСТОЯНИЕ ПРИЛОЖЕНИЯ
 * ========================================================================== */
let state = {
  category: 'all',
  search: '',
  saleOnly: false,
  sort: 'popular',
  cart: JSON.parse(localStorage.getItem('forvape_cart') || '[]'),
  promo: null
};

/* ============================================================================
 * 4. ПЛАТЁЖНЫЙ МОДУЛЬ И ОТПРАВКА В TELEGRAM
 * ========================================================================== */
const PaymentGateway = {
  async startPayment(order) {
    // Сохраняем черновик заказа перед уходом на страницу оплаты
    localStorage.setItem('forvape_pending_order', JSON.stringify(order));

    if (order.paymentType === 'cash') {
      await this.completeOrder(order, 'Оплата при получении');
      return;
    }

    const gw = CONFIG.ACTIVE_GATEWAY;

    if (gw === 'DEMO') {
      this.openDemoPaymentModal(order);
      return;
    }

    if (gw === 'CLOUDPAYMENTS') {
      this.payWithCloudPayments(order);
      return;
    }

    if (gw === 'YOOKASSA' || gw === 'ROBOKASSA') {
      await this.payViaBackendRedirect(order, gw);
    }
  },

  // 1) Встроенный виджет CloudPayments
  payWithCloudPayments(order) {
    if (!CONFIG.CLOUDPAYMENTS_PUBLIC_ID || typeof cp === 'undefined') {
      alert('Укажите CloudPayments Public ID в настройках шлюза.');
      return;
    }
    const widget = new cp.CloudPayments();
    widget.pay('charge', {
      publicId: CONFIG.CLOUDPAYMENTS_PUBLIC_ID,
      description: `Заказ ${order.id} в магазине ForVape`,
      amount: order.total,
      currency: 'RUB',
      invoiceId: order.id,
      accountId: order.phone,
      skin: 'modern'
    }, {
      onSuccess: async () => {
        await this.completeOrder(order, 'Оплачено онлайн (CloudPayments)');
      },
      onFail: (reason) => {
        alert('Оплата не прошла: ' + (reason || 'отмена пользователем'));
      }
    });
  },

  // 2) Редирект на ЮKassa или Robokassa через серверный обработчик
  async payViaBackendRedirect(order, gatewayName) {
    if (!CONFIG.BACKEND_PAYMENT_ENDPOINT || CONFIG.BACKEND_PAYMENT_ENDPOINT.includes('your-worker')) {
      alert(`Укажите рабочий URL серверного обработчика для ${gatewayName} в настройках шлюза.`);
      return;
    }

    const returnUrl = `${window.location.origin}${window.location.pathname}?payment_status=success&order_id=${order.id}`;

    try {
      const res = await fetch(CONFIG.BACKEND_PAYMENT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: gatewayName,
          orderId: order.id,
          amount: order.total,
          description: `Заказ ${order.id} — ForVape`,
          returnUrl,
          shopId: CONFIG.YOOKASSA_SHOP_ID,
          merchantLogin: CONFIG.ROBOKASSA_MERCHANT_LOGIN
        })
      });

      const data = await res.json();
      if (data.confirmation_url) {
        window.location.href = data.confirmation_url;
      } else {
        throw new Error(data.error || 'Сервер не вернул ссылку на оплату');
      }
    } catch (err) {
      alert('Ошибка создания платежа: ' + err.message);
    }
  },

  // 3) Демо-окно оплаты (для тестирования без реальных списаний)
  openDemoPaymentModal(order) {
    const body = document.getElementById('statusModalBody');
    body.innerHTML = `
      <div class="age-badge" style="background:rgba(245,158,11,.15);color:#f59e0b;border-color:#f59e0b;">DEMO ШЛЮЗ</div>
      <h3>Оплата заказа ${order.id}</h3>
      <p style="color:var(--muted);margin:10px 0 20px;">
        Сумма к списанию: <strong style="color:#fff;font-size:18px;">${order.total} ₽</strong><br>
        После подтверждения заявка уйдёт в Telegram-бот.
      </p>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button class="btn btn-primary" id="confirmDemoPayBtn">Имитировать успешную оплату</button>
        <button class="btn btn-ghost" onclick="closeStatusModal()">Отмена</button>
      </div>
    `;
    document.getElementById('statusModal').classList.add('open');
    document.getElementById('confirmDemoPayBtn').onclick = async () => {
      await this.completeOrder(order, 'Оплачено онлайн (DEMO)');
    };
  },

  // Финализация заказа и отправка в Telegram
  async completeOrder(order, paymentStatusText) {
    order.paymentStatus = paymentStatusText;
    const tgSent = await sendOrderToTelegram(order);

    // Очищаем корзину
    state.cart = [];
    state.promo = null;
    saveCart();
    renderCart();
    closeCart();
    localStorage.removeItem('forvape_pending_order');

    const body = document.getElementById('statusModalBody');
    body.innerHTML = `
      <div style="font-size:44px;margin-bottom:10px;">✅</div>
      <h3>Заказ ${order.id} оформлен!</h3>
      <p style="color:var(--muted);margin:10px 0 18px;">
        Статус: <strong>${paymentStatusText}</strong><br>
        ${tgSent
          ? 'Уведомление успешно отправлено менеджеру в Telegram.'
          : 'Заказ сохранён (токен Telegram-бота не указан в настройках).'}
      </p>
      <button class="btn btn-primary" onclick="closeStatusModal()">Вернуться в каталог</button>
    `;
    document.getElementById('statusModal').classList.add('open');
  },

  // Проверка возврата со страницы платёжного шлюза по URL-параметрам
  async checkRedirectReturn() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment_status') === 'success') {
      const savedOrder = JSON.parse(localStorage.getItem('forvape_pending_order') || 'null');
      if (savedOrder) {
        await this.completeOrder(savedOrder, `Оплачено онлайн (${CONFIG.ACTIVE_GATEWAY})`);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }
};

async function sendOrderToTelegram(order) {
  if (!CONFIG.TELEGRAM_BOT_TOKEN || !CONFIG.TELEGRAM_CHAT_ID) {
    console.warn('Telegram не настроен. Заказ:', order);
    return false;
  }

  const itemsLines = order.items
    .map((item, i) => `${i + 1}. ${item.name} × ${item.qty} шт. — ${item.price * item.qty} ₽`)
    .join('\n');

  const text = [
    `🔥 <b>НОВЫЙ ЗАКАЗ ${order.id} — ForVape</b>`,
    `💳 <b>Статус:</b> ${order.paymentStatus}`,
    ``,
    `👤 <b>Клиент:</b> ${order.name}`,
    `📞 <b>Телефон:</b> ${order.phone}`,
    order.tg ? `✈️ <b>Telegram:</b> ${order.tg}` : null,
    `🚚 <b>Получение:</b> ${order.deliveryLabel}`,
    order.address ? `📍 <b>Адрес:</b> ${order.address}` : null,
    order.comment ? `💬 <b>Комментарий:</b> ${order.comment}` : null,
    ``,
    `🛒 <b>Состав заказа:</b>`,
    itemsLines,
    ``,
    order.discount > 0 ? `🏷 <b>Скидка:</b> −${order.discount} ₽` : null,
    `💰 <b>ИТОГО: ${order.total} ₽</b>`
  ].filter(Boolean).join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${CONFIG.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CONFIG.TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML'
      })
    });
    const data = await res.json();
    return Boolean(data.ok);
  } catch (err) {
    console.error('Ошибка отправки в Telegram:', err);
    return false;
  }
}

/* ============================================================================
 * 5. РЕНДЕР КАТАЛОГА И КОРЗИНЫ
 * ========================================================================== */
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const empty = document.getElementById('emptyState');

  let list = PRODUCTS.filter(p => {
    const matchCat = state.category === 'all' || p.category === state.category;
    const matchSale = !state.saleOnly || Boolean(p.oldPrice);
    const q = state.search.trim().toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q);
    return matchCat && matchSale && matchSearch;
  });

  if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);

  if (!list.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  grid.innerHTML = list.map(p => `
    <article class="product-card">
      <div>
        <div class="product-top">
          <span class="product-brand">${p.brand}</span>
          ${p.badge ? `<span class="badge badge-${p.badgeType}">${p.badge}</span>` : ''}
        </div>
        <div class="product-emoji">${p.emoji}</div>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
      </div>
      <div class="product-bottom">
        <div class="price-wrap">
          ${p.oldPrice ? `<span class="old-price">${p.oldPrice} ₽</span>` : ''}
          <span class="cur-price">${p.price} ₽</span>
        </div>
        <button class="btn btn-primary" onclick="addToCart(${p.id})">В корзину</button>
      </div>
    </article>
  `).join('');
}

function addToCart(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ ...product, qty: 1 });
  }
  saveCart();
  renderCart();
}

function changeQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== productId);
  }
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('forvape_cart', JSON.stringify(state.cart));
}

function calculateTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  let discount = 0;

  if (state.promo && subtotal > 0) {
    discount = state.promo.type === 'percent'
      ? Math.round(subtotal * (state.promo.value / 100))
      : Math.min(subtotal, state.promo.value);
  }

  const deliveryMethod = document.getElementById('deliveryMethod').value;
  const delivery = (deliveryMethod === 'courier' && subtotal > 0) ? 300 : 0;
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
        <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
        <strong>${item.qty}</strong>
        <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
      </div>
    </div>
  `).join('');

  const { subtotal, discount, delivery, total } = calculateTotals();
  document.getElementById('subtotalPrice').textContent = `${subtotal} ₽`;
  document.getElementById('discountPrice').textContent = discount > 0 ? `−${discount} ₽` : '0 ₽';
  document.getElementById('deliveryPrice').textContent = delivery > 0 ? `${delivery} ₽` : 'Бесплатно';
  document.getElementById('totalPrice').textContent = `${total} ₽`;
  syncSubmitBtnVisibility();
}

/* ============================================================================
 * 6. НАСТРОЙКИ ШЛЮЗА И СОБЫТИЯ ИНТЕРФЕЙСА
 * ========================================================================== */
function updateGatewayBadge() {
  const label = document.getElementById('gatewayStatusLabel');
  const dot = document.getElementById('gatewayDot');
  const hint = document.getElementById('activeGatewayHint');

  label.textContent = `Шлюз: ${CONFIG.ACTIVE_GATEWAY}`;
  hint.textContent = `Активный шлюз: ${CONFIG.ACTIVE_GATEWAY}`;
  dot.classList.toggle('live', CONFIG.ACTIVE_GATEWAY !== 'DEMO');
}
function syncSubmitBtnVisibility() {
  const btn = document.getElementById('submitOrderBtn');
  if (!btn) return;
  const drawerOpen = document.getElementById('cartDrawer').classList.contains('open');
  const hasItems = state.cart.length > 0;
  btn.style.display = (drawerOpen && hasItems) ? 'inline-flex' : 'none';
}
function openCart() {
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
  syncSubmitBtnVisibility();
}
function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
  syncSubmitBtnVisibility();
}
function closeStatusModal() {
  document.getElementById('statusModal').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  // Проверка 18+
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

  // Категории, поиск, сортировка
  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.category = btn.dataset.cat;
      renderProducts();
    };
  });

  const searchInput = document.getElementById('searchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  searchInput.oninput = (e) => {
    state.search = e.target.value;
    clearBtn.style.display = state.search ? 'block' : 'none';
    renderProducts();
  };
  clearBtn.onclick = () => {
    searchInput.value = '';
    state.search = '';
    clearBtn.style.display = 'none';
    renderProducts();
  };

  document.getElementById('saleOnlyFilter').onchange = (e) => {
    state.saleOnly = e.target.checked;
    renderProducts();
  };
  document.getElementById('sortSelect').onchange = (e) => {
    state.sort = e.target.value;
    renderProducts();
  };
  document.getElementById('resetFiltersBtn').onclick = () => {
    state.category = 'all';
    state.search = '';
    state.saleOnly = false;
    searchInput.value = '';
    document.getElementById('saleOnlyFilter').checked = false;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
    renderProducts();
  };

  // Корзина и оформление
  document.getElementById('openCartBtn').onclick = openCart;
  document.getElementById('closeCartBtn').onclick = closeCart;
  document.getElementById('cartOverlay').onclick = closeCart;

  document.getElementById('deliveryMethod').onchange = (e) => {
    document.getElementById('deliveryAddress').style.display = e.target.value === 'courier' ? 'block' : 'none';
    renderCart();
  };

  document.getElementById('applyPromoBtn').onclick = () => {
    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    const msg = document.getElementById('promoMsg');
    if (PROMOCODES[code]) {
      state.promo = PROMOCODES[code];
      msg.style.color = 'var(--accent)';
      msg.textContent = `✓ ${PROMOCODES[code].label}`;
    } else {
      state.promo = null;
      msg.style.color = 'var(--danger)';
      msg.textContent = 'Промокод не найден';
    }
    renderCart();
  };

  document.getElementById('orderForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!state.cart.length) return;

    const deliverySelect = document.getElementById('deliveryMethod');
    const paymentType = document.querySelector('input[name="paymentType"]:checked').value;
    const { subtotal, discount, delivery, total } = calculateTotals();

    const order = {
      id: 'FV-' + Math.floor(100000 + Math.random() * 900000),
      name: document.getElementById('customerName').value.trim(),
      phone: document.getElementById('customerPhone').value.trim(),
      tg: document.getElementById('customerTg').value.trim(),
      deliveryLabel: deliverySelect.options[deliverySelect.selectedIndex].text,
      address: deliverySelect.value === 'courier' ? document.getElementById('deliveryAddress').value.trim() : '',
      comment: document.getElementById('orderComment').value.trim(),
      paymentType,
      items: [...state.cart],
      subtotal,
      discount,
      delivery,
      total
    };

    await PaymentGateway.startPayment(order);
  };

  // Модальное окно настроек
  const settingsModal = document.getElementById('settingsModal');
  document.getElementById('openSettingsBtn').onclick = () => {
    document.getElementById('cfgGateway').value = CONFIG.ACTIVE_GATEWAY;
    document.getElementById('cfgBackendUrl').value = CONFIG.BACKEND_PAYMENT_ENDPOINT;
    document.getElementById('cfgYooShopId').value = CONFIG.YOOKASSA_SHOP_ID;
    document.getElementById('cfgCpPublicId').value = CONFIG.CLOUDPAYMENTS_PUBLIC_ID;
    document.getElementById('cfgRoboLogin').value = CONFIG.ROBOKASSA_MERCHANT_LOGIN;
    document.getElementById('cfgTgToken').value = CONFIG.TELEGRAM_BOT_TOKEN;
    document.getElementById('cfgTgChatId').value = CONFIG.TELEGRAM_CHAT_ID;
    settingsModal.classList.add('open');
  };
  document.getElementById('closeSettingsBtn').onclick = () => settingsModal.classList.remove('open');

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    };
  });

  document.getElementById('saveSettingsBtn').onclick = () => {
    CONFIG.ACTIVE_GATEWAY = document.getElementById('cfgGateway').value;
    CONFIG.BACKEND_PAYMENT_ENDPOINT = document.getElementById('cfgBackendUrl').value.trim();
    CONFIG.YOOKASSA_SHOP_ID = document.getElementById('cfgYooShopId').value.trim();
    CONFIG.CLOUDPAYMENTS_PUBLIC_ID = document.getElementById('cfgCpPublicId').value.trim();
    CONFIG.ROBOKASSA_MERCHANT_LOGIN = document.getElementById('cfgRoboLogin').value.trim();
    CONFIG.TELEGRAM_BOT_TOKEN = document.getElementById('cfgTgToken').value.trim();
    CONFIG.TELEGRAM_CHAT_ID = document.getElementById('cfgTgChatId').value.trim();

    localStorage.setItem('forvape_config', JSON.stringify(CONFIG));
    updateGatewayBadge();
    settingsModal.classList.remove('open');
  };

  document.getElementById('testTgBtn').onclick = async () => {
    CONFIG.TELEGRAM_BOT_TOKEN = document.getElementById('cfgTgToken').value.trim();
    CONFIG.TELEGRAM_CHAT_ID = document.getElementById('cfgTgChatId').value.trim();
    const ok = await sendOrderToTelegram({
      id: 'TEST-001',
      paymentStatus: 'Тестовое подключение',
      name: 'Проверка ForVape',
      phone: '+7 (999) 000-00-00',
      deliveryLabel: 'Самовывоз',
      items: [{ name: 'Тестовый товар', qty: 1, price: 100 }],
      discount: 0,
      total: 100
    });
    alert(ok ? '✅ Тестовое сообщение пришло в Telegram!' : '❌ Ошибка: проверьте Token и Chat ID.');
  };

  // Первый запуск
  updateGatewayBadge();
  renderProducts();
  renderCart();
  PaymentGateway.checkRedirectReturn();
});
