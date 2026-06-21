/* ============================================================
   FAST BURGER — auth.js (logique de index.html)
   ------------------------------------------------------------
   - Initialise la base de données locale au premier lancement.
   - Gère la connexion administrateur : les champs ne sont
     JAMAIS pré-remplis, même si des identifiants existent déjà
     en mémoire (sécurité minimale + consigne explicite du client).
   - En cas de succès : ouvre une session (sessionStorage) et
     redirige vers admin.html.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  DB.init();

  if (!DB.isAvailable()) {
    showToast("⚠ Votre navigateur bloque le stockage local : la connexion et les données ne pourront pas fonctionner.", 'error');
  }

  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const fieldEmail = document.getElementById('field-email');
  const fieldPassword = document.getElementById('field-password');
  const loginError = document.getElementById('login-error');
  const alreadyLogged = document.getElementById('already-logged');
  const toggleBtn = document.getElementById('toggle-password');
  const submitBtn = document.getElementById('login-submit');

  // On ne pré-remplit JAMAIS les champs, même si l'admin est déjà
  // connu localement — on se contente de l'informer s'il a déjà
  // une session active.
  emailInput.value = '';
  passwordInput.value = '';

  if (DB.hasSession()) {
    alreadyLogged.hidden = false;
  }

  toggleBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    toggleBtn.textContent = isHidden ? '🙈' : '👁';
    toggleBtn.setAttribute('aria-label', isHidden ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  });

  function setFieldError(fieldEl, hasError) {
    fieldEl.classList.toggle('has-error', hasError);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.hidden = true;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    let valid = true;
    if (!email) { setFieldError(fieldEmail, true); valid = false; } else { setFieldError(fieldEmail, false); }
    if (!password) { setFieldError(fieldPassword, true); valid = false; } else { setFieldError(fieldPassword, false); }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Connexion…';

    // Petit délai artificiel pour donner une sensation de retour
    // serveur, même si tout se passe en local.
    setTimeout(() => {
      if (DB.checkLogin(email, password)) {
        DB.setSession();
        showToast('Connexion réussie, bienvenue !', 'success');
        window.location.href = 'admin.html';
      } else {
        loginError.hidden = false;
        passwordInput.value = '';
        passwordInput.focus();
        submitBtn.disabled = false;
        submitBtn.textContent = 'Se connecter';
      }
    }, 250);
  });
});
