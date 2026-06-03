const API = window.TECHNOVA_CONFIG?.API_BASE_URL || 'http://localhost:5000/api';

const $ = (id) => document.getElementById(id);
const state = {
  products: [],
  users: [],
  orders: [],
  activeTab: 'overview',
  search: '',
  editingId: null
};

function setMessage(el, message, kind = 'error') {
  if (!el) return;
  el.textContent = message;
  el.className = 'error-msg ' + (message ? kind : '');
}

function setLoading(el, message = 'Loading...') {
  if (el) el.innerHTML = `<div class="admin-loading">${message}</div>`;
}

function setDashboardVisible(visible) {
  $('adminDashboard').hidden = !visible;
}

function token() {
  return localStorage.getItem('adminToken');
}

function updateTopbarUser(name) {
  $('topbarName').textContent = name || 'Admin';
  $('topbarAvatar').textContent = (name || 'A').charAt(0).toUpperCase();
}

function getCurrentAdminId() {
  return localStorage.getItem('adminId') || '';
}

function clearLoginState() {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminName');
  localStorage.removeItem('adminId');
  window.location.href = 'admin-login.html';
}

function readProductForm() {
  return {
    name: $('p_name').value.trim(),
    brand: $('p_brand').value.trim(),
    category: $('p_category').value,
    price: Number($('p_price').value),
    oldPrice: $('p_oldPrice').value ? Number($('p_oldPrice').value) : undefined,
    stock: Number($('p_stock').value || 0),
    discount: Number($('p_discount').value || 0),
    badge: $('p_badge').value,
    images: $('p_images').value.split(',').map((value) => value.trim()).filter(Boolean),
    description: $('p_description').value.trim(),
    isFeatured: $('p_isFeatured').checked,
    isDeal: $('p_isDeal').checked
  };
}

function resetProductForm() {
  ['p_name', 'p_price', 'p_oldPrice', 'p_images', 'p_description'].forEach((id) => {
    $(id).value = '';
  });
  $('p_brand').value = '';
  $('p_category').value = 'smartphones';
  $('p_stock').value = '10';
  $('p_discount').value = '0';
  $('p_badge').value = '';
  $('p_isFeatured').checked = false;
  $('p_isDeal').checked = false;
}

function updateFormMode() {
  const isEditing = Boolean(state.editingId);
  $('createBtnLabel').textContent = isEditing ? 'Update product' : 'Create product';
  $('editIndicator').hidden = !isEditing;
  $('cancelEditBtn').hidden = !isEditing;
}

function populateProductForm(product) {
  $('p_name').value = product.name || '';
  $('p_brand').value = String(product.brand || '').toLowerCase();
  $('p_category').value = product.category || 'smartphones';
  $('p_price').value = product.price ?? '';
  $('p_oldPrice').value = product.oldPrice ?? '';
  $('p_stock').value = product.stock ?? 0;
  $('p_discount').value = product.discount ?? 0;
  $('p_badge').value = product.badge || '';
  $('p_images').value = Array.isArray(product.images) ? product.images.join(', ') : '';
  $('p_description').value = product.description || '';
  $('p_isFeatured').checked = Boolean(product.isFeatured);
  $('p_isDeal').checked = Boolean(product.isDeal);
  state.editingId = product._id;
  updateFormMode();
  setMessage($('createMsg'), `Editing ${product.name}.`, 'success');
}

function cancelEditMode() {
  state.editingId = null;
  resetProductForm();
  updateFormMode();
  setMessage($('createMsg'), '', 'error');
}

async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const authToken = token();
  if (authToken) headers.Authorization = 'Bearer ' + authToken;

  const response = await fetch(API + path, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') || '';
  let data = null;

  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (!response.ok) {
    const errorMessage = data?.message || `Request failed with ${response.status}`;
    throw new Error(errorMessage);
  }

  return data;
}

function badgeClass(badge) {
  if (!badge) return 'tbl-badge-none';
  return 'tbl-badge-' + badge.toLowerCase();
}

