/* ============================================================
   TECHNOVA — MAIN JAVASCRIPT
   Handles: navbar scroll effect, hamburger menu
============================================================ */

// ---- NAVBAR: shrink + glass effect on scroll ----
const navbar    = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('navLinks');
const signInLink = document.getElementById('signInLink');
const profileButton = document.getElementById('profileButton');
const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileMenu = document.getElementById('profileMenu');
const logoutBtn = document.getElementById('logoutBtn');
const cartButton = document.getElementById('cartButton');
const dealAddToCartBtn = document.getElementById('dealAddToCart');
const API = window.TECHNOVA_CONFIG?.API_BASE_URL || '/api';
let currentDealProduct = null;

function getDealProductFromDom() {
  const name = document.querySelector('.deal-product-name')?.textContent.trim() || 'Featured Product';
  const brand = document.querySelector('.deal-brand')?.textContent.trim() || '';
  const image = document.querySelector('.deal-product-img')?.getAttribute('src') || '';
  const priceText = document.querySelector('.deal-price-current')?.textContent || '';
  const price = Number(String(priceText).replace(/[^0-9.]/g, '')) || 0;

  return {
    key: currentDealProduct?.key || `deal-${brand}-${name}`,
    ...(currentDealProduct?.productId ? { productId: currentDealProduct.productId } : {}),
    name,
    brand,
    category: currentDealProduct?.category || 'deal',
    image,
    price
  };
}

function getUserToken() {
  return localStorage.getItem('userToken') || sessionStorage.getItem('userToken');
}

function getUserName() {
  return localStorage.getItem('userName') || sessionStorage.getItem('userName') || '';
}

function isUserSignedIn() {
  return Boolean(getUserToken());
}

function updateAuthNav() {
  const signedIn = isUserSignedIn();
  const name = getUserName();

  if (signInLink) {
    signInLink.hidden = signedIn;
    signInLink.classList.toggle('auth-hidden', signedIn);
  }
  if (profileButton) {
    profileButton.hidden = !signedIn;
    profileButton.classList.toggle('auth-hidden', !signedIn);
  }
  if (cartButton) {
    cartButton.hidden = !signedIn;
    cartButton.classList.toggle('auth-hidden', !signedIn);
  }
  if (profileAvatar) profileAvatar.textContent = (name || 'U').charAt(0).toUpperCase();
  if (profileName) profileName.textContent = name || 'User';
  if (profileMenu) {
    profileMenu.hidden = true;
    profileMenu.style.display = 'none';
  }
}

function clearUserSession() {
  localStorage.removeItem('userToken');
  localStorage.removeItem('userName');
  localStorage.removeItem('userId');
  localStorage.removeItem('userEmail');
  sessionStorage.removeItem('userToken');
  sessionStorage.removeItem('userName');
  sessionStorage.removeItem('userId');
  sessionStorage.removeItem('userEmail');
}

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
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const token = getUserToken();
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
    throw new Error(data?.message || `Request failed with ${response.status}`);
  }

  return data;
}

function updateCartBadge(count) {
  const badge = document.querySelector('.cart-badge');
  if (badge) badge.textContent = String(count);
}

function navigateToCart() {
  window.location.href = 'cart.html';
}

function redirectToRegister() {
  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  window.location.href = `register.html?returnTo=${encodeURIComponent(currentPath)}`;
}

