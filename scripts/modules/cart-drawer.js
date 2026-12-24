import { appConfig } from '../config/app-config.js';
import { BRAND_ICONS } from '../data/category-icons.js';
import { calcRoadKm, findZoneByCoords, getDeliveryZones } from '../services/delivery-service.js';
import { buildOrderMessage, buildWhatsappUrl, formatMoney } from '../services/whatsapp-service.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let checkoutMeta = {
  customerName: '',
  customerPhone: '',
  paymentMethod: 'Yape / Plin',
  generalNotes: '',
  deliveryZoneId: '',
  deliveryKm: null,
  deliveryMapsLink: '',
  locatingGps: false,
  gpsDenied: false,
  outOfRange: false
};

const ICON_PIN = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 1112 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>`;
const ICON_GPS = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="7"/></svg>`;
const ICON_PHONE = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>`;
const ICON_CARD = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/></svg>`;

function splitZoneLabel(zone) {
  if (!zone) return { title: 'Por confirmar', detail: '' };
  const parts = String(zone.label || '').split('(');
  const title = parts[0].trim();
  const detail = parts[1] ? parts[1].replace(/\)$/, '').trim() : '';
  return { title, detail };
}

export function renderFloatingCart({ root, items, onOpen }) {
  if (!root) return;
  if (!items.length) {
    root.innerHTML = '';
    return;
  }
  const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

  root.innerHTML = `
    <button class="floating-cart-bar" type="button" id="open-cart-btn">
      <span class="cart-bar-left">
        <span class="cart-count-badge">${totalQty}</span>
        <span style="font-weight:700;font-size:0.9rem;">Ver mi pedido</span>
      </span>
      <span class="cart-bar-total">${formatMoney(total)}</span>
    </button>
  `;
  root.querySelector('#open-cart-btn')?.addEventListener('click', onOpen);
}

