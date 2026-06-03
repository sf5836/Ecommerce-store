const API = window.TECHNOVA_CONFIG?.API_BASE_URL || 'http://localhost:5000/api';

const $ = (id) => document.getElementById(id);

function setMessage(message) {
  $('authMsg').textContent = message || '';
  $('authMsg').className = 'error-msg';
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
  let data = null;

  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed with ${response.status}`);
  }

  return data;
}

async function signIn() {
  const email = $('email').value.trim();
  const password = $('password').value.trim();

  if (!email || !password) {
    setMessage('Please enter email and password.');
    return;
  }

  const button = $('loginBtn');
  const buttonLabel = $('loginBtnText');
  button.disabled = true;
  buttonLabel.textContent = 'Signing in...';
  setMessage('');

  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (data.user?.role !== 'admin') {
      throw new Error('Access denied. Admin only.');
    }

    localStorage.setItem('adminToken', data.token);
    localStorage.setItem('adminName', data.user.name || 'Admin');
    if (data.user?.id) localStorage.setItem('adminId', data.user.id);
    window.location.href = 'admin.html';
  } catch (error) {
    setMessage(error.message || 'Login failed.');
  } finally {
    button.disabled = false;
    buttonLabel.textContent = 'Sign In to Dashboard';
  }
}

$('loginBtn').addEventListener('click', signIn);
$('password').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') signIn();
});
$('email').focus();