function showToast(message, type = 'info') {
  let container = document.getElementById('tn-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'tn-toast-container';
    container.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(container);
  }

  const el = document.createElement('div');
  el.textContent = message;
  el.style.cssText = 'min-width:160px;padding:10px 14px;border-radius:8px;color:#fff;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,0.12)';
  if (type === 'success') el.style.background = '#22c55e';
  else if (type === 'error') el.style.background = '#ef4444';
  else el.style.background = '#374151';

  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

async function addProductToCart(productData, buttonEl) {
  if (!productData) return null;

  if (!isUserSignedIn()) {
    redirectToRegister();
    return { redirected: true };
  }

  const button = buttonEl || null;
  const originalHTML = button ? button.innerHTML : '';

  if (button) {
    button.disabled = true;
    button.style.opacity = '0.7';
  }

  try {
    const response = await apiFetch('/cart/add', {
      method: 'POST',
      body: JSON.stringify({
        cartKey: getCartKey(),
        ...productData,
        quantity: 1
      })
    });

    updateCartBadge(response.cart?.itemCount || 0);
    showToast('Added to cart', 'success');
    window.dispatchEvent(new CustomEvent('technova-cart-changed', { detail: response.cart }));
    return response;
  } catch (error) {
    console.warn('Cart sync failed:', error.message);
    showToast(error.message || 'Failed to add to cart', 'error');
    throw error;
  } finally {
    if (button) {
      button.disabled = false;
      button.style.opacity = '';
      if (originalHTML) button.innerHTML = originalHTML;
    }
  }
}

function getProductCardData(card) {
  const brand = card.querySelector('.prod-brand')?.textContent.trim() || card.dataset.brand || '';
  const name = card.querySelector('.prod-name')?.textContent.trim() || card.dataset.name || 'Product';
  const category = card.dataset.cat || '';
  const image = card.querySelector('.prod-img')?.getAttribute('src') || '';
  const priceText = card.querySelector('.price-current')?.textContent || '';
  const price = Number(String(priceText).replace(/[^0-9.]/g, '')) || Number(card.dataset.price || 0);
  const key = card.dataset.productKey || '';
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(key);

  return {
    key: key || `${brand}-${name}-${category}`,
    ...(isObjectId ? { productId: key } : {}),
    name,
    brand,
    category,
    image,
    price
  };
}

async function syncCartBadge() {
  try {
    const data = await apiFetch(`/cart?cartKey=${encodeURIComponent(getCartKey())}`);
    updateCartBadge(data.cart?.itemCount || 0);
  } catch {
    // Keep default badge when cart is unavailable.
  }
}

if (profileButton && profileMenu) {
  profileButton.addEventListener('click', (event) => {
    if (!isUserSignedIn()) {
      profileMenu.hidden = true;
      profileMenu.style.display = 'none';
      return;
    }
    event.stopPropagation();
    const isOpen = !profileMenu.hidden;
    profileMenu.hidden = isOpen;
    profileMenu.style.display = isOpen ? 'none' : 'grid';
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    clearUserSession();
    updateAuthNav();
    syncCartBadge();
  });
}

if (cartButton) {
  cartButton.addEventListener('click', () => {
    navigateToCart();
  });
}

if (dealAddToCartBtn) {
  dealAddToCartBtn.addEventListener('click', async (event) => {
    event.preventDefault();
    if (!isUserSignedIn()) {
      redirectToRegister();
      return;
    }

    await addProductToCart(currentDealProduct || getDealProductFromDom(), dealAddToCartBtn);
  });
}

document.addEventListener('click', (event) => {
  if (!profileMenu || profileMenu.hidden) return;
  if (profileMenu.contains(event.target) || profileButton?.contains(event.target)) return;
  profileMenu.hidden = true;
  profileMenu.style.display = 'none';
});

window.addEventListener('storage', updateAuthNav);
window.addEventListener('technova-auth-changed', updateAuthNav);
window.addEventListener('technova-cart-changed', (e) => {
  const cart = e.detail || {};
  updateCartBadge(cart.itemCount || 0);
});

window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ---- HAMBURGER MENU ----
hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navLinks.classList.toggle('open');
  // Prevent body scroll when menu is open
  document.body.style.overflow = navLinks.classList.contains('open') ? 'hidden' : '';
});

// Close mobile menu when a link is clicked
navLinks.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
    document.body.style.overflow = '';
  });
});

// ---- HERO VIDEO: mute/fallback handling ----
const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  heroVideo.addEventListener('error', () => {
    // If video fails to load, the poster image will show automatically
    console.info('Hero video not found — poster image is showing instead. Add videos/hero.mp4 to enable video.');
  });
}

// ---- SMOOTH SCROLL for anchor links ----
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});


/* ============================================================
   SECTION 04 — CATEGORIES: 3D Tilt + Scroll Reveal
============================================================ */

