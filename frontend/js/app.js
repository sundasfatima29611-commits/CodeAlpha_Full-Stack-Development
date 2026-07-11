// Trendora — global scripts (navbar toggle, hero swatches, homepage init)

document.addEventListener('DOMContentLoaded', async () => {
  initNavToggle();
  initNavbarScroll();
  initHeroSwatches();
  initNavAuthState();
  await renderFeaturedProducts();
  initScrollReveal();
  updateCartBadge();
});

// Mobile nav menu toggle
function initNavToggle() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (!menuToggle || !navLinks) return;

  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// Navbar: floating glass pill once scrolled, hides on scroll-down / reveals on
// scroll-up, and drops the transparent "on hero" look once the hero scrolls
// out of view (so nav text stays readable against the white sections below).
function initNavbarScroll() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const hero = document.getElementById('hero');
  let lastY = window.scrollY;

  function update() {
    const y = window.scrollY;

    navbar.classList.toggle('scrolled', y > 40);

    if (hero) {
      const stillOverHero = hero.getBoundingClientRect().bottom > 80;
      navbar.classList.toggle('navbar--on-hero', stillOverHero);
    }

    if (y > lastY && y > 200) {
      navbar.classList.add('nav-hidden');
    } else {
      navbar.classList.remove('nav-hidden');
    }
    lastY = y;
  }

  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Hero color-swatch theme switcher + photo stack shuffle
function initHeroSwatches() {
  const hero = document.getElementById('hero');
  const swatches = document.querySelectorAll('#heroSwatches .swatch');
  const photos = Array.from(document.querySelectorAll('#heroVisual .hero-photo'));

  if (!hero || swatches.length === 0 || photos.length === 0) return;

  // Front-to-back order of photo indexes; index 0 is currently on top of the stack
  let stackOrder = photos.map((_, i) => i);

  function applyStackOrder() {
    stackOrder.forEach((photoIndex, position) => {
      photos[photoIndex].className = `hero-photo stack-${position}`;
    });
  }

  applyStackOrder();

  function selectSwatch(swatch, persist) {
    const color = swatch.dataset.color;
    // Set on <html> so every themed element on the page (buttons, cart
    // badge, category cards, footer, etc.) follows the hero's accent.
    document.documentElement.style.setProperty('--hero-accent', color);

    if (persist) {
      // Persist so the choice follows the visitor to products.html/product.html
      // (see the inline theme-init snippet in each page's <head>).
      try {
        localStorage.setItem('trendora-theme', color);
      } catch (e) {
        // Storage unavailable (private mode, etc.) — theme just won't persist.
      }
    }

    swatches.forEach((s) => s.classList.remove('active'));
    swatch.classList.add('active');

    // Bring the photo matching this color to the front; push the rest back
    const matchIndex = photos.findIndex((p) => p.dataset.color === color);
    if (matchIndex !== -1) {
      stackOrder = [matchIndex, ...stackOrder.filter((i) => i !== matchIndex)];
      applyStackOrder();
    }
  }

  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => selectSwatch(swatch, true));
  });

  // Reflect a previously-saved theme in the swatch UI + photo stack on load
  // (the CSS variable itself is already applied by the inline head snippet,
  // before this script even runs, to avoid a flash of the default color).
  try {
    const savedColor = localStorage.getItem('trendora-theme');
    if (savedColor) {
      const savedSwatch = Array.from(swatches).find((s) => s.dataset.color === savedColor);
      if (savedSwatch && !savedSwatch.classList.contains('active')) {
        selectSwatch(savedSwatch, false);
      }
    }
  } catch (e) {
    // Storage unavailable — falls back to the default gold swatch/theme.
  }
}

