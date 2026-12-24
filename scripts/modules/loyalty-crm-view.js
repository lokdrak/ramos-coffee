import { appConfig } from '../config/app-config.js';
import {
  addStamp,
  fetchCustomerFromCloud,
  getState,
  redeemReward,
  registerOrLoginCustomer
} from '../services/data-service.js';
import {
  addClubPromo,
  deleteClubPromo,
  getActivePromos,
  getClubPromos,
  getCustomerRetentionInfo,
  getPwaNotificationStatus,
  requestPwaNotificationPermission,
  sendPwaNotification,
  toggleClubPromo
} from '../services/loyalty-crm-service.js';
import { openBroadcastPromoModal, openSingleCustomerPromoModal } from './promo-send-modal.js';
import { openQrScannerModal, parseQrCustomerToken } from './qr-tools.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let crmFilter = 'all';
let crmSearch = '';

export function renderLoyaltyCrmView(container, { onStateChanged } = {}) {
  if (!container) return;

  const state = getState();
  const target = appConfig.loyalty.stampsTarget;
  const promos = getClubPromos();
  const activePromos = getActivePromos();
  const notifStatus = getPwaNotificationStatus();

  const enriched = state.customers.map((c) => ({
    customer: c,
    info: getCustomerRetentionInfo(c, target)
  }));

  const readyCount = enriched.filter((x) => x.info.segment === 'ready').length;
  const nearCount = enriched.filter((x) => x.info.segment === 'near').length;
  const awayCount = enriched.filter((x) => x.info.daysAgo >= 7).length;
  const vipCount = enriched.filter((x) => x.info.isVip).length;

  const q = crmSearch.trim().toLowerCase();
  const filtered = enriched.filter(({ customer, info }) => {
    if (q) {
      const hit =
        customer.name.toLowerCase().includes(q) ||
        customer.phone.includes(q) ||
        customer.code.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (crmFilter === 'ready') return info.segment === 'ready';
    if (crmFilter === 'near') return info.segment === 'near';
    if (crmFilter === 'away') return info.daysAgo >= 7;
    if (crmFilter === 'vip') return info.isVip;
    return true;
  });

  const customerRows = filtered
    .map(({ customer: c, info }) => {
      const ready = info.segment === 'ready';
      const historyChips = (c.promoHistory || [])
        .slice(0, 3)
        .map(
          (h) =>
            `<span class="promo-hist-chip">${escapeHtml(h.promoTitle)} · ${escapeHtml(h.channel)} · ${escapeHtml(h.date)}</span>`
        )
        .join('');

      return `
        <div class="card crm-cust-card">
          <div class="crm-cust-top">
            <div>
              <strong>${escapeHtml(c.name)}</strong>
              <span class="badge ${ready ? 'badge-ok' : 'badge-pop'}" style="margin-left:5px;">${c.stamps}/${target} sellos</span>
              ${info.isVip ? `<span class="retention-pill is-vip">★ VIP</span>` : ''}
              <div class="crm-cust-meta">
                <span>${info.totalVisits} visitas</span>
                <span>·</span>
                <span>Última: <strong>${escapeHtml(info.daysLabel)}</strong></span>
                ${info.cadenceDays ? `<span>· Cada ~${info.cadenceDays}d</span>` : ''}
              </div>
              <div class="muted" style="font-size:0.72rem;margin-top:2px;">
                Cel: ${escapeHtml(c.phone)} · ${escapeHtml(c.code)}
              </div>
            </div>
            <span class="retention-pill ${info.statusClass}">${escapeHtml(info.statusLabel)}</span>
          </div>
          ${historyChips ? `<div class="promo-hist-list">${historyChips}</div>` : ''}
          <div class="crm-cust-actions">
            <button class="btn btn-primary btn-sm" type="button" data-add-stamp="${escapeHtml(c.phone)}">+1 Sello</button>
            ${ready ? `<button class="btn btn-accent btn-sm" type="button" data-redeem="${escapeHtml(c.phone)}">Canjear</button>` : ''}
            <button class="btn btn-soft btn-sm" type="button" data-open-single-promo="${escapeHtml(c.phone)}">🔔 Enviar promo / aviso</button>
          </div>
        </div>
      `;
    })
    .join('');

  const promoRows = promos
    .map(
      (p) => `
        <div class="crm-promo-item ${p.active ? '' : 'is-paused'}">
          <div style="flex:1;min-width:150px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong>${escapeHtml(p.title)}</strong>
              <span class="badge ${p.active ? 'badge-ok' : 'badge-soldout'}">${p.active ? 'Activa' : 'Pausada'}</span>
            </div>
            <p class="muted" style="font-size:0.75rem;margin-top:2px;">${escapeHtml(p.detail)}</p>
          </div>
          <div class="admin-row-actions">
            ${p.active ? `<button class="btn btn-primary btn-sm" type="button" data-broadcast-promo="${escapeHtml(p.id)}">🔔 Elegir destinatarios</button>` : ''}
            <button class="btn btn-outline btn-sm" type="button" data-toggle-promo="${escapeHtml(p.id)}">${p.active ? 'Pausar' : 'Activar'}</button>
            <button class="btn btn-danger-soft btn-sm" type="button" data-del-promo="${escapeHtml(p.id)}" aria-label="Eliminar">&times;</button>
          </div>
        </div>
      `
    )
    .join('');

  const logs = state.activityLog
    .slice(0, 6)
    .map(
      (l) =>
        `<div style="font-size:0.78rem;color:var(--ink-soft);padding:6px 0;border-bottom:1px dashed var(--line);"><strong>${escapeHtml(l.time)}:</strong> ${escapeHtml(l.text)}</div>`
    )
    .join('');

  container.innerHTML = `
    <div class="crm-shell">
      <div class="cost-kpi-grid">
        <div class="card cost-kpi"><strong>${state.customers.length}</strong><span>Socios</span></div>
        <div class="card cost-kpi"><strong>${readyCount}</strong><span>Premios listos</span></div>
        <div class="card cost-kpi ${awayCount ? 'is-warn' : ''}"><strong>${awayCount}</strong><span>Sin venir 7+d</span></div>
        <div class="card cost-kpi"><strong>${activePromos.length}</strong><span>Promos activas</span></div>
      </div>

      <div class="card crm-scan-banner">
        <div style="flex:1;min-width:160px;">
          <strong style="font-size:0.88rem;color:var(--forest-900);">Escáner rápido en barra</strong>
          <p class="muted" style="font-size:0.74rem;margin:2px 0 0;">Escanea el QR de Club Ramo's del cliente para sumar +1 sello al instante en Firebase.</p>
        </div>
        <button class="btn btn-primary" type="button" id="crm-scan-qr-btn">📷 Escanear QR (+1 sello)</button>
      </div>

      <div class="card crm-notif-bar">
        <div>
          <strong style="font-size:0.84rem;color:var(--forest-900);">Notificaciones PWA: ${notifStatus === 'granted' ? 'Activas' : notifStatus === 'denied' ? 'Bloqueadas' : notifStatus === 'unsupported' ? 'No soportado' : 'Pendiente permiso'}</strong>
          <p class="muted" style="font-size:0.74rem;margin:2px 0 0;">Envía recordatorios y promos directo a la pantalla del cliente en su app instalada (o por WhatsApp como respaldo).</p>
        </div>
        ${notifStatus === 'granted'
          ? `<span class="retention-pill is-active">✓ Listo para enviar</span>`
          : notifStatus === 'default'
            ? `<button class="btn btn-primary btn-sm" type="button" id="crm-enable-notif">Activar en este cel</button>`
            : ''
        }
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="margin-bottom:8px;color:var(--forest-900);">Registrar cliente rápido en barra</h4>
        <form id="admin-add-customer" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="adm-cname" class="input" style="flex:1;min-width:130px;" type="text" placeholder="Nombre" required />
          <input id="adm-cphone" class="input" style="flex:1;min-width:130px;" type="tel" maxlength="11" placeholder="Celular (9 dígitos)" required />
          <button class="btn btn-soft btn-sm" type="submit">Crear + 1 sello</button>
        </form>
      </div>

      <div class="cost-filter-bar">
        <button class="cost-filter-btn ${crmFilter === 'all' ? 'is-active' : ''}" data-crm-filter="all" type="button">Todos (${state.customers.length})</button>
        <button class="cost-filter-btn ${crmFilter === 'ready' ? 'is-active' : ''}" data-crm-filter="ready" type="button">Premio (${readyCount})</button>
        <button class="cost-filter-btn ${crmFilter === 'near' ? 'is-active' : ''}" data-crm-filter="near" type="button">Cerca (${nearCount})</button>
        <button class="cost-filter-btn ${crmFilter === 'away' ? 'is-active' : ''}" data-crm-filter="away" type="button">7+d sin venir (${awayCount})</button>
        <button class="cost-filter-btn ${crmFilter === 'vip' ? 'is-active' : ''}" data-crm-filter="vip" type="button">VIP (${vipCount})</button>
      </div>

      <input id="adm-cust-search" class="input" type="search" placeholder="Buscar socio por nombre, cel o código..." value="${escapeHtml(crmSearch)}" />

      <div class="admin-list">${customerRows || `<p class="muted" style="padding:12px;">Sin socios en este filtro.</p>`}</div>

      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:4px;">Promociones del Club (visibles en la PWA)</h4>
        <p class="muted" style="font-size:0.75rem;margin-bottom:10px;">Crea beneficios exclusivos y envía un aviso Push PWA al instante.</p>
        <form id="crm-new-promo-form" class="cost-form-grid" style="margin-bottom:12px;">
          <input id="np-title" class="input" type="text" placeholder="Título (ej. 2x1 en Lattes)" style="grid-column:1/-1;" required />
          <input id="np-detail" class="input" type="text" placeholder="Condición / horario" style="grid-column:1/-1;" />
          <input id="np-badge" class="input" type="text" placeholder="Etiqueta (ej. Hoy)" value="Socios" />
          <button class="btn btn-primary btn-sm" type="submit">+ Publicar promo</button>
        </form>
        <div class="admin-list">${promoRows || `<p class="muted">Sin promociones creadas.</p>`}</div>
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="margin-bottom:6px;color:var(--forest-900);">Actividad reciente</h4>
        ${logs}
      </div>
    </div>
  `;

  const rerender = () => {
    renderLoyaltyCrmView(container, { onStateChanged });
    if (onStateChanged) onStateChanged();
  };

  container.querySelector('#crm-scan-qr-btn')?.addEventListener('click', () => {
    openQrScannerModal({
      onScanned: async (raw) => {
        const parsed = parseQrCustomerToken(raw);
        if (!parsed) {
          showToast("QR no reconocido para Club Ramo's", 'danger');
          return;
        }
        let targetPhone = parsed.phone || '';
        if (!targetPhone && parsed.code) {
          const hit = getState().customers.find((x) => x.code.toUpperCase() === parsed.code);
          targetPhone = hit ? hit.phone : '';
        }
        if (!targetPhone) {
          showToast(`Código ${parsed.code || ''} no encontrado`, 'danger');
          return;
        }
        if (!getState().customers.some((x) => x.phone === targetPhone)) {
          await fetchCustomerFromCloud(targetPhone);
        }
        const res = addStamp(targetPhone);
        if (!res.ok) {
          showToast("Cliente no registrado en Club Ramo's", 'danger');
          return;
        }
        showToast(
          res.rewardReady
            ? `🎉 ¡Premio listo para ${res.customer.name}! (${res.customer.stamps}/${target})`
            : `+1 sello sumado a ${res.customer.name} (${res.customer.stamps}/${target})`,
          'success'
        );
        rerender();
      }
    });
  });

  container.querySelector('#crm-enable-notif')?.addEventListener('click', async () => {
    const res = await requestPwaNotificationPermission();
    if (res.ok) {
      showToast('Notificaciones PWA activadas', 'success');
      await sendPwaNotification({
        title: "Club Ramo's · Notificaciones activas",
        body: 'Ya puedes enviar y probar recordatorios y promos en esta PWA.',
        tag: 'ramos-welcome'
      });
    } else {
      showToast(res.error || 'Permiso no concedido', 'danger');
    }
    rerender();
  });

  container.querySelector('#admin-add-customer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registerOrLoginCustomer({
      name: container.querySelector('#adm-cname').value,
      phone: container.querySelector('#adm-cphone').value
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast(res.isNew ? 'Socio creado con 1 sello inicial' : 'Socio ya existía', 'success');
    rerender();
  });

  container.querySelectorAll('[data-crm-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      crmFilter = btn.dataset.crmFilter;
      rerender();
    });
  });

  const custInput = container.querySelector('#adm-cust-search');
  custInput?.addEventListener('input', (e) => {
    crmSearch = e.target.value;
    rerender();
    const next = container.querySelector('#adm-cust-search');
    if (next) {
      next.focus();
      next.setSelectionRange(crmSearch.length, crmSearch.length);
    }
  });

  container.querySelectorAll('[data-add-stamp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = addStamp(btn.dataset.addStamp);
      if (res.ok) {
        showToast(
          res.rewardReady
            ? `¡Premio listo para ${res.customer.name}!`
            : `+1 sello sumado (${res.customer.stamps}/${target})`,
          'success'
        );
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-redeem]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await showConfirmModal({
        title: 'Canjear premio gratis',
        message: `Se descontarán ${target} sellos para entregar ${appConfig.loyalty.rewardText}.`,
        confirmText: 'Sí, canjear'
      });
      if (!ok) return;
      const res = redeemReward(btn.dataset.redeem);
      if (res.ok) {
        showToast(`Premio canjeado por ${res.customer.name}`, 'success');
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-open-single-promo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const phone = btn.dataset.openSinglePromo;
      const c = state.customers.find((x) => x.phone === phone);
      if (!c) return;
      openSingleCustomerPromoModal({ customer: c, onSent: rerender });
    });
  });

  container.querySelector('#crm-new-promo-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addClubPromo({
      title: container.querySelector('#np-title').value,
      detail: container.querySelector('#np-detail').value,
      badge: container.querySelector('#np-badge').value
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast("Promoción publicada en Club Ramo's", 'success');
    rerender();
  });

  container.querySelectorAll('[data-toggle-promo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleClubPromo(btn.dataset.togglePromo);
      showToast('Estado de promoción actualizado');
      rerender();
    });
  });

  container.querySelectorAll('[data-del-promo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteClubPromo(btn.dataset.delPromo);
      showToast('Promoción eliminada');
      rerender();
    });
  });

  container.querySelectorAll('[data-broadcast-promo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = promos.find((x) => x.id === btn.dataset.broadcastPromo);
      if (!p) return;
      openBroadcastPromoModal({ promo: p, customers: state.customers, onSent: rerender });
    });
  });
}