// ---- 3D Tilt Effect (Vanilla JS, no library needed) ----
document.querySelectorAll('.tilt-card').forEach(card => {

  card.addEventListener('mousemove', e => {
    const rect   = card.getBoundingClientRect();
    const x      = e.clientX - rect.left;   // cursor X inside card
    const y      = e.clientY - rect.top;    // cursor Y inside card
    const cx     = rect.width  / 2;
    const cy     = rect.height / 2;

    // How far cursor is from centre, normalised to -1..+1
    const dx = (x - cx) / cx;
    const dy = (y - cy) / cy;

    // Max tilt degrees
    const tiltX =  dy * 12;   // tilt around X axis
    const tiltY = -dx * 12;   // tilt around Y axis

    card.style.transform =
      `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.03,1.03,1.03)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform =
      'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
  });

  // Touch support
  card.addEventListener('touchmove', e => {
    const touch  = e.touches[0];
    const rect   = card.getBoundingClientRect();
    const x      = touch.clientX - rect.left;
    const y      = touch.clientY - rect.top;
    const cx     = rect.width  / 2;
    const cy     = rect.height / 2;
    const tiltX  =  ((y - cy) / cy) * 8;
    const tiltY  = -((x - cx) / cx) * 8;
    card.style.transform =
      `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02,1.02,1.02)`;
  }, { passive: true });

  card.addEventListener('touchend', () => {
    card.style.transform =
      'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
  });

});

// ---- Scroll Reveal (IntersectionObserver) ----
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target); // animate once
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.cat-card').forEach(card => {
  revealObserver.observe(card);
});


/* ============================================================
   SECTION 05 — FEATURED PRODUCTS: Swiper + Filter + Wishlist
============================================================ */

// ---- Initialize Swiper ----
const productSwiper = new Swiper('.products-swiper', {
  slidesPerView: 1.2,
  spaceBetween: 20,
  centeredSlides: false,
  loop: true,
  grabCursor: true,
  navigation: {
    nextEl: '.prod-next',
    prevEl: '.prod-prev',
  },
  pagination: {
    el: '.prod-pagination',
    clickable: true,
  },
  breakpoints: {
    480:  { slidesPerView: 1.5, spaceBetween: 16 },
    640:  { slidesPerView: 2.2, spaceBetween: 18 },
    900:  { slidesPerView: 3,   spaceBetween: 20 },
    1200: { slidesPerView: 4,   spaceBetween: 24 },
  },
  autoplay: {
    delay: 3500,
    disableOnInteraction: false,
    pauseOnMouseEnter: true,
  },
});

// ---- Filter Tabs ----
const prodTabs   = document.querySelectorAll('.prod-tab');
const prodSlides = document.querySelectorAll('.products-swiper .swiper-slide');

prodTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    // Update active tab
    prodTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    const filter = tab.dataset.filter;
      const prodSlidesNow = document.querySelectorAll('.products-swiper .swiper-slide');

      prodSlidesNow.forEach(slide => {
      const card = slide.querySelector('.prod-card');
      if (!card) return;

      if (filter === 'all' || card.dataset.cat === filter) {
        slide.classList.remove('hidden-slide');
      } else {
        slide.classList.add('hidden-slide');
      }
    });

    // Update swiper after DOM change
    productSwiper.update();
  });
});

// ---- Wishlist Toggle ----
document.querySelectorAll('.prod-wishlist').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    btn.classList.toggle('active');

    // Animate the heart
    btn.style.transform = 'scale(1.3)';
    setTimeout(() => { btn.style.transform = 'scale(1)'; }, 200);
  });
});

// ---- Add to Cart feedback ----
document.querySelectorAll('.btn-add-cart').forEach(btn => {
  btn.addEventListener('click', async e => {
    e.stopPropagation();

    const card = btn.closest('.prod-card');
    if (!card) return;

    if (!isUserSignedIn()) {
      redirectToRegister();
      return;
    }

    // Quick visual feedback — button pulses green
    btn.style.background   = '#22c55e';
    btn.style.borderColor  = '#22c55e';
    btn.style.boxShadow    = '0 0 16px rgba(34,197,94,0.4)';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
      stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
      <polyline points="20 6 9 17 4 12"/></svg>`;

    // Update cart badge count
    const badge = document.querySelector('.cart-badge');
    if (badge) badge.textContent = parseInt(badge.textContent) + 1;

    try {
      const product = getProductCardData(card);
      const data = await apiFetch('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ cartKey: getCartKey(), ...product, quantity: 1 })
      });

      updateCartBadge(data.cart?.itemCount || 0);
      showToast('Added to cart', 'success');
      window.dispatchEvent(new CustomEvent('technova-cart-changed', { detail: data.cart }));
    } catch (error) {
      console.warn('Cart sync failed:', error.message);
      showToast(error.message || 'Failed to add to cart', 'error');
    }

    // Reset after 1.5s
    setTimeout(() => {
      btn.style.background  = '';
      btn.style.borderColor = '';
      btn.style.boxShadow   = '';
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
        stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
        <line x1="3" y1="6" x2="21" y2="6"/>
        <path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
    }, 1500);
  });
});


/* ============================================================
   SECTION 06 — DEAL OF THE DAY: Countdown + Stock + Reveal
============================================================ */

