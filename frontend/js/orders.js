// Trendora — orders.html: order history from /api/orders/myorders

document.addEventListener('DOMContentLoaded', () => {
  renderOrdersPage();
});

async function renderOrdersPage() {
  const container = document.getElementById('ordersContent');
  if (!container) return;

  if (!isLoggedIn()) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Log in to see your order history.</p>
        <a href="login.html?redirect=orders.html" class="btn btn-primary">Log In</a>
      </div>
    `;
    return;
  }

  let orders;
  try {
    orders = await getMyOrders();
  } catch (e) {
    container.innerHTML = '<p class="loading-text">Could not load your orders. Is the API running?</p>';
    return;
  }

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>You haven't placed any orders yet.</p>
        <a href="products.html" class="btn btn-primary">Start Shopping</a>
      </div>
    `;
    return;
  }

  container.innerHTML = orders.map(renderOrderCard).join('');
}

function renderOrderCard(order) {
  const date = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const itemLines = order.orderItems
    .map((item) => `<li>${escapeHtml(item.name)} &times; ${item.quantity} — $${(item.price * item.quantity).toFixed(2)}</li>`)
    .join('');

  const paymentLabel = order.isPaid
    ? `Paid via ${escapeHtml(order.paymentMethod)}`
    : order.paymentProvider && order.paymentProvider !== 'cod'
    ? `Awaiting payment via ${escapeHtml(order.paymentMethod)}`
    : escapeHtml(order.paymentMethod);

  return `
    <div class="order-card">
      <div class="order-card-header">
        <div>
          <p class="order-card-id">Order #${order._id.slice(-8).toUpperCase()}</p>
          <p class="order-card-date">${date}</p>
        </div>
        <div class="order-card-badges">
          <span class="order-status order-status--${order.status}">${order.status}</span>
          <span class="order-payment-badge${order.isPaid ? ' is-paid' : ''}">${paymentLabel}</span>
        </div>
      </div>
      <ul class="order-card-items">${itemLines}</ul>
      <div class="order-card-footer">
        <span>Total</span>
        <span class="order-card-total">$${order.totalPrice.toFixed(2)}</span>
      </div>
    </div>
  `;
}
