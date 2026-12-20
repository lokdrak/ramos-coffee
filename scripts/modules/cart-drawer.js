import { appConfig } from '../config/app-config.js';
import { buildOrderMessage, buildWhatsappUrl, formatMoney } from '../services/whatsapp-service.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let checkoutMeta = {
  customerName: '',
  address: '',
  paymentMethod: 'Yape / Plin',
  isReadingMember: false,
  generalNotes: '',
  showPreview: false
};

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
  tableNumber,
  onUpdateQty,
  onClearCart
}) {
  const root = document.getElementById('drawer-root');
  if (!root) return;

  const renderDrawer = () => {
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const message = buildOrderMessage({
      items,
      mode: orderMode,
      tableNumber,
      ...checkoutMeta
    });
    const waUrl = buildWhatsappUrl(message);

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
                ${orderMode === 'mesa' ? `Mesa #${tableNumber} · Consumo en local` : orderMode === 'delivery' ? 'Delivery directo · 0% comisión' : 'Recojo en barra'}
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
                 ${orderMode === 'delivery'
                   ? `<div class="field">
                        <label for="co-address">Dirección / Referencia</label>
                        <input id="co-address" class="input" type="text" placeholder="Calle, número, distrito o referencia" value="${escapeHtml(checkoutMeta.address)}" />
                      </div>`
                   : ''
                 }
                 <div class="field">
                   <label for="co-pay">Medio de pago</label>
                   <select id="co-pay" class="select">
                     <option value="Yape / Plin" ${checkoutMeta.paymentMethod === 'Yape / Plin' ? 'selected' : ''}>Yape / Plin</option>
                     <option value="Efectivo" ${checkoutMeta.paymentMethod === 'Efectivo' ? 'selected' : ''}>Efectivo</option>
                     <option value="Tarjeta / POS" ${checkoutMeta.paymentMethod === 'Tarjeta / POS' ? 'selected' : ''}>Tarjeta / POS</option>
                   </select>
                 </div>
                 <label class="option-row">
                   <span class="option-row-left">
                     <input type="checkbox" id="co-member" ${checkoutMeta.isReadingMember ? 'checked' : ''} />
                     <span>Soy miembro del Club de Lectura (25% OFF)</span>
                   </span>
                 </label>
                 <div class="field">
                   <label for="co-notes">Observación adicional (opcional)</label>
                   <input id="co-notes" class="input" type="text" placeholder="Ej. Vasos para llevar, cubiertos, etc." value="${escapeHtml(checkoutMeta.generalNotes)}" />
                 </div>
                 <button class="btn btn-soft btn-sm" type="button" id="toggle-preview-btn">
                   ${checkoutMeta.showPreview ? 'Ocultar vista previa del mensaje' : 'Ver vista previa del mensaje WhatsApp'}
                 </button>
                 ${checkoutMeta.showPreview ? `<pre class="wa-preview-box">${escapeHtml(message)}</pre>` : ''}
                 <button class="btn btn-danger-soft btn-sm" type="button" id="clear-cart-btn">Vaciar carrito</button>`
              : `<div class="empty-state"><strong>Tu carrito está vacío</strong><p style="margin-top:4px;font-size:0.86rem;">Agrega tus cafés, combos o postres favoritos desde la carta.</p></div>`
            }
          </div>
          ${items.length
            ? `<div class="sheet-foot">
                 <div class="cart-summary-row">
                   <span>Total estimado</span>
                   <span>${formatMoney(total)}</span>
                 </div>
                 ${appConfig.isWhatsappPlaceholder ? `<p class="muted" style="font-size:0.72rem;text-align:center;">Número demo configurado en <code>app-config.js</code> (reemplazar antes de publicar).</p>` : ''}
                 <a class="btn btn-whatsapp btn-block" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" id="send-wa-btn">
                   Enviar pedido por WhatsApp
                 </a>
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
      if (e.target.closest('#toggle-preview-btn')) {
        checkoutMeta.showPreview = !checkoutMeta.showPreview;
        renderDrawer();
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
      if (e.target.closest('#send-wa-btn')) {
        showToast('Abriendo WhatsApp con tu pedido listo', 'success');
      }
    });

    root.querySelector('#co-name')?.addEventListener('input', (e) => { checkoutMeta.customerName = e.target.value; });
    root.querySelector('#co-address')?.addEventListener('input', (e) => { checkoutMeta.address = e.target.value; });
    root.querySelector('#co-pay')?.addEventListener('change', (e) => { checkoutMeta.paymentMethod = e.target.value; renderDrawer(); });
    root.querySelector('#co-member')?.addEventListener('change', (e) => { checkoutMeta.isReadingMember = e.target.checked; renderDrawer(); });
    root.querySelector('#co-notes')?.addEventListener('input', (e) => { checkoutMeta.generalNotes = e.target.value; });
  };

  renderDrawer();
}