// ---- Countdown Timer ----
function getNextDealEndTime() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (now.getTime() >= end.getTime()) {
    end.setDate(end.getDate() + 1);
    end.setHours(23, 59, 59, 999);
  }

  return end.getTime();
}

let dealEndTime = getNextDealEndTime();

const timerHours = document.getElementById('timerHours');
const timerMins  = document.getElementById('timerMins');
const timerSecs  = document.getElementById('timerSecs');

function padTwo(n) {
  return String(n).padStart(2, '0');
}

function flipNum(el, newVal) {
  // Flash effect when number changes
  el.classList.add('flip');
  setTimeout(() => {
    el.textContent = newVal;
    el.classList.remove('flip');
  }, 150);
}

let prevSecs = -1;
let prevMins = -1;
let prevHours = -1;

function updateTimer() {
  const now       = new Date().getTime();
  const remaining = dealEndTime - now;

  if (remaining <= 0) {
    dealEndTime = getNextDealEndTime();
    if (timerHours) timerHours.textContent = '00';
    if (timerMins)  timerMins.textContent  = '00';
    if (timerSecs)  timerSecs.textContent  = '00';
    return;
  }

  const hours = Math.floor(remaining / (1000 * 60 * 60));
  const mins  = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  const secs  = Math.floor((remaining % (1000 * 60)) / 1000);

  const hStr = padTwo(hours);
  const mStr = padTwo(mins);
  const sStr = padTwo(secs);

  if (timerHours && hStr !== prevHours) { flipNum(timerHours, hStr); prevHours = hStr; }
  if (timerMins  && mStr !== prevMins)  { flipNum(timerMins,  mStr); prevMins  = mStr; }
  if (timerSecs  && sStr !== prevSecs)  { flipNum(timerSecs,  sStr); prevSecs  = sStr; }
}

// Run immediately then every second
updateTimer();
setInterval(updateTimer, 1000);

// ---- Stock Bar Animate In ----
// Waits until element is in view, then animates the bar width
const stockFill = document.getElementById('stockFill');

const stockObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      // Animate to 23% (23 units left out of 100)
      setTimeout(() => {
        if (stockFill) stockFill.style.width = '23%';
      }, 400);
      stockObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.3 });

if (stockFill) stockObserver.observe(stockFill);

// ---- Scroll Reveal for deal columns ----
const dealRevealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      dealRevealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal-left, .reveal-right').forEach(el => {
  dealRevealObserver.observe(el);
});

/* ============================================================
   SECTION 07 — ALL PRODUCTS GRID: Filter + Sort + View + Pagination
============================================================ */

let allCards      = document.querySelectorAll('.ap-card');
const resultsCount  = document.getElementById('resultsCount');
const noResults     = document.getElementById('noResults');
const sortSelect    = document.getElementById('sortSelect');
const priceSlider   = document.getElementById('priceSlider');
const priceMax      = document.getElementById('priceMax');
const clearBtn      = document.getElementById('clearFilters');
const gridViewBtn   = document.getElementById('gridView');
const listViewBtn   = document.getElementById('listView');
const allProdGrid   = document.getElementById('allProdGrid');
const mobileFilterBtn = document.getElementById('mobileFilterBtn');
const filterSidebar   = document.getElementById('filterSidebar');

function applyFilters() {
  const checkedCats    = [...document.querySelectorAll('.filter-check input[type=checkbox][value]')]
    .filter(cb => ['smartphones','laptops','audio','cameras','wearables','gaming'].includes(cb.value) && cb.checked)
    .map(cb => cb.value);

  const checkedBrands  = [...document.querySelectorAll('.filter-check input[type=checkbox]')]
    .filter(cb => ['apple','samsung','sony','dell','lenovo','asus','jbl','oneplus'].includes(cb.value) && cb.checked)
    .map(cb => cb.value);

  const maxPrice       = parseInt(priceSlider ? priceSlider.value : 2000);
  const activeRating   = document.querySelector('.rating-star-btn.active');
  const minRating      = activeRating ? parseInt(activeRating.dataset.rating) : 0;

  let visible = 0;
  allCards.forEach(card => {
    const cat    = card.dataset.cat;
    const brand  = card.dataset.brand;
    const price  = parseInt(card.dataset.price);
    const rating = parseInt(card.dataset.rating);

    const show =
      checkedCats.includes(cat) &&
      checkedBrands.includes(brand) &&
      price <= maxPrice &&
      rating >= minRating;

    card.classList.toggle('ap-hidden', !show);
    if (show) visible++;
  });

  if (resultsCount) resultsCount.textContent = `Showing ${visible} product${visible !== 1 ? 's' : ''}`;
  if (noResults)    noResults.style.display  = visible === 0 ? 'block' : 'none';
}