function computeStats(products) {
  return {
    total: products.length,
    featured: products.filter((item) => item.isFeatured).length,
    lowStock: products.filter((item) => Number(item.stock) < 10).length
  };
}

function computeOrderStats(orders) {
  return {
    total: orders.length,
    done: orders.filter((order) => order.status === 'delivered').length
  };
}

function orderStatusBadgeClass(status) {
  const normalized = String(status || 'pending');
  if (normalized === 'delivered') return 'tbl-badge-new';
  if (normalized === 'shipped') return 'tbl-badge-sale';
  if (normalized === 'processing') return 'tbl-badge-hot';
  if (normalized === 'cancelled') return 'tbl-badge-none';
  return 'tbl-badge-none';
}

function renderStats() {
  const stats = computeStats(state.products);
  $('statProducts').textContent = stats.total;
  $('statFeatured').textContent = stats.featured;
  $('statLowStock').textContent = stats.lowStock;
  $('statUsers').textContent = state.users.length;
  $('statOrders').textContent = state.orders.length;
}

function productTableMarkup(products, showActions = false) {
  if (!products.length) {
    return '<div class="empty-state">No products found.</div>';
  }

  const actionHead = showActions ? '<th>Actions</th>' : '';

  return `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Product</th>
          <th>Category</th>
          <th>Price</th>
          <th>Stock</th>
          <th>Badge</th>
          ${actionHead}
        </tr>
      </thead>
      <tbody>
        ${products.map((product) => `
          <tr>
            <td>
              <div class="tbl-name">${product.name}</div>
              <div class="tbl-brand">${product.brand}</div>
            </td>
            <td>${product.category}</td>
            <td class="tbl-price">$${Number(product.price).toLocaleString()}</td>
            <td class="${Number(product.stock) < 10 ? 'tbl-stock low' : 'tbl-stock'}">${product.stock}</td>
            <td>
              <span class="tbl-badge ${badgeClass(product.badge)}">${product.badge || 'None'}</span>
            </td>
            ${showActions ? `
            <td>
              <div class="tbl-actions">
                <button class="tbl-btn edit" type="button" data-action="edit" data-id="${product._id}" aria-label="Edit product">✎</button>
                <button class="tbl-btn" type="button" data-action="delete" data-id="${product._id}" aria-label="Delete product">✕</button>
              </div>
            </td>` : ''}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderOverview() {
  const recent = state.products.slice(0, 6);
  $('overviewProducts').innerHTML = productTableMarkup(recent, false);
  renderStats();
}

function renderProducts() {
  const filtered = state.products.filter((product) => {
    const query = state.search.trim().toLowerCase();
    if (!query) return true;
    return [product.name, product.brand, product.category, product.badge]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  $('productCountBadge').textContent = `${filtered.length} items`;
  $('productsTableWrap').innerHTML = productTableMarkup(filtered, true);
}

function usersTableMarkup(users) {
  if (!users.length) return '<div class="empty-state">No registered users found.</div>';
  const currentAdminId = getCurrentAdminId();

  return `
    <table class="admin-table">
      <thead>
        <tr>
          <th>User</th>
          <th>Email</th>
          <th>Role</th>
          <th>Joined</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${users.map((user) => `
          <tr>
            <td>
              <div class="tbl-name">${user.name || 'User'}</div>
              <div class="tbl-brand">ID: ${user._id}</div>
            </td>
            <td>${user.email || ''}</td>
            <td><span class="tbl-badge ${user.role === 'admin' ? 'tbl-badge-new' : 'tbl-badge-none'}">${user.role || 'user'}</span></td>
            <td>${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
            <td>
              ${user.role === 'admin' || String(user._id) === String(currentAdminId) ? '<span class="tbl-badge tbl-badge-new">Permanent</span>' : `
              <div class="tbl-actions">
                <button class="tbl-btn" type="button" data-action="delete-user" data-id="${user._id}" aria-label="Delete user">✕</button>
              </div>`}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function ordersTableMarkup(orders) {
  if (!orders.length) return '<div class="empty-state">No orders found.</div>';
  const statusOptions = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  return `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th>Total</th>
          <th>Status</th>
          <th>Date</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map((order) => `
          <tr>
            <td>
              <div class="tbl-name">${order._id}</div>
              <div class="tbl-brand">${Array.isArray(order.items) ? order.items.length : 0} items</div>
            </td>
            <td>
              <div class="tbl-name">${order.customerName || order.shippingAddress?.fullName || 'Customer'}</div>
              <div class="tbl-brand">${order.customerEmail || order.shippingAddress?.email || ''}</div>
            </td>
            <td class="tbl-price">$${Number(order.total || 0).toLocaleString()}</td>
            <td><span class="tbl-badge ${orderStatusBadgeClass(order.status)}">${order.status || 'pending'}</span></td>
            <td>${order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</td>
            <td>
              <div class="tbl-actions">
                <select class="admin-status-select" data-action="status-select" data-id="${order._id}" aria-label="Change order status">
                  ${statusOptions.map((status) => `<option value="${status}" ${status === (order.status || 'pending') ? 'selected' : ''}>${status}</option>`).join('')}
                </select>
                <button class="tbl-btn edit" type="button" data-action="update-order-status" data-id="${order._id}" aria-label="Update order status">↻</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function loadProducts() {
  setLoading($('overviewProducts'));
  setLoading($('productsTableWrap'));

  try {
    const data = await apiFetch('/products?limit=200');
    state.products = data.products || [];
    renderOverview();
    renderProducts();
  } catch (error) {
    $('overviewProducts').innerHTML = '<div class="empty-state">Could not load data. Please check the backend.</div>';
    $('productsTableWrap').innerHTML = '<div class="empty-state">Could not load products. Please check the backend.</div>';
  }
}

async function loadUsers() {
  setLoading($('usersTableWrap'));

  try {
    const data = await apiFetch('/admin/users');
    state.users = data.users || [];
    $('userCountBadge').textContent = `${state.users.length} users`;
    $('usersTableWrap').innerHTML = usersTableMarkup(state.users);
    renderStats();
  } catch (error) {
    $('usersTableWrap').innerHTML = '<div class="empty-state">Could not load users.</div>';
  }
}

async function loadOrders() {
  setLoading($('ordersTableWrap'));

  try {
    const data = await apiFetch('/admin/orders');
    state.orders = data.orders || [];
    $('orderCountBadge').textContent = `${state.orders.length} orders`;
    $('ordersTableWrap').innerHTML = ordersTableMarkup(state.orders);
    renderStats();
  } catch (error) {
    $('ordersTableWrap').innerHTML = '<div class="empty-state">Could not load orders.</div>';
  }
}

function showTab(tabName) {
  state.activeTab = tabName;
  const tabTitles = {
    overview: 'Overview',
    products: 'Products',
    users: 'Users',
    orders: 'Orders'
  };

  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabName);
    button.setAttribute('aria-pressed', String(button.dataset.tab === tabName));
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const isActive = panel.id === `tab-${tabName}`;
    panel.hidden = !isActive;
    panel.classList.toggle('active', isActive);
  });

  $('topbarTitle').textContent = tabTitles[tabName] || 'Overview';

  if (tabName === 'overview') {
    renderOverview();
  } else if (tabName === 'products') {
    renderProducts();
  } else if (tabName === 'users') {
    renderStats();
    $('userCountBadge').textContent = `${state.users.length} users`;
    $('usersTableWrap').innerHTML = usersTableMarkup(state.users);
  } else if (tabName === 'orders') {
    renderStats();
    $('orderCountBadge').textContent = `${state.orders.length} orders`;
    $('ordersTableWrap').innerHTML = ordersTableMarkup(state.orders);
  }

  const activePanel = document.getElementById(`tab-${tabName}`);
  if (activePanel) {
    requestAnimationFrame(() => {
      activePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

async function submitProduct() {
  const payload = readProductForm();

  if (!payload.name || !payload.brand || !payload.price) {
    setMessage($('createMsg'), 'Name, brand and price are required.', 'error');
    return;
  }

  const button = $('createBtn');
  const label = $('createBtnLabel');
  const isEditing = Boolean(state.editingId);
  button.disabled = true;
  label.textContent = isEditing ? 'Updating...' : 'Creating...';
  setMessage($('createMsg'), '');

  try {
    const data = await apiFetch(isEditing ? `/products/${state.editingId}` : '/products', {
      method: isEditing ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });

    setMessage($('createMsg'), `Product "${data.product.name}" ${isEditing ? 'updated' : 'created'} successfully.`, 'success');

    state.editingId = null;
    resetProductForm();
    updateFormMode();

    await loadProducts();
    showTab('products');
  } catch (error) {
    setMessage($('createMsg'), error.message || 'Failed to save product.', 'error');
  } finally {
    button.disabled = false;
    label.textContent = state.editingId ? 'Update product' : 'Create product';
  }
}

async function deleteProduct(productId) {
  if (!confirm('Delete this product? This cannot be undone.')) return;

  try {
    await apiFetch(`/products/${productId}`, { method: 'DELETE' });
    await loadProducts();
  } catch (error) {
    alert(error.message || 'Delete failed.');
  }
}

function bindEvents() {
  $('logoutBtn').addEventListener('click', () => {
    clearLoginState();
  });

  $('sidebarToggle').addEventListener('click', () => {
    $('adminSidebar').classList.toggle('open');
  });

  $('adminSidebar').querySelector('.sidebar-nav').addEventListener('click', (event) => {
    const button = event.target.closest('.nav-item');
    if (!button) return;
    event.preventDefault();
    showTab(button.dataset.tab);
    $('adminSidebar').classList.remove('open');
    document.querySelector('.main-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('refreshOverview').addEventListener('click', loadProducts);
  $('refreshProducts').addEventListener('click', loadProducts);
  $('refreshUsers').addEventListener('click', loadUsers);
  $('refreshOrders').addEventListener('click', loadOrders);

  $('createBtn').addEventListener('click', submitProduct);
  $('cancelEditBtn').addEventListener('click', cancelEditMode);

  $('productSearch').addEventListener('input', (event) => {
    state.search = event.target.value;
    renderProducts();
  });

  $('productsTableWrap').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.dataset.action === 'edit') {
      const product = state.products.find((item) => item._id === button.dataset.id);
      if (product) {
        populateProductForm(product);
        showTab('products');
      }
      return;
    }
    if (button.dataset.action === 'delete') {
      deleteProduct(button.dataset.id);
    }
  });

  $('usersTableWrap').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="delete-user"]');
    if (!button) return;
    if (!confirm('Remove this registered user?')) return;

    try {
      await apiFetch(`/admin/users/${button.dataset.id}`, { method: 'DELETE' });
      await loadUsers();
    } catch (error) {
      alert(error.message || 'Unable to delete user.');
    }
  });

  $('ordersTableWrap').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="update-order-status"]');
    if (!button) return;

    const row = button.closest('tr');
    const select = row?.querySelector('[data-action="status-select"]');
    const status = select?.value || 'pending';

    try {
      await apiFetch(`/admin/orders/${button.dataset.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      await loadOrders();
    } catch (error) {
      alert(error.message || 'Unable to update order.');
    }
  });
}

async function bootstrap() {
  bindEvents();

  const authToken = localStorage.getItem('adminToken');
  if (!authToken) {
    window.location.href = 'admin-login.html';
    return;
  }

  setDashboardVisible(true);
  updateTopbarUser(localStorage.getItem('adminName') || 'Admin');
  showTab('overview');
  await loadProducts();
  await loadUsers();
  await loadOrders();
}

bootstrap();