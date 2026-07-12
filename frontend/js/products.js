// Trendora — products.html: category filter chips, sort, and grid rendering

document.addEventListener('DOMContentLoaded', () => {
  initProductsPage();
});

function initProductsPage() {
  const grid = document.getElementById('productGrid');
  const chips = document.querySelectorAll('#filterChips .chip');
  const sortSelect = document.getElementById('sortSelect');
  if (!grid || chips.length === 0) return;

  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get('category') || 'all';

  setActiveChip(chips, initialCategory);
  moveChipHighlight();
  renderProductGrid(grid, initialCategory, sortSelect.value);

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (chip.classList.contains('active')) return;
      const category = chip.dataset.category;
      setActiveChip(chips, category);
      moveChipHighlight();
      renderProductGrid(grid, category, sortSelect.value);

      const url = new URL(window.location);
      if (category === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', category);
      }
      history.replaceState(null, '', url);
    });
  });

  sortSelect.addEventListener('change', () => {
    const activeChip = document.querySelector('#filterChips .chip.active');
    renderProductGrid(grid, activeChip.dataset.category, sortSelect.value);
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

function sortProducts(products, sortBy) {
  const sorted = [...products];
  switch (sortBy) {
    case 'price-asc':
      return sorted.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return sorted.sort((a, b) => b.price - a.price);
    case 'newest':
      return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    case 'featured':
    default:
      return sorted.sort((a, b) => (b.featured === true) - (a.featured === true));
  }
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

async function renderProductGrid(grid, category, sortBy) {
  renderSkeletonGrid(grid);

  let products;
  try {
    products = await getProductsByCategory(category);
  } catch (e) {
    grid.innerHTML = '<p class="loading-text">Could not load products. Is the API running?</p>';
    return;
  }

  products = sortProducts(products, sortBy);

  grid.innerHTML = '';

  const countEl = document.getElementById('productsCount');
  if (countEl) {
    countEl.textContent = `${products.length} PRODUCT${products.length === 1 ? '' : 'S'}`;
  }

  if (products.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'loading-text';
    empty.textContent = 'No products in this category yet.';
    grid.appendChild(empty);
    return;
  }

  products.forEach((product, index) => {
    grid.appendChild(createProductCardElement(product, index));
  });
  wireProductCardActions(grid);

  // app.js's own DOMContentLoaded-triggered call already ran (and found this
  // grid empty, since we render after it fires) — re-run now that cards exist.
  initScrollReveal();
}