// Checkboxes
document.querySelectorAll('.filter-check input[type=checkbox]').forEach(cb => {
  cb.addEventListener('change', applyFilters);
});

// Price slider
if (priceSlider) {
  priceSlider.addEventListener('input', () => {
    if (priceMax) priceMax.textContent = `$${priceSlider.value}`;
    applyFilters();
  });
}

// Rating buttons
document.querySelectorAll('.rating-star-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.rating-star-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    applyFilters();
  });
});

// Clear all filters
if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    document.querySelectorAll('.filter-check input[type=checkbox]').forEach(cb => cb.checked = true);
    if (priceSlider) { priceSlider.value = 2000; if (priceMax) priceMax.textContent = '$2000'; }
    document.querySelectorAll('.rating-star-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.rating-star-btn[data-rating="0"]')?.classList.add('active');
    applyFilters();
  });
}

// Sort
if (sortSelect) {
  sortSelect.addEventListener('change', () => {
    const cards = [...allCards].filter(c => !c.classList.contains('ap-hidden'));
    const grid  = allProdGrid;
    if (!grid) return;
    const val = sortSelect.value;
    cards.sort((a, b) => {
      if (val === 'price-low')  return parseInt(a.dataset.price) - parseInt(b.dataset.price);
      if (val === 'price-high') return parseInt(b.dataset.price) - parseInt(a.dataset.price);
      if (val === 'rating')     return parseInt(b.dataset.rating) - parseInt(a.dataset.rating);
      return 0;
    });
    cards.forEach(c => grid.appendChild(c.closest('.ap-card') || c));
  });
}

// Grid / List view toggle
if (gridViewBtn && listViewBtn && allProdGrid) {
  gridViewBtn.addEventListener('click', () => {
    allProdGrid.classList.remove('list-view');
    gridViewBtn.classList.add('active');
    listViewBtn.classList.remove('active');
  });
  listViewBtn.addEventListener('click', () => {
    allProdGrid.classList.add('list-view');
    listViewBtn.classList.add('active');
    gridViewBtn.classList.remove('active');
  });
}

// Mobile sidebar toggle
if (mobileFilterBtn && filterSidebar) {
  mobileFilterBtn.addEventListener('click', () => {
    filterSidebar.classList.toggle('open');
    document.body.style.overflow = filterSidebar.classList.contains('open') ? 'hidden' : '';
  });
}

// Pagination buttons (UI only — connect to backend later)
document.querySelectorAll('.page-btn:not(.page-next)').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.page-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    window.scrollTo({ top: document.getElementById('all-products').offsetTop - 80, behavior: 'smooth' });
  });
});

/* ============================================================
   SECTION 08 — WHY CHOOSE US: Count-up + Card reveal
============================================================ */

// ---- Count-up animation ----
function countUp(el, target, duration = 1800) {
  let start     = 0;
  const step    = target / (duration / 16);
  const timer   = setInterval(() => {
    start += step;
    if (start >= target) {
      el.textContent = target.toLocaleString();
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(start).toLocaleString();
    }
  }, 16);
}

// Trigger count-up when stats row enters viewport
const wcStats = document.querySelectorAll('.wc-stat');
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      wcStats.forEach((stat, i) => {
        const numEl  = stat.querySelector('.wc-stat-num');
        const target = parseInt(numEl?.dataset.target || 0);
        // stagger each stat slightly
        setTimeout(() => {
          stat.classList.add('counted');
          if (numEl) countUp(numEl, target);
        }, i * 120);
      });
      statObserver.disconnect();
    }
  });
}, { threshold: 0.4 });

const statsRow = document.querySelector('.wc-stats-row');
if (statsRow) statObserver.observe(statsRow);

// ---- Card scroll reveal ----
const wcCardObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('wc-visible');
      wcCardObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.wc-card').forEach(card => {
  wcCardObserver.observe(card);
});

/* ============================================================
   SECTION 09 — TESTIMONIALS: Swiper + Rating bars animate
============================================================ */

