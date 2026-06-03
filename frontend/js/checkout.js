(function () {
  const API = window.TECHNOVA_CONFIG?.API_BASE_URL || '/api';
  const form = document.getElementById('checkoutForm');
  const statusEl = document.getElementById('checkoutStatus');
  const placeOrderBtn = document.getElementById('placeOrderBtn');
  const checkoutItemsEl = document.getElementById('checkoutItems');
  const summaryItemsEl = document.getElementById('summaryItems');
  const summarySubtotalEl = document.getElementById('summarySubtotal');
  const summaryShippingEl = document.getElementById('summaryShipping');
  const summaryTaxEl = document.getElementById('summaryTax');
  const summaryTotalEl = document.getElementById('summaryTotal');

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

  function getToken() {
    return localStorage.getItem('userToken') || sessionStorage.getItem('userToken') || '';
  }

  async function apiFetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(API + path, {
      ...options,
      headers
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json()
      : { message: await response.text() };

    if (!response.ok) {
      const error = new Error(data?.message || `Request failed with ${response.status}`);
      error.status = response.status;
      throw error;
    }

    return data;
  }

  function money(value) {
    return `$${Number(value || 0).toFixed(2)}`;
  }

  function setStatus(message, color = '#7dd3fc') {
    if (statusEl) {
      statusEl.textContent = message;
      statusEl.style.color = color;
    }
  }

  function renderCartSummary(cart) {
    const items = cart?.items || [];
    const subtotal = Number(cart?.subtotal || 0);
    const shipping = items.length ? 0 : 0;
    const tax = subtotal ? Number((subtotal * 0.05).toFixed(2)) : 0;
    const total = Number((subtotal + shipping + tax).toFixed(2));

    if (summaryItemsEl) summaryItemsEl.textContent = String(cart?.itemCount || 0);
    if (summarySubtotalEl) summarySubtotalEl.textContent = money(subtotal);
    if (summaryShippingEl) summaryShippingEl.textContent = money(shipping);
    if (summaryTaxEl) summaryTaxEl.textContent = money(tax);
    if (summaryTotalEl) summaryTotalEl.textContent = money(total);

    if (checkoutItemsEl) {
      checkoutItemsEl.innerHTML = '';
      items.forEach((item) => {
        const row = document.createElement('article');
        row.className = 'checkout-item';
        row.innerHTML = `
          <img class="checkout-thumb" src="${item.image || 'images/products/placeholder.png'}" alt="${item.name || 'Product'}" />
          <div>
            <strong>${item.name || 'Product'}</strong>
            <div style="color: rgba(229,238,252,0.7); font-size: 14px;">${item.brand || ''}${item.category ? ` · ${item.category}` : ''}</div>
            <div style="margin-top: 6px; color: rgba(229,238,252,0.9);">${item.quantity || 1} × ${money(item.price)}</div>
          </div>
        `;
        checkoutItemsEl.appendChild(row);
      });
    }

    return { subtotal, shipping, tax, total };
  }

  async function loadCheckoutSummary() {
    try {
      setStatus('Loading cart...', '#7dd3fc');
      const data = await apiFetch(`/cart?cartKey=${encodeURIComponent(getCartKey())}`);
      const totals = renderCartSummary(data.cart);
      if (!data.cart?.items?.length) {
        setStatus('Your cart is empty. Add items before checking out.', '#f59e0b');
      } else {
        setStatus('Ready to place order.', '#22c55e');
      }
      return { cart: data.cart, totals };
    } catch (error) {
      if (error.status === 401) {
        setStatus('Please sign in before checkout.', '#f59e0b');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 1200);
        return null;
      }

      setStatus(error.message || 'Unable to load cart.', '#fca5a5');
      return null;
    }
  }

  function getFormData() {
    const get = (id) => document.getElementById(id)?.value.trim() || '';
    return {
      fullName: get('fullName'),
      email: get('email'),
      phone: get('phone'),
      address: get('address'),
      city: get('city'),
      state: get('state'),
      postalCode: get('postalCode'),
      country: get('country'),
      paymentMethod: document.getElementById('paymentMethod')?.value || 'cash',
      notes: get('notes')
    };
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!form) return;

    const formData = getFormData();
    if (!formData.fullName || !formData.email || !formData.phone || !formData.address || !formData.city) {
      setStatus('Fill in the required shipping details.', '#f59e0b');
      return;
    }

    try {
      placeOrderBtn.disabled = true;
      setStatus('Placing order...', '#7dd3fc');

      const cartResponse = await apiFetch(`/cart?cartKey=${encodeURIComponent(getCartKey())}`);
      if (!cartResponse.cart?.items?.length) {
        setStatus('Your cart is empty.', '#f59e0b');
        placeOrderBtn.disabled = false;
        return;
      }

      const orderPayload = {
        cartKey: getCartKey(),
        items: cartResponse.cart.items,
        shippingAddress: {
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          postalCode: formData.postalCode,
          country: formData.country
        },
        customerName: formData.fullName,
        customerEmail: formData.email,
        paymentMethod: formData.paymentMethod,
        shipping: 0,
        tax: Number((Number(cartResponse.cart.subtotal || 0) * 0.05).toFixed(2)),
        notes: formData.notes
      };

      const result = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(orderPayload)
      });

      await apiFetch('/cart/clear', {
        method: 'DELETE',
        body: JSON.stringify({ cartKey: getCartKey() })
      });

      setStatus(`Order placed successfully. Order #${result.order?._id || ''}`, '#22c55e');
      window.dispatchEvent(new CustomEvent('technova-cart-changed'));
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1800);
    } catch (error) {
      if (error.status === 401) {
        setStatus('Please sign in to place the order.', '#f59e0b');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 1200);
      } else {
        setStatus(error.message || 'Checkout failed.', '#fca5a5');
      }
    } finally {
      placeOrderBtn.disabled = false;
    }
  }

  if (form) {
    form.addEventListener('submit', placeOrder);
  }

  loadCheckoutSummary();
})();
