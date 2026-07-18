// Trendora — products.html: category filter chips, search, price/rating
// filters, sort, and grid rendering

document.addEventListener('DOMContentLoaded', () => {
  initProductsPage();
});

function initProductsPage() {
  const grid = document.getElementById('productGrid');
  const chips = document.querySelectorAll('#filterChips .chip');
  const sortSelect = document.getElementById('sortSelect');
  const searchInput = document.getElementById('searchInput');
  const minPriceInput = document.getElementById('minPriceInput');
  const maxPriceInput = document.getElementById('maxPriceInput');
  const minRatingSelect = document.getElementById('minRatingSelect');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  if (!grid || chips.length === 0) return;

  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get('category') || 'all';

  setActiveChip(chips, initialCategory);
  moveChipHighlight();
  if (params.get('keyword')) searchInput.value = params.get('keyword');
  if (params.get('minPrice')) minPriceInput.value = params.get('minPrice');
  if (params.get('maxPrice')) maxPriceInput.value = params.get('maxPrice');
  if (params.get('minRating')) minRatingSelect.value = params.get('minRating');

  function currentFilters() {
    const activeChip = document.querySelector('#filterChips .chip.active');
    return {
      category: activeChip.dataset.category,
      keyword: searchInput.value.trim(),
      minPrice: minPriceInput.value,
      maxPrice: maxPriceInput.value,
      minRating: minRatingSelect.value,
      sort: sortSelect.value,
    };
  }

  function syncUrl(filters) {
    const url = new URL(window.location);
    const map = { category: 'category', keyword: 'keyword', minPrice: 'minPrice', maxPrice: 'maxPrice', minRating: 'minRating' };
    Object.entries(map).forEach(([filterKey, paramKey]) => {
      const value = filters[filterKey];
      if (!value || value === 'all') {
        url.searchParams.delete(paramKey);
      } else {
        url.searchParams.set(paramKey, value);
      }
    });
    history.replaceState(null, '', url);
  }

  function refresh() {
    const filters = currentFilters();
    syncUrl(filters);
    renderProductGrid(grid, filters);
  }

  refresh();

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (chip.classList.contains('active')) return;
      setActiveChip(chips, chip.dataset.category);
      moveChipHighlight();
      refresh();
    });
  });

  sortSelect.addEventListener('change', refresh);
  minRatingSelect.addEventListener('change', refresh);

  // Debounce free-text/number inputs so we're not firing a request per keystroke.
  let debounceTimer;
  function debouncedRefresh() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(refresh, 350);
  }
  searchInput.addEventListener('input', debouncedRefresh);
  minPriceInput.addEventListener('input', debouncedRefresh);
  maxPriceInput.addEventListener('input', debouncedRefresh);

  clearFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    minRatingSelect.value = '';
    sortSelect.value = 'featured';
    setActiveChip(chips, 'all');
    moveChipHighlight();
    refresh();
  });

  // The pill highlight is width/position-dependent — a font load or window
  // resize can shift chip layout after the initial measurement.
  window.addEventListener('resize', moveChipHighlight);
}

function setActiveChip(chips, category) {
  chips.forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.category === category);
  });
}

// Slides the highlight pill behind the chips to sit under whichever is
// active, instead of each chip instantly swapping its own background —
// reads the active chip's own box (both axes, since chips can wrap onto a
// second row on narrow screens) instead of hardcoding per-chip widths, so
// it stays correct if chip labels ever change.
function moveChipHighlight() {
  const highlight = document.getElementById('chipHighlight');
  const active = document.querySelector('#filterChips .chip.active');
  if (!highlight || !active) return;
  highlight.style.width = `${active.offsetWidth}px`;
  highlight.style.height = `${active.offsetHeight}px`;
  highlight.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
}

// Renders N skeleton placeholder cards matching the real card's shape, so
// the grid holds its structure while loading instead of collapsing to a
// single line of "Loading..." text.
function renderSkeletonGrid(grid, count = 8) {
  grid.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const card = document.createElement('div');
    card.className = 'skeleton-card';
    card.innerHTML = `
      <div class="skeleton-shimmer skeleton-image"></div>
      <div class="skeleton-shimmer skeleton-line skeleton-line--name"></div>
      <div class="skeleton-shimmer skeleton-line skeleton-line--price"></div>
    `;
    grid.appendChild(card);
  }
}

async function renderProductGrid(grid, filters) {
  renderSkeletonGrid(grid);

  let products;
  let wishlistSlugs;
  try {
    [products, wishlistSlugs] = await Promise.all([searchProducts(filters), getWishlistSlugSet()]);
  } catch (e) {
    grid.innerHTML = '<p class="loading-text">Could not load products. Is the API running?</p>';
    return;
  }

  grid.innerHTML = '';

  const countEl = document.getElementById('productsCount');
  if (countEl) {
    countEl.textContent = `${products.length} PRODUCT${products.length === 1 ? '' : 'S'}`;
  }

  if (products.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'loading-text';
    empty.textContent = 'No products match your filters.';
    grid.appendChild(empty);
    return;
  }

  products.forEach((product, index) => {
    grid.appendChild(createProductCardElement(product, index, wishlistSlugs));
  });
  wireProductCardActions(grid);

  // app.js's own DOMContentLoaded-triggered call already ran (and found this
  // grid empty, since we render after it fires) — re-run now that cards exist.
  initScrollReveal();
}