// ---- Swiper init ----
const testiSwiper = new Swiper('.testi-swiper', {
  slidesPerView: 1.1,
  spaceBetween: 20,
  loop: true,
  grabCursor: true,
  centeredSlides: false,
  autoplay: {
    delay: 4500,
    disableOnInteraction: false,
    pauseOnMouseEnter: true,
  },
  navigation: {
    nextEl: '.testi-next',
    prevEl: '.testi-prev',
  },
  pagination: {
    el: '.testi-pagination',
    clickable: true,
  },
  breakpoints: {
    640:  { slidesPerView: 1.5, spaceBetween: 20 },
    900:  { slidesPerView: 2.2, spaceBetween: 24 },
    1200: { slidesPerView: 3,   spaceBetween: 28 },
  },
});

// ---- Rating bars animate on scroll ----
const rbarObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.rbar-fill').forEach(fill => {
        // Read target width from inline style and apply it
        const target = fill.style.width;
        fill.style.setProperty('--rbar-target', target);
        fill.style.width = '0%';
        setTimeout(() => { fill.style.width = target; }, 200);
      });
      rbarObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.4 });

const testiOverall = document.querySelector('.testi-overall');
if (testiOverall) rbarObserver.observe(testiOverall);

/* ============================================================
   SECTION 10 — NEWSLETTER: Validate + Submit + Success state
============================================================ */

const nlSubmit    = document.getElementById('nlSubmit');
const nlEmail     = document.getElementById('nlEmail');
const nlName      = document.getElementById('nlName');
const nlError     = document.getElementById('nlError');
const nlLoader    = document.getElementById('nlLoader');
const nlBtnText   = document.querySelector('.nl-btn-text');
const nlBtnArrow  = document.querySelector('.nl-btn-arrow');
const nlFormInner = document.getElementById('nlFormInner');
const nlSuccess   = document.getElementById('nlSuccess');
const nlCopyBtn   = document.getElementById('nlCopyBtn');

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

if (nlSubmit) {
  nlSubmit.addEventListener('click', async () => {
    const nameVal  = nlName?.value.trim();
    const emailVal = nlEmail?.value.trim();

    // Clear previous error
    if (nlError) nlError.textContent = '';

    // Validate
    if (!nameVal) {
      if (nlError) nlError.textContent = 'Please enter your name.';
      nlName?.focus();
      return;
    }
    if (!emailVal) {
      if (nlError) nlError.textContent = 'Please enter your email address.';
      nlEmail?.focus();
      return;
    }
    if (!validateEmail(emailVal)) {
      if (nlError) nlError.textContent = 'Please enter a valid email address.';
      nlEmail?.focus();
      return;
    }

    // Show loading state
    nlSubmit.disabled = true;
    if (nlBtnText)  nlBtnText.style.display  = 'none';
    if (nlBtnArrow) nlBtnArrow.style.display = 'none';
    if (nlLoader)   nlLoader.style.display   = 'flex';

    try {
      const data = await apiFetch('/newsletter', {
        method: 'POST',
        body: JSON.stringify({
          name: nameVal,
          email: emailVal,
          source: 'homepage'
        })
      });

      if (nlFormInner) nlFormInner.style.display = 'none';
      if (nlSuccess) {
        nlSuccess.style.display = 'block';
        const successText = nlSuccess.querySelector('.nl-success-text');
        if (successText && data.couponCode) {
          successText.textContent = `Your ${data.couponCode} discount code has been sent to your inbox. Check your email and start shopping!`;
        }
      }

      launchConfetti();
    } catch (error) {
      if (nlError) nlError.textContent = error.message || 'Subscription failed.';
      nlSubmit.disabled = false;
      if (nlBtnText)  nlBtnText.style.display  = 'inline';
      if (nlBtnArrow) nlBtnArrow.style.display = 'inline';
      if (nlLoader)   nlLoader.style.display   = 'none';
    }
  });
}

// Copy coupon code
if (nlCopyBtn) {
  nlCopyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText('NOVA15').then(() => {
      nlCopyBtn.textContent = '✓ Copied!';
      nlCopyBtn.style.background    = '#22c55e';
      nlCopyBtn.style.color         = '#000';
      nlCopyBtn.style.borderColor   = '#22c55e';
      setTimeout(() => {
        nlCopyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
        nlCopyBtn.style.background  = '';
        nlCopyBtn.style.color       = '';
        nlCopyBtn.style.borderColor = '';
      }, 2000);
    });
  });
}

