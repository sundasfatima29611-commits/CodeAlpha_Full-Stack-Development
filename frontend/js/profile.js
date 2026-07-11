// Trendora — profile.html: account details + saved addresses

document.addEventListener('DOMContentLoaded', () => {
  renderProfilePage();
});

async function renderProfilePage() {
  const container = document.getElementById('profileContent');
  if (!container) return;

  if (!isLoggedIn()) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Log in to view your profile.</p>
        <a href="login.html?redirect=profile.html" class="btn btn-primary">Log In</a>
      </div>
    `;
    return;
  }

  let user;
  try {
    user = await getMyProfile();
  } catch (e) {
    container.innerHTML = '<p class="loading-text">Could not load your profile. Is the API running?</p>';
    return;
  }

  container.innerHTML = `
    <div class="profile-layout">
      <section class="profile-section">
        <h2 class="profile-section-heading">Account Details</h2>
        <form class="form" id="profileForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="name">Full Name</label>
            <input class="form-input" type="text" id="name" value="${escapeHtml(user.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="email">Email</label>
            <input class="form-input" type="email" id="email" value="${escapeHtml(user.email)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="password">New Password (leave blank to keep current)</label>
            <input class="form-input" type="password" id="password" minlength="6" autocomplete="new-password" />
          </div>
          <p class="form-message" id="profileMessage"></p>
          <button type="submit" class="btn btn-primary" id="profileSubmitBtn">Save Changes</button>
        </form>
      </section>

      <section class="profile-section">
        <h2 class="profile-section-heading">Saved Addresses</h2>
        <div id="addressList"></div>

        <details class="address-add-details">
          <summary>+ Add a new address</summary>
          <form class="form" id="addressForm" novalidate>
            <div class="form-group">
              <label class="form-label" for="addrFullName">Full Name</label>
              <input class="form-input" type="text" id="addrFullName" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="addrLine1">Address</label>
              <input class="form-input" type="text" id="addrLine1" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="addrCity">City</label>
                <input class="form-input" type="text" id="addrCity" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="addrPostalCode">Postal Code</label>
                <input class="form-input" type="text" id="addrPostalCode" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="addrCountry">Country</label>
              <input class="form-input" type="text" id="addrCountry" required />
            </div>
            <p class="form-message" id="addressMessage"></p>
            <button type="submit" class="btn btn-outline">Save Address</button>
          </form>
        </details>
      </section>
    </div>
  `;

  renderAddressList(await safeGetAddresses());
  initProfileForm();
  initAddressForm();
}

async function safeGetAddresses() {
  try {
    return await getMyAddresses();
  } catch (e) {
    return [];
  }
}

function renderAddressList(addresses) {
  const list = document.getElementById('addressList');
  if (!list) return;

  if (addresses.length === 0) {
    list.innerHTML = '<p class="profile-empty-note">No saved addresses yet.</p>';
    return;
  }

  list.innerHTML = addresses
    .map(
      (addr) => `
    <div class="address-card" data-id="${addr._id}">
      <p class="address-card-name">${escapeHtml(addr.fullName)}</p>
      <p class="address-card-line">${escapeHtml(addr.line1)}${addr.line2 ? ', ' + escapeHtml(addr.line2) : ''}</p>
      <p class="address-card-line">${escapeHtml(addr.city)}${addr.state ? ', ' + escapeHtml(addr.state) : ''} ${escapeHtml(addr.postalCode)}</p>
      <p class="address-card-line">${escapeHtml(addr.country)}</p>
      <button type="button" class="address-card-remove" data-id="${addr._id}">Remove</button>
    </div>
  `
    )
    .join('');

  list.querySelectorAll('.address-card-remove').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const updated = await deleteMyAddress(btn.dataset.id);
        renderAddressList(updated);
      } catch (e) {
        btn.disabled = false;
      }
    });
  });
}

function initProfileForm() {
  const form = document.getElementById('profileForm');
  const message = document.getElementById('profileMessage');
  const submitBtn = document.getElementById('profileSubmitBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    message.classList.remove('is-error', 'is-success');
    message.textContent = '';

    const updates = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
    };
    const password = document.getElementById('password').value;
    if (password) updates.password = password;

    submitBtn.disabled = true;
    try {
      const updated = await updateMyProfile(updates);
      const stored = getStoredUser() || {};
      setSessionUserOnly({ ...stored, name: updated.name, email: updated.email });
      message.textContent = 'Profile updated.';
      message.classList.add('is-success');
      document.getElementById('password').value = '';
      initNavAuthState();
    } catch (err) {
      message.textContent = err.message || 'Could not update profile.';
      message.classList.add('is-error');
    } finally {
      submitBtn.disabled = false;
    }
  });
}

// Updates the cached user info in localStorage (name/email shown in the navbar)
// without touching the stored auth token.
function setSessionUserOnly(user) {
  try {
    localStorage.setItem('trendora-user', JSON.stringify(user));
  } catch (e) {
    // no-op
  }
}

function initAddressForm() {
  const form = document.getElementById('addressForm');
  const message = document.getElementById('addressMessage');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    message.classList.remove('is-error');
    message.textContent = '';

    const address = {
      fullName: document.getElementById('addrFullName').value.trim(),
      line1: document.getElementById('addrLine1').value.trim(),
      city: document.getElementById('addrCity').value.trim(),
      postalCode: document.getElementById('addrPostalCode').value.trim(),
      country: document.getElementById('addrCountry').value.trim(),
    };

    try {
      const updated = await addMyAddress(address);
      renderAddressList(updated);
      form.reset();
    } catch (err) {
      message.textContent = err.message || 'Could not save address.';
      message.classList.add('is-error');
    }
  });
}
