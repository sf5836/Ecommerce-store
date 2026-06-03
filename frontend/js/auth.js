const API = window.TECHNOVA_CONFIG?.API_BASE_URL || '/api';

const $ = (id) => document.getElementById(id);

function setMessage(message, kind = 'error') {
  const messageEl = $('authMsg');
  if (!messageEl) return;
  messageEl.textContent = message || '';
  messageEl.className = `auth-message ${message ? kind : ''}`;
}

async function apiFetch(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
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

function getPageMode() {
  return document.body.dataset.authPage || 'login';
}

function getRedirectTarget() {
  const urlRedirect = new URLSearchParams(window.location.search).get('returnTo');
  if (urlRedirect) return urlRedirect;
  return $('returnTo')?.value?.trim() || 'index.html';
}

function setBusy(button, busy, busyLabel, idleLabel) {
  button.disabled = busy;
  const label = button.querySelector('span');
  if (label) label.textContent = busy ? busyLabel : idleLabel;
}

function signalAuthChange() {
  window.dispatchEvent(new Event('technova-auth-changed'));
}

async function handleLogin(event) {
  event.preventDefault();

  const email = $('email').value.trim();
  const password = $('password').value.trim();
  const remember = $('rememberMe')?.checked ?? true;

  if (!email || !password) {
    setMessage('Please enter your email and password.');
    return;
  }

  const button = $('authBtn');
  setBusy(button, true, 'Signing in...', 'Sign In');
  setMessage('');

  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (remember) {
      localStorage.setItem('userToken', data.token);
      localStorage.setItem('userName', data.user?.name || 'Customer');
      if (data.user?.id) localStorage.setItem('userId', data.user.id);
      if (data.user?.email) localStorage.setItem('userEmail', data.user.email);
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('userId');
      sessionStorage.removeItem('userEmail');
    } else {
      sessionStorage.setItem('userToken', data.token);
      if (data.user?.id) sessionStorage.setItem('userId', data.user.id);
      if (data.user?.email) sessionStorage.setItem('userEmail', data.user.email);
      localStorage.removeItem('userToken');
      localStorage.removeItem('userName');
      localStorage.removeItem('userId');
      localStorage.removeItem('userEmail');
    }

    signalAuthChange();

    setMessage('Welcome back. Redirecting...', 'success');
    window.location.href = getRedirectTarget();
  } catch (error) {
    setMessage(error.message || 'Login failed.');
  } finally {
    setBusy(button, false, 'Signing in...', 'Sign In');
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const name = $('name').value.trim();
  const email = $('email').value.trim();
  const password = $('password').value.trim();
  const confirmPassword = $('confirmPassword').value.trim();
  const remember = $('rememberMe')?.checked ?? true;

  if (!name || !email || !password || !confirmPassword) {
    setMessage('Please fill in all fields.');
    return;
  }

  if (password.length < 6) {
    setMessage('Password must be at least 6 characters.');
    return;
  }

  if (password !== confirmPassword) {
    setMessage('Passwords do not match.');
    return;
  }

  const button = $('authBtn');
  setBusy(button, true, 'Creating account...', 'Create Account');
  setMessage('');

  try {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });

    if (remember) {
      localStorage.setItem('userToken', data.token);
      localStorage.setItem('userName', data.user?.name || name);
      if (data.user?.id) localStorage.setItem('userId', data.user.id);
      if (data.user?.email) localStorage.setItem('userEmail', data.user.email);
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('userId');
      sessionStorage.removeItem('userEmail');
    } else {
      sessionStorage.setItem('userToken', data.token);
      if (data.user?.id) sessionStorage.setItem('userId', data.user.id);
      if (data.user?.email) sessionStorage.setItem('userEmail', data.user.email);
      localStorage.removeItem('userToken');
      localStorage.removeItem('userName');
      localStorage.removeItem('userId');
      localStorage.removeItem('userEmail');
    }

    signalAuthChange();

    setMessage('Account created successfully. Redirecting...', 'success');
    window.location.href = getRedirectTarget();
  } catch (error) {
    setMessage(error.message || 'Registration failed.');
  } finally {
    setBusy(button, false, 'Create Account', 'Create Account');
  }
}

function init() {
  const mode = getPageMode();
  const form = $('authForm');

  if (mode === 'register') {
    form.addEventListener('submit', handleRegister);
  } else {
    form.addEventListener('submit', handleLogin);
  }

  const password = $('password');
  if (password) {
    password.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') form.requestSubmit();
    });
  }

  const email = $('email');
  if (email) email.focus();
}

init();