// ---- Confetti burst (pure JS, no library) ----
function launchConfetti() {
  const colors = ['#00e5ff', '#ff3c6e', '#a855f7', '#f59e0b', '#22c55e', '#ffffff'];
  const count  = 80;

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.style.cssText = `
      position: fixed;
      width: ${Math.random() * 8 + 4}px;
      height: ${Math.random() * 8 + 4}px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      left: ${Math.random() * 100}vw;
      top: 50%;
      pointer-events: none;
      z-index: 9999;
      opacity: 1;
    `;
    document.body.appendChild(dot);

    const angle    = Math.random() * Math.PI * 2;
    const distance = Math.random() * 300 + 100;
    const duration = Math.random() * 1000 + 800;

    dot.animate([
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
      {
        transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance - 200}px) rotate(${Math.random() * 720}deg)`,
        opacity: 0
      }
    ], { duration, easing: 'cubic-bezier(0,0.9,0.57,1)', fill: 'forwards' })
    .finished.then(() => dot.remove());
  }
}

// ---- Scroll reveal ----
const nlRevealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      nlRevealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.nl-reveal-left, .nl-reveal-right').forEach(el => {
  nlRevealObserver.observe(el);
});

/* ============================================================
   SECTION 11 — FOOTER: Back to top button
============================================================ */
const backToTop = document.getElementById('backToTop');

// Show button after scrolling 400px
window.addEventListener('scroll', () => {
  if (!backToTop) return;
  if (window.scrollY > 400) {
    backToTop.classList.add('visible');
  } else {
    backToTop.classList.remove('visible');
  }
});

// Smooth scroll to top on click
if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// --- Dynamic product loaders: fetch from API and render into the page ---
// Simple toast for user feedback
function showToast(message, type = 'info') {
  let container = document.getElementById('tn-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'tn-toast-container';
    container.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(container);
  }

  const el = document.createElement('div');
  el.textContent = message;
  el.style.cssText = 'min-width:160px;padding:10px 14px;border-radius:8px;color:#fff;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,0.12)';
  if (type === 'success') el.style.background = '#22c55e';
  else if (type === 'error') el.style.background = '#ef4444';
  else el.style.background = '#374151';

  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

async function bindProductHandlers() {
  // Wishlist buttons: avoid double-binding by using a data attribute
  document.querySelectorAll('.prod-wishlist').forEach(btn => {
    if (btn.dataset.bound === '1') return;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      btn.classList.toggle('active');
      btn.style.transform = 'scale(1.3)';
      setTimeout(() => { btn.style.transform = 'scale(1)'; }, 200);
    });
    btn.dataset.bound = '1';
  });

  // Add to cart buttons
  document.querySelectorAll('.btn-add-cart').forEach(btn => {
    if (btn.dataset.bound === '1') return;
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      const card = btn.closest('.prod-card');
      if (!card) return;

      if (!isUserSignedIn()) {
        redirectToRegister();
        return;
      }

      // Quick visual feedback
      const originalHTML = btn.innerHTML;
      btn.style.background   = '#22c55e';
      btn.style.borderColor  = '#22c55e';
      btn.style.boxShadow    = '0 0 16px rgba(34,197,94,0.4)';
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
        stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
        <polyline points="20 6 9 17 4 12"/></svg>`;

      // Update cart badge locally
      const badge = document.querySelector('.cart-badge');
      if (badge) badge.textContent = String((parseInt(badge.textContent) || 0) + 1);

      try {
        const product = getProductCardData(card);
        const data = await apiFetch('/cart/add', {
          method: 'POST',
          body: JSON.stringify({ cartKey: getCartKey(), ...product, quantity: 1 })
        });
        updateCartBadge(data.cart?.itemCount || 0);
        showToast('Added to cart', 'success');
        window.dispatchEvent(new CustomEvent('technova-cart-changed', { detail: data.cart }));
      } catch (error) {
        console.warn('Cart sync failed:', error.message);
        showToast(error.message || 'Failed to add to cart', 'error');
      }

      setTimeout(() => {
        btn.style.background  = '';
        btn.style.borderColor = '';
        btn.style.boxShadow   = '';
        btn.innerHTML = originalHTML;
      }, 1500);

    });
    btn.dataset.bound = '1';
  });
}

