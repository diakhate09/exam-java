/* ============================================================
   FAST BURGER — database.js
   ------------------------------------------------------------
   Couche d'accès aux données de l'application.

   Il n'y a pas de serveur ici : tout tourne dans le navigateur,
   comme demandé dans le cahier des charges ("L'application devra
   fonctionner entièrement en JavaScript avec sauvegarde des
   données dans le localStorage"). Ce fichier fait office de
   "base de données" locale : tant que l'utilisateur ne vide pas
   manuellement les données du site, les produits, le panier et
   le compte administrateur restent enregistrés — même après une
   déconnexion ou la fermeture du navigateur.

   Toutes les autres pages (index.html, admin.html, client.html)
   passent UNIQUEMENT par l'objet DB ci-dessous pour lire/écrire
   des données : c'est notre "API base de données".
   ============================================================ */

const DB = (() => {

  const KEYS = {
    PRODUCTS: 'fb_products',
    CART: 'fb_cart',
    ADMIN: 'fb_admin_account',
    SESSION: 'fb_admin_session',
  };

  // Compte administrateur par défaut, créé une seule fois
  // (au tout premier chargement de l'application).
  const DEFAULT_ADMIN = {
    email: 'Diakhatemoustapha55@gmail.com',
    password: '12345678',
  };

  // Produits de démonstration pour que le menu ne soit pas vide
  // au premier lancement. L'administrateur peut tous les modifier
  // ou les supprimer depuis le tableau de bord.
  const SEED_PRODUCTS = [
    { id: 1, nom: 'Hamburger Classic', prix: 2500, categorie: 'Sandwich',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80', stock: 20 },
    { id: 2, nom: 'Cheeseburger', prix: 3000, categorie: 'Sandwich',
      image: 'https://images.unsplash.com/photo-1550317138-10000687a72b?w=500&q=80', stock: 15 },
    { id: 3, nom: 'Pizza Margherita', prix: 5000, categorie: 'Pizza',
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80', stock: 10 },
    { id: 4, nom: 'Pizza 4 Fromages', prix: 6000, categorie: 'Pizza',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80', stock: 8 },
    { id: 5, nom: 'Coca-Cola 33cl', prix: 1000, categorie: 'Boissons',
      image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=500&q=80', stock: 30 },
    { id: 6, nom: 'Jus de Bissap', prix: 1000, categorie: 'Boissons',
      image: 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=500&q=80', stock: 25 },
    { id: 7, nom: 'Tiramisu', prix: 2000, categorie: 'Desserts',
      image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500&q=80', stock: 12 },
    { id: 8, nom: 'Donut Chocolat', prix: 1000, categorie: 'Desserts',
      image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=500&q=80', stock: 18 },
  ];

  // Certains navigateurs (mode navigation privée stricte, certaines
  // politiques de sécurité quand la page est ouverte en double-clic
  // depuis le disque) peuvent bloquer complètement le localStorage.
  // On le détecte une fois pour pouvoir avertir clairement l'utilisateur
  // plutôt que de laisser l'application échouer silencieusement.
  function isAvailable() {
    try {
      const testKey = '__fb_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('Lecture localStorage impossible pour', key, e);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Écriture localStorage impossible pour', key, e);
      return false;
    }
  }

  // Initialise les données par défaut si c'est la toute première
  // visite (ne JAMAIS écraser des données déjà enregistrées).
  function init() {
    if (localStorage.getItem(KEYS.PRODUCTS) === null) {
      write(KEYS.PRODUCTS, SEED_PRODUCTS);
    }
    if (localStorage.getItem(KEYS.CART) === null) {
      write(KEYS.CART, []);
    }
    if (localStorage.getItem(KEYS.ADMIN) === null) {
      write(KEYS.ADMIN, DEFAULT_ADMIN);
    }
  }

  // ---------------- Produits ----------------
  function getProducts() {
    return read(KEYS.PRODUCTS, []);
  }
  function saveProducts(list) {
    return write(KEYS.PRODUCTS, list);
  }
  function nextProductId(list) {
    return list.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  }

  // ---------------- Panier ----------------
  function getCart() {
    return read(KEYS.CART, []);
  }
  function saveCart(list) {
    return write(KEYS.CART, list);
  }

  // ---------------- Compte administrateur ----------------
  function getAdmin() {
    return read(KEYS.ADMIN, DEFAULT_ADMIN);
  }

  function checkLogin(email, password) {
    const admin = getAdmin();
    const emailOk = (email || '').trim().toLowerCase() === admin.email.trim().toLowerCase();
    // .trim() ici aussi : un copier-coller des identifiants (ex. depuis le
    // README) ajoute parfois un espace ou un retour à la ligne invisible,
    // ce qui faisait échouer la connexion alors que le mot de passe était
    // pourtant correct.
    const passwordOk = (password || '').trim() === admin.password.trim();
    return emailOk && passwordOk;
  }

  // La session admin vit dans sessionStorage : elle ne survit pas
  // à la fermeture de l'onglet (sécurité minimale), alors que les
  // PRODUITS et le PANIER, eux, restent enregistrés durablement
  // dans localStorage — c'est exactement la distinction demandée
  // ("ne pas perdre les données quand on se déconnecte").
  function setSession() {
    sessionStorage.setItem(KEYS.SESSION, '1');
  }
  function clearSession() {
    sessionStorage.removeItem(KEYS.SESSION);
  }
  function hasSession() {
    return sessionStorage.getItem(KEYS.SESSION) === '1';
  }

  // ---------------- Utilitaires ----------------
  function formatFCFA(amount) {
    const n = Number(amount) || 0;
    return n.toLocaleString('fr-FR') + ' FCFA';
  }

  return {
    init, isAvailable,
    getProducts, saveProducts, nextProductId,
    getCart, saveCart,
    getAdmin, checkLogin,
    setSession, clearSession, hasSession,
    formatFCFA,
  };
})();
