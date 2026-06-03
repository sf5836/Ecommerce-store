(function () {
  const API = window.TECHNOVA_CONFIG?.API_BASE_URL || '/api';
  const cartItemsEl = document.getElementById('cartItems');
  const cartEmptyEl = document.getElementById('cartEmpty');
  const cartStatusEl = document.getElementById('cartStatus');
  const cartCountLabel = document.getElementById('cartCountLabel');
  const summaryItemsEl = document.getElementById('summaryItems');
  const summarySubtotalEl = document.getElementById('summarySubtotal');
  const summaryTotalEl = document.getElementById('summaryTotal');
  const clearCartBtn = document.getElementById('clearCartBtn');
  const checkoutBtn = document.getElementById('checkoutBtn');

  function getCartKey() {
    const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
    if (userId) return `user:${userId}`;

    let guestKey = localStorage.getItem('techNovaCartKey');
    if (!guestKey) {
      guestKey = `guest:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('techNovaCartKey', guestKey);
    }

    return guestKey;
  }

  async function apiFetch(path, options = {}) {
    const response = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : { message: await response.text() };
    if (!response.ok) throw new Error(data?.message || `Request failed with ${response.status}`);
    return data;
  }

  function money(value) {
    return `$${Number(value || 0).toFixed(2)}`;
  }

  function renderCart(cart) {
    const items = cart?.items || [];
    const itemCount = cart?.itemCount || 0;
    const subtotal = Number(cart?.subtotal || 0);

    if (cartCountLabel) cartCountLabel.textContent = `Cart Items (${itemCount})`;
    if (summaryItemsEl) summaryItemsEl.textContent = String(itemCount);
    if (summarySubtotalEl) summarySubtotalEl.textContent = money(subtotal);
    if (summaryTotalEl) summaryTotalEl.textContent = money(subtotal);

    if (!cartItemsEl) return;
    cartItemsEl.innerHTML = '';

    if (!items.length) {
      if (cartEmptyEl) cartEmptyEl.hidden = false;
      if (cartStatusEl) cartStatusEl.textContent = 'No items in cart';
      return;
    }

    if (cartEmptyEl) cartEmptyEl.hidden = true;
    if (cartStatusEl) cartStatusEl.textContent = 'Cart loaded';

    items.forEach((item) => {
      const row = document.createElement('article');
      row.className = 'cart-item';
      row.dataset.itemKey = item.key;
      row.innerHTML = `
        <img class="cart-thumb" src="${item.image || 'images/products/placeholder.png'}" alt="${item.name || 'Product'}" />
        <div>
          <h3>${item.name || 'Product'}</h3>
          <div class="cart-meta">${item.brand || ''}${item.category ? ` · ${item.category}` : ''}</div>
          <div class="cart-item-row">
            <div class="qty-control">
              <button type="button" data-action="decrease" aria-label="Decrease quantity">−</button>
              <span class="qty-value">${item.quantity || 1}</span>
              <button type="button" data-action="increase" aria-label="Increase quantity">+</button>
            </div>
            <strong>${money(item.lineTotal)}</strong>
          </div>
        </div>
        <div>
          <button class="remove-btn" type="button" data-action="remove">Remove</button>
        </div>
      `;
      cartItemsEl.appendChild(row);
    });
  }

  async function loadCart() {
    try {
      if (cartStatusEl) cartStatusEl.textContent = 'Loading cart...';
      const data = await apiFetch(`/cart?cartKey=${encodeURIComponent(getCartKey())}`);
      renderCart(data.cart);
    } catch (error) {
      if (cartStatusEl) cartStatusEl.textContent = error.message || 'Failed to load cart';
      if (cartEmptyEl) cartEmptyEl.hidden = false;
    }
  }

  async function updateItem(itemKey, quantity) {
    await apiFetch('/cart/update', {
      method: 'PUT',
      body: JSON.stringify({ cartKey: getCartKey(), itemKey, quantity })
    });
    await loadCart();
    window.dispatchEvent(new CustomEvent('technova-cart-changed'));
  }

  async function removeItem(itemKey) {
    await apiFetch(`/cart/remove/${encodeURIComponent(itemKey)}`, {
      method: 'DELETE',
      body: JSON.stringify({ cartKey: getCartKey() })
    });
    await loadCart();
    window.dispatchEvent(new CustomEvent('technova-cart-changed'));
  }

  if (cartItemsEl) {
    cartItemsEl.addEventListener('click', async (event) => {
      const button = event.target.closest('button[data-action]');
      const row = event.target.closest('.cart-item');
      if (!button || !row) return;

      const itemKey = row.dataset.itemKey;
      const action = button.dataset.action;
      const currentQty = Number(row.querySelector('.qty-value')?.textContent || 1);

      try {
        if (action === 'increase') await updateItem(itemKey, currentQty + 1);
        if (action === 'decrease') await updateItem(itemKey, currentQty - 1);
        if (action === 'remove') await removeItem(itemKey);
      } catch (error) {
        if (cartStatusEl) cartStatusEl.textContent = error.message || 'Unable to update cart';
      }
    });
  }

  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', async () => {
      try {
        await apiFetch('/cart/clear', {
          method: 'DELETE',
          body: JSON.stringify({ cartKey: getCartKey() })
        });
        await loadCart();
        window.dispatchEvent(new CustomEvent('technova-cart-changed'));
      } catch (error) {
        if (cartStatusEl) cartStatusEl.textContent = error.message || 'Unable to clear cart';
      }
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      window.location.href = 'checkout.html';
    });
  }

  loadCart();
})();