export function openCartDrawer({
  items,
  orderMode,
  onUpdateQty,
  onClearCart
}) {
  const root = document.getElementById('drawer-root');
  if (!root) return;

  const buildCurrentWhatsappUrl = () => {
    const zones = getDeliveryZones();
    const isDelivery = orderMode === 'delivery';
    const selectedZone = checkoutMeta.deliveryZoneId
      ? zones.find((z) => z.id === checkoutMeta.deliveryZoneId) || null
      : null;
    const hasDetectedZone = Boolean(isDelivery && selectedZone && checkoutMeta.deliveryKm !== null);
    const deliveryFee = hasDetectedZone && !selectedZone.confirmOnWa ? Number(selectedZone.fee || 0) : 0;
    const message = buildOrderMessage({
      items,
      mode: orderMode,
      ...checkoutMeta,
      deliveryZone: hasDetectedZone ? selectedZone : null,
      deliveryFee
    });
    return buildWhatsappUrl(message);
  };

  const refreshWhatsappHref = () => {
    const waLink = root.querySelector('#send-wa-btn');
    if (waLink) waLink.setAttribute('href', buildCurrentWhatsappUrl());
  };

  const renderDrawer = () => {
    const prevScrollTop = root.querySelector('.sheet-body')?.scrollTop || 0;
    const zones = getDeliveryZones();
    const isDelivery = orderMode === 'delivery';
    const selectedZone = checkoutMeta.deliveryZoneId
      ? zones.find((z) => z.id === checkoutMeta.deliveryZoneId) || null
      : null;
    const hasDetectedZone = Boolean(isDelivery && selectedZone && checkoutMeta.deliveryKm !== null);
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const deliveryFee = hasDetectedZone && !selectedZone.confirmOnWa ? Number(selectedZone.fee || 0) : 0;
    const grandTotal = subtotal + deliveryFee;
    const waUrl = buildCurrentWhatsappUrl();

    const deliveryZoneCards = `
      ${zones.map((z) => {
        const isDetected = Boolean(hasDetectedZone && !checkoutMeta.outOfRange && z.id === selectedZone.id);
        const { title, detail } = splitZoneLabel(z);
        return `
          <div class="dz-card is-readonly ${isDetected ? 'is-selected' : ''}" aria-label="${escapeHtml(title)}">
            <div class="dz-card-info">
              <strong>${escapeHtml(title)}${isDetected ? ' · Tu zona' : ''}</strong>
              <span>${escapeHtml(detail || `Hasta ${z.maxKm} km`)}</span>
            </div>
            <span class="dz-card-price">${formatMoney(z.fee)}</span>
          </div>
        `;
      }).join('')}
      <div class="dz-card is-readonly is-pedidosya ${checkoutMeta.outOfRange ? 'is-selected' : ''}" aria-label="Fuera de cobertura propia">
        <div class="dz-card-info">
          <strong>Fuera de este perímetro</strong>
          <span>Disponible a través de PedidosYa</span>
        </div>
        <span class="dz-card-price">PedidosYa</span>
      </div>
    `;

    const itemsHtml = items
      .map(
        (item, idx) => `
          <div class="cart-item">
            <div style="flex:1;min-width:0;">
              <strong>${escapeHtml(item.name)}</strong>
              ${item.selectedLabels?.length ? `<div class="cart-item-meta">${escapeHtml(item.selectedLabels.join(', '))}</div>` : ''}
              ${item.note ? `<div class="cart-item-meta">Nota: ${escapeHtml(item.note)}</div>` : ''}
              <div class="cart-item-meta" style="color:var(--forest-900);font-weight:700;margin-top:4px;">${formatMoney(item.unitPrice * item.qty)}</div>
            </div>
            <div class="qty-stepper" style="align-self:center;">
              <button type="button" data-cart-delta="-1" data-cart-idx="${idx}" aria-label="Reducir">&minus;</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-delta="1" data-cart-idx="${idx}" aria-label="Aumentar">+</button>
            </div>
          </div>
        `
      )
      .join('');

    root.innerHTML = `
      <div class="overlay" id="cart-overlay">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Tu pedido">
          <div class="sheet-head">
            <div>
              <h3>Tu pedido (${items.reduce((s, i) => s + i.qty, 0)})</h3>
              <p class="muted" style="font-size:0.8rem;">
                ${orderMode === 'delivery' ? 'Delivery directo · 0% comisión' : 'Para llevar / Recojo en barra'}
              </p>
            </div>
            <button class="sheet-close" type="button" data-cart-close aria-label="Cerrar">&times;</button>
          </div>
          <div class="sheet-body">
            ${items.length
              ? `<div>${itemsHtml}</div>
                 <div class="field">
                   <label for="co-name">Tu nombre</label>
                   <input id="co-name" class="input" type="text" placeholder="Ej. Camila" value="${escapeHtml(checkoutMeta.customerName)}" />
                 </div>
                 ${isDelivery
                   ? `<div class="field">
                        <label for="co-phone">Tu celular (para que el motorizado te llame al llegar)</label>
                        <input id="co-phone" class="input" type="tel" inputmode="numeric" maxlength="11" placeholder="Ej. 987654321" value="${escapeHtml(checkoutMeta.customerPhone)}" required />
                      </div>`
                   : ''
                 }
                 ${isDelivery
                   ? `<div class="delivery-zone-box">
                        <div class="dz-header">
                          <span class="dz-icon-badge">${ICON_PIN}</span>
                          <div>
                            <h4>Calcula tu envío con GPS</h4>
                            <p>Desde Av. Óscar R. Benavides 3170, Bellavista</p>
                          </div>
                        </div>

                        <div class="delivery-gps-row">
                          <button class="dz-gps-btn" type="button" id="calc-gps-btn" ${checkoutMeta.locatingGps ? 'disabled' : ''}>
                            ${ICON_GPS}
                            <span>${checkoutMeta.locatingGps ? 'Detectando tu ubicación...' : (hasDetectedZone ? 'Volver a detectar GPS' : 'Detectar mi zona con GPS')}</span>
                          </button>
                          ${hasDetectedZone && !checkoutMeta.outOfRange
                            ? `<span class="delivery-km-pill">~${checkoutMeta.deliveryKm.toFixed(1)} km · ${formatMoney(deliveryFee)}</span>`
                            : checkoutMeta.outOfRange
                              ? `<span class="dz-gps-warn-pill">~${checkoutMeta.deliveryKm.toFixed(1)} km · Fuera de reparto propio</span>`
                              : checkoutMeta.gpsDenied
                                ? `<span class="dz-gps-warn-pill">GPS no activado · Tarifa a confirmar en WSP</span>`
                                : ''
                          }
                        </div>

                        ${checkoutMeta.outOfRange
                          ? `<div class="dz-out-of-range-card">
                               <strong>¡No te quedes sin tu café!</strong>
                               <p>Tu ubicación (~${checkoutMeta.deliveryKm.toFixed(1)} km) está fuera del alcance de nuestro motorizado propio. Pídelo al instante por <strong>PedidosYa</strong>.</p>
                               <a class="btn-pedidosya btn-block" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener">
                                 <span class="pedidosya-logo-badge">${BRAND_ICONS.pedidosya}</span>
                                 <span>Ir a Ramo's Coffee en PedidosYa</span>
                               </a>
                             </div>`
                          : ''
                        }

                        <div class="dz-tariff-title">Tarifario referencial (se asigna automáticamente por GPS)</div>
                        <div class="delivery-zone-cards">${deliveryZoneCards}</div>

                        <p class="dz-hint">Tu tarifa se calcula automáticamente con tu GPS. Al abrir WhatsApp compártenos tu ubicación actual para confirmar la entrega.</p>
                      </div>`
                   : ''
                 }
                 <div class="field">
                   <label>Medio de pago</label>
                   <div class="pay-methods-grid" role="radiogroup" aria-label="Medio de pago">
                     <button type="button" class="pay-method-btn ${checkoutMeta.paymentMethod === 'Yape / Plin' ? 'is-selected' : ''}" data-pay-method="Yape / Plin" role="radio" aria-checked="${checkoutMeta.paymentMethod === 'Yape / Plin'}">
                       ${ICON_PHONE}
                       <span>Yape / Plin</span>
                     </button>
                     <button type="button" class="pay-method-btn ${checkoutMeta.paymentMethod === 'Tarjeta / POS' ? 'is-selected' : ''}" data-pay-method="Tarjeta / POS" role="radio" aria-checked="${checkoutMeta.paymentMethod === 'Tarjeta / POS'}">
                       ${ICON_CARD}
                       <span>Tarjeta / POS</span>
                     </button>
                   </div>
                 </div>
                 <div class="field">
                   <label for="co-notes">Observación adicional (opcional)</label>
                   <input id="co-notes" class="input" type="text" placeholder="Ej. Vasos para llevar, cubiertos, etc." value="${escapeHtml(checkoutMeta.generalNotes)}" />
                 </div>
                 <button class="btn btn-danger-soft btn-sm" type="button" id="clear-cart-btn">Vaciar carrito</button>`
              : `<div class="empty-state"><strong>Tu carrito está vacío</strong><p style="margin-top:4px;font-size:0.86rem;">Agrega tus cafés, combos o postres favoritos desde la carta.</p></div>`
            }
          </div>
          ${items.length
            ? `<div class="sheet-foot">
                 ${isDelivery
                   ? `<div class="cart-summary-sub">
                        <span>Subtotal productos</span>
                        <span>${formatMoney(subtotal)}</span>
                      </div>
                      <div class="cart-summary-sub">
                        <span>Delivery (${checkoutMeta.outOfRange ? 'fuera de zona' : hasDetectedZone ? escapeHtml(splitZoneLabel(selectedZone).title) : 'GPS pendiente'})</span>
                        <span>${checkoutMeta.outOfRange ? 'PedidosYa' : hasDetectedZone ? formatMoney(deliveryFee) : 'Por calcular (GPS / WSP)'}</span>
                      </div>`
                   : ''
                 }
                 <div class="cart-summary-row">
                   <span>Total estimado</span>
                   <span>${formatMoney(grandTotal)}${isDelivery && (!hasDetectedZone || checkoutMeta.outOfRange) ? ' + envío' : ''}</span>
                 </div>
                 ${isDelivery && checkoutMeta.outOfRange
                   ? `<a class="btn-pedidosya btn-block" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener" id="go-pedidosya-btn">
                        <span class="pedidosya-logo-badge">${BRAND_ICONS.pedidosya}</span>
                        <span>Pedir por PedidosYa</span>
                      </a>`
                   : `<a class="btn btn-whatsapp btn-block" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" id="send-wa-btn">
                        Enviar pedido por WhatsApp
                      </a>`
                 }
               </div>`
            : ''
          }
        </div>
      </div>
    `;

    const overlay = root.querySelector('#cart-overlay');
    overlay?.addEventListener('click', async (e) => {
      if (e.target === overlay || e.target.closest('[data-cart-close]')) {
        root.innerHTML = '';
        return;
      }
      const deltaBtn = e.target.closest('[data-cart-delta]');
      if (deltaBtn) {
        onUpdateQty(Number(deltaBtn.dataset.cartIdx), Number(deltaBtn.dataset.cartDelta));
        renderDrawer();
        return;
      }
      const payBtn = e.target.closest('[data-pay-method]');
      if (payBtn) {
        checkoutMeta.paymentMethod = payBtn.dataset.payMethod;
        root.querySelectorAll('[data-pay-method]').forEach((btn) => {
          const selected = btn.dataset.payMethod === checkoutMeta.paymentMethod;
          btn.classList.toggle('is-selected', selected);
          btn.setAttribute('aria-checked', String(selected));
        });
        refreshWhatsappHref();
        return;
      }
      if (e.target.closest('#clear-cart-btn')) {
        const ok = await showConfirmModal({
          title: 'Vaciar pedido',
          message: '¿Seguro que deseas quitar todos los productos de tu carrito?',
          confirmText: 'Sí, vaciar',
          danger: true
        });
        if (ok) {
          onClearCart();
          root.innerHTML = '';
          showToast('Carrito vaciado');
        }
        return;
      }
      if (e.target.closest('#calc-gps-btn')) {
        if (!navigator.geolocation) {
          checkoutMeta.gpsDenied = true;
          checkoutMeta.deliveryZoneId = '';
          checkoutMeta.deliveryKm = null;
          showToast('Sin GPS no podemos calcular el envío aquí; se confirmará por WhatsApp según tu ubicación.', 'danger');
          renderDrawer();
          return;
        }
        checkoutMeta.locatingGps = true;
        checkoutMeta.gpsDenied = false;
        renderDrawer();
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const result = findZoneByCoords(latitude, longitude);
            checkoutMeta.locatingGps = false;
            checkoutMeta.gpsDenied = false;
            checkoutMeta.deliveryKm = result.km;
            if (result.inCoverage && result.zone) {
              checkoutMeta.outOfRange = false;
              checkoutMeta.deliveryZoneId = result.zone.id;
              checkoutMeta.deliveryMapsLink = `https://maps.google.com/?q=${latitude.toFixed(5)},${longitude.toFixed(5)}`;
              showToast(`Zona detectada: ${splitZoneLabel(result.zone).title} · ${formatMoney(result.zone.fee)}`, 'success');
            } else {
              checkoutMeta.outOfRange = true;
              checkoutMeta.deliveryZoneId = '';
              checkoutMeta.deliveryMapsLink = '';
              showToast(`Fuera de cobertura propia (~${result.km.toFixed(1)} km) · Disponible en PedidosYa`, 'danger');
            }
            renderDrawer();
          },
          () => {
            checkoutMeta.locatingGps = false;
            checkoutMeta.gpsDenied = true;
            checkoutMeta.outOfRange = false;
            checkoutMeta.deliveryZoneId = '';
            checkoutMeta.deliveryKm = null;
            checkoutMeta.deliveryMapsLink = '';
            showToast('Sin GPS no podemos calcular el envío aquí; se confirmará por WhatsApp según tu ubicación.', 'danger');
            renderDrawer();
          },
          { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
        );
        return;
      }
      if (e.target.closest('#send-wa-btn')) {
        if (isDelivery) {
          const cleanPhone = String(checkoutMeta.customerPhone || '').replace(/\D/g, '');
          if (cleanPhone.length < 9) {
            e.preventDefault();
            root.querySelector('#co-phone')?.focus();
            showToast('Ingresa tu celular (9 dígitos) para que el motorizado pueda llamarte al llegar', 'danger');
            return;
          }
        }
        showToast('Abriendo WhatsApp con tu pedido listo', 'success');
      }
    });

    root.querySelector('#co-name')?.addEventListener('input', (e) => {
      checkoutMeta.customerName = e.target.value;
      refreshWhatsappHref();
    });
    root.querySelector('#co-phone')?.addEventListener('input', (e) => {
      checkoutMeta.customerPhone = e.target.value;
      refreshWhatsappHref();
    });
    root.querySelector('#co-notes')?.addEventListener('input', (e) => {
      checkoutMeta.generalNotes = e.target.value;
      refreshWhatsappHref();
    });

    const nextBody = root.querySelector('.sheet-body');
    if (nextBody && prevScrollTop > 0) {
      nextBody.scrollTop = prevScrollTop;
    }
  };

  renderDrawer();
}
