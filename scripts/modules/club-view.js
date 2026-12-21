import { appConfig } from '../config/app-config.js';
import {
  cancelReadingClub,
  findCustomerByPhone,
  getActiveCustomerPhone,
  getState,
  registerOrLoginCustomer,
  reserveReadingClub,
  setActiveCustomerPhone
} from '../services/data-service.js';
import {
  getActivePromos,
  getCustomerRetentionInfo,
  getPwaNotificationStatus,
  requestPwaNotificationPermission,
  sendPwaNotification
} from '../services/loyalty-crm-service.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

function buildMiniQrSvg(seedText) {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const size = 7;
  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isCorner = (r < 2 && c < 2) || (r < 2 && c >= size - 2) || (r >= size - 2 && c < 2);
      const bit = ((hash >> ((r * size + c) % 30)) & 1) === 1;
      if (isCorner || bit) {
        cells.push(`<rect x="${c * 10 + 4}" y="${r * 10 + 4}" width="8" height="8" rx="1.6" fill="#082f2d" />`);
      }
    }
  }
  return `<svg viewBox="0 0 78 78" aria-label="Código visual ${escapeHtml(seedText)}">${cells.join('')}</svg>`;
}

export function renderClubView(container) {
  if (!container) return;

  const state = getState();
  const activePhone = getActiveCustomerPhone();
  const customer = activePhone ? findCustomerByPhone(activePhone) : null;
  const rc = state.readingClub;
  const spotsLeft = Math.max(0, rc.capacity - rc.attendees.length);
  const isReserved = customer ? rc.attendees.some((a) => a.phone === customer.phone) : false;
  const target = appConfig.loyalty.stampsTarget;

  const loyaltyHtml = customer
    ? (() => {
        const filledCount = Math.min(customer.stamps, target);
        const pct = Math.round((filledCount / target) * 100);
        const rewardReady = customer.stamps >= target;
        const slots = Array.from({ length: target }, (_, i) => {
          const filled = i < filledCount;
          return `
            <div class="stamp-slot ${filled ? 'is-filled' : ''}">
              ${filled
                ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h11v4a5 5 0 01-10 0v-4zm11 1h2a2 2 0 110 4h-2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M8 6s.5-1.5 0-2.5M12 6s.5-1.5 0-2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>#${i + 1}</span>`
                : `<span>${i + 1}</span>`
              }
            </div>
          `;
        }).join('');

        return `
          <div class="loyalty-card">
            <div class="loyalty-top">
              <div>
                <p style="font-size:0.74rem;color:var(--cream-200);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Tarjeta Digital</p>
                <h3 class="loyalty-title">${escapeHtml(customer.name)}</h3>
                <p style="font-size:0.8rem;color:rgba(245,235,214,0.8);">Cel: ${escapeHtml(customer.phone)}</p>
              </div>
              <span class="loyalty-code">${escapeHtml(customer.code)}</span>
            </div>

            <div class="stamps-grid">${slots}</div>

            <div class="stamp-progress-bar">
              <div class="stamp-progress-fill" style="width:${pct}%"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--cream-100);font-weight:700;">
              <span>${customer.stamps} / ${target} sellos</span>
              <span>Premios canjeados: ${customer.rewardsRedeemed}</span>
            </div>
            ${(() => {
              const info = getCustomerRetentionInfo(customer, target);
              return `<div class="loyalty-visit-meta">${info.totalVisits} visitas totales · Última visita: <strong>${escapeHtml(info.daysLabel)}</strong>${info.cadenceDays ? ` · Cada ~${info.cadenceDays}d` : ''}</div>`;
            })()}

            ${rewardReady
              ? `<div class="reward-banner">🎉 ¡Felicidades! Ya tienes <strong>${escapeHtml(appConfig.loyalty.rewardText)}</strong>. Muestra este código en barra.</div>`
              : `<p style="font-size:0.8rem;color:var(--cream-200);margin-top:8px;">Te faltan <strong>${target - customer.stamps}</strong> cafés para tu premio gratis.</p>`
            }

            <div class="loyalty-footer">
              <div class="qr-badge-box">${buildMiniQrSvg(customer.code)}</div>
              <div style="flex:1;min-width:140px;">
                <p style="font-size:0.78rem;color:var(--cream-200);margin-bottom:8px;">Muestra tu código <strong>${escapeHtml(customer.code)}</strong> al barista para sumar tu sello.</p>
                <button class="btn btn-soft btn-sm" type="button" id="club-logout-btn">Cambiar de cuenta</button>
              </div>
            </div>
          </div>
        `;
      })()
    : `
      <div class="card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div>
          <h3 style="font-family:var(--font-serif);color:var(--forest-900);font-size:1.25rem;">Activa tu tarjeta de 8 sellos</h3>
          <p class="muted" style="font-size:0.84rem;margin-top:3px;">Solo con tu celular. Sin descargar apps. Al registrarte recibes tu <strong>1er sello de bienvenida</strong>.</p>
        </div>
        <form id="club-auth-form" style="display:flex;flex-direction:column;gap:10px;">
          <div class="field">
            <label for="club-name">Nombre y apellido</label>
            <input id="club-name" class="input" type="text" placeholder="Ej. Mateo Rojas" required />
          </div>
          <div class="field">
            <label for="club-phone">Celular (9 dígitos)</label>
            <input id="club-phone" class="input" type="tel" inputmode="numeric" maxlength="11" placeholder="Ej. 987654321" required />
          </div>
          <button class="btn btn-primary btn-block" type="submit">Ver / Crear mi tarjeta digital</button>
        </form>
        <p class="muted" style="font-size:0.74rem;">Demo rápido: prueba con <strong>987654321</strong> (Camila, 5 sellos) o <strong>955112233</strong> (Diego, premio listo).</p>
      </div>
    `;

  const readingHtml = `
    <div class="card reading-card">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
        <div>
          <span class="badge badge-new">Comunidad · ${escapeHtml(appConfig.loyalty.readingClubDiscount)} OFF</span>
          <h3 style="font-family:var(--font-serif);font-size:1.3rem;color:var(--forest-900);margin-top:6px;">Club de Lectura Ramos</h3>
        </div>
        <span class="badge ${spotsLeft > 0 ? 'badge-ok' : 'badge-soldout'}">${spotsLeft > 0 ? `${spotsLeft} cupos libres` : 'Sin cupos'}</span>
      </div>

      <div class="reading-meta-grid">
        <div class="meta-tile">
          <span>Libro del mes</span>
          <strong>${escapeHtml(rc.bookTitle)}</strong>
        </div>
        <div class="meta-tile">
          <span>Autor</span>
          <strong>${escapeHtml(rc.author || 'Por confirmar')}</strong>
        </div>
        <div class="meta-tile" style="grid-column:span 2;">
          <span>Próxima sesión</span>
          <strong>${escapeHtml(rc.nextDate)} · ${rc.attendees.length}/${rc.capacity} inscritos</strong>
        </div>
      </div>

      ${isReserved
        ? `
          <div class="member-pass">
            <div>
              <span style="font-size:0.72rem;font-weight:800;color:var(--caramel-600);text-transform:uppercase;letter-spacing:0.06em;">Carnet Digital Activo</span>
              <div style="font-weight:800;color:var(--forest-900);font-size:1rem;">${escapeHtml(customer.name)} · ${escapeHtml(customer.code)}</div>
              <p class="muted" style="font-size:0.78rem;">Lugar reservado · Preséntalo en caja</p>
            </div>
            <div class="member-pass-discount">${escapeHtml(appConfig.loyalty.readingClubDiscount)} OFF</div>
          </div>
          <button class="btn btn-danger-soft btn-sm" type="button" id="rc-cancel-btn">Liberar mi lugar</button>
        `
        : customer
          ? `<button class="btn btn-accent btn-block" type="button" id="rc-reserve-btn" ${spotsLeft === 0 ? 'disabled' : ''}>
               ${spotsLeft > 0 ? 'Reservar mi lugar en 1 toque' : 'Cupos completos'}
             </button>`
          : `<form id="rc-quick-form" style="display:flex;flex-direction:column;gap:8px;padding-top:4px;border-top:1px dashed var(--line-strong);">
               <p class="muted" style="font-size:0.8rem;">Guarda tu cupo al instante (sin escribir por DM):</p>
               <input id="rc-name" class="input" type="text" placeholder="Tu nombre" required />
               <input id="rc-phone" class="input" type="tel" inputmode="numeric" maxlength="11" placeholder="Tu celular (9 dígitos)" required />
               <button class="btn btn-accent btn-block" type="submit" ${spotsLeft === 0 ? 'disabled' : ''}>Guardar mi lugar + Carnet 25%</button>
             </form>`
      }
    </div>
  `;

  const activePromos = getActivePromos();
  const notifStatus = getPwaNotificationStatus();

  const notifOptInHtml = `
    <div class="card notif-optin-card">
      <div style="flex:1;min-width:170px;">
        <strong style="color:var(--forest-900);font-size:0.9rem;">🔔 Recordatorios y promos en tu celular</strong>
        <p class="muted" style="font-size:0.78rem;margin-top:2px;">
          ${notifStatus === 'granted'
            ? 'Notificaciones activas. Te avisaremos de promos 2x1 y cuando falte poco para tu café gratis.'
            : notifStatus === 'denied'
              ? 'Están bloqueadas en tu navegador. Actívalas desde la configuración del sitio si deseas recibir avisos.'
              : notifStatus === 'unsupported'
                ? 'En iPhone, agrega esta web a tu Pantalla de Inicio para recibir notificaciones PWA.'
                : 'Activa las notificaciones PWA para recibir alertas de promos exclusivas y tu progreso de sellos.'
          }
        </p>
      </div>
      ${notifStatus === 'granted'
        ? `<button class="btn btn-soft btn-sm" type="button" id="club-test-notif-btn">Probar aviso</button>`
        : notifStatus === 'default'
          ? `<button class="btn btn-primary btn-sm" type="button" id="club-enable-notif-btn">Activar alertas</button>`
          : ''
      }
    </div>
  `;

  const promosHtml = activePromos.length
    ? `
      <div class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <h3 style="font-family:var(--font-serif);color:var(--forest-900);font-size:1.18rem;">Promos exclusivas del Club</h3>
          <span class="badge badge-ok">${activePromos.length} activa${activePromos.length === 1 ? '' : 's'}</span>
        </div>
        <div class="club-promos-list">
          ${activePromos.map((p) => `
            <div class="club-promo-item">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong>${escapeHtml(p.title)}</strong>
                <span class="badge badge-new">${escapeHtml(p.badge || 'Socios')}</span>
              </div>
              <p class="muted" style="font-size:0.8rem;margin-top:3px;">${escapeHtml(p.detail)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="module-stack">
      <div class="module-header-card">
        <h2>Club Ramos</h2>
        <p>Tu tarjeta digital de sellos (<strong>8 cafés = 1 gratis</strong>) y tu carnet del Club de Lectura con <strong>${escapeHtml(appConfig.loyalty.readingClubDiscount)} de descuento</strong> en tienda.</p>
      </div>
      ${notifOptInHtml}
      <div class="club-grid">
        ${loyaltyHtml}
        ${readingHtml}
      </div>
      ${promosHtml}
    </div>
  `;

  container.querySelector('#club-enable-notif-btn')?.addEventListener('click', async () => {
    const res = await requestPwaNotificationPermission();
    if (res.ok) {
      showToast('¡Alertas activadas en tu celular!', 'success');
      await sendPwaNotification({
        title: '¡Bienvenido a las alertas de Club Ramos!',
        body: 'Te avisaremos de promos 2x1 y cuando estés cerca de tu café gratis.',
        tag: 'ramos-club-welcome'
      });
    } else {
      showToast(res.error || 'No se activaron las notificaciones', 'danger');
    }
    renderClubView(container);
  });

  container.querySelector('#club-test-notif-btn')?.addEventListener('click', async () => {
    const promo = activePromos[0];
    const sent = await sendPwaNotification({
      title: promo ? `${promo.title} · Club Ramos` : 'Recordatorio Club Ramos',
      body: promo ? promo.detail : `Tienes ${customer ? `${customer.stamps}/${target}` : 'tu tarjeta lista'} en Ramos Coffee.`,
      tag: 'ramos-club-test'
    });
    if (sent.ok) showToast('Notificación PWA enviada a tu pantalla', 'success');
    else showToast(sent.error || 'Activa permisos de notificación', 'danger');
  });

  container.querySelector('#club-auth-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#club-name').value;
    const phone = container.querySelector('#club-phone').value;
    const res = registerOrLoginCustomer({ name, phone });
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    showToast(res.isNew ? '¡Bienvenido! Ganaste tu 1er sello.' : `¡Hola de nuevo, ${res.customer.name}!`, 'success');
    renderClubView(container);
  });

  container.querySelector('#club-logout-btn')?.addEventListener('click', () => {
    setActiveCustomerPhone('');
    renderClubView(container);
  });

  container.querySelector('#rc-reserve-btn')?.addEventListener('click', () => {
    if (!customer) return;
    const res = reserveReadingClub({ name: customer.name, phone: customer.phone });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast('¡Lugar reservado! Ya tienes tu Carnet 25% OFF.', 'success');
    renderClubView(container);
  });

  container.querySelector('#rc-quick-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#rc-name').value;
    const phone = container.querySelector('#rc-phone').value;
    const auth = registerOrLoginCustomer({ name, phone });
    if (!auth.ok) return showToast(auth.error, 'danger');
    const res = reserveReadingClub({ name: auth.customer.name, phone: auth.customer.phone });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast('¡Inscrito! Carnet digital activado.', 'success');
    renderClubView(container);
  });

  container.querySelector('#rc-cancel-btn')?.addEventListener('click', async () => {
    if (!customer) return;
    const ok = await showConfirmModal({
      title: 'Liberar tu cupo',
      message: '¿Deseas cancelar tu reserva para esta sesión del Club de Lectura?',
      confirmText: 'Sí, liberar',
      danger: true
    });
    if (!ok) return;
    cancelReadingClub(customer.phone);
    showToast('Reserva liberada');
    renderClubView(container);
  });
}