// Build a .product-card element for a product (shared with js/products.js).
// The image/name/price live inside an inner <a> (product detail link); the
// Add to Cart / Buy Now buttons are siblings, not nested inside that link —
// buttons inside an <a> is invalid HTML and complicates click handling.
// product.slug is the real backend identifier (product.html?id=<slug> — the
// query param is still named "id" since that link shape predates the backend).
function createProductCardElement(product, index) {
  const card = document.createElement('div');
  card.className = 'product-card';
  card.style.setProperty('--i', index);
  card.innerHTML = `
    <a href="product.html?id=${encodeURIComponent(product.slug)}" class="product-card-link">
      <div class="product-card-image">
        <img src="${productImageUrl(product)}" alt="${escapeHtml(product.name)}" loading="lazy" />
      </div>
      <div class="product-card-info">
        <p class="product-card-name">${escapeHtml(product.name)}</p>
        <p class="product-card-price">$${product.price.toFixed(2)}</p>
      </div>
    </a>
    <div class="product-card-actions">
      <button type="button" class="btn btn-outline product-card-btn" data-action="add-cart" data-slug="${escapeHtml(product.slug)}">Add to Cart</button>
      <button type="button" class="btn btn-primary product-card-btn" data-action="buy-now" data-slug="${escapeHtml(product.slug)}">Buy Now</button>
    </div>
  `;
  return card;
}

// Event delegation for Add to Cart / Buy Now — one listener per grid handles
// every card in it, including cards added/replaced after the fact (filtering,
// re-renders), rather than rewiring per-card listeners each time.
function wireProductCardActions(grid) {
  if (!grid || grid.dataset.actionsWired) return;
  grid.dataset.actionsWired = 'true';

  grid.addEventListener('click', async (e) => {
    const btn = e.target.closest('.product-card-btn');
    if (!btn) return;

    const slug = btn.dataset.slug;
    const action = btn.dataset.action;
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    if (!isLoggedIn()) {
      const target = action === 'buy-now' ? 'checkout.html' : currentPage;
      window.location.href = `login.html?redirect=${encodeURIComponent(target)}`;
      return;
    }

    btn.disabled = true;
    const originalText = btn.textContent;

    try {
      await addToCart(slug, 1);
      updateCartBadge();

      if (action === 'buy-now') {
        window.location.href = 'checkout.html';
        return;
      }

      btn.textContent = 'Added ✓';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1200);
    } catch (err) {
      btn.textContent = 'Try again';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1500);
    }
  });
}

// Render the homepage "Trending Now" grid from the featured subset
async function renderFeaturedProducts() {
  const grid = document.getElementById('featuredProductGrid');
  if (!grid) return;

  try {
    const products = await getFeaturedProducts();
    grid.innerHTML = '';
    products.forEach((product, index) => {
      grid.appendChild(createProductCardElement(product, index));
    });
    wireProductCardActions(grid);
  } catch (e) {
    grid.innerHTML = '<p class="loading-text">Could not load products. Is the API running?</p>';
  }
}

// Swaps the navbar's "Login" link for the account name + a Logout action
// once a session exists. Runs on every page (all of them load app.js).
function initNavAuthState() {
  const link = document.getElementById('authNavLink');
  if (!link) return;

  if (!isLoggedIn()) {
    link.textContent = 'Login';
    link.href = 'login.html';
    return;
  }

  const user = getStoredUser();
  link.textContent = user && user.name ? user.name.split(' ')[0] : 'Account';
  link.href = 'profile.html';

  const logout = document.createElement('a');
  logout.href = '#';
  logout.textContent = 'Logout';
  logout.addEventListener('click', (e) => {
    e.preventDefault();
    logoutAccount();
    window.location.href = 'index.html';
  });
  link.insertAdjacentElement('afterend', logout);
}

// Reflects the real server-side cart count on the navbar bag icon. Only
// authenticated users have a cart (see js/api.js) — logged-out visitors just
// see 0, since there's no anonymous/guest cart in this backend.
async function updateCartBadge() {
  const badge = document.getElementById('cartCount');
  if (!badge) return;
  if (!isLoggedIn()) {
    badge.textContent = '0';
    return;
  }

  try {
    const cart = await getCart();
    const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = String(count);
  } catch (e) {
    badge.textContent = '0';
  }
}

// Fade/rise product cards and category tiles into view as the user scrolls to them.
// Safe to call more than once (e.g. products.js calls it again after rendering its
// own grid, since that grid doesn't exist yet when app.js's DOMContentLoaded fires).
function initScrollReveal() {
  const categoryCards = document.querySelectorAll('.category-card:not([data-revealed])');
  const productCards = document.querySelectorAll('.product-card:not([data-revealed])');
  const targets = [...categoryCards, ...productCards];
  if (targets.length === 0) return;

  categoryCards.forEach((el, i) => el.style.setProperty('--i', i));

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach((el) => {
    el.setAttribute('data-revealed', '');
    observer.observe(el);
  });
}
