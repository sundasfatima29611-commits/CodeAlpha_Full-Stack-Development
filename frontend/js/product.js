// Trendora — product.html: single-product detail view + real Add to Cart

document.addEventListener('DOMContentLoaded', () => {
  renderProductDetail();
});

async function renderProductDetail() {
  const container = document.getElementById('productDetail');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('id');
  const product = slug ? await getProductById(slug) : null;

  if (!product) {
    container.innerHTML = `
      <div class="product-not-found">
        <p>We couldn't find that product.</p>
        <a href="products.html" class="btn btn-primary">Back to Shop</a>
      </div>
    `;
    return;
  }

  const categoryLabel = product.category.charAt(0).toUpperCase() + product.category.slice(1);

  container.innerHTML = `
    <nav class="product-breadcrumb">
      <a href="products.html">Shop</a> / <a href="products.html?category=${encodeURIComponent(product.category)}">${categoryLabel}</a>
    </nav>
    <div class="product-detail-layout">
      <div class="product-detail-image">
        <img src="${productImageUrl(product)}" alt="${escapeHtml(product.name)}" />
      </div>
      <div class="product-detail-info">
        <h1>${escapeHtml(product.name)}</h1>
        <p class="product-detail-price">$${product.price.toFixed(2)}</p>
        <p class="product-detail-category">${categoryLabel}</p>
        <h2 class="product-detail-description-heading">Description</h2>
        <p class="product-detail-description">${escapeHtml(product.description)}</p>

        <div class="product-detail-cart-row">
          <div class="qty-stepper" id="qtyStepper">
            <button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity">&minus;</button>
            <input type="number" id="qtyInput" value="1" min="1" max="${product.countInStock ?? 25}" aria-label="Quantity" />
            <button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn-primary" id="addToCartBtn">Add to Cart</button>
        </div>
        <p class="product-detail-cart-message" id="cartMessage"></p>

        <a href="products.html" class="btn btn-outline">&larr; Back to Shop</a>
      </div>
    </div>
  `;

  initQtyStepper();
  initAddToCart(product);
}

function initQtyStepper() {
  const stepper = document.getElementById('qtyStepper');
  const input = document.getElementById('qtyInput');
  if (!stepper || !input) return;

  stepper.addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const current = parseInt(input.value, 10) || 1;
    const max = parseInt(input.max, 10) || 99;
    if (btn.dataset.action === 'inc') input.value = Math.min(max, current + 1);
    if (btn.dataset.action === 'dec') input.value = Math.max(1, current - 1);
  });
}

function initAddToCart(product) {
  const btn = document.getElementById('addToCartBtn');
  const message = document.getElementById('cartMessage');
  const input = document.getElementById('qtyInput');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    if (!isLoggedIn()) {
      message.textContent = 'Please log in to add items to your cart.';
      message.classList.add('is-error');
      return;
    }

    const quantity = Math.max(1, parseInt(input.value, 10) || 1);
    btn.disabled = true;
    message.classList.remove('is-error');
    message.textContent = 'Adding...';

    try {
      await addToCart(product.slug, quantity);
      message.textContent = 'Added to your cart.';
      if (typeof updateCartBadge === 'function') updateCartBadge();
    } catch (e) {
      message.textContent = e.message || 'Could not add to cart.';
      message.classList.add('is-error');
    } finally {
      btn.disabled = false;
    }
  });
}
