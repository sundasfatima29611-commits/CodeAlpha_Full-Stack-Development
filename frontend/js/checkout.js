// Trendora — checkout.html: shipping form + order creation, then a
// hosted-redirect payment step (Stripe / JazzCash / Easypaisa) or Cash on
// Delivery. Real gateways run in sandbox/test mode — see README/.env.example.

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING = 8;

const PAYMENT_METHODS = [
  { id: 'stripe', label: 'Card (Stripe)', hint: 'Visa, Mastercard, Amex — test mode' },
  { id: 'jazzcash', label: 'JazzCash', hint: 'Mobile wallet / card' },
  { id: 'easypaisa', label: 'Easypaisa', hint: 'Mobile account' },
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay when it arrives' },
];

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('orderId') && params.get('provider')) {
    renderPaymentReturn(params.get('orderId'), params.get('provider'), params.get('status'), params.get('sessionId'));
  } else {
    renderCheckoutPage();
  }
});

async function renderCheckoutPage() {
  const container = document.getElementById('checkoutContent');
  if (!container) return;

  if (!isLoggedIn()) {
    window.location.href = 'login.html?redirect=checkout.html';
    return;
  }

  let cart;
  try {
    cart = await getCart();
  } catch (e) {
    container.innerHTML = '<p class="loading-text">Could not load your cart. Is the API running?</p>';
    return;
  }

  if (!cart.items || cart.items.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Your cart is empty — add something before checking out.</p>
        <a href="products.html" class="btn btn-primary">Shop Now</a>
      </div>
    `;
    return;
  }

  renderCheckoutForm(container, cart);
}

function renderCheckoutForm(container, cart) {
  const shipping = cart.subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
  const total = cart.subtotal + shipping;

  const summaryRows = cart.items
    .map(
      (item) => `
    <div class="checkout-summary-row">
      <span class="checkout-summary-item-name">${escapeHtml(item.product.name)} &times; ${item.quantity}</span>
      <span class="checkout-summary-item-price">$${item.lineTotal.toFixed(2)}</span>
    </div>
  `
    )
    .join('');

  const paymentTiles = PAYMENT_METHODS.map(
    (method, index) => `
    <label class="payment-tile${index === 0 ? ' selected' : ''}">
      <input type="radio" name="paymentMethod" value="${method.id}" ${index === 0 ? 'checked' : ''} />
      <span class="payment-tile-label">${method.label}</span>
      <span class="payment-tile-hint">${method.hint}</span>
    </label>
  `
  ).join('');

  container.innerHTML = `
    <div class="checkout-layout">
      <form class="form checkout-form" id="checkoutForm" novalidate>
        <h2 class="checkout-section-heading">Shipping Address</h2>

        <div class="form-group">
          <label class="form-label" for="fullName">Full Name</label>
          <input class="form-input" type="text" id="fullName" required autocomplete="name" />
        </div>
        <div class="form-group">
          <label class="form-label" for="line1">Address</label>
          <input class="form-input" type="text" id="line1" required autocomplete="address-line1" />
        </div>
        <div class="form-group">
          <label class="form-label" for="line2">Apartment, suite, etc. (optional)</label>
          <input class="form-input" type="text" id="line2" autocomplete="address-line2" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="city">City</label>
            <input class="form-input" type="text" id="city" required autocomplete="address-level2" />
          </div>
          <div class="form-group">
            <label class="form-label" for="state">State / Province</label>
            <input class="form-input" type="text" id="state" autocomplete="address-level1" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="postalCode">Postal Code</label>
            <input class="form-input" type="text" id="postalCode" required autocomplete="postal-code" />
          </div>
          <div class="form-group">
            <label class="form-label" for="country">Country</label>
            <input class="form-input" type="text" id="country" required autocomplete="country-name" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="phone">Phone (optional)</label>
          <input class="form-input" type="tel" id="phone" autocomplete="tel" />
        </div>

        <h2 class="checkout-section-heading">Payment</h2>
        <div class="payment-tiles" id="paymentTiles">
          ${paymentTiles}
        </div>
        <p class="checkout-payment-note">Stripe/JazzCash/Easypaisa run in sandbox/test mode here — no real money moves.</p>

        <p class="form-message" id="formMessage"></p>
        <button type="submit" class="btn btn-primary" id="submitBtn">Place Order</button>
      </form>

      <aside class="checkout-summary">
        <h2 class="checkout-section-heading">Order Summary</h2>
        ${summaryRows}
        <div class="checkout-summary-row">
          <span>Subtotal</span>
          <span>$${cart.subtotal.toFixed(2)}</span>
        </div>
        <div class="checkout-summary-row">
          <span>Shipping</span>
          <span>${shipping === 0 ? 'Free' : '$' + shipping.toFixed(2)}</span>
        </div>
        <div class="checkout-summary-row checkout-summary-total">
          <span>Total</span>
          <span>$${total.toFixed(2)}</span>
        </div>
      </aside>
    </div>
  `;

  const tilesWrap = document.getElementById('paymentTiles');
  tilesWrap.addEventListener('change', () => {
    tilesWrap.querySelectorAll('.payment-tile').forEach((tile) => {
      tile.classList.toggle('selected', tile.querySelector('input').checked);
    });
  });

  document.getElementById('checkoutForm').addEventListener('submit', handleSubmitOrder);
}

async function handleSubmitOrder(e) {
  e.preventDefault();

  const message = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');
  message.classList.remove('is-error');
  message.textContent = '';

  const shippingAddress = {
    fullName: document.getElementById('fullName').value.trim(),
    line1: document.getElementById('line1').value.trim(),
    line2: document.getElementById('line2').value.trim(),
    city: document.getElementById('city').value.trim(),
    state: document.getElementById('state').value.trim(),
    postalCode: document.getElementById('postalCode').value.trim(),
    country: document.getElementById('country').value.trim(),
    phone: document.getElementById('phone').value.trim(),
  };
  const providerId = document.querySelector('input[name="paymentMethod"]:checked').value;
  const providerMeta = PAYMENT_METHODS.find((m) => m.id === providerId);

  if (!shippingAddress.fullName || !shippingAddress.line1 || !shippingAddress.city || !shippingAddress.postalCode || !shippingAddress.country) {
    message.textContent = 'Please fill in all required address fields.';
    message.classList.add('is-error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Placing order...';

  try {
    const order = await createOrder(shippingAddress, providerMeta.label);

    if (providerId === 'cod') {
      renderOrderSuccess(order);
      updateCartBadge();
      return;
    }

    submitBtn.textContent = `Redirecting to ${providerMeta.label}...`;
    await redirectToPaymentProvider(providerId, order._id);
    updateCartBadge();
  } catch (err) {
    message.textContent = err.message || 'Could not place order.';
    message.classList.add('is-error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Place Order';
  }
}

async function redirectToPaymentProvider(providerId, orderId) {
  if (providerId === 'stripe') {
    const { url } = await createStripeSession(orderId);
    window.location.href = url;
    return;
  }

  if (providerId === 'jazzcash') {
    const { actionUrl, fields } = await createJazzCashTransaction(orderId);
    submitRedirectForm(actionUrl, fields);
    return;
  }

  if (providerId === 'easypaisa') {
    const { actionUrl, fields } = await createEasypaisaTransaction(orderId);
    submitRedirectForm(actionUrl, fields);
    return;
  }
}

// JazzCash/Easypaisa hosted checkout expects a browser-submitted POST form
// (not a simple GET redirect) — build one on the fly and submit it.
function submitRedirectForm(actionUrl, fields) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

function renderOrderSuccess(order) {
  const container = document.getElementById('checkoutContent');
  container.innerHTML = `
    <div class="checkout-success">
      <div class="checkout-success-icon">&#10003;</div>
      <h2>Order Placed!</h2>
      <p>Thanks for your order. Your order number is <strong>${order._id}</strong>.</p>
      <p class="checkout-success-total">Total: $${order.totalPrice.toFixed(2)}</p>
      <p class="checkout-success-payment">Payment method: ${escapeHtml(order.paymentMethod)}</p>
      <div class="checkout-success-actions">
        <a href="orders.html" class="btn btn-primary">View My Orders</a>
        <a href="products.html" class="btn btn-outline">Continue Shopping</a>
      </div>
    </div>
  `;
}

// Handles the ?orderId=&provider=&status= the payment provider (or our own
// backend callback) redirects back to after a hosted-checkout attempt.
async function renderPaymentReturn(orderId, provider, status, sessionId) {
  const container = document.getElementById('checkoutContent');
  if (!container) return;

  container.innerHTML = '<p class="loading-text">Confirming your payment...</p>';

  let order;
  try {
    order = await getOrderById(orderId);
  } catch (e) {
    container.innerHTML = '<p class="loading-text">Could not confirm your order. Check My Orders for its status.</p>';
    return;
  }

  // Stripe's webhook needs a publicly reachable URL, which localhost isn't —
  // confirm directly with Stripe here instead of waiting on a webhook that
  // may never arrive. JazzCash/Easypaisa already mark the order paid inside
  // their own callback (synchronously, before redirecting here), so they
  // don't need this extra step.
  if (provider === 'stripe' && sessionId && !order.isPaid) {
    try {
      order = await verifyStripeSession(orderId, sessionId);
    } catch (e) {
      // Ignore — fall through to whatever the order's current state is.
    }
  }

  if (order.isPaid) {
    renderOrderSuccess(order);
    updateCartBadge();
    return;
  }

  container.innerHTML = `
    <div class="checkout-success checkout-success--failed">
      <div class="checkout-success-icon checkout-success-icon--failed">&times;</div>
      <h2>Payment ${status === 'cancelled' ? 'Cancelled' : 'Not Completed'}</h2>
      <p>Your order <strong>${order._id}</strong> hasn't been paid yet via ${escapeHtml(provider)}.</p>
      <div class="checkout-success-actions">
        <button type="button" class="btn btn-primary" id="retryPaymentBtn">Try Payment Again</button>
        <a href="orders.html" class="btn btn-outline">View My Orders</a>
      </div>
    </div>
  `;

  const retryBtn = document.getElementById('retryPaymentBtn');
  retryBtn.addEventListener('click', async () => {
    retryBtn.disabled = true;
    retryBtn.textContent = 'Redirecting...';
    try {
      await redirectToPaymentProvider(order.paymentProvider, order._id);
    } catch (err) {
      showToast(err.message || 'Could not restart payment.', 'error');
      retryBtn.disabled = false;
      retryBtn.textContent = 'Try Payment Again';
    }
  });
}
