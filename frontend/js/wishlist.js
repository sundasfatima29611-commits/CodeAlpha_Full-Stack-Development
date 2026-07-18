// Trendora — wishlist.html: renders the logged-in user's saved products

document.addEventListener('DOMContentLoaded', () => {
  renderWishlistPage();
});

async function renderWishlistPage() {
  const grid = document.getElementById('wishlistGrid');
  if (!grid) return;

  if (!isLoggedIn()) {
    grid.innerHTML =
      '<p class="loading-text">Please <a href="login.html?redirect=wishlist.html">log in</a> to see your wishlist.</p>';
    return;
  }

  try {
    const wishlist = await getWishlist();
    grid.innerHTML = '';

    if (wishlist.products.length === 0) {
      grid.innerHTML = '<p class="loading-text">Your wishlist is empty. <a href="products.html">Browse the shop</a> to add something you love.</p>';
      return;
    }

    const wishlistSlugs = new Set(wishlist.products.map((p) => p.slug));
    wishlist.products.forEach((product, index) => {
      grid.appendChild(createProductCardElement(product, index, wishlistSlugs));
    });
    wireProductCardActions(grid);
    initScrollReveal();
  } catch (e) {
    grid.innerHTML = '<p class="loading-text">Could not load your wishlist. Is the API running?</p>';
  }
}
