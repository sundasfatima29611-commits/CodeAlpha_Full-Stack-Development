// Trendora — admin.html: lightweight analytics dashboard (stats, revenue
// sparkline, low-stock list, recent orders with status control). Admin-only.

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

document.addEventListener('DOMContentLoaded', () => {
  renderAdminPage();
});

async function renderAdminPage() {
  const container = document.getElementById('adminContent');
  if (!container) return;

  if (!isLoggedIn()) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Log in as an admin to view this page.</p>
        <a href="login.html?redirect=admin.html" class="btn btn-primary">Log In</a>
      </div>
    `;
    return;
  }

  const user = getStoredUser();
  if (!user || !user.isAdmin) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>You don't have access to the admin dashboard.</p>
        <a href="index.html" class="btn btn-primary">Back Home</a>
      </div>
    `;
    return;
  }

  let stats, ordersPage;
  try {
    [stats, ordersPage] = await Promise.all([getAdminStats(), getAdminOrders(1)]);
  } catch (e) {
    container.innerHTML = '<p class="loading-text">Could not load admin data. Is the API running?</p>';
    return;
  }

  container.innerHTML = `
    <div class="admin-stats-grid">
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Revenue (paid)</p>
        <p class="admin-stat-value">$${stats.revenue.toFixed(2)}</p>
      </div>
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Paid Orders</p>
        <p class="admin-stat-value">${stats.paidOrders}</p>
      </div>
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Total Orders</p>
        <p class="admin-stat-value">${stats.totalOrders}</p>
      </div>
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Total Users</p>
        <p class="admin-stat-value">${stats.totalUsers}</p>
      </div>
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Total Products</p>
        <p class="admin-stat-value">${stats.totalProducts}</p>
      </div>
      <div class="admin-stat-tile">
        <p class="admin-stat-label">Low Stock</p>
        <p class="admin-stat-value">${stats.lowStockProducts.length}</p>
      </div>
    </div>

    <section class="admin-section">
      <h2 class="admin-section-heading">Revenue — last 30 days</h2>
      ${renderRevenueSparkline(stats.revenueByDay)}
    </section>

    <div class="admin-two-col">
      <section class="admin-section">
        <h2 class="admin-section-heading">Low Stock Products</h2>
        ${renderLowStockList(stats.lowStockProducts)}
      </section>

      <section class="admin-section">
        <h2 class="admin-section-heading">Orders by Status</h2>
        ${renderStatusBreakdown(stats.ordersByStatus)}
      </section>
    </div>

    <section class="admin-section">
      <h2 class="admin-section-heading">Recent Orders</h2>
      <div class="admin-orders-table-wrap">
        ${renderOrdersTable(ordersPage.orders)}
      </div>
    </section>
  `;

  wireOrderStatusSelects(container);
}

function renderRevenueSparkline(revenueByDay) {
  if (!revenueByDay || revenueByDay.length === 0) {
    return '<p class="loading-text">No paid orders in the last 30 days yet.</p>';
  }

  const width = 600;
  const height = 120;
  const max = Math.max(...revenueByDay.map((d) => d.total), 1);
  const step = revenueByDay.length > 1 ? width / (revenueByDay.length - 1) : width;

  const points = revenueByDay
    .map((d, i) => {
      const x = i * step;
      const y = height - (d.total / max) * (height - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return `
    <svg class="admin-sparkline" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Revenue over the last 30 days">
      <polyline points="${points}" fill="none" stroke="var(--color-accent)" stroke-width="2.5" />
    </svg>
  `;
}

function renderLowStockList(products) {
  if (!products || products.length === 0) {
    return '<p class="loading-text">Nothing low on stock right now.</p>';
  }
  return `
    <ul class="admin-low-stock-list">
      ${products
        .map(
          (p) => `<li><span>${escapeHtml(p.name)}</span><span class="admin-low-stock-count">${p.countInStock} left</span></li>`
        )
        .join('')}
    </ul>
  `;
}

function renderStatusBreakdown(ordersByStatus) {
  const entries = Object.entries(ordersByStatus || {});
  if (entries.length === 0) {
    return '<p class="loading-text">No orders yet.</p>';
  }
  return `
    <ul class="admin-status-list">
      ${entries
        .map(([status, count]) => `<li><span class="order-status order-status--${status}">${status}</span><span>${count}</span></li>`)
        .join('')}
    </ul>
  `;
}

function renderOrdersTable(orders) {
  if (!orders || orders.length === 0) {
    return '<p class="loading-text">No orders yet.</p>';
  }

  const rows = orders
    .map(
      (order) => `
      <tr>
        <td>${order._id.slice(-8).toUpperCase()}</td>
        <td>${escapeHtml(order.user?.name || 'Unknown')}</td>
        <td>${new Date(order.createdAt).toLocaleDateString()}</td>
        <td>$${order.totalPrice.toFixed(2)}</td>
        <td>${order.isPaid ? 'Paid' : 'Unpaid'}</td>
        <td>
          <select class="admin-status-select" data-order-id="${order._id}">
            ${ORDER_STATUSES.map((s) => `<option value="${s}" ${s === order.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
      </tr>
    `
    )
    .join('');

  return `
    <table class="admin-orders-table">
      <thead>
        <tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function wireOrderStatusSelects(container) {
  container.querySelectorAll('.admin-status-select').forEach((select) => {
    select.addEventListener('change', async () => {
      const orderId = select.dataset.orderId;
      const status = select.value;
      select.disabled = true;
      try {
        await updateAdminOrderStatus(orderId, status);
        showToast('Order status updated', 'success');
      } catch (err) {
        showToast(err.message || 'Could not update order status', 'error');
      } finally {
        select.disabled = false;
      }
    });
  });
}
