import { appConfig } from '../config/app-config.js';
import { MENU_PRODUCTS } from '../data/menu-catalog.js';
import {
  cancelReadingClub,
  getEffectivePrice,
  getState,
  isProductSoldOut,
  toggleReadingCheckIn,
  toggleSoldOut,
  updateProductPrice,
  updateReadingClubSession
} from '../services/data-service.js';
import { getDeliveryZones, updateDeliveryZone } from '../services/delivery-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { renderCostingView } from './costing-view.js';
import { renderLoyaltyCrmView } from './loyalty-crm-view.js';
import { escapeHtml, showToast } from './ui-feedback.js';

let isUnlocked = false;
let activeSubTab = 'stamps';
let menuSearch = '';

export function renderAdminPanel(container, { onMenuDataChanged }) {
  if (!container) return;

  if (!isUnlocked) {
    container.innerHTML = `
      <div class="card pin-gate-card">
        <div style="font-size:2rem;">🔐</div>
        <h2 style="font-family:var(--font-serif);color:var(--forest-900);">Panel Barista / Dueño</h2>
        <p class="muted" style="font-size:0.86rem;">Gestiona sellos de clientes, lista del Club de Lectura, agotados del día y enlaces QR de mesas.</p>
        <form id="admin-pin-form" style="display:flex;flex-direction:column;gap:10px;margin-top:6px;">
          <input id="admin-pin-input" class="input" type="password" inputmode="numeric" maxlength="6" placeholder="Ingresa el PIN" style="text-align:center;font-size:1.15rem;letter-spacing:0.25em;font-weight:800;" required />
          <button class="btn btn-primary btn-block" type="submit">Ingresar al panel</button>
        </form>
        <p class="muted" style="font-size:0.76rem;">PIN demo para pruebas: <strong>${escapeHtml(appConfig.adminPin)}</strong></p>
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

  const state = getState();
  let bodyHtml = '';

  if (activeSubTab === 'stamps') {
    bodyHtml = `<div id="loyalty-crm-mount"></div>`;
  } else if (activeSubTab === 'club') {
    const rc = state.readingClub;
    const attendeesHtml = rc.attendees
      .map(
        (a) => `
          <div class="card admin-row">
            <div>
              <strong>${escapeHtml(a.name)}</strong>
              <span class="badge ${a.checkedIn ? 'badge-ok' : 'badge-new'}" style="margin-left:6px;">${a.checkedIn ? 'Asistió' : 'Pendiente'}</span>
              <div class="muted" style="font-size:0.78rem;">Cel: ${escapeHtml(a.phone)} · Inscrito: ${escapeHtml(a.joinedAt)}</div>
            </div>
            <div class="admin-row-actions">
              <button class="btn btn-soft btn-sm" type="button" data-rc-checkin="${escapeHtml(a.phone)}">${a.checkedIn ? 'Desmarcar' : 'Check-in'}</button>
              <button class="btn btn-danger-soft btn-sm" type="button" data-rc-remove="${escapeHtml(a.phone)}">Quitar</button>
            </div>
          </div>
        `
      )
      .join('');

    bodyHtml = `
      <div class="card" style="padding:16px;">
        <h4 style="margin-bottom:10px;color:var(--forest-900);">Editar próxima sesión del Club de Lectura</h4>
        <form id="admin-rc-form" style="display:grid;gap:10px;">
          <div class="field">
            <label for="rc-edit-book">Libro actual</label>
            <input id="rc-edit-book" class="input" type="text" value="${escapeHtml(rc.bookTitle)}" required />
          </div>
          <div class="field">
            <label for="rc-edit-author">Autor</label>
            <input id="rc-edit-author" class="input" type="text" value="${escapeHtml(rc.author || '')}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 110px;gap:10px;">
            <div class="field">
              <label for="rc-edit-date">Fecha y hora</label>
              <input id="rc-edit-date" class="input" type="text" value="${escapeHtml(rc.nextDate)}" required />
            </div>
            <div class="field">
              <label for="rc-edit-cap">Cupo máx.</label>
              <input id="rc-edit-cap" class="input" type="number" min="1" max="100" value="${rc.capacity}" required />
            </div>
          </div>
          <button class="btn btn-primary btn-sm" type="submit">Guardar sesión</button>
        </form>
      </div>

      <h4 style="color:var(--forest-900);">Lista de inscritos (${rc.attendees.length}/${rc.capacity})</h4>
      <div class="admin-list">${attendeesHtml || `<p class="muted">Aún no hay inscritos.</p>`}</div>
    `;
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

    const qrLinks = Array.from({ length: appConfig.tablesCount }, (_, i) => i + 1)
      .map((n) => `<button class="btn btn-outline btn-sm" type="button" data-copy-table="${n}">QR Mesa #${n}</button>`)
      .join('');

    const deliveryRows = getDeliveryZones()
      .filter((z) => !z.confirmOnWa)
      .map(
        (z) => `
          <div class="delivery-zone-edit-row">
            <div style="flex:1;min-width:150px;font-size:0.82rem;font-weight:700;color:var(--forest-900);">${escapeHtml(z.label.split('(')[0].trim())}</div>
            <div class="admin-row-actions">
              <input class="price-inline-input" type="number" step="0.5" min="0.5" value="${z.maxKm}" data-dz-km="${escapeHtml(z.id)}" aria-label="Límite km" title="Hasta km" />
              <span class="muted" style="font-size:0.72rem;">km</span>
              <input class="price-inline-input" type="number" step="0.5" min="0" value="${z.fee}" data-dz-fee="${escapeHtml(z.id)}" aria-label="Tarifa S/" title="Tarifa S/" />
              <button class="btn btn-soft btn-sm" type="button" data-dz-save="${escapeHtml(z.id)}">OK</button>
            </div>
          </div>
        `
      )
      .join('');

    bodyHtml = `
      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:4px;">Tarifas de Delivery por Distancia (km)</h4>
        <p class="muted" style="font-size:0.76rem;margin-bottom:6px;">Ajusta el radio (km) y el costo en S/ que se suma automáticamente en el carrito.</p>
        ${deliveryRows}
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:4px;">Enlaces QR por Mesa</h4>
        <p class="muted" style="font-size:0.78rem;margin-bottom:10px;">Copia el enlace de cada mesa para generar su QR impreso.</p>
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
          <p>Control en vivo de fidelización, Club de Lectura y disponibilidad de carta.</p>
        </div>
        <button class="btn btn-soft btn-sm" type="button" id="admin-lock-btn">Bloquear</button>
      </div>

      <div class="admin-subtabs" role="tablist">
        <button class="admin-subtab ${activeSubTab === 'stamps' ? 'is-active' : ''}" data-subtab="stamps" type="button">Sellos</button>
        <button class="admin-subtab ${activeSubTab === 'club' ? 'is-active' : ''}" data-subtab="club" type="button">Club Lectura</button>
        <button class="admin-subtab ${activeSubTab === 'menu' ? 'is-active' : ''}" data-subtab="menu" type="button">Carta / QR</button>
        <button class="admin-subtab ${activeSubTab === 'costing' ? 'is-active' : ''}" data-subtab="costing" type="button">Costos</button>
      </div>

      ${bodyHtml}
    </div>
  `;

  if (activeSubTab === 'stamps') {
    const mount = container.querySelector('#loyalty-crm-mount');
    renderLoyaltyCrmView(mount);
  }

  if (activeSubTab === 'costing') {
    const mount = container.querySelector('#costing-view-mount');
    renderCostingView(mount, { onMenuDataChanged });
  }

  container.querySelector('#admin-lock-btn')?.addEventListener('click', () => {
    isUnlocked = false;
    renderAdminPanel(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSubTab = btn.dataset.subtab;
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelector('#admin-rc-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    updateReadingClubSession({
      bookTitle: container.querySelector('#rc-edit-book').value,
      author: container.querySelector('#rc-edit-author').value,
      nextDate: container.querySelector('#rc-edit-date').value,
      capacity: container.querySelector('#rc-edit-cap').value
    });
    showToast('Sesión actualizada', 'success');
    renderAdminPanel(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-rc-checkin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleReadingCheckIn(btn.dataset.rcCheckin);
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-rc-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelReadingClub(btn.dataset.rcRemove);
      showToast('Inscrito removido');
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
      const maxKm = container.querySelector(`[data-dz-km="${id}"]`)?.value;
      const fee = container.querySelector(`[data-dz-fee="${id}"]`)?.value;
      const res = updateDeliveryZone(id, { maxKm, fee });
      if (!res.ok) return showToast(res.error, 'danger');
      showToast('Tarifa de delivery actualizada', 'success');
      renderAdminPanel(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-copy-table]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const n = btn.dataset.copyTable;
      const url = `${window.location.origin}${window.location.pathname}?mesa=${n}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast(`Enlace copiado: ?mesa=${n}`, 'success');
      } catch {
        showToast(`URL: ?mesa=${n}`);
      }
    });
  });
}
