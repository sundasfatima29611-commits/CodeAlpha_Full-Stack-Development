// Trendora — data-access layer over the real backend API (js/apiClient.js).
// Every function here is async now (network calls) — callers must await them.
// Product images are still served from the frontend's own images/products/
// (never uploaded to the backend), so productImageUrl() is unchanged.

function productImageUrl(product) {
  return encodeURI('images/products/' + product.image);
}

// ---------- Products ----------

async function getAllProducts() {
  const data = await apiFetch('/products?limit=100');
  return data.products;
}

async function getFeaturedProducts() {
  const data = await apiFetch('/products?featured=true&limit=100');
  return data.products;
}

async function getProductsByCategory(category) {
  const query = !category || category === 'all' ? '' : `&category=${encodeURIComponent(category)}`;
  const data = await apiFetch(`/products?limit=100${query}`);
  return data.products;
}

// id here is the product's slug (kept as "id" for compatibility with existing
// call sites — product.html?id=<slug> links predate the backend).
async function getProductById(id) {
  try {
    return await apiFetch(`/products/${encodeURIComponent(id)}`);
  } catch (e) {
    return null;
  }
}

// ---------- Auth ----------

async function registerAccount(name, email, password) {
  const data = await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } });
  setSession(data);
  return data;
}

async function loginAccount(email, password) {
  const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
  setSession(data);
  return data;
}

function logoutAccount() {
  clearSession();
}

async function getMyProfile() {
  return apiFetch('/users/profile');
}

async function updateMyProfile(updates) {
  return apiFetch('/users/profile', { method: 'PUT', body: updates });
}

async function getMyAddresses() {
  return apiFetch('/users/addresses');
}

async function addMyAddress(address) {
  return apiFetch('/users/addresses', { method: 'POST', body: address });
}

async function deleteMyAddress(addressId) {
  return apiFetch(`/users/addresses/${encodeURIComponent(addressId)}`, { method: 'DELETE' });
}

// ---------- Cart ----------

async function getCart() {
  return apiFetch('/cart');
}

async function addToCart(slug, quantity = 1) {
  return apiFetch('/cart', { method: 'POST', body: { slug, quantity } });
}

async function updateCartItem(slug, quantity) {
  return apiFetch(`/cart/${encodeURIComponent(slug)}`, { method: 'PUT', body: { quantity } });
}

async function removeFromCart(slug) {
  return apiFetch(`/cart/${encodeURIComponent(slug)}`, { method: 'DELETE' });
}

// ---------- Orders ----------

async function createOrder(shippingAddress, paymentMethod) {
  return apiFetch('/orders', { method: 'POST', body: { shippingAddress, paymentMethod } });
}

async function getMyOrders() {
  return apiFetch('/orders/myorders');
}

async function getOrderById(orderId) {
  return apiFetch(`/orders/${encodeURIComponent(orderId)}`);
}
