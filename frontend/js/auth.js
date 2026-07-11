// Trendora — login.html / register.html form handling.
// Supports ?redirect=<page> so cart.html/checkout.html can bounce unauthenticated
// visitors here and land them back where they started after a successful login.

document.addEventListener('DOMContentLoaded', () => {
  redirectIfAlreadyLoggedIn();
  initLoginForm();
  initRegisterForm();
});

function redirectIfAlreadyLoggedIn() {
  const onAuthPage = document.getElementById('loginForm') || document.getElementById('registerForm');
  if (onAuthPage && isLoggedIn()) {
    window.location.href = getRedirectTarget();
  }
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  // Only allow same-site relative redirects — never follow an absolute/external URL.
  if (redirect && /^[a-zA-Z0-9_-]+\.html(\?.*)?$/.test(redirect)) return redirect;
  return 'index.html';
}

function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const message = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    message.classList.remove('is-error');
    message.textContent = '';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
      await loginAccount(email, password);
      window.location.href = getRedirectTarget();
    } catch (err) {
      message.textContent = err.message || 'Login failed';
      message.classList.add('is-error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log In';
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const message = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    message.classList.remove('is-error');
    message.textContent = '';

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (password.length < 6) {
      message.textContent = 'Password must be at least 6 characters.';
      message.classList.add('is-error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      await registerAccount(name, email, password);
      window.location.href = getRedirectTarget();
    } catch (err) {
      message.textContent = err.message || 'Registration failed';
      message.classList.add('is-error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
}
