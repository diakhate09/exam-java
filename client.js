/* ============================================================
   FAST BURGER — client.js (logique de client.html)
   ------------------------------------------------------------
   Règles respectées (cahier des charges) :
   - la quantité ne descend jamais sous 0
   - le stock diminue quand on ajoute au panier, et est restauré
     quand on retire un produit du panier
   - les sous-totaux et le total général se recalculent
     automatiquement à chaque modification
   - tout est relu/sauvé via DB (localStorage) : rien n'est perdu
     au rechargement de la page
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  DB.init();

  // Sélections "en cours" sur chaque carte produit, AVANT l'ajout
  // au panier (purement visuel, non persisté).
  const selections = {};
  let searchTerm = '';
  let activeCategory = 'Tous';

  const els = {
    menu: document.getElementById('menu-section'),
    filters: document.getElementById('category-filters'),
    search: document.getElementById('search-input'),
    cartLines: document.getElementById('cart-lines'),
    cartTotal: document.getElementById('cart-total'),
    ticketDate: document.getElementById('ticket-date'),
    statProducts: document.getElementById('stat-products'),
    statCartCount: document.getElementById('stat-cart-count'),
    statCartTotal: document.getElementById('stat-cart-total'),
    fab: document.getElementById('mobile-cart-fab'),
    fabCount: document.getElementById('fab-count'),
    fabTotal: document.getElementById('fab-total'),
    cartSection: document.getElementById('cart-section'),
    clearBtn: document.getElementById('clear-cart-btn'),
    checkoutBtn: document.getElementById('checkout-btn'),
    clearOverlay: document.getElementById('clear-overlay'),
    clearCancel: document.getElementById('clear-cancel'),
    clearConfirm: document.getElementById('clear-confirm'),
    invoiceOverlay: document.getElementById('invoice-overlay'),
    invoiceContent: document.getElementById('invoice-content'),
    invoiceClose: document.getElementById('invoice-close'),
    invoicePrint: document.getElementById('invoice-print'),
    invoiceValidate: document.getElementById('invoice-validate'),
  };

  els.ticketDate.textContent = new Date().toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  // ---------------- Catégories ----------------
  function renderCategories(products) {
    const cats = ['Tous', ...new Set(products.map(p => p.categorie).filter(Boolean))];
    if (!cats.includes(activeCategory)) activeCategory = 'Tous';

    els.filters.innerHTML = cats.map(cat => `
      <button class="category-chip" role="tab" aria-selected="${cat === activeCategory}" data-cat="${escapeHtml(cat)}">
        ${escapeHtml(cat)}
      </button>`).join('');
  }

  els.filters.addEventListener('click', (e) => {
    const chip = e.target.closest('.category-chip');
    if (!chip) return;
    activeCategory = chip.dataset.cat;
    renderAll();
  });

  els.search.addEventListener('input', () => {
    searchTerm = els.search.value;
    renderMenu();
  });

  // ---------------- Menu ----------------
  function renderMenu() {
    const products = DB.getProducts();
    const cart = DB.getCart();

    const filtered = products.filter(p => {
      const matchesSearch = p.nom.toLowerCase().includes(searchTerm.trim().toLowerCase());
      const matchesCat = activeCategory === 'Tous' || p.categorie === activeCategory;
      return matchesSearch && matchesCat;
    });

    if (products.length === 0) {
      els.menu.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🍽️</div>
          <p><strong>Le menu est vide pour le moment.</strong></p>
          <p>Revenez bientôt — l'équipe prépare de nouveaux plats !</p>
        </div>`;
      return;
    }
    if (filtered.length === 0) {
      els.menu.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🔍</div>
          <p><strong>Aucun produit ne correspond à votre recherche.</strong></p>
        </div>`;
      return;
    }

    els.menu.innerHTML = filtered.map(p => {
      const sel = selections[p.id] || 0;
      const out = p.stock <= 0;
      const stockClass = out ? 'stock-out' : (p.stock <= 5 ? 'stock-low' : '');
      const stockLabel = out ? 'Rupture de stock' : `Stock : ${p.stock}`;
      const img = p.image
        ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.nom)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'; this.nextElementSibling.removeAttribute('hidden');" />`
        : '';

      return `
        <article class="product-card ${out ? 'is-out' : ''}" data-id="${p.id}">
          <div class="product-card__image">
            ${img}
            <span class="img-fallback-icon" ${p.image ? 'hidden' : ''}>🍔</span>
            <span class="product-card__badge">${escapeHtml(p.categorie)}</span>
          </div>
          <div class="product-card__body">
            <h3>${escapeHtml(p.nom)}</h3>
            <div class="product-card__meta">
              <span class="product-card__price">${DB.formatFCFA(p.prix)}</span>
              <span class="product-card__stock ${stockClass}">${stockLabel}</span>
            </div>
            <div class="product-card__controls">
              <div class="qty-stepper">
                <button type="button" data-action="dec" data-id="${p.id}" ${sel <= 0 ? 'disabled' : ''} aria-label="Diminuer la quantité">−</button>
                <span>${sel}</span>
                <button type="button" data-action="inc" data-id="${p.id}" ${(sel >= p.stock || out) ? 'disabled' : ''} aria-label="Augmenter la quantité">+</button>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-action="add" data-id="${p.id}" ${(sel <= 0 || out) ? 'disabled' : ''}>
                Ajouter
              </button>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  els.menu.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = parseInt(btn.dataset.id, 10);
    const products = DB.getProducts();
    const product = products.find(p => p.id === id);
    if (!product) return;

    if (btn.dataset.action === 'inc') {
      selections[id] = Math.min((selections[id] || 0) + 1, product.stock);
      renderMenu();
    } else if (btn.dataset.action === 'dec') {
      selections[id] = Math.max((selections[id] || 0) - 1, 0); // jamais négatif
      renderMenu();
    } else if (btn.dataset.action === 'add') {
      addToCart(id);
    }
  });

  function addToCart(productId) {
    const products = DB.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const qty = Math.min(selections[productId] || 0, product.stock);
    if (qty <= 0) return;

    product.stock -= qty;

    const cart = DB.getCart();
    const line = cart.find(l => l.productId === productId);
    if (line) { line.quantite += qty; } else { cart.push({ productId, quantite: qty }); }

    DB.saveProducts(products);
    DB.saveCart(cart);
    selections[productId] = 0;

    showToast(`${product.nom} ajouté au panier ✅`, 'success');
    renderAll();
  }

  // ---------------- Panier ----------------
  function renderCart() {
    const cart = DB.getCart();
    const products = DB.getProducts();

    if (cart.length === 0) {
      els.cartLines.innerHTML = `
        <div class="empty-state" style="padding:24px 4px">
          <div class="empty-icon">🛒</div>
          <p>Votre panier est vide.<br>Ajoutez des plats depuis le menu !</p>
        </div>`;
    } else {
      els.cartLines.innerHTML = cart.map(line => {
        const product = products.find(p => p.id === line.productId);
        const nom = product ? product.nom : 'Produit supprimé';
        const prix = product ? product.prix : 0;
        const subtotal = prix * line.quantite;
        const canInc = product && product.stock > 0;
        return `
          <div class="cart-line" data-id="${line.productId}">
            <div class="cart-line__name">
              <strong>${escapeHtml(nom)}</strong>
              <div class="cart-line__sub">${DB.formatFCFA(prix)} / unité</div>
            </div>
            <div class="cart-line__qty">
              <button type="button" data-action="dec" aria-label="Diminuer">−</button>
              <span>${line.quantite}</span>
              <button type="button" data-action="inc" ${canInc ? '' : 'disabled'} aria-label="Augmenter">+</button>
            </div>
            <div class="cart-line__price">${DB.formatFCFA(subtotal)}</div>
            <button type="button" class="cart-line__remove" data-action="remove" aria-label="Supprimer du panier">🗑</button>
          </div>`;
      }).join('');
    }

    const total = cart.reduce((sum, l) => {
      const product = products.find(p => p.id === l.productId);
      return sum + (product ? product.prix : 0) * l.quantite;
    }, 0);
    els.cartTotal.textContent = DB.formatFCFA(total);

    const hasItems = cart.length > 0;
    els.clearBtn.disabled = !hasItems;
    els.checkoutBtn.disabled = !hasItems;
  }

  els.cartLines.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const row = btn.closest('.cart-line');
    const id = parseInt(row.dataset.id, 10);
    const action = btn.dataset.action;

    const products = DB.getProducts();
    const cart = DB.getCart();
    const product = products.find(p => p.id === id);
    const line = cart.find(l => l.productId === id);
    if (!line) return;

    if (action === 'inc') {
      if (product && product.stock > 0) {
        product.stock -= 1;
        line.quantite += 1;
      } else {
        showToast('Stock insuffisant.', 'error');
      }
    } else if (action === 'dec') {
      line.quantite -= 1; // jamais négatif : on supprime la ligne à 0
      if (product) product.stock += 1;
      if (line.quantite <= 0) {
        const idx = cart.indexOf(line);
        cart.splice(idx, 1);
      }
    } else if (action === 'remove') {
      if (product) product.stock += line.quantite;
      const idx = cart.indexOf(line);
      cart.splice(idx, 1);
    }

    DB.saveProducts(products);
    DB.saveCart(cart);
    renderAll();
  });

  // ---------------- Vider le panier ----------------
  els.clearBtn.addEventListener('click', () => {
    if (DB.getCart().length === 0) return;
    els.clearOverlay.hidden = false;
  });
  els.clearCancel.addEventListener('click', () => els.clearOverlay.hidden = true);
  els.clearOverlay.addEventListener('click', (e) => { if (e.target === els.clearOverlay) els.clearOverlay.hidden = true; });
  els.clearConfirm.addEventListener('click', () => {
    const products = DB.getProducts();
    const cart = DB.getCart();
    cart.forEach(line => {
      const product = products.find(p => p.id === line.productId);
      if (product) product.stock += line.quantite;
    });
    DB.saveProducts(products);
    DB.saveCart([]);
    els.clearOverlay.hidden = true;
    showToast('Panier vidé.', 'success');
    renderAll();
  });

  // ---------------- Statistiques ----------------
  function renderStats() {
    const products = DB.getProducts();
    const cart = DB.getCart();
    const cartCount = cart.reduce((sum, l) => sum + l.quantite, 0);
    const total = cart.reduce((sum, l) => {
      const product = products.find(p => p.id === l.productId);
      return sum + (product ? product.prix : 0) * l.quantite;
    }, 0);

    els.statProducts.textContent = products.length;
    els.statCartCount.textContent = cartCount;
    els.statCartTotal.textContent = DB.formatFCFA(total);

    els.fabCount.textContent = cartCount;
    els.fabTotal.textContent = DB.formatFCFA(total);
    els.fab.hidden = false;
  }

  // ---------------- Panier mobile (tiroir) ----------------
  els.fab.addEventListener('click', () => {
    els.cartSection.classList.toggle('is-open');
  });
  document.addEventListener('click', (e) => {
    if (!els.cartSection.classList.contains('is-open')) return;
    if (els.cartSection.contains(e.target) || els.fab.contains(e.target)) return;
    els.cartSection.classList.remove('is-open');
  });

  // ---------------- Facture ----------------
  function buildInvoiceHtml() {
    const cart = DB.getCart();
    const products = DB.getProducts();
    const now = new Date().toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });

    const lines = cart.map(l => {
      const product = products.find(p => p.id === l.productId);
      const nom = product ? product.nom : 'Produit supprimé';
      const prix = product ? product.prix : 0;
      return `<div class="invoice-line"><span>${escapeHtml(nom)} × ${l.quantite}</span><span>${DB.formatFCFA(prix * l.quantite)}</span></div>`;
    }).join('');

    const total = cart.reduce((sum, l) => {
      const product = products.find(p => p.id === l.productId);
      return sum + (product ? product.prix : 0) * l.quantite;
    }, 0);

    return `
      <div class="invoice-paper">
        <h3>FAST BURGER</h3>
        <p class="invoice-sub">${now}</p>
        <hr class="invoice-divider" />
        ${lines}
        <hr class="invoice-divider" />
        <div class="invoice-total"><span>TOTAL</span><span>${DB.formatFCFA(total)}</span></div>
        <p class="invoice-thanks">Merci de votre visite 🍔</p>
      </div>`;
  }

  els.checkoutBtn.addEventListener('click', () => {
    if (DB.getCart().length === 0) return;
    els.invoiceContent.innerHTML = buildInvoiceHtml();
    els.invoiceOverlay.hidden = false;
  });
  els.invoiceClose.addEventListener('click', () => els.invoiceOverlay.hidden = true);
  els.invoiceOverlay.addEventListener('click', (e) => { if (e.target === els.invoiceOverlay) els.invoiceOverlay.hidden = true; });
  els.invoicePrint.addEventListener('click', () => window.print());
  els.invoiceValidate.addEventListener('click', () => {
    // La commande est confirmée : les quantités restent décomptées
    // du stock (elles sont vendues), on vide simplement le panier.
    DB.saveCart([]);
    els.invoiceOverlay.hidden = true;
    showToast('Commande validée — merci de votre visite !', 'success');
    renderAll();
  });

  // ---------------- Rendu global ----------------
  function renderAll() {
    const products = DB.getProducts();
    renderCategories(products);
    renderMenu();
    renderCart();
    renderStats();
  }

  renderAll();
});
