// Trendora — cart.html: real cart backed by /api/cart

document.addEventListener('DOMContentLoaded', () => {
  renderCartPage();
});

async function renderCartPage() {
  const container = document.getElementById('cartContent');
  if (!container) return;

  if (!isLoggedIn()) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Log in to view your cart.</p>
        <a href="login.html?redirect=cart.html" class="btn btn-primary">Log In</a>
      </div>
    `;
    return;
  }

  let cart;
  try {
    cart = await getCart();
  } catch (e) {
    container.innerHTML = `<p class="loading-text">Could not load your cart. Is the API running?</p>`;
    return;
  }

  renderCart(container, cart);
}

function renderCart(container, cart) {
  if (!cart.items || cart.items.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Your cart is empty.</p>
        <a href="products.html" class="btn btn-primary">Continue Shopping</a>
      </div>
    `;
    return;
  }

  const rows = cart.items
    .map(
      (item) => `
    <div class="cart-row" data-slug="${item.product.slug}">
      <a href="product.html?id=${encodeURIComponent(item.product.slug)}" class="cart-row-image">
        <img src="${productImageUrl(item.product)}" alt="${escapeHtml(item.product.name)}" />
      </a>
      <div class="cart-row-info">
        <a href="product.html?id=${encodeURIComponent(item.product.slug)}" class="cart-row-name">${escapeHtml(item.product.name)}</a>
        <p class="cart-row-price">$${item.product.price.toFixed(2)}</p>
      </div>
      <div class="qty-stepper cart-row-qty">
        <button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity">&minus;</button>
        <input type="number" class="cart-qty-input" value="${item.quantity}" min="1" aria-label="Quantity" />
        <button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity">+</button>
      </div>
      <p class="cart-row-total">$${item.lineTotal.toFixed(2)}</p>
      <button type="button" class="cart-row-remove" aria-label="Remove ${escapeHtml(item.product.name)}">&times;</button>
    </div>
  `
    )
    .join('');

  container.innerHTML = `
    <div class="cart-list">${rows}</div>
    <div class="cart-summary">
      <div class="cart-summary-row">
        <span>Subtotal</span>
        <span id="cartSubtotal">$${cart.subtotal.toFixed(2)}</span>
      </div>
      <p class="cart-summary-note">Shipping and taxes calculated at checkout.</p>
      <a href="checkout.html" class="btn btn-primary cart-checkout-btn">Proceed to Checkout</a>
    </div>
  `;

  wireCartRowEvents(container);
}

function wireCartRowEvents(container) {
  container.querySelectorAll('.cart-row').forEach((row) => {
    const slug = row.dataset.slug;
    const input = row.querySelector('.cart-qty-input');
    const stepper = row.querySelector('.qty-stepper');
    const removeBtn = row.querySelector('.cart-row-remove');

    stepper.addEventListener('click', async (e) => {
      const btn = e.target.closest('.qty-btn');
      if (!btn) return;
      const current = parseInt(input.value, 10) || 1;
      const next = btn.dataset.action === 'inc' ? current + 1 : Math.max(1, current - 1);
      if (next === current) return;
      input.value = next;
      await applyQuantityChange(slug, next);
    });

    input.addEventListener('change', async () => {
      const next = Math.max(1, parseInt(input.value, 10) || 1);
      input.value = next;
      await applyQuantityChange(slug, next);
    });

    removeBtn.addEventListener('click', async () => {
      row.style.opacity = '0.5';
      try {
        const cart = await removeFromCart(slug);
        renderCart(document.getElementById('cartContent'), cart);
        updateCartBadge();
      } catch (e) {
        row.style.opacity = '1';
      }
    });
  });
}

async function applyQuantityChange(slug, quantity) {
  try {
    const cart = await updateCartItem(slug, quantity);
    renderCart(document.getElementById('cartContent'), cart);
    updateCartBadge();
  } catch (e) {
    // Leave the row as-is; a stale count is a minor issue compared to
    // silently reverting the user's input mid-interaction.
  }
}