function productCardFrom(product) {
  const img = (product.images && product.images.length) ? product.images[0] : 'images/products/placeholder.png';
  const badge = product.badge ? ` <div class="prod-badge">${product.badge}</div>` : '';
  const oldPrice = product.oldPrice ? `<span class="price-old">$${product.oldPrice}</span>` : '';
  const discount = product.discount ? `<div class="prod-badge badge-sale">-${product.discount}%</div>` : '';
  const categoryKey = String(product.category || '').toLowerCase();
  const brandKey = String(product.brand || '').toLowerCase();

  return `
    <div class="prod-card" data-cat="${categoryKey}" data-brand="${brandKey}" data-price="${product.price || 0}" data-rating="${product.rating || 0}" data-product-key="${product._id}">
      ${badge}
      ${discount}
      <button class="prod-wishlist" aria-label="Add to wishlist">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
      </button>
      <div class="prod-image-wrap">
        <img src="${img}" alt="${product.name || ''}" class="prod-img" />
      </div>
      <div class="prod-info">
        <span class="prod-brand">${product.brand || ''}</span>
        <h3 class="prod-name">${product.name || ''}</h3>
        <div class="prod-rating"><span class="stars">${'★'.repeat(Math.round(product.rating || 0))}</span><span class="rating-count">(${product.numReviews || 0})</span></div>
        <div class="prod-footer">
          <div class="prod-price">
            <span class="price-current">$${product.price || 0}</span>
            ${oldPrice}
          </div>
          <button class="btn-add-cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="17" height="17"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </button>
        </div>
      </div>
    </div>`;
}

async function loadFeaturedProducts() {
  try {
    const data = await apiFetch('/products/featured');
    const products = data.products || [];
    const wrapper = document.querySelector('.products-swiper .swiper-wrapper');
    if (!wrapper) return;

    // Clear existing slides
    wrapper.innerHTML = '';

    products.forEach(p => {
      const slide = document.createElement('div');
      slide.className = 'swiper-slide';
      slide.innerHTML = productCardFrom(p);
      wrapper.appendChild(slide);
    });

    // Rebind handlers and update swiper
    await bindProductHandlers();
    productSwiper.update();
  } catch (err) {
    console.warn('Failed to load featured products:', err.message);
  }
}

async function loadDeal() {
  try {
    const data = await apiFetch('/products/deal');
    const deal = data.deal;
    if (!deal) return;

    currentDealProduct = {
      key: deal._id,
      ...(String(deal._id || '').match(/^[0-9a-fA-F]{24}$/) ? { productId: deal._id } : {}),
      name: deal.name,
      brand: deal.brand,
      category: deal.category,
      image: Array.isArray(deal.images) ? (deal.images[0] || '') : '',
      price: Number(deal.price || 0)
    };

    const imgEl = document.querySelector('.deal-product-img');
    const brandEl = document.querySelector('.deal-brand');
    const nameEl = document.querySelector('.deal-product-name');
    const descEl = document.querySelector('.deal-product-desc');
    const discountEl = document.querySelector('.discount-num');
    const priceCurrent = document.querySelector('.deal-price-current');
    const priceOld = document.querySelector('.deal-price-old');
    const stockCount = document.getElementById('stockCount');
    const stockFillEl = document.getElementById('stockFill');

    if (imgEl && deal.images && deal.images.length) imgEl.setAttribute('src', deal.images[0]);
    if (brandEl) brandEl.textContent = deal.brand || '';
    if (nameEl) nameEl.textContent = deal.name || '';
    if (descEl) descEl.textContent = deal.description || '';
    if (discountEl) discountEl.textContent = String(deal.discount || 0);
    if (priceCurrent) priceCurrent.textContent = `$${deal.price || 0}`;
    if (priceOld) priceOld.textContent = deal.oldPrice ? `$${deal.oldPrice}` : '';
    if (stockCount) stockCount.textContent = `${deal.stock || 0} left`;
    if (stockFillEl) stockFillEl.style.width = Math.max(0, Math.min(100, Math.round((deal.stock || 0)))) + '%';
    if (dealAddToCartBtn) dealAddToCartBtn.dataset.productKey = deal._id || '';

  } catch (err) {
    console.warn('Failed to load deal product:', err.message);
  }
}

async function loadAllProducts() {
  try {
    const data = await apiFetch('/products?limit=200');
    const products = data.products || [];
    const grid = document.getElementById('allProdGrid');
    if (!grid) return;

    grid.innerHTML = '';
    products.forEach(p => {
      const temp = document.createElement('div');
      temp.innerHTML = productCardFrom(p);
      const cardEl = temp.firstElementChild;
      if (!cardEl) return;
      cardEl.classList.add('ap-card');
      grid.appendChild(cardEl);
    });

    // Refresh allCards reference used by filters
    allCards = document.querySelectorAll('.ap-card');
    applyFilters();
    await bindProductHandlers();
  } catch (err) {
    console.warn('Failed to load all products:', err.message);
  }
}

// Load dynamic product content, then update UI state
loadFeaturedProducts();
loadDeal();
loadAllProducts();

syncCartBadge();
updateAuthNav();