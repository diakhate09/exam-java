/* ============================================================
   FAST BURGER — ui.js
   Petit utilitaire partagé : notifications "toast".
   Chaque page doit avoir un <div id="toast-root"></div>.
   ============================================================ */

function showToast(message, type = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  root.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 2400);
}
