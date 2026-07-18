// Trendora — global scripts (navbar toggle, hero swatches, homepage init)

document.addEventListener('DOMContentLoaded', async () => {
  initNavToggle();
  initNavbarScroll();
  initHeroSwatches();
  initNavAuthState();
  await renderFeaturedProducts();
  initScrollReveal();
  updateCartBadge();
  updateWishlistBadge();
  initNewsletterForm();
});

// ---------- Toast notifications ----------
// Shared lightweight toast used across pages for cart/wishlist/review actions
// instead of alert(). Injects its own container/styles once, on first use.
function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('toast--visible'));

  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

// Mobile nav menu toggle
function initNavToggle() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (!menuToggle || !navLinks) return;

  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// Homepage: nav keeps its transparent glass-pill "on hero" look permanently,
// pinned in place — no color swap and no hide-on-scroll. Other pages: floating
// glass bar that blurs once scrolled and hides on scroll-down / reveals on scroll-up.
function initNavbarScroll() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const hero = document.getElementById('hero');

  if (hero) {
    navbar.classList.add('navbar--on-hero');
    return;
  }

  let lastY = window.scrollY;

  function update() {
    const y = window.scrollY;

    navbar.classList.toggle('scrolled', y > 40);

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

// Types a hero badge's own text out one character at a time. Re-runs every
// time its photo becomes the front of the stack (see applyStackOrder below),
// not just once — the badge's original text is cached on first run since the
// element itself gets progressively overwritten as it "types".
function typeBadge(badge) {
  if (badge._typeTimer) clearTimeout(badge._typeTimer);
  const fullText = badge.dataset.fullText || badge.textContent;
  badge.dataset.fullText = fullText;
  badge.textContent = '';

  let i = 0;
  const speed = 32;
  function step() {
    badge.textContent = fullText.slice(0, i);
    i++;
    if (i <= fullText.length) {
      badge._typeTimer = setTimeout(step, speed);
    }
  }
  step();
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
    const frontBadge = photos[stackOrder[0]].querySelector('.hero-badge');
    if (frontBadge) typeBadge(frontBadge);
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
function createProductCardElement(product, index, wishlistSlugs = new Set()) {
  const card = document.createElement('div');
  card.className = 'product-card';
  card.style.setProperty('--i', index);
  const inWishlist = wishlistSlugs.has(product.slug);
  const ratingHtml =
    product.numReviews > 0
      ? `<p class="product-card-rating">${renderStars(product.rating)} <span>(${product.numReviews})</span></p>`
      : '';
  card.innerHTML = `
    <a href="product.html?id=${encodeURIComponent(product.slug)}" class="product-card-link">
      <div class="product-card-image">
        ${product.featured ? '<span class="product-card-badge">Featured</span>' : ''}
        <button type="button" class="wishlist-toggle${inWishlist ? ' active' : ''}" data-action="toggle-wishlist" data-slug="${escapeHtml(product.slug)}" aria-label="Toggle wishlist" aria-pressed="${inWishlist}">♥</button>
        <img src="${productImageUrl(product)}" alt="${escapeHtml(product.name)}" loading="lazy" />
      </div>
      <div class="product-card-info">
        <p class="product-card-name">${escapeHtml(product.name)}</p>
        <p class="product-card-price">$${product.price.toFixed(2)}</p>
        ${ratingHtml}
      </div>
    </a>
    <div class="product-card-actions">
      <button type="button" class="btn btn-outline product-card-btn" data-action="add-cart" data-slug="${escapeHtml(product.slug)}">Add to Cart</button>
      <button type="button" class="btn btn-primary product-card-btn" data-action="buy-now" data-slug="${escapeHtml(product.slug)}">Buy Now</button>
    </div>
  `;
  return card;
}

// Renders a 5-star rating as HTML (★ for filled, ☆ for empty), rounded to
// the nearest whole star — used on product cards and the product detail page.
function renderStars(rating) {
  const rounded = Math.round(rating || 0);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// Fetches the current user's wishlist slugs once, for marking product cards
// as saved at render time. Returns an empty set for logged-out users or on error.
async function getWishlistSlugSet() {
  if (!isLoggedIn()) return new Set();
  try {
    const wishlist = await getWishlist();
    return new Set(wishlist.products.map((p) => p.slug));
  } catch (e) {
    return new Set();
  }
}

// Event delegation for Add to Cart / Buy Now — one listener per grid handles
// every card in it, including cards added/replaced after the fact (filtering,
// re-renders), rather than rewiring per-card listeners each time.
function wireProductCardActions(grid) {
  if (!grid || grid.dataset.actionsWired) return;
  grid.dataset.actionsWired = 'true';

  grid.addEventListener('click', async (e) => {
    const wishlistBtn = e.target.closest('.wishlist-toggle');
    if (wishlistBtn) {
      e.preventDefault();
      await handleWishlistToggle(wishlistBtn);
      return;
    }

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
      showToast(`${originalText === 'Add to Cart' ? 'Added to cart' : 'Added'}`, 'success');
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

// Shared handler for the heart-shaped wishlist toggle button, used by every
// product-card grid (home, shop, product detail, wishlist page itself).
async function handleWishlistToggle(btn) {
  const slug = btn.dataset.slug;
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  if (!isLoggedIn()) {
    window.location.href = `login.html?redirect=${encodeURIComponent(currentPage)}`;
    return;
  }

  const wasActive = btn.classList.contains('active');
  btn.disabled = true;

  try {
    if (wasActive) {
      await removeFromWishlist(slug);
      btn.classList.remove('active');
      btn.setAttribute('aria-pressed', 'false');
      showToast('Removed from wishlist', 'success');
      if (btn.closest('#wishlistGrid')) {
        btn.closest('.product-card').remove();
      }
    } else {
      await addToWishlist(slug);
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      showToast('Added to wishlist', 'success');
    }
    updateWishlistBadge();
  } catch (err) {
    showToast(err.message || 'Something went wrong', 'error');
  } finally {
    btn.disabled = false;
  }
}

// Render the homepage "Trending Now" grid from the featured subset
async function renderFeaturedProducts() {
  const grid = document.getElementById('featuredProductGrid');
  if (!grid) return;

  try {
    const [products, wishlistSlugs] = await Promise.all([getFeaturedProducts(), getWishlistSlugSet()]);
    grid.innerHTML = '';
    products.forEach((product, index) => {
      grid.appendChild(createProductCardElement(product, index, wishlistSlugs));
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

  const adminLink = document.getElementById('adminNavLink');
  if (adminLink && user && user.isAdmin) {
    adminLink.style.display = '';
  }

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

// Reflects the current user's wishlist size on the navbar heart icon.
async function updateWishlistBadge() {
  const badge = document.getElementById('wishlistCount');
  if (!badge) return;
  if (!isLoggedIn()) {
    badge.textContent = '0';
    return;
  }

  try {
    const wishlist = await getWishlist();
    badge.textContent = String(wishlist.products.length);
  } catch (e) {
    badge.textContent = '0';
  }
}

// Fade/rise product cards, category tiles, testimonials, section headings,
// and the brand-story block into view as the user scrolls to them. Safe to
// call more than once (e.g. products.js calls it again after rendering its
// own grid, since that grid doesn't exist yet when app.js's DOMContentLoaded
// fires).
function initScrollReveal() {
  const categoryCards = document.querySelectorAll('.category-card:not([data-revealed])');
  const productCards = document.querySelectorAll('.product-card:not([data-revealed])');
  const testimonialCards = document.querySelectorAll('.testimonial-card:not([data-revealed])');
  const sectionTitles = document.querySelectorAll('.section-title:not([data-revealed])');
  const storyMedia = document.querySelectorAll('.story-media:not([data-revealed])');
  // Story copy reveals piece by piece (eyebrow, then headline, then body,
  // then stats, then CTA) rather than the whole block fading in at once —
  // reads more like a cinematic sequence than a single card popping in.
  const storyStagger = document.querySelectorAll(
    '.story-eyebrow:not([data-revealed]), .story-title:not([data-revealed]), .story-text:not([data-revealed]), .story-stats:not([data-revealed]), .story-cta:not([data-revealed])'
  );

  const targets = [...categoryCards, ...productCards, ...testimonialCards, ...sectionTitles, ...storyMedia, ...storyStagger];
  if (targets.length === 0) return;

  categoryCards.forEach((el, i) => el.style.setProperty('--i', i));
  testimonialCards.forEach((el, i) => el.style.setProperty('--i', i));
  storyStagger.forEach((el, i) => el.style.setProperty('--i', i));

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        if (entry.target.classList.contains('story-stats')) {
          animateStatsCountUp(entry.target);
        }
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach((el) => {
    el.setAttribute('data-revealed', '');
    observer.observe(el);
  });
}

// Counts each stat number up from 0 the first time the story stats row
// scrolls into view (skips "0" itself — animating 0 → 0 has nothing to show).
function animateStatsCountUp(statsEl) {
  const duration = 1100;
  statsEl.querySelectorAll('.story-stat-num').forEach((el) => {
    const target = parseInt(el.textContent, 10);
    if (Number.isNaN(target) || target === 0) return;
    const suffix = el.textContent.replace(/^-?\d+/, '');
    const start = performance.now();

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

// Footer newsletter form — present on every page. There's no backend
// endpoint for newsletter signups, so this is a decorative confirmation
// (matches the site's other button micro-interactions) rather than a real
// subscription; it never claims to send the email anywhere.
function initNewsletterForm() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  const input = form.querySelector('.footer-newsletter-input');
  const btn = form.querySelector('.footer-newsletter-btn');
  const btnText = btn.querySelector('.footer-newsletter-btn-text');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim() || !input.checkValidity()) {
      input.focus();
      return;
    }

    const original = btnText.textContent;
    btn.disabled = true;
    btnText.textContent = 'You’re on the list';
    input.value = '';

    setTimeout(() => {
      btnText.textContent = original;
      btn.disabled = false;
    }, 2200);
  });
}
