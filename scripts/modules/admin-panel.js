import { appConfig } from '../config/app-config.js';
import { MENU_PRODUCTS } from '../data/menu-catalog.js';
import {
  getEffectivePrice,
  isCloudEnabled,
  isProductSoldOut,
  toggleSoldOut,
  updateProductPrice
} from '../services/data-service.js';
import {
  getCurrentBarista,
  sendBaristaPasswordReset,
  signInBarista,
  signOutBarista
} from '../services/firebase-client.js';
import {
  addDeliveryZone,
  deleteDeliveryZone,
  getDeliveryZones,
  resetDeliveryZones,
  updateDeliveryZone
} from '../services/delivery-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { renderCostingView } from './costing-view.js';
import { renderLoyaltyCrmView } from './loyalty-crm-view.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let isUnlocked = false;
let activeSubTab = 'stamps';
let menuSearch = '';

export function renderAdminPanel(container, { onMenuDataChanged }) {
  if (!container) return;

  const cloudMode = isCloudEnabled();
  const baristaUser = cloudMode ? getCurrentBarista() : null;
  const canAccess = cloudMode ? Boolean(baristaUser) : isUnlocked;

  if (!canAccess) {
    if (cloudMode) {
      container.innerHTML = `
        <div class="card pin-gate-card">
          <div style="font-size:2rem;">🔐</div>
          <h2 style="font-family:var(--font-serif);color:var(--forest-900);">Panel Barista / Dueño</h2>
          <p class="muted" style="font-size:0.86rem;">Inicia sesión con tu cuenta de administrador para gestionar sellos, promociones, agotados, zonas de delivery y costos.</p>
          <form id="admin-auth-form" style="display:flex;flex-direction:column;gap:10px;margin-top:6px;">
            <input id="admin-email-input" class="input" type="email" autocomplete="email" placeholder="alexistemoche0202@gmail.com" required />
            <input id="admin-pass-input" class="input" type="password" autocomplete="current-password" placeholder="Contraseña" required />
            <button class="btn btn-primary btn-block" id="admin-login-btn" type="submit">Ingresar al panel</button>
          </form>
          <button class="inline-legal-link" id="admin-forgot-btn" type="button" style="font-size:0.78rem;margin-top:4px;">¿Olvidaste tu contraseña?</button>
        </div>
      `;
      container.querySelector('#admin-auth-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = container.querySelector('#admin-login-btn');
        const email = container.querySelector('#admin-email-input').value;
        const pass = container.querySelector('#admin-pass-input').value;
        if (btn) { btn.disabled = true; btn.textContent = 'Ingresando...'; }
        const res = await signInBarista(email, pass);
        if (btn) { btn.disabled = false; btn.textContent = 'Ingresar al panel'; }
        if (!res.ok) {
          showToast(res.error, 'danger');
          return;
        }
        showToast('Sesión de Barista iniciada', 'success');
        renderAdminPanel(container, { onMenuDataChanged });
      });
      container.querySelector('#admin-forgot-btn')?.addEventListener('click', async () => {
        const email = container.querySelector('#admin-email-input')?.value || '';
        const res = await sendBaristaPasswordReset(email);
        if (!res.ok) return showToast(res.error, 'danger');
        showToast('Te enviamos un enlace a tu correo para restablecer la contraseña.', 'success');
      });
      return;
    }

    container.innerHTML = `
      <div class="card pin-gate-card">
        <div style="font-size:2rem;">🔐</div>
        <h2 style="font-family:var(--font-serif);color:var(--forest-900);">Panel Barista / Dueño</h2>
        <p class="muted" style="font-size:0.86rem;">Gestiona sellos de clientes, promociones del Club, agotados del día, zonas de delivery y costeos.</p>
        <form id="admin-pin-form" style="display:flex;flex-direction:column;gap:10px;margin-top:6px;">
          <input id="admin-pin-input" class="input" type="password" inputmode="numeric" maxlength="6" placeholder="Ingresa el PIN" style="text-align:center;font-size:1.15rem;letter-spacing:0.25em;font-weight:800;" required />
          <button class="btn btn-primary btn-block" type="submit">Ingresar al panel</button>
        </form>
        <p class="muted" style="font-size:0.76rem;">PIN demo para pruebas: <strong>${escapeHtml(appConfig.adminPin || '')}</strong></p>
      </div>
    `;
    container.querySelector('#admin-pin-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = container.querySelector('#admin-pin-input').value.trim();
      if (val === appConfig.adminPin) {
        isUnlocked = true;
        showToast('Panel Barista desbloqueado', 'success');
        renderAdminPanel(container, { onMenuDataChanged });
      } else {
        showToast('PIN incorrecto', 'danger');
      }
    });
    return;
  }

  let bodyHtml = '';

  if (activeSubTab === 'stamps') {
    bodyHtml = `<div id="loyalty-crm-mount"></div>`;
  } else if (activeSubTab === 'costing') {
    bodyHtml = `<div id="costing-view-mount"></div>`;
  } else {
    const q = menuSearch.trim().toLowerCase();
    const products = MENU_PRODUCTS.filter((p) => !q || p.name.toLowerCase().includes(q));
    const prodRows = products
      .map((p) => {
        const soldOut = isProductSoldOut(p.id);
        const effPrice = getEffectivePrice(p);
        return `
          <div class="card admin-row">
            <div style="flex:1;min-width:160px;">
              <strong>${escapeHtml(p.name)}</strong>
              <div class="muted" style="font-size:0.76rem;">Actual: ${formatMoney(effPrice)}</div>
            </div>
            <div class="admin-row-actions">
              <input class="price-inline-input" type="number" step="0.50" min="1" value="${effPrice}" data-price-input="${escapeHtml(p.id)}" aria-label="Precio de ${escapeHtml(p.name)}" />
              <button class="btn btn-soft btn-sm" type="button" data-save-price="${escapeHtml(p.id)}">OK</button>
              <label class="switch">
                <input type="checkbox" data-soldout-toggle="${escapeHtml(p.id)}" ${soldOut ? 'checked' : ''} />
                <span class="switch-track"></span>
                <span>${soldOut ? 'Agotado' : 'Stock'}</span>
              </label>
            </div>
          </div>
        `;
      })
      .join('');

    const qrLinks = `
      <button class="btn btn-primary btn-sm" type="button" data-copy-qr="club">QR Club Ramo's (8 sellos)</button>
      <button class="btn btn-outline btn-sm" type="button" data-copy-qr="menu">QR Carta Digital</button>
    `;

    const deliveryRows = getDeliveryZones()
      .filter((z) => !z.confirmOnWa)
      .map(
        (z) => `
          <div class="delivery-zone-edit-row">
            <input class="input" style="flex:1;min-width:140px;padding:6px 8px;font-size:0.8rem;" type="text" value="${escapeHtml(z.label)}" data-dz-label="${escapeHtml(z.id)}" aria-label="Nombre de zona" />
            <div class="admin-row-actions">
              <input class="price-inline-input" type="number" step="0.5" min="0.5" value="${z.maxKm}" data-dz-km="${escapeHtml(z.id)}" aria-label="Límite km" title="Hasta km" />
              <span class="muted" style="font-size:0.72rem;">km</span>
              <input class="price-inline-input" type="number" step="0.5" min="0" value="${z.fee}" data-dz-fee="${escapeHtml(z.id)}" aria-label="Tarifa S/" title="Tarifa S/" />
              <button class="btn btn-soft btn-sm" type="button" data-dz-save="${escapeHtml(z.id)}">OK</button>
              <button class="btn btn-danger-soft btn-sm" type="button" data-dz-del="${escapeHtml(z.id)}" data-dz-name="${escapeHtml(z.label)}" aria-label="Eliminar zona">&times;</button>
            </div>
          </div>
        `
      )
      .join('');

    bodyHtml = `
      <div class="card" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <h4 style="color:var(--forest-900);margin:0;">Zonas y Tarifas de Delivery (GPS)</h4>
          <button class="btn btn-outline btn-sm" type="button" id="dz-reset-official">Restaurar oficiales</button>
        </div>
        <p class="muted" style="font-size:0.76rem;margin-bottom:8px;">Edita, elimina o crea nuevas zonas. Fuera de cobertura el carrito redirige a PedidosYa.</p>
        ${deliveryRows}
        <form id="admin-add-dz-form" class="dz-admin-add-form">
          <input id="dz-new-label" class="input" type="text" placeholder="Ej. Zona 4 · San Isidro" required />
          <div class="dz-admin-add-row">
            <input id="dz-new-km" class="input" type="number" step="0.5" min="0.5" placeholder="Hasta km" required />
            <input id="dz-new-fee" class="input" type="number" step="0.5" min="0" placeholder="Tarifa S/" required />
            <button class="btn btn-primary btn-sm" type="submit">+ Zona</button>
          </div>
        </form>
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:4px;">Enlaces QR para Barra / Vitrina</h4>
        <p class="muted" style="font-size:0.78rem;margin-bottom:10px;">Copia el enlace para imprimir tu QR de mostrador y activar tarjetas del Club o recibir pedidos para llevar.</p>
        <div class="qr-links-grid">${qrLinks}</div>
      </div>

      <input id="adm-menu-search" class="input" type="search" placeholder="Filtrar producto para marcar agotado o editar precio..." value="${escapeHtml(menuSearch)}" />
      <div class="admin-list">${prodRows}</div>
    `;
  }

  container.innerHTML = `
    <div class="module-stack">
      <div class="module-header-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <h2>Panel Barista</h2>
          <p>${cloudMode && baristaUser ? `Conectado como ${escapeHtml(baristaUser.email || '')}` : 'Control en vivo de sellos, promociones, carta, delivery y costeos.'}</p>
        </div>
        <button class="btn btn-soft btn-sm" type="button" id="admin-lock-btn">${cloudMode ? 'Cerrar sesión' : 'Bloquear'}</button>
      </div>

      <div class="admin-subtabs" role="tablist">
        <button class="admin-subtab ${activeSubTab === 'stamps' ? 'is-active' : ''}" data-subtab="stamps" type="button">Sellos</button>
        <button class="admin-subtab ${activeSubTab === 'menu' ? 'is-active' : ''}" data-subtab="menu" type="button">Carta / QR</button>
        <button class="admin-subtab ${activeSubTab === 'costing' ? 'is-active' : ''}" data-subtab="costing" type="button">Costos</button>
      </div>

      ${bodyHtml}
    </div>
  `;

  if (activeSubTab === 'stamps') {
    renderLoyaltyCrmView(container.querySelector('#loyalty-crm-mount'));
  }

  if (activeSubTab === 'costing') {
    renderCostingView(container.querySelector('#costing-view-mount'), { onMenuDataChanged });
  }

  container.querySelector('#admin-lock-btn')?.addEventListener('click', async () => {
    if (cloudMode) {
      await signOutBarista();
      showToast('Sesión cerrada');
    } else {
      isUnlocked = false;
    }
    renderAdminPanel(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSubTab = btn.dataset.subtab;
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  const menuInput = container.querySelector('#adm-menu-search');
  menuInput?.addEventListener('input', (e) => {
    menuSearch = e.target.value;
    renderAdminPanel(container, { onMenuDataChanged });
    const next = container.querySelector('#adm-menu-search');
    if (next) {
      next.focus();
      next.setSelectionRange(menuSearch.length, menuSearch.length);
    }
  });

  container.querySelectorAll('[data-soldout-toggle]').forEach((input) => {
    input.addEventListener('change', () => {
      const nowOut = toggleSoldOut(input.dataset.soldoutToggle);
      showToast(nowOut ? 'Marcado como Agotado hoy' : 'Producto disponible nuevamente');
      onMenuDataChanged();
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-save-price]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.savePrice;
      const val = container.querySelector(`[data-price-input="${id}"]`)?.value;
      const res = updateProductPrice(id, val);
      if (!res.ok) return showToast('Ingresa un precio válido', 'danger');
      showToast('Precio actualizado en la carta', 'success');
      onMenuDataChanged();
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-dz-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.dzSave;
      const label = container.querySelector(`[data-dz-label="${id}"]`)?.value;
      const maxKm = container.querySelector(`[data-dz-km="${id}"]`)?.value;
      const fee = container.querySelector(`[data-dz-fee="${id}"]`)?.value;
      const res = updateDeliveryZone(id, { label, maxKm, fee });
      if (!res.ok) return showToast(res.error, 'danger');
      showToast('Zona de delivery actualizada', 'success');
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-dz-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.dzDel;
      const name = btn.dataset.dzName;
      const ok = await showConfirmModal({
        title: 'Eliminar zona de delivery',
        message: `¿Seguro que deseas quitar "${name}"?`,
        confirmText: 'Sí, quitar',
        danger: true
      });
      if (!ok) return;
      const res = deleteDeliveryZone(id);
      if (!res.ok) return showToast(res.error, 'danger');
      showToast('Zona de delivery eliminada');
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelector('#dz-reset-official')?.addEventListener('click', async () => {
    const ok = await showConfirmModal({
      title: 'Restaurar zonas oficiales',
      message: 'Se volverán a cargar Zona 1 (S/ 4.00) y Zona 2 (S/ 6.00) con sus polígonos exactos.',
      confirmText: 'Sí, restaurar'
    });
    if (!ok) return;
    resetDeliveryZones();
    showToast('Zonas oficiales restauradas', 'success');
    renderAdminPanel(container, { onMenuDataChanged });
  });

  container.querySelector('#admin-add-dz-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addDeliveryZone({
      label: container.querySelector('#dz-new-label').value,
      maxKm: container.querySelector('#dz-new-km').value,
      fee: container.querySelector('#dz-new-fee').value
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast('Nueva zona agregada al delivery', 'success');
    renderAdminPanel(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-copy-qr]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.dataset.copyQr;
      const base = `${window.location.origin}${window.location.pathname}`;
      const url = target === 'club' ? `${base}#club` : base;
      const label = target === 'club' ? "QR Club Ramo's" : 'QR Carta Digital';
      try {
        await navigator.clipboard.writeText(url);
        showToast(`Enlace copiado: ${label}`, 'success');
      } catch {
        showToast(`URL: ${url}`);
      }
    });
  });
}
