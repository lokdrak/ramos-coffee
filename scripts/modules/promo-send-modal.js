import { appConfig } from '../config/app-config.js';
import { markPromoSent } from '../services/data-service.js';
import {
  buildCustomerWhatsappUrl,
  buildPromoMessage,
  getActivePromos,
  getCustomerRetentionInfo,
  sendPwaNotification
} from '../services/loyalty-crm-service.js';
import { escapeHtml, showToast } from './ui-feedback.js';

function hasReceivedPromo(customer, promoTitle) {
  const needle = String(promoTitle || '').trim().toLowerCase();
  if (!needle) return false;
  return (customer.promoHistory || []).some(
    (entry) => String(entry.promoTitle || '').trim().toLowerCase() === needle
  );
}

export function openSingleCustomerPromoModal({ customer, onSent }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !customer) return;

  const target = appConfig.loyalty.stampsTarget;
  const activePromos = getActivePromos();
  const primaryPromo = activePromos[0] || null;

  let sourceKey = 'tpl:auto';
  const computeDraft = (key) => {
    if (key.startsWith('promo:')) {
      const pId = key.slice(6);
      const promo = activePromos.find((p) => p.id === pId);
      if (promo) {
        const firstName = String(customer.name || 'amigo').trim().split(' ')[0];
        return {
          label: promo.title,
          title: `${promo.title} · Club Ramo's`,
          body: `Hola ${firstName}, promo exclusiva para socios: ${promo.title}. ${promo.detail} Muestra tu código ${customer.code}.`
        };
      }
    }
    const tplId = key.startsWith('tpl:') ? key.slice(4) : 'auto';
    const draft = buildPromoMessage(tplId, customer, primaryPromo, target);
    return { label: draft.title, ...draft };
  };

  let draft = computeDraft(sourceKey);

  const sourceOptionsHtml = [
    `<optgroup label="Recordatorios inteligentes">`,
    `<option value="tpl:auto">Auto según estado del cliente</option>`,
    `<option value="tpl:miss_you">Te extrañamos (7+ días sin venir)</option>`,
    `<option value="tpl:near_reward">Te faltan pocos sellos</option>`,
    `<option value="tpl:reward_ready">¡Premio gratis listo!</option>`,
    `</optgroup>`,
    activePromos.length
      ? `<optgroup label="Promociones activas del Club">${activePromos
          .map((p) => `<option value="promo:${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`)
          .join('')}</optgroup>`
      : ''
  ].join('');

  const render = () => {
    const info = getCustomerRetentionInfo(customer, target);
    modalRoot.innerHTML = `
      <div class="overlay" id="psm-overlay">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Vista previa de aviso o promoción">
          <div class="sheet-head">
            <div>
              <h3>Enviar a ${escapeHtml(customer.name)}</h3>
              <p class="muted" style="font-size:0.76rem;">${customer.stamps}/${target} sellos · ${escapeHtml(info.daysLabel)} · Cel ${escapeHtml(customer.phone)}</p>
            </div>
            <button class="sheet-close" type="button" data-psm-close aria-label="Cerrar">&times;</button>
          </div>
          <div class="sheet-body">
            <div class="field">
              <label for="psm-source">¿Qué quieres enviar?</label>
              <select id="psm-source" class="select">${sourceOptionsHtml}</select>
            </div>
            <div class="psm-preview-box">
              <div class="psm-preview-tag">Vista previa exacta (editable)</div>
              <div class="field">
                <label for="psm-title">Título</label>
                <input id="psm-title" class="input" type="text" value="${escapeHtml(draft.title)}" />
              </div>
              <div class="field">
                <label for="psm-body">Mensaje</label>
                <textarea id="psm-body" class="input" rows="3" style="resize:vertical;">${escapeHtml(draft.body)}</textarea>
              </div>
            </div>
          </div>
          <div class="sheet-foot" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="btn btn-primary" type="button" id="psm-send-pwa">🔔 Enviar PWA</button>
            <button class="btn btn-whatsapp" type="button" id="psm-send-wsp">💬 Enviar WSP</button>
          </div>
        </div>
      </div>
    `;

    const sel = modalRoot.querySelector('#psm-source');
    if (sel) sel.value = sourceKey;

    sel?.addEventListener('change', (e) => {
      sourceKey = e.target.value;
      draft = computeDraft(sourceKey);
      render();
    });

    modalRoot.querySelector('#psm-title')?.addEventListener('input', (e) => {
      draft.title = e.target.value;
    });
    modalRoot.querySelector('#psm-body')?.addEventListener('input', (e) => {
      draft.body = e.target.value;
    });

    const overlay = modalRoot.querySelector('#psm-overlay');
    overlay?.addEventListener('click', async (e) => {
      if (e.target === overlay || e.target.closest('[data-psm-close]')) {
        modalRoot.innerHTML = '';
        return;
      }

      if (e.target.closest('#psm-send-pwa')) {
        const finalTitle = (draft.title || '').trim() || "Club Ramo's";
        const finalBody = (draft.body || '').trim();
        const sent = await sendPwaNotification({
          title: finalTitle,
          body: finalBody,
          tag: `ramos-cust-${customer.code}`
        });
        markPromoSent(customer.phone, { promoTitle: draft.label || finalTitle, channel: 'PWA' });
        showToast(
          sent.ok
            ? `Notificación PWA enviada a ${customer.name}`
            : `Registrado para ${customer.name} (activa permisos para aviso nativo)`,
          'success'
        );
        modalRoot.innerHTML = '';
        if (onSent) onSent();
        return;
      }

      if (e.target.closest('#psm-send-wsp')) {
        const finalTitle = (draft.title || '').trim() || "Club Ramo's";
        const finalBody = (draft.body || '').trim();
        const waUrl = buildCustomerWhatsappUrl(customer.phone, `${finalTitle}\n${finalBody}`);
        markPromoSent(customer.phone, { promoTitle: draft.label || finalTitle, channel: 'WSP' });
        window.open(waUrl, '_blank', 'noopener');
        showToast(`Abriendo WhatsApp de ${customer.name}`, 'success');
        modalRoot.innerHTML = '';
        if (onSent) onSent();
      }
    });
  };

  render();
}

export function openBroadcastPromoModal({ promo, customers, onSent }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !promo) return;

  const target = appConfig.loyalty.stampsTarget;
  const enriched = customers.map((c) => ({
    customer: c,
    info: getCustomerRetentionInfo(c, target),
    alreadySent: hasReceivedPromo(c, promo.title)
  }));

  const defaultSelected = enriched.filter((x) => !x.alreadySent).map((x) => x.customer.phone);
  const selectedPhones = new Set(defaultSelected.length ? defaultSelected : enriched.map((x) => x.customer.phone));

  let title = `${promo.title} · Club Ramo's`;
  let body = `${promo.detail} Muestra tu tarjeta digital Club Ramo's en barra.`;

  const render = () => {
    const selectedList = enriched.filter((x) => selectedPhones.has(x.customer.phone));

    const rowsHtml = enriched
      .map(({ customer: c, info, alreadySent }) => {
        const checked = selectedPhones.has(c.phone);
        const waUrl = buildCustomerWhatsappUrl(
          c.phone,
          `Hola ${String(c.name || '').split(' ')[0]},\n${title}\n${body}`
        );
        return `
          <div class="psm-recipient-row ${checked ? 'is-selected' : ''}">
            <label class="psm-rec-check">
              <input type="checkbox" data-rec-phone="${escapeHtml(c.phone)}" ${checked ? 'checked' : ''} />
              <div>
                <strong>${escapeHtml(c.name)}</strong>
                ${alreadySent ? `<span class="badge badge-ok" style="margin-left:4px;">Ya enviada</span>` : ''}
                ${info.isVip ? `<span class="retention-pill is-vip">VIP</span>` : ''}
                <div class="muted" style="font-size:0.72rem;">${c.stamps}/${target} sellos · ${escapeHtml(info.daysLabel)}</div>
              </div>
            </label>
            <a class="btn btn-outline btn-sm" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" data-rec-wsp="${escapeHtml(c.phone)}">💬 WSP</a>
          </div>
        `;
      })
      .join('');

    modalRoot.innerHTML = `
      <div class="overlay" id="bcast-overlay">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Elegir destinatarios de promoción">
          <div class="sheet-head">
            <div>
              <h3>Enviar: ${escapeHtml(promo.title)}</h3>
              <p class="muted" style="font-size:0.76rem;">Elige exactamente a qué socios enviar esta promoción.</p>
            </div>
            <button class="sheet-close" type="button" data-bc-close aria-label="Cerrar">&times;</button>
          </div>
          <div class="sheet-body">
            <div class="psm-preview-box">
              <div class="psm-preview-tag">Vista previa exacta</div>
              <div class="field">
                <label for="bc-title">Título</label>
                <input id="bc-title" class="input" type="text" value="${escapeHtml(title)}" />
              </div>
              <div class="field">
                <label for="bc-body">Mensaje</label>
                <textarea id="bc-body" class="input" rows="2" style="resize:vertical;">${escapeHtml(body)}</textarea>
              </div>
            </div>

            <div class="cost-filter-bar">
              <button class="cost-filter-btn" type="button" data-bc-sel="all">Todos</button>
              <button class="cost-filter-btn" type="button" data-bc-sel="away">7+d sin venir</button>
              <button class="cost-filter-btn" type="button" data-bc-sel="vip">VIP</button>
              <button class="cost-filter-btn" type="button" data-bc-sel="unsent">Sin recibir aún</button>
              <button class="cost-filter-btn" type="button" data-bc-sel="none">Ninguno</button>
            </div>

            <div class="psm-recipient-list">${rowsHtml}</div>
          </div>
          <div class="sheet-foot">
            <button class="btn btn-primary btn-block" type="button" id="bc-send-pwa" ${selectedList.length === 0 ? 'disabled' : ''}>
              🔔 Enviar por PWA a ${selectedList.length} socio${selectedList.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    `;

    modalRoot.querySelector('#bc-title')?.addEventListener('input', (e) => { title = e.target.value; });
    modalRoot.querySelector('#bc-body')?.addEventListener('input', (e) => { body = e.target.value; });

    modalRoot.querySelectorAll('[data-rec-phone]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const phone = cb.dataset.recPhone;
        if (cb.checked) selectedPhones.add(phone);
        else selectedPhones.delete(phone);
        render();
      });
    });

    modalRoot.querySelectorAll('[data-rec-wsp]').forEach((link) => {
      link.addEventListener('click', () => {
        markPromoSent(link.dataset.recWsp, { promoTitle: promo.title, channel: 'WSP' });
        showToast('Abriendo WhatsApp y registrando envío', 'success');
        if (onSent) onSent();
      });
    });

    const overlay = modalRoot.querySelector('#bcast-overlay');
    overlay?.addEventListener('click', async (e) => {
      if (e.target === overlay || e.target.closest('[data-bc-close]')) {
        modalRoot.innerHTML = '';
        return;
      }

      const selBtn = e.target.closest('[data-bc-sel]');
      if (selBtn) {
        const mode = selBtn.dataset.bcSel;
        selectedPhones.clear();
        if (mode === 'all') enriched.forEach((x) => selectedPhones.add(x.customer.phone));
        else if (mode === 'away') enriched.filter((x) => x.info.daysAgo >= 7).forEach((x) => selectedPhones.add(x.customer.phone));
        else if (mode === 'vip') enriched.filter((x) => x.info.isVip).forEach((x) => selectedPhones.add(x.customer.phone));
        else if (mode === 'unsent') enriched.filter((x) => !x.alreadySent).forEach((x) => selectedPhones.add(x.customer.phone));
        render();
        return;
      }

      if (e.target.closest('#bc-send-pwa')) {
        if (!selectedList.length) return;
        const sent = await sendPwaNotification({
          title: (title || '').trim() || promo.title,
          body: (body || '').trim() || promo.detail,
          tag: `ramos-promo-${promo.id}`
        });
        selectedList.forEach(({ customer }) => {
          markPromoSent(customer.phone, { promoTitle: promo.title, channel: 'PWA' });
        });
        showToast(
          sent.ok
            ? `Promo "${promo.title}" enviada por PWA a ${selectedList.length} socio(s)`
            : `Promo registrada para ${selectedList.length} socio(s)`,
          'success'
        );
        modalRoot.innerHTML = '';
        if (onSent) onSent();
      }
    });
  };

  render();
}
