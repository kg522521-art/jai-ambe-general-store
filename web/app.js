const PRODUCTS = [
  { id: 'tomato', name: 'Farm Tomatoes', gu: 'ખેતરના ટામેટાં', category: 'Vegetables', emoji: '🍅', price: 32, unit: '500 g', badge: 'FARM FRESH' },
  { id: 'spinach', name: 'Fresh Spinach', gu: 'તાજી પાલક', category: 'Vegetables', emoji: '🥬', price: 25, unit: '1 bunch', badge: 'PICKED TODAY' },
  { id: 'banana', name: 'Robusta Bananas', gu: 'રોબસ્ટા કેળાં', category: 'Fruits', emoji: '🍌', price: 48, unit: '6 pieces', badge: 'SWEET & RIPE' },
  { id: 'orange', name: 'Juicy Oranges', gu: 'રસદાર સંતરાં', category: 'Fruits', emoji: '🍊', price: 65, unit: '500 g', badge: 'SEASONAL' },
  { id: 'milk', name: 'Full Cream Milk', gu: 'ફુલ ક્રીમ દૂધ', category: 'Dairy', emoji: '🥛', price: 34, unit: '500 ml', badge: 'FRESH DAILY' },
  { id: 'paneer', name: 'Fresh Paneer', gu: 'તાજું પનીર', category: 'Dairy', emoji: '🧀', price: 92, unit: '200 g', badge: 'MADE FRESH' },
  { id: 'rice', name: 'Everyday Rice', gu: 'રોજિંદા ચોખા', category: 'Pantry', emoji: '🍚', price: 76, unit: '1 kg', badge: 'STORE PICK' },
  { id: 'oil', name: 'Groundnut Oil', gu: 'મગફળીનું તેલ', category: 'Pantry', emoji: '🫙', price: 148, unit: '1 litre', badge: 'KITCHEN BASIC' }
];
const CATEGORIES = ['All', 'Fruits', 'Vegetables', 'Dairy', 'Pantry'];
const STORE_KEY = 'jai-ambe-store-v1';
const defaults = {
  cart: {},
  orders: [],
  adminPin: '',
  logo: '',
  qr: '',
  storeName: 'Jai Ambe',
  stock: Object.fromEntries(PRODUCTS.map((item) => [item.id, 20])),
  productImages: {}
};
let state = loadState();
let activeCategory = 'All';
let adminTab = 'Orders';
let locationLink = '';
let pendingDeleteOrderId = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      ...defaults,
      ...saved,
      stock: { ...defaults.stock, ...saved.stock },
      productImages: { ...defaults.productImages, ...saved.productImages }
    };
  } catch (error) {
    console.error('Could not load saved store data', error);
    return { ...defaults };
  }
}
function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}
function money(value) { return `₹${Number(value).toLocaleString('en-IN')}`; }
function product(id) { return PRODUCTS.find((item) => item.id === id); }
function cartCount() { return Object.values(state.cart).reduce((sum, qty) => sum + qty, 0); }
function cartTotal() {
  return Object.entries(state.cart).reduce((sum, [id, qty]) => sum + (product(id)?.price || 0) * qty, 0);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('visible');
  window.setTimeout(() => element.classList.remove('visible'), 2200);
}
function renderBrand() {
  document.querySelector('#store-name').textContent = state.storeName;
  document.querySelector('#brand-icon').innerHTML = state.logo ? `<img src="${state.logo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : 'જ';
}
function renderCategories() {
  document.querySelector('#categories').innerHTML = CATEGORIES.map((category) =>
    `<button class="category-button ${activeCategory === category ? 'active' : ''}" data-category="${category}">${category}${category === 'All' ? ' · બધા' : ''}</button>`
  ).join('');
}
function renderProducts() {
  const query = document.querySelector('#search-input').value.trim().toLowerCase();
  const filtered = PRODUCTS.filter((item) =>
    (activeCategory === 'All' || item.category === activeCategory) &&
    (!query || `${item.name} ${item.gu} ${item.category}`.toLowerCase().includes(query))
  );
  document.querySelector('#product-grid').innerHTML = filtered.length ? filtered.map((item) => `
    <article class="product-card">
      <div class="product-image"><span class="product-badge">${(state.stock[item.id] || 0) > 0 ? item.badge : 'OUT OF STOCK'}</span>${state.productImages[item.id] ? `<img class="product-photo" src="${state.productImages[item.id]}" alt="${escapeHtml(item.name)}">` : item.emoji}</div>
      <div class="product-info"><div><h3>${item.name}</h3><p>${item.gu} · ${item.unit}</p></div><span class="price">${money(item.price)}</span></div>
      <p class="product-stock">${state.stock[item.id] || 0} available · ઉપલબ્ધ</p>
      <button class="add-button" data-add="${item.id}" ${(state.stock[item.id] || 0) <= (state.cart[item.id] || 0) ? 'disabled' : ''}>${(state.stock[item.id] || 0) < 1 ? 'Out of stock · સ્ટોક નથી' : (state.stock[item.id] || 0) <= (state.cart[item.id] || 0) ? 'Maximum in cart · કાર્ટમાં મર્યાદા' : 'Add to cart · કાર્ટમાં ઉમેરો'}</button>
    </article>`).join('') : '<div class="empty-state">No groceries found · કોઈ વસ્તુ મળી નથી</div>';
}
function openDrawer(content) {
  document.querySelector('#drawer-content').innerHTML = content;
  document.querySelector('#overlay').hidden = false;
}
function closeDrawer() {
  document.querySelector('#overlay').hidden = true;
  document.querySelector('#drawer-content').innerHTML = '';
}
function renderCart() {
  const lines = Object.entries(state.cart).filter(([, qty]) => qty > 0).map(([id, qty]) => {
    const item = product(id);
    return `<div class="cart-line"><span class="cart-emoji">${item.emoji}</span><span><strong>${item.name}</strong><small>${item.gu} · ${money(item.price)}</small></span><span class="quantity"><button data-qty="${id}" data-delta="-1" aria-label="Remove one">−</button>${qty}<button data-qty="${id}" data-delta="1" aria-label="Add one">+</button></span></div>`;
  }).join('');
  openDrawer(`<span class="eyebrow">YOUR BASKET · તમારી થેલી</span><h2 id="drawer-title">Your cart</h2><p class="drawer-subtitle">તમારી પસંદગીની વસ્તુઓ.</p>${lines || '<p class="empty-state">Your cart is waiting for something fresh.<br>તમારી થેલી ખાલી છે.</p>'}${lines ? `<div class="total-row"><span>Total · કુલ</span><span>${money(cartTotal())}</span></div><button class="full-button" id="checkout-start">Continue to checkout · આગળ વધો</button>` : '<button class="full-button" id="continue-shopping">Continue shopping · ખરીદી ચાલુ રાખો</button>'}`);
}
function renderCheckout() {
  const upiOption = state.qr
    ? '<option value="UPI at delivery">UPI at delivery · ડિલિવરી વખતે UPI</option>'
    : '<option value="UPI at delivery" disabled>UPI · add QR in admin settings</option>';
  const qr = state.qr
    ? `<div id="upi-payment" hidden><p class="hint">Scan the store QR when the order arrives. Payment is confirmed by the store. · ઓર્ડર આવે ત્યારે દુકાનનો QR સ્કેન કરો.</p><img class="qr-preview" src="${state.qr}" alt="Store UPI QR code"></div>`
    : '';
  openDrawer(`<span class="eyebrow">DELIVERY DETAILS · ડિલિવરીની વિગતો</span><h2 id="drawer-title">Checkout</h2><p class="drawer-subtitle">Where should we bring your groceries? · સામાન ક્યાં પહોંચાડવો?</p>
    <form id="checkout-form">
      <label for="customer-name">Your name · તમારું નામ</label><input class="field" id="customer-name" name="name" required maxlength="80" autocomplete="name">
      <label for="customer-phone">Phone number · ફોન નંબર</label><input class="field" id="customer-phone" name="phone" required inputmode="tel" maxlength="20" autocomplete="tel">
      <label for="customer-address">Delivery address · ડિલિવરીનું સરનામું</label><textarea class="field" id="customer-address" name="address" required maxlength="300" autocomplete="street-address"></textarea>
      <button class="secondary-button" type="button" id="share-location">Use my current location · મારું સ્થળ ઉમેરો</button><p class="hint" id="location-status">${locationLink ? 'Location attached · સ્થળ ઉમેર્યું' : 'Location is optional and only shared with your order. · સ્થળ ઉમેરવું વૈકલ્પિક છે.'}</p>
      <label for="payment-method">Payment method · ચુકવણીની રીત</label><select class="field" id="payment-method" name="payment"><option value="Cash on delivery">Cash on delivery · ઘરે રોકડ</option>${upiOption}</select>${qr}
      <div class="total-row"><span>Total · કુલ</span><span>${money(cartTotal())}</span></div><button class="full-button" type="submit">Place order · ઓર્ડર આપો</button>
    </form>`);
}
function renderSuccess() {
  openDrawer(`<span class="eyebrow">ORDER RECEIVED · ઓર્ડર મળ્યો</span><h2 id="drawer-title">Thank you!</h2><div class="success-mark">✓</div><p class="success-message">Thank you for your order, and visit again.<br>તમારા ઓર્ડર બદલ આભાર, ફરીથી પધારજો.</p><p class="success-message"><strong>જય સ્વામિનારાયણ · જય અંબે</strong></p><button class="full-button" id="success-done">Back to store · દુકાને પાછા જાઓ</button>`);
}
function adminLogin() {
  const firstUse = !state.adminPin;
  openDrawer(`<span class="eyebrow">STORE TEAM · દુકાન સંચાલન</span><h2 id="drawer-title">${firstUse ? 'Set admin password' : 'Admin sign in'}</h2><p class="drawer-subtitle">${firstUse ? 'Create a password for this device. · આ ઉપકરણ માટે પાસવર્ડ બનાવો.' : 'દુકાનના સંચાલન માટે પ્રવેશ કરો.'}</p><form id="admin-login-form"><label for="admin-pin">Admin password · એડમિન પાસવર્ડ</label><input class="field" type="password" inputmode="text" id="admin-pin" ${firstUse ? 'minlength="4" autocomplete="new-password"' : 'autocomplete="current-password"'} required><button class="full-button" type="submit">${firstUse ? 'Set password · પાસવર્ડ બનાવો' : 'Sign in · પ્રવેશ કરો'}</button></form>`);
}
function renderAdmin() {
  const tabs = [
    { id: 'Orders', label: 'Orders · ઓર્ડર' },
    { id: 'Stock', label: 'Stock · સ્ટોક' },
    { id: 'Settings', label: 'Settings · સેટિંગ' }
  ];
  const tabButtons = tabs.map(({ id, label }) =>
    `<button class="${adminTab === id ? 'active' : ''}" data-admin-tab="${id}">${label}</button>`
  ).join('');
  const body = adminTab === 'Orders' ? renderOrders() : adminTab === 'Stock' ? renderStock() : renderSettings();
  openDrawer(`<span class="eyebrow">PRIVATE STORE PANEL · ખાનગી સંચાલન</span><h2 id="drawer-title">Store admin</h2><p class="drawer-subtitle">Visible only after admin sign-in · એડમિન પ્રવેશ પછી જ દેખાય</p><nav class="admin-nav">${tabButtons}</nav>${body}<button class="secondary-button" id="admin-signout">Sign out · બહાર નીકળો</button>`);
}
function renderStock() {
  const rows = PRODUCTS.map((item) => `
    <div class="stock-row">
      <div class="stock-product"><strong>${item.name}</strong><small>${item.gu} · ${item.unit} per item</small><label class="stock-image-label" for="stock-image-${item.id}">${state.productImages[item.id] ? 'Replace product image · ફોટો બદલો' : 'Add product image · ફોટો ઉમેરો'}</label><input class="stock-image-input" id="stock-image-${item.id}" name="image-${item.id}" type="file" accept="image/*" aria-label="Upload ${item.name} image">${state.productImages[item.id] ? `<button class="remove-image-button" type="button" data-remove-product-image="${item.id}">Remove image · ફોટો કાઢો</button>` : ''}</div>
      <span class="stock-controls"><button class="stock-step" type="button" data-stock-step="-1" data-stock-id="${item.id}" aria-label="Remove one ${item.name} from stock">−</button><input class="field stock-input" id="stock-${item.id}" name="${item.id}" type="number" min="0" max="99999" step="1" required value="${state.stock[item.id] || 0}" aria-label="${item.name} stock count"><button class="stock-step" type="button" data-stock-step="1" data-stock-id="${item.id}" aria-label="Add one ${item.name} to stock">+</button></span>
    </div>`).join('');
  return `<p class="hint">Use +/− to adjust available packs, or upload a photo for each product. New orders reduce stock automatically. · +/− વડે સ્ટોક બદલો અથવા વસ્તુનો ફોટો ઉમેરો; નવા ઓર્ડરથી સ્ટોક ઘટશે.</p><form id="stock-form"><div class="stock-list">${rows}</div><button class="full-button" type="submit">Save stock and images · સ્ટોક અને ફોટા સાચવો</button></form>`;
}
function renderOrders() {
  if (!state.orders.length) return '<p class="empty-state">No orders yet · હજી કોઈ ઓર્ડર નથી</p>';
  return state.orders.map((order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const deleting = pendingDeleteOrderId === order.id;
    return `<article class="order-card"><strong>${escapeHtml(order.name)} · ${money(order.total)}</strong><p>${escapeHtml(order.phone)}<br>${escapeHtml(order.address)}</p><p>${items.map((line) => `${line.qty} × ${escapeHtml(line.name)}`).join('<br>')}<br>Payment: ${escapeHtml(order.payment)} · ${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>${order.location ? `<a class="location-link" target="_blank" rel="noopener noreferrer" href="${escapeHtml(order.location)}">Open customer location · ગ્રાહકનું સ્થળ જુઓ ↗</a>` : '<p class="hint">No location shared · સ્થળ ઉમેર્યું નથી</p>'}${deleting ? '<p class="delete-confirm">Delete this order and return its items to stock? · ઓર્ડર કાઢી વસ્તુઓનો સ્ટોક પાછો ઉમેરવો?</p><div class="order-actions"><button class="delete-button" data-confirm-delete-order="' + escapeHtml(order.id) + '">Delete order · ઓર્ડર કાઢો</button><button class="secondary-button" data-cancel-delete-order>Keep order · રાખો</button></div>' : '<button class="delete-button" data-delete-order="' + escapeHtml(order.id) + '">Delete order · ઓર્ડર કાઢો</button>'}</article>`;
  }).join('');
}
function renderSettings() {
  return `<form id="settings-form">
    <label for="store-name-setting">Store name · દુકાનનું નામ</label><input class="field" id="store-name-setting" value="${escapeHtml(state.storeName)}" maxlength="40">
    <label for="logo-upload">Store logo · દુકાનનો લોગો</label>${state.logo ? `<img class="admin-logo-preview" src="${state.logo}" alt="Current store logo"><button class="secondary-button" id="remove-logo" type="button">Remove current logo · હાલનો લોગો કાઢો</button>` : '<p class="hint">No custom logo set. · પોતાનો લોગો મૂક્યો નથી.</p>'}<input class="field" type="file" id="logo-upload" accept="image/*"><p class="hint">Choose a square image to add or replace your logo. · લોગો ઉમેરવા કે બદલવા ચોરસ ફોટો પસંદ કરો.</p>
    <label for="qr-upload">UPI QR code · UPI ક્યુઆર કોડ</label><input class="field" type="file" id="qr-upload" accept="image/*"><p class="hint">Shown to customers at checkout. · ચેકઆઉટ વખતે ગ્રાહકને દેખાશે.</p>
    <label for="new-admin-pin">Change admin password · એડમિન પાસવર્ડ બદલો</label><input class="field" type="password" id="new-admin-pin" minlength="4" maxlength="64" autocomplete="new-password" placeholder="At least 4 characters">
    <button class="full-button" type="submit">Save settings · સેટિંગ સાચવો</button>
  </form><p class="hint">This demo stores settings and orders on this device only. · આ ડેમોમાં સેટિંગ અને ઓર્ડર ફક્ત આ ઉપકરણમાં સાચવાય છે.</p>`;
}
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (file.size > 1024 * 1024) return reject(new Error('Please choose an image smaller than 1 MB.'));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}
function captureLocation() {
  if (!navigator.geolocation) {
    document.querySelector('#location-status').textContent = 'Location is not available in this app. · આ એપમાં સ્થળ ઉપલબ્ધ નથી.';
    return;
  }
  document.querySelector('#location-status').textContent = 'Requesting location permission… · સ્થળની પરવાનગી માંગી રહ્યા છીએ…';
  navigator.geolocation.getCurrentPosition((position) => {
    const { latitude, longitude } = position.coords;
    locationLink = `https://maps.google.com/?q=${latitude},${longitude}`;
    document.querySelector('#location-status').textContent = 'Location attached to this order. · આ ઓર્ડરમાં સ્થળ ઉમેર્યું.';
  }, (error) => {
    document.querySelector('#location-status').textContent = error.code === error.PERMISSION_DENIED
      ? 'Location permission was not granted. · સ્થળની પરવાનગી મળી નથી.'
      : 'Could not get location. You can still place your order. · સ્થળ મળ્યું નથી, સરનામું આપી ઓર્ડર કરો.';
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
}
function renderCount() { document.querySelector('#cart-count').textContent = cartCount(); }

renderBrand();
renderCategories();
renderProducts();
renderCount();

document.addEventListener('click', (event) => {
  const target = event.target;
  const add = target.closest('[data-add]');
  const category = target.closest('[data-category]');
  const quantity = target.closest('[data-qty]');
  const adminTabButton = target.closest('[data-admin-tab]');
  const stockStep = target.closest('[data-stock-step]');
  const deleteOrder = target.closest('[data-delete-order]');
  const confirmDeleteOrder = target.closest('[data-confirm-delete-order]');
  if (stockStep) {
    const input = document.querySelector(`#stock-${CSS.escape(stockStep.dataset.stockId)}`);
    if (input) input.value = Math.max(0, Math.min(99999, Number(input.value || 0) + Number(stockStep.dataset.stockStep)));
  }
  if (deleteOrder) {
    pendingDeleteOrderId = deleteOrder.dataset.deleteOrder;
    renderAdmin();
  }
  if (target.closest('[data-cancel-delete-order]')) {
    pendingDeleteOrderId = null;
    renderAdmin();
  }
  if (confirmDeleteOrder) {
    const order = state.orders.find((item) => item.id === confirmDeleteOrder.dataset.confirmDeleteOrder);
    if (order) {
      for (const line of (Array.isArray(order.items) ? order.items : [])) {
        if (product(line.id) && Number.isInteger(line.qty) && line.qty > 0) {
          state.stock[line.id] = Math.min(99999, (state.stock[line.id] || 0) + line.qty);
        }
      }
      state.orders = state.orders.filter((item) => item.id !== order.id);
      saveState();
      renderProducts();
      toast('Order deleted and stock returned · ઓર્ડર કાઢ્યો અને સ્ટોક પાછો ઉમેર્યો');
    }
    pendingDeleteOrderId = null;
    renderAdmin();
  }
  if (target.closest('#remove-logo')) {
    state.logo = '';
    saveState();
    renderBrand();
    renderAdmin();
    toast('Store logo removed · દુકાનનો લોગો કાઢ્યો');
  }
  const removeProductImage = target.closest('[data-remove-product-image]');
  if (removeProductImage) {
    delete state.productImages[removeProductImage.dataset.removeProductImage];
    saveState();
    renderProducts();
    renderAdmin();
    toast('Product image removed · વસ્તુનો ફોટો કાઢ્યો');
  }
  if (add) {
    const id = add.dataset.add;
    if ((state.cart[id] || 0) >= (state.stock[id] || 0)) {
      toast('No more stock available · વધુ સ્ટોક ઉપલબ્ધ નથી');
    } else {
      state.cart[id] = (state.cart[id] || 0) + 1;
      saveState(); renderCount(); renderProducts(); toast(`${product(id).name} added · કાર્ટમાં ઉમેર્યું`);
    }
  }
  if (category) {
    activeCategory = category.dataset.category;
    renderCategories(); renderProducts();
  }
  if (quantity) {
    const id = quantity.dataset.qty;
    const nextQuantity = (state.cart[id] || 0) + Number(quantity.dataset.delta);
    if (nextQuantity > (state.stock[id] || 0)) {
      toast('No more stock available · વધુ સ્ટોક ઉપલબ્ધ નથી');
      return;
    }
    state.cart[id] = nextQuantity;
    if (state.cart[id] <= 0) delete state.cart[id];
    saveState(); renderCount(); renderCart();
  }
  if (adminTabButton) { adminTab = adminTabButton.dataset.adminTab; renderAdmin(); }
  if (target.closest('#cart-open')) renderCart();
  if (target.closest('#drawer-close') || target.id === 'overlay') closeDrawer();
  if (target.closest('#continue-shopping')) closeDrawer();
  if (target.closest('#checkout-start')) renderCheckout();
  if (target.closest('#share-location')) captureLocation();
  if (target.closest('#success-done')) { closeDrawer(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  if (target.closest('#admin-signout')) closeDrawer();
});
document.querySelector('#search-input').addEventListener('input', renderProducts);
document.querySelector('#search-toggle').addEventListener('click', () => {
  document.querySelector('#search-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
  document.querySelector('#search-input').focus({ preventScroll: true });
});
document.querySelector('#drawer-content').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'admin-login-form') {
    const enteredPin = form.querySelector('#admin-pin').value;
    if (!state.adminPin) {
      state.adminPin = enteredPin;
      saveState();
      adminTab = 'Orders';
      renderAdmin();
      toast('Admin password created · એડમિન પાસવર્ડ બનાવ્યો');
      return;
    }
    if (enteredPin !== state.adminPin) {
      toast('Incorrect password · ખોટો પાસવર્ડ'); return;
    }
    adminTab = 'Orders'; renderAdmin(); return;
  }
  if (form.id === 'checkout-form') {
    const unavailable = Object.entries(state.cart).find(([id, qty]) => qty > (state.stock[id] || 0));
    if (unavailable) {
      toast(`${product(unavailable[0]).name} is no longer available · આ વસ્તુનો સ્ટોક ઉપલબ્ધ નથી`);
      renderCart();
      return;
    }
    const values = new FormData(form);
    const order = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name: String(values.get('name')).trim(), phone: String(values.get('phone')).trim(),
      address: String(values.get('address')).trim(), payment: String(values.get('payment')),
      location: locationLink, total: cartTotal(), createdAt: new Date().toISOString(),
      items: Object.entries(state.cart).map(([id, qty]) => ({ ...product(id), qty }))
    };
    state.orders.unshift(order);
    for (const line of order.items) state.stock[line.id] -= line.qty;
    state.cart = {};
    locationLink = '';
    saveState(); renderCount(); renderProducts(); renderSuccess(); return;
  }
  if (form.id === 'stock-form') {
    const updatedStock = {};
    for (const item of PRODUCTS) {
      const value = Number(form.querySelector(`[name="${item.id}"]`).value);
      if (!Number.isInteger(value) || value < 0 || value > 99999) {
        toast('Enter a stock count from 0 to 99,999 · ૦ થી ૯૯,૯૯૯ વચ્ચે સ્ટોક લખો');
        return;
      }
      updatedStock[item.id] = value;
    }
    const uploadedImages = {};
    try {
      for (const item of PRODUCTS) {
        const file = form.querySelector(`[name="image-${item.id}"]`).files[0];
        if (file) uploadedImages[item.id] = await readImage(file);
      }
    } catch (error) {
      toast(error.message);
      return;
    }
    state.stock = updatedStock;
    state.productImages = { ...state.productImages, ...uploadedImages };
    for (const [id, quantity] of Object.entries(state.cart)) {
      if (quantity > state.stock[id]) {
        if (state.stock[id] === 0) delete state.cart[id];
        else state.cart[id] = state.stock[id];
      }
    }
    saveState(); renderCount(); renderProducts(); renderAdmin(); toast('Stock saved · સ્ટોક સાચવ્યો');
    return;
  }
  if (form.id === 'settings-form') {
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const logo = await readImage(form.querySelector('#logo-upload').files[0]);
      const qr = await readImage(form.querySelector('#qr-upload').files[0]);
      const newPin = form.querySelector('#new-admin-pin').value;
      state.storeName = form.querySelector('#store-name-setting').value.trim() || defaults.storeName;
      if (logo) state.logo = logo;
      if (qr) state.qr = qr;
      if (newPin) state.adminPin = newPin;
      saveState(); renderBrand(); renderAdmin(); toast('Settings saved · સેટિંગ સાચવ્યું');
    } catch (error) {
      toast(error.message);
    } finally {
      submit.disabled = false;
    }
  }
});
document.querySelector('#drawer-content').addEventListener('change', (event) => {
  if (event.target.id === 'payment-method') {
    const paymentInfo = document.querySelector('#upi-payment');
    if (paymentInfo) paymentInfo.hidden = event.target.value !== 'UPI at delivery';
  }
});

let pressTimer;
const brand = document.querySelector('#brand-mark');
brand.addEventListener('pointerdown', () => { pressTimer = window.setTimeout(adminLogin, 1200); });
for (const name of ['pointerup', 'pointerleave', 'pointercancel']) brand.addEventListener(name, () => window.clearTimeout(pressTimer));
brand.addEventListener('contextmenu', (event) => event.preventDefault());
