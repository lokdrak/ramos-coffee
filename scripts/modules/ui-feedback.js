export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function showToast(message, type = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type !== 'default' ? `is-${type}` : ''}`;
  toast.textContent = message;
  root.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-6px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 2800);
}

/**
 * Reemplazo táctil de confirm() nativo.
 * Siempre retorna Promise<boolean>.
 */
export function showConfirmModal({
  title = 'Confirmar acción',
  message = '',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  danger = false
}) {
  const root = document.getElementById('dialog-root');
  if (!root) return Promise.resolve(false);

  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'overlay is-center';
    overlay.innerHTML = `
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
        <div class="sheet-head">
          <h3 id="dlg-title">${escapeHtml(title)}</h3>
          <button class="sheet-close" type="button" data-dlg-close aria-label="Cerrar">&times;</button>
        </div>
        <div class="sheet-body">
          <p class="muted">${escapeHtml(message)}</p>
          <div class="dialog-actions">
            <button class="btn btn-outline btn-sm" type="button" data-dlg-cancel>${escapeHtml(cancelText)}</button>
            <button class="btn ${danger ? 'btn-danger-soft' : 'btn-primary'} btn-sm" type="button" data-dlg-confirm>${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      overlay.remove();
      resolve(result);
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-dlg-close]') || e.target.closest('[data-dlg-cancel]')) {
        cleanup(false);
      } else if (e.target.closest('[data-dlg-confirm]')) {
        cleanup(true);
      }
    });

    root.appendChild(overlay);
  });
}
