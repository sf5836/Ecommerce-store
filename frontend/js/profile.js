(function () {
  const API = window.TECHNOVA_CONFIG?.API_BASE_URL || '/api';
  const historyList = document.getElementById('historyList');
  const profileStatus = document.getElementById('profileStatus');
  const profileUserName = document.getElementById('profileUserName');
  const profileAvatarBox = document.getElementById('profileAvatarBox');
  const profileUserMeta = document.getElementById('profileUserMeta');
  const logoutBtn = document.getElementById('logoutBtn');

  function getToken() {
    return localStorage.getItem('userToken') || sessionStorage.getItem('userToken') || '';
  }

  function getUserName() {
    return localStorage.getItem('userName') || sessionStorage.getItem('userName') || 'User';
  }

  function getUserEmail() {
    return localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail') || '';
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
    const data = contentType.includes('application/json') ? await response.json() : { message: await response.text() };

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

  function statusColor(status) {
    if (status === 'delivered' || status === 'paid') return '#22c55e';
    if (status === 'processing') return '#7dd3fc';
    if (status === 'cancelled') return '#fca5a5';
    return '#f59e0b';
  }

  function renderOrders(orders) {
    if (!historyList) return;
    historyList.innerHTML = '';

    if (!orders.length) {
      historyList.innerHTML = `
        <div class="history-empty">
          <h2>No order history yet</h2>
          <p>When you place an order, it will show up here.</p>
        </div>
      `;
      return;
    }

    orders.forEach((order) => {
      const item = document.createElement('article');
      item.className = 'history-item';
      item.innerHTML = `
        <div class="history-head">
          <div>
            <div class="history-id">Order #${order._id}</div>
            <div style="color: rgba(229,238,252,0.68); font-size: 13px;">${order.createdAt ? new Date(order.createdAt).toLocaleString() : ''}</div>
          </div>
          <span class="history-status" style="color:${statusColor(order.status)};">${order.status || 'pending'}</span>
        </div>
        <div class="history-items">
          <div><strong>Total:</strong> ${money(order.total)}</div>
          <div><strong>Items:</strong> ${(order.items || []).map((entry) => `${entry.name} × ${entry.quantity}`).join(', ')}</div>
          <div><strong>Shipping to:</strong> ${order.shippingAddress?.fullName || ''}${order.shippingAddress?.city ? `, ${order.shippingAddress.city}` : ''}</div>
        </div>
      `;
      historyList.appendChild(item);
    });
  }

  async function loadProfile() {
    try {
      if (!getToken()) {
        window.location.href = 'login.html';
        return;
      }

      profileUserName.textContent = getUserName();
      profileAvatarBox.textContent = getUserName().charAt(0).toUpperCase();
      profileUserMeta.textContent = getUserEmail() ? `Signed in as ${getUserEmail()}` : 'Signed in';

      profileStatus.textContent = 'Loading your order history...';
      const data = await apiFetch('/orders');
      const orders = data.orders || [];
      renderOrders(orders);
      profileStatus.textContent = orders.length ? 'Order history loaded.' : 'No orders found.';
    } catch (error) {
      if (error.status === 401) {
        window.location.href = 'login.html';
        return;
      }
      profileStatus.textContent = error.message || 'Unable to load order history.';
    }
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('userToken');
      localStorage.removeItem('userName');
      localStorage.removeItem('userId');
      localStorage.removeItem('userEmail');
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('userName');
      sessionStorage.removeItem('userId');
      sessionStorage.removeItem('userEmail');
      window.location.href = 'login.html';
    });
  }

  loadProfile();
})();
