// Trendora — checkout.html: shipping form + order creation via /api/orders.
// No real payment gateway is wired up — "payment method" is just recorded on
// the order (e.g. "Cash on Delivery"); nothing here processes actual payment.

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING = 8;

document.addEventListener('DOMContentLoaded', () => {
  renderCheckoutPage();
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
        <div class="form-group">
          <label class="form-label" for="paymentMethod">Payment Method</label>
          <select class="form-input" id="paymentMethod">
            <option value="Cash on Delivery">Cash on Delivery</option>
            <option value="Card on Delivery">Card on Delivery</option>
          </select>
        </div>
        <p class="checkout-payment-note">This is a demo store — no real payment is processed.</p>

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
  const paymentMethod = document.getElementById('paymentMethod').value;

  if (!shippingAddress.fullName || !shippingAddress.line1 || !shippingAddress.city || !shippingAddress.postalCode || !shippingAddress.country) {
    message.textContent = 'Please fill in all required address fields.';
    message.classList.add('is-error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Placing order...';

  try {
    const order = await createOrder(shippingAddress, paymentMethod);
    renderOrderSuccess(order);
    updateCartBadge();
  } catch (err) {
    message.textContent = err.message || 'Could not place order.';
    message.classList.add('is-error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Place Order';
  }
}

function renderOrderSuccess(order) {
  const container = document.getElementById('checkoutContent');
  container.innerHTML = `
    <div class="checkout-success">
      <div class="checkout-success-icon">&#10003;</div>
      <h2>Order Placed!</h2>
      <p>Thanks for your order. Your order number is <strong>${order._id}</strong>.</p>
      <p class="checkout-success-total">Total: $${order.totalPrice.toFixed(2)}</p>
      <div class="checkout-success-actions">
        <a href="orders.html" class="btn btn-primary">View My Orders</a>
        <a href="products.html" class="btn btn-outline">Continue Shopping</a>
      </div>
    </div>
  `;
}
