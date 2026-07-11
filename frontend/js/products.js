// Trendora — products.html: category filter chips + grid rendering

document.addEventListener('DOMContentLoaded', () => {
  initProductsPage();
});

function initProductsPage() {
  const grid = document.getElementById('productGrid');
  const chips = document.querySelectorAll('#filterChips .chip');
  if (!grid || chips.length === 0) return;

  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get('category') || 'all';

  setActiveChip(chips, initialCategory);
  renderProductGrid(grid, initialCategory);

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const category = chip.dataset.category;
      setActiveChip(chips, category);
      renderProductGrid(grid, category);

      const url = new URL(window.location);
      if (category === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', category);
      }
      history.replaceState(null, '', url);
    });
  });
}

function setActiveChip(chips, category) {
  chips.forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.category === category);
  });
}

async function renderProductGrid(grid, category) {
  grid.innerHTML = '<p class="loading-text">Loading products...</p>';

  let products;
  try {
    products = await getProductsByCategory(category);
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
