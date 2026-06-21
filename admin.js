/* ============================================================
   FAST BURGER — admin.js (logique de admin.html)
   ------------------------------------------------------------
   - Vérifie la session admin (sinon redirige vers index.html).
   - CRUD complet sur les produits : ajouter, modifier, supprimer.
   - Champ "lien d'image" : simple URL collée par l'administrateur,
     avec aperçu en direct (et repli automatique si le lien est
     invalide ou ne charge pas).
   - Si un produit supprimé était présent dans le panier client,
     on le retire aussi du panier pour éviter toute incohérence.
   ============================================================ */

(function guardAccess() {
  if (!DB.hasSession()) {
    window.location.href = 'index.html';
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  if (!DB.hasSession()) return; // déjà redirigé ci-dessus

  document.getElementById('admin-body').style.visibility = 'visible';
  document.getElementById('admin-whoami').textContent = DB.getAdmin().email;

  let editingId = null;
  let searchTerm = '';

  // ---------- Eléments ----------
  const form = document.getElementById('product-form');
  const idInput = document.getElementById('product-id');
  const nomInput = document.getElementById('nom');
  const prixInput = document.getElementById('prix');
  const stockInput = document.getElementById('stock');
  const categorieInput = document.getElementById('categorie');
  const imageInput = document.getElementById('image');
  const imgPreview = document.getElementById('image-preview-img');
  const imgPlaceholder = document.getElementById('image-preview-placeholder');
  const submitBtn = document.getElementById('product-submit');
  const cancelBtn = document.getElementById('cancel-edit');
  const formTitle = document.getElementById('form-title');
  const formSubtitle = document.getElementById('form-subtitle');
  const listEl = document.getElementById('product-list');
  const searchInput = document.getElementById('admin-search');
  const statsEl = document.getElementById('admin-stats');

  const confirmOverlay = document.getElementById('confirm-overlay');
  const confirmText = document.getElementById('confirm-text');
  const confirmDeleteBtn = document.getElementById('confirm-delete');
  const confirmCancelBtn = document.getElementById('confirm-cancel');
  let pendingDeleteId = null;

  document.getElementById('logout-btn').addEventListener('click', () => {
    DB.clearSession();
    window.location.href = 'index.html';
  });

  // ---------- Aperçu image en direct ----------
  imageInput.addEventListener('input', () => {
    const url = imageInput.value.trim();
    if (!url) {
      imgPreview.hidden = true;
      imgPlaceholder.hidden = false;
      return;
    }
    imgPreview.src = url;
    imgPreview.hidden = false;
    imgPlaceholder.hidden = true;
    imgPreview.onerror = () => {
      imgPreview.hidden = true;
      imgPlaceholder.hidden = false;
      imgPlaceholder.innerHTML = '⚠<br>Lien d\'image invalide';
    };
    imgPreview.onload = () => {
      imgPlaceholder.innerHTML = '🍔<br>Aperçu de la photo';
    };
  });

  // ---------- Rendu : statistiques ----------
  function renderStats() {
    const products = DB.getProducts();
    const cart = DB.getCart();
    const totalStockValue = products.reduce((sum, p) => sum + p.prix * p.stock, 0);
    const outOfStock = products.filter(p => p.stock <= 0).length;
    const cartCount = cart.reduce((sum, l) => sum + l.quantite, 0);

    statsEl.innerHTML = `
      <div class="stat-card">
        <span class="stat-value">${products.length}</span>
        <span class="stat-label">Produits au menu</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${DB.formatFCFA(totalStockValue)}</span>
        <span class="stat-label">Valeur totale du stock</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${cartCount}</span>
        <span class="stat-label">Articles dans le panier client</span>
      </div>
      <div class="stat-card ${outOfStock > 0 ? 'stat-card--warn' : ''}">
        <span class="stat-value">${outOfStock}</span>
        <span class="stat-label">Produits en rupture</span>
      </div>
    `;
  }

  // ---------- Rendu : liste des produits ----------
  function renderList() {
    const products = DB.getProducts()
      .filter(p => p.nom.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => a.nom.localeCompare(b.nom));

    if (products.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🍽️</div>
          <p><strong>Aucun produit trouvé.</strong></p>
          <p>Ajoutez votre premier plat depuis le formulaire à gauche.</p>
        </div>`;
      return;
    }

    const head = `
      <div class="product-row product-row__head">
        <span></span><span>Produit</span><span>Prix</span><span>Stock</span><span></span><span></span>
      </div>`;

    const rows = products.map(p => {
      const stockClass = p.stock <= 0 ? 'stock-out' : (p.stock <= 5 ? 'stock-low' : '');
      const stockLabel = p.stock <= 0 ? 'Rupture' : p.stock;
      const thumb = p.image
        ? `<img src="${escapeAttr(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'; this.nextElementSibling.removeAttribute('hidden');" /><span class="img-fallback-icon" hidden>🍔</span>`
        : '<span class="img-fallback-icon">🍔</span>';
      return `
        <div class="product-row" data-id="${p.id}">
          <div class="product-row__thumb">${thumb}</div>
          <div>
            <div class="product-row__name">${escapeHtml(p.nom)}</div>
            <span class="product-row__cat">${escapeHtml(p.categorie)}</span>
          </div>
          <div class="product-row__price">${DB.formatFCFA(p.prix)}</div>
          <div class="product-row__stock ${stockClass}">${stockLabel}</div>
          <div></div>
          <div class="product-row__actions">
            <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${p.id}">Modifier</button>
            <button class="btn btn-danger btn-sm" data-action="delete" data-id="${p.id}">Supprimer</button>
          </div>
        </div>`;
    }).join('');

    listEl.innerHTML = head + rows;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  function escapeAttr(str) { return escapeHtml(str); }

  function renderAll() {
    renderStats();
    renderList();
  }

  // ---------- Formulaire : ajout / modification ----------
  function resetForm() {
    editingId = null;
    form.reset();
    idInput.value = '';
    imgPreview.hidden = true;
    imgPlaceholder.hidden = false;
    imgPlaceholder.innerHTML = '🍔<br>Aperçu de la photo';
    formTitle.textContent = 'Ajouter un produit';
    formSubtitle.textContent = 'Renseignez les informations du plat à ajouter au menu.';
    submitBtn.textContent = 'Ajouter le produit';
    cancelBtn.hidden = true;
    ['field-nom', 'field-prix', 'field-stock', 'field-categorie'].forEach(id =>
      document.getElementById(id).classList.remove('has-error'));
  }

  function startEdit(id) {
    const product = DB.getProducts().find(p => p.id === id);
    if (!product) return;
    editingId = id;
    idInput.value = id;
    nomInput.value = product.nom;
    prixInput.value = product.prix;
    stockInput.value = product.stock;
    categorieInput.value = product.categorie;
    imageInput.value = product.image || '';
    imageInput.dispatchEvent(new Event('input'));
    formTitle.textContent = 'Modifier le produit';
    formSubtitle.textContent = `Vous modifiez "${product.nom}".`;
    submitBtn.textContent = 'Enregistrer les modifications';
    cancelBtn.hidden = false;
    document.querySelector('.admin-form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    nomInput.focus();
  }

  cancelBtn.addEventListener('click', resetForm);

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nom = nomInput.value.trim();
    const prix = parseFloat(prixInput.value);
    const stock = parseInt(stockInput.value, 10);
    const categorie = categorieInput.value.trim();
    const image = imageInput.value.trim();

    let valid = true;
    const setErr = (id, bad) => document.getElementById(id).classList.toggle('has-error', bad);
    if (!nom) { setErr('field-nom', true); valid = false; } else setErr('field-nom', false);
    if (isNaN(prix) || prix < 0) { setErr('field-prix', true); valid = false; } else setErr('field-prix', false);
    if (isNaN(stock) || stock < 0) { setErr('field-stock', true); valid = false; } else setErr('field-stock', false);
    if (!categorie) { setErr('field-categorie', true); valid = false; } else setErr('field-categorie', false);
    if (!valid) return;

    const products = DB.getProducts();

    if (editingId) {
      const idx = products.findIndex(p => p.id === editingId);
      if (idx !== -1) {
        products[idx] = { ...products[idx], nom, prix, stock, categorie, image };
      }
      DB.saveProducts(products);
      showToast('Produit mis à jour.', 'success');
    } else {
      const newProduct = { id: DB.nextProductId(products), nom, prix, stock, categorie, image };
      products.push(newProduct);
      DB.saveProducts(products);
      showToast('Produit ajouté au menu.', 'success');
    }

    resetForm();
    renderAll();
  });

  // ---------- Liste : clics (modifier / supprimer) ----------
  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = parseInt(btn.dataset.id, 10);

    if (btn.dataset.action === 'edit') {
      startEdit(id);
    } else if (btn.dataset.action === 'delete') {
      const product = DB.getProducts().find(p => p.id === id);
      pendingDeleteId = id;
      confirmText.textContent = `"${product ? product.nom : 'Ce produit'}" sera définitivement supprimé du menu.`;
      confirmOverlay.hidden = false;
    }
  });

  confirmCancelBtn.addEventListener('click', () => {
    confirmOverlay.hidden = true;
    pendingDeleteId = null;
  });
  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) { confirmOverlay.hidden = true; pendingDeleteId = null; }
  });
  confirmDeleteBtn.addEventListener('click', () => {
    if (pendingDeleteId === null) return;
    const products = DB.getProducts().filter(p => p.id !== pendingDeleteId);
    DB.saveProducts(products);

    // On retire aussi ce produit du panier client s'il y était,
    // pour éviter qu'il commande un plat qui n'existe plus.
    const cart = DB.getCart().filter(l => l.productId !== pendingDeleteId);
    DB.saveCart(cart);

    if (editingId === pendingDeleteId) resetForm();
    confirmOverlay.hidden = true;
    pendingDeleteId = null;
    showToast('Produit supprimé.', 'success');
    renderAll();
  });

  // ---------- Recherche ----------
  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value;
    renderList();
  });

  resetForm();
  renderAll();
});
