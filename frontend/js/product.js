// Trendora — product.html: single-product detail view + real Add to Cart,
// wishlist toggle, and reviews & ratings

document.addEventListener('DOMContentLoaded', () => {
  renderProductDetail();
});

async function renderProductDetail() {
  const container = document.getElementById('productDetail');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('id');
  const [product, wishlistSlugs] = await Promise.all([
    slug ? getProductById(slug) : Promise.resolve(null),
    getWishlistSlugSet(),
  ]);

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
  const inWishlist = wishlistSlugs.has(product.slug);

  container.innerHTML = `
    <nav class="product-breadcrumb">
      <a href="products.html">Shop</a> / <a href="products.html?category=${encodeURIComponent(product.category)}">${categoryLabel}</a>
    </nav>
    <div class="product-detail-layout">
      <div class="product-detail-image">
        <button type="button" class="wishlist-toggle${inWishlist ? ' active' : ''}" id="detailWishlistBtn" data-action="toggle-wishlist" data-slug="${escapeHtml(product.slug)}" aria-label="Toggle wishlist" aria-pressed="${inWishlist}">♥</button>
        <img src="${productImageUrl(product)}" alt="${escapeHtml(product.name)}" />
      </div>
      <div class="product-detail-info">
        <h1>${escapeHtml(product.name)}</h1>
        <p class="product-detail-price">$${product.price.toFixed(2)}</p>
        <p class="product-detail-rating">
          <span class="stars">${renderStars(product.rating)}</span>
          <span class="rating-summary">${product.rating.toFixed(1)} &middot; ${product.numReviews} review${product.numReviews === 1 ? '' : 's'}</span>
        </p>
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

    <section class="product-reviews" id="productReviews">
      <h2 class="product-reviews-heading">Reviews &amp; Ratings</h2>
      <div class="review-list" id="reviewList"></div>
      <div class="review-form-wrap" id="reviewFormWrap"></div>
    </section>
  `;

  initQtyStepper();
  initAddToCart(product);
  initDetailWishlistBtn();
  renderReviews(product);
  renderReviewForm(product);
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

function initDetailWishlistBtn() {
  const btn = document.getElementById('detailWishlistBtn');
  if (!btn) return;
  btn.addEventListener('click', () => handleWishlistToggle(btn));
}

function renderReviews(product) {
  const list = document.getElementById('reviewList');
  if (!list) return;

  if (product.reviews.length === 0) {
    list.innerHTML = '<p class="loading-text">No reviews yet — be the first to share your thoughts.</p>';
    return;
  }

  list.innerHTML = product.reviews
    .slice()
    .reverse()
    .map(
      (review) => `
        <div class="review-item">
          <div class="review-item-header">
            <span class="review-item-name">${escapeHtml(review.name)}</span>
            <span class="review-item-stars">${renderStars(review.rating)}</span>
          </div>
          <p class="review-item-comment">${escapeHtml(review.comment)}</p>
          <p class="review-item-date">${new Date(review.createdAt).toLocaleDateString()}</p>
        </div>
      `
    )
    .join('');
}

function renderReviewForm(product) {
  const wrap = document.getElementById('reviewFormWrap');
  if (!wrap) return;

  if (!isLoggedIn()) {
    wrap.innerHTML = '<p class="loading-text"><a href="login.html?redirect=product.html%3Fid%3D' + encodeURIComponent(product.slug) + '">Log in</a> to leave a review.</p>';
    return;
  }

  const user = getStoredUser();
  const alreadyReviewed = product.reviews.some((r) => (r.user._id || r.user) === user._id);
  if (alreadyReviewed) {
    wrap.innerHTML = '<p class="loading-text">You’ve already reviewed this product. Thank you!</p>';
    return;
  }

  wrap.innerHTML = `
    <form id="reviewForm" class="review-form">
      <div class="review-form-stars" id="reviewStarPicker" data-rating="0">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn" data-value="${n}" aria-label="${n} star">☆</button>`).join('')}
      </div>
      <textarea id="reviewComment" placeholder="Share your experience with this product..." required maxlength="1000"></textarea>
      <button type="submit" class="btn btn-primary">Submit Review</button>
      <p class="review-form-message" id="reviewFormMessage"></p>
    </form>
  `;

  const picker = document.getElementById('reviewStarPicker');
  const starBtns = picker.querySelectorAll('.star-btn');

  function paintStars(rating) {
    starBtns.forEach((b) => {
      b.textContent = Number(b.dataset.value) <= rating ? '★' : '☆';
    });
  }

  starBtns.forEach((b) => {
    b.addEventListener('click', () => {
      picker.dataset.rating = b.dataset.value;
      paintStars(Number(b.dataset.value));
    });
  });

  const form = document.getElementById('reviewForm');
  const message = document.getElementById('reviewFormMessage');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rating = Number(picker.dataset.rating);
    const comment = document.getElementById('reviewComment').value.trim();

    if (!rating) {
      message.textContent = 'Please select a star rating.';
      message.classList.add('is-error');
      return;
    }
    if (!comment) {
      message.textContent = 'Please write a short comment.';
      message.classList.add('is-error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    message.classList.remove('is-error');
    message.textContent = 'Submitting...';

    try {
      await submitReview(product.slug, rating, comment);
      showToast('Review submitted — thank you!', 'success');
      const refreshed = await getProductById(product.slug);
      renderReviews(refreshed);
      renderReviewForm(refreshed);
    } catch (err) {
      message.textContent = err.message || 'Could not submit review.';
      message.classList.add('is-error');
      submitBtn.disabled = false;
    }
  });
}
