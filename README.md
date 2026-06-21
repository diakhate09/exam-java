# Fast Burger — Application de gestion

Application web (HTML / CSS / JavaScript pur, sans framework, sans serveur)
pour gérer le menu, le stock et les commandes d'un fast-food, conformément
au cahier des charges fourni.

## Comment l'ouvrir

Il suffit d'ouvrir `index.html` dans un navigateur (double-clic, ou
"Ouvrir avec" → votre navigateur). Aucune installation n'est nécessaire.

## Arborescence des fichiers

Tous les fichiers vivent **dans le même dossier** (aucun sous-dossier
`css/` ni `js/` : les balises `<link>` et `<script>` des pages HTML
pointent directement vers les fichiers voisins).

```
fast-burger/
├── index.html        → Page d'authentification / accueil
├── admin.html         → Tableau de bord administrateur
├── client.html         → Menu client + panier
├── style.css            → Tous les styles de l'application
├── database.js           → Couche "base de données" (localStorage)
├── ui.js                   → Notifications (toasts)
├── auth.js                  → Logique de la connexion admin
├── admin.js                  → Logique du tableau de bord (CRUD produits)
├── client.js                  → Logique du menu, du panier et de la facture
└── README.md
```

⚠️ Si vous réorganisez ces fichiers dans des sous-dossiers, pensez à
mettre à jour les chemins `href`/`src` correspondants dans `index.html`,
`admin.html` et `client.html`, sinon les fichiers JS ne se chargeront
pas (404 silencieux) et l'application semblera ne plus rien faire :
ni connexion, ni affichage du menu.

## Identifiants administrateur

- **E-mail** : `Diakhatemoustapha55@gmail.com`
- **Mot de passe** : `12345678`

Ces identifiants sont enregistrés automatiquement dans le navigateur au
premier lancement (voir `js/database.js`, fonction `init()`), mais les
champs du formulaire de connexion restent **toujours vides** à
l'affichage — ils ne sont jamais pré-remplis.

⚠️ Remarque importante : il s'agit d'une application 100 % côté
navigateur, sans serveur. Le mot de passe est donc stocké en clair dans
le `localStorage` du navigateur — c'est suffisant pour ce projet
pédagogique, mais ne reflète pas les pratiques de sécurité d'une vraie
mise en production (où l'on utiliserait un serveur, un hachage de mot de
passe, etc.).

## Où sont stockées les données ?

Il n'y a pas de base de données externe (pas de MySQL, pas de Firebase) :
le cahier des charges demande explicitly que tout fonctionne « entièrement
en JavaScript avec sauvegarde dans le localStorage ». C'est donc le
`localStorage` du navigateur qui joue le rôle de base de données :

- les **produits**, le **panier** et le **compte administrateur** sont
  enregistrés dans `localStorage` → ils survivent à une fermeture du
  navigateur, à un rafraîchissement de page et à une déconnexion ;
- seule la **session admin** (le fait d'être connecté ou non) est gardée
  dans `sessionStorage` → elle se réinitialise quand l'onglet est fermé,
  ce qui est normal pour une session de connexion.

Si un jour vous voulez que plusieurs ordinateurs partagent les mêmes
données en temps réel, il faudra remplacer cette couche par un vrai
service en ligne (API + base de données serveur) — `js/database.js` a été
volontairement isolé du reste du code pour rendre cette évolution simple
le moment venu.

## Fonctionnalités

### Page d'authentification (`index.html`)
- Accès direct au menu client (aucun compte requis).
- Connexion administrateur (e-mail + mot de passe, champs vides par défaut).

### Tableau de bord administrateur (`admin.html`)
- Accès protégé (redirection automatique vers `index.html` si non connecté).
- Statistiques : nombre de produits, valeur du stock, articles au panier, ruptures.
- Ajout, modification et suppression de produits.
- Champ **« Lien de la photo »** : il suffit de coller une URL d'image, avec
  aperçu en direct dans le formulaire.
- Recherche dans la liste des produits.

### Menu client (`client.html`)
- Recherche et filtres par catégorie.
- Sélecteur de quantité par produit (jamais négatif, plafonné au stock).
- Panier façon « ticket de caisse » avec calcul automatique des sous-totaux
  et du total général.
- Le stock diminue à l'ajout au panier et est restauré si on retire un
  article du panier.
- Génération d'une facture imprimable, avec validation de commande.
- Statistiques en direct (nombre de produits, articles au panier, montant total).
