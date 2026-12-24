import { appConfig } from '../config/app-config.js';
import { buildWhatsappUrl } from '../services/whatsapp-service.js';
import { escapeHtml, showToast } from './ui-feedback.js';

const COOKIE_CONSENT_KEY = 'ramos_coffee_cookie_consent_v1';
const CLAIMS_STORAGE_KEY = 'ramos_coffee_claims_v1';

function getLegalInfo() {
  return {
    razonSocial: appConfig.legal?.razonSocial || appConfig.businessName,
    ruc: appConfig.legal?.ruc || 'Por confirmar',
    emailContacto: appConfig.legal?.emailContacto || 'contacto@ramoscoffee.pe',
    direccionFiscal: appConfig.legal?.direccionFiscal || appConfig.address
  };
}

function saveCookiePreference(choice) {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ choice, updatedAt: new Date().toISOString() }));
  } catch {
    // Fallback silencioso si almacenamiento está restringido
  }
}

function loadClaims() {
  try {
    const raw = localStorage.getItem(CLAIMS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveClaim(entry) {
  const list = loadClaims();
  const year = new Date().getFullYear();
  const seq = String(list.length + 1).padStart(4, '0');
  const code = `LR-${year}-${seq}`;
  const claim = { ...entry, code, createdAt: new Date().toISOString() };
  list.unshift(claim);
  try {
    localStorage.setItem(CLAIMS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Sin acción si almacenamiento está restringido
  }
  return claim;
}

function buildDocContent(docType) {
  const legal = getLegalInfo();
  if (docType === 'privacy') {
    return {
      title: 'Política de Privacidad',
      subtitle: 'Ley N° 29733 y su Reglamento (D.S. N° 016-2024-JUS)',
      html: `
        <p>En <strong>${escapeHtml(legal.razonSocial)}</strong> (RUC: ${escapeHtml(legal.ruc)}), con domicilio en ${escapeHtml(legal.direccionFiscal)}, protegemos tus datos personales conforme a la legislación peruana vigente.</p>
        <h4>1. Datos que recopilamos</h4>
        <ul>
          <li><strong>Club Ramo's:</strong> nombre y número de celular para gestionar tu tarjeta digital de sellos y premios.</li>
          <li><strong>Pedidos por WhatsApp:</strong> nombre, número de celular para el motorizado, productos seleccionados y ubicación GPS aproximada (solo si decides compartirla para calcular el delivery).</li>
          <li><strong>Libro de Reclamaciones:</strong> datos exigidos por INDECOPI para atender tu reclamo o queja.</li>
        </ul>
        <h4>2. Finalidad y consentimiento</h4>
        <p>Usamos tus datos únicamente para gestionar tus pedidos, acumular tus sellos y atender consultas. El envío de promociones o recordatorios (WhatsApp o notificaciones PWA) requiere tu <strong>autorización expresa y separada</strong>, la cual puedes revocar en cualquier momento.</p>
        <h4>3. Plazo de conservación</h4>
        <p>Conservamos tus datos mientras mantengas activa tu cuenta de Club Ramo's o durante el tiempo exigido por normas tributarias y de protección al consumidor.</p>
        <h4>4. Tus Derechos ARCO</h4>
        <p>Puedes ejercer tus derechos de <strong>Acceso, Rectificación, Cancelación y Oposición</strong> escribiendo a <strong>${escapeHtml(legal.emailContacto)}</strong> o mediante nuestro WhatsApp oficial de atención.</p>
      `
    };
  }

  if (docType === 'cookies') {
    let currentPref = 'Sin configurar';
    try {
      const saved = JSON.parse(localStorage.getItem(COOKIE_CONSENT_KEY) || 'null');
      if (saved?.choice === 'all') currentPref = 'Esenciales y preferencias aceptadas';
      else if (saved?.choice === 'essential') currentPref = 'Solo almacenamiento esencial';
    } catch {
      // Sin acción
    }
    return {
      title: 'Política de Cookies y Almacenamiento Local',
      subtitle: 'Transparencia sobre datos técnicos en tu navegador',
      html: `
        <p>Esta aplicación web (PWA) <strong>no utiliza cookies publicitarias ni rastreadores de terceros</strong>. Emplea únicamente almacenamiento local del navegador (<code>localStorage</code>) y caché técnica (Service Worker) para funcionar rápido incluso con conexión inestable.</p>
        <h4>¿Qué guardamos localmente?</h4>
        <ul>
          <li><strong>Esenciales:</strong> carrito temporal, estado de lectura de esta política, caché de la carta y sesión local de tu tarjeta de sellos.</li>
          <li><strong>Preferencias:</strong> modalidad de pedido (recojo o delivery) y permiso de notificaciones PWA si las activas.</li>
        </ul>
        <p class="muted" style="font-size:0.78rem;">Estado actual en este dispositivo: <strong>${escapeHtml(currentPref)}</strong>.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          <button class="btn btn-outline btn-sm" type="button" data-cookie-reset="essential">Solo esenciales</button>
          <button class="btn btn-primary btn-sm" type="button" data-cookie-reset="all">Aceptar todo</button>
        </div>
      `
    };
  }

  return {
    title: 'Términos y Condiciones',
    subtitle: "Normas de uso de la carta digital y Club Ramo's",
    html: `
      <p>Bienvenido a la carta digital de <strong>${escapeHtml(legal.razonSocial)}</strong> (RUC: ${escapeHtml(legal.ruc)}). Al usar esta web aceptas las siguientes condiciones:</p>
      <h4>1. Pedidos y precios</h4>
      <ul>
        <li>Todos los precios están expresados en <strong>Soles (S/)</strong> e incluyen IGV.</li>
        <li>Los pedidos se coordinan y confirman directamente por WhatsApp o en barra. Los productos marcados como agotados no se encuentran disponibles en ese momento.</li>
      </ul>
      <h4>2. Delivery y cálculo por GPS</h4>
      <p>La tarifa de envío se calcula de forma referencial según la distancia detectada por tu GPS desde ${escapeHtml(legal.direccionFiscal)}. Si no activas el GPS, el costo se confirma por WhatsApp al recibir tu ubicación actual. Sujeto a cobertura de reparto.</p>
      <h4>3. Programa Club Ramo's (8 sellos)</h4>
      <p>Por cada café elegible registrado en caja sumas 1 sello digital. Al llegar a 8 sellos obtienes <strong>${escapeHtml(appConfig.loyalty.rewardText)}</strong>. Los sellos son personales, no transferibles ni canjeables por dinero.</p>
      <h4>4. Cambios, cancelaciones y atención</h4>
      <p>Puedes solicitar cambios o cancelaciones antes de que tu pedido entre en preparación escribiendo a nuestro WhatsApp. Para reclamos o quejas dispones de nuestro <strong>Libro de Reclamaciones Virtual</strong>.</p>
    `
  };
}

export function openLegalDocModal(docType = 'privacy') {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const doc = buildDocContent(docType);

  modalRoot.innerHTML = `
    <div class="overlay" id="legal-doc-overlay">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(doc.title)}">
        <div class="sheet-head">
          <div>
            <h3>${escapeHtml(doc.title)}</h3>
            <p class="muted" style="font-size:0.78rem;">${escapeHtml(doc.subtitle)}</p>
          </div>
          <button class="sheet-close" type="button" data-legal-close aria-label="Cerrar">&times;</button>
        </div>
        <div class="sheet-body legal-doc-body">${doc.html}</div>
        <div class="sheet-foot">
          <button class="btn btn-primary btn-block" type="button" data-legal-close>Entendido</button>
        </div>
      </div>
    </div>
  `;

  const overlay = modalRoot.querySelector('#legal-doc-overlay');
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-legal-close]')) {
      modalRoot.innerHTML = '';
      return;
    }
    const prefBtn = e.target.closest('[data-cookie-reset]');
    if (prefBtn) {
      saveCookiePreference(prefBtn.dataset.cookieReset);
      document.getElementById('cookie-banner-el')?.remove();
      showToast('Preferencia de almacenamiento actualizada', 'success');
      modalRoot.innerHTML = '';
    }
  });
}

export function openClaimsBookModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const legal = getLegalInfo();
  const todayStr = new Date().toLocaleDateString('es-PE');

  modalRoot.innerHTML = `
    <div class="overlay" id="claims-overlay">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="Libro de Reclamaciones Virtual">
        <div class="sheet-head">
          <div>
            <h3>Libro de Reclamaciones Virtual</h3>
            <p class="muted" style="font-size:0.76rem;">${escapeHtml(legal.razonSocial)} · RUC: ${escapeHtml(legal.ruc)} · ${escapeHtml(todayStr)}</p>
          </div>
          <button class="sheet-close" type="button" data-claims-close aria-label="Cerrar">&times;</button>
        </div>
        <div class="sheet-body">
          <div id="claims-content-area">
            <p class="muted" style="font-size:0.76rem;margin-bottom:10px;">
              Conforme al Código de Protección y Defensa del Consumidor (Ley N° 29571) y D.S. N° 011-2011-PCM. Plazo máximo de respuesta: <strong>15 días hábiles improrrogables</strong> (Ley N° 31435).
            </p>
            <form id="claims-form" class="cost-form-grid">
              <div class="field" style="grid-column:1/-1;">
                <label for="cl-name">Nombre completo *</label>
                <input id="cl-name" class="input" type="text" required placeholder="Nombres y apellidos" />
              </div>
              <div class="field">
                <label for="cl-doc-type">Documento *</label>
                <select id="cl-doc-type" class="select">
                  <option value="DNI">DNI</option>
                  <option value="CE">Carné de Extranjería</option>
                  <option value="Pasaporte">Pasaporte</option>
                </select>
              </div>
              <div class="field">
                <label for="cl-doc-num">N° Documento *</label>
                <input id="cl-doc-num" class="input" type="text" required placeholder="Ej. 71234567" />
              </div>
              <div class="field">
                <label for="cl-phone">Celular *</label>
                <input id="cl-phone" class="input" type="tel" required placeholder="9 dígitos" />
              </div>
              <div class="field">
                <label for="cl-email">Correo electrónico *</label>
                <input id="cl-email" class="input" type="email" required placeholder="correo@ejemplo.com" />
              </div>
              <div class="field" style="grid-column:1/-1;">
                <label for="cl-address">Domicilio *</label>
                <input id="cl-address" class="input" type="text" required placeholder="Distrito y dirección" />
              </div>
              <div class="field">
                <label for="cl-good-type">Bien contratado *</label>
                <select id="cl-good-type" class="select">
                  <option value="Producto">Producto</option>
                  <option value="Servicio">Servicio</option>
                </select>
              </div>
              <div class="field">
                <label for="cl-amount">Monto reclamado (S/)</label>
                <input id="cl-amount" class="input" type="number" step="0.10" min="0" placeholder="Ej. 18.00" />
              </div>
              <div class="field" style="grid-column:1/-1;">
                <label for="cl-kind">Tipo de registro *</label>
                <select id="cl-kind" class="select">
                  <option value="Reclamo">Reclamo (disconformidad con el producto o servicio)</option>
                  <option value="Queja">Queja (malestar respecto a la atención)</option>
                </select>
              </div>
              <div class="field" style="grid-column:1/-1;">
                <label for="cl-detail">Detalle del reclamo o queja *</label>
                <textarea id="cl-detail" class="input" rows="3" required placeholder="Describe lo sucedido con el mayor detalle posible..."></textarea>
              </div>
              <div class="field" style="grid-column:1/-1;">
                <label for="cl-request">Pedido del consumidor *</label>
                <textarea id="cl-request" class="input" rows="2" required placeholder="¿Qué solución solicitas?"></textarea>
              </div>
              <label class="legal-check-row" style="grid-column:1/-1;">
                <input type="checkbox" id="cl-accept-privacy" />
                <span>Declaro que los datos consignados son verdaderos y acepto su tratamiento para atender este registro conforme a la Política de Privacidad.</span>
              </label>
              <button class="btn btn-primary btn-block" type="submit" style="grid-column:1/-1;">Enviar Hoja de Reclamación</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  const overlay = modalRoot.querySelector('#claims-overlay');
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-claims-close]')) {
      modalRoot.innerHTML = '';
    }
  });

  modalRoot.querySelector('#claims-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!modalRoot.querySelector('#cl-accept-privacy')?.checked) {
      return showToast('Debes confirmar la veracidad y aceptación de privacidad.', 'danger');
    }
    const saved = saveClaim({
      name: modalRoot.querySelector('#cl-name').value.trim(),
      docType: modalRoot.querySelector('#cl-doc-type').value,
      docNum: modalRoot.querySelector('#cl-doc-num').value.trim(),
      phone: modalRoot.querySelector('#cl-phone').value.trim(),
      email: modalRoot.querySelector('#cl-email').value.trim(),
      address: modalRoot.querySelector('#cl-address').value.trim(),
      goodType: modalRoot.querySelector('#cl-good-type').value,
      amount: modalRoot.querySelector('#cl-amount').value || '0',
      kind: modalRoot.querySelector('#cl-kind').value,
      detail: modalRoot.querySelector('#cl-detail').value.trim(),
      request: modalRoot.querySelector('#cl-request').value.trim()
    });

    const waText = `Constancia Libro de Reclamaciones ${saved.code}\nTipo: ${saved.kind}\nNombre: ${saved.name} (${saved.docType} ${saved.docNum})\nCorreo: ${saved.email}\nDetalle: ${saved.detail}\nPedido: ${saved.request}`;
    const waUrl = buildWhatsappUrl(waText);

    const content = modalRoot.querySelector('#claims-content-area');
    if (content) {
      content.innerHTML = `
        <div class="claims-success-box">
          <div class="claims-code">${escapeHtml(saved.code)}</div>
          <h4 style="color:var(--forest-900);margin:6px 0;">Hoja de reclamación registrada</h4>
          <p class="muted" style="font-size:0.82rem;">
            Tu <strong>${escapeHtml(saved.kind)}</strong> quedó guardado en este dispositivo. Nuestro plazo máximo legal de respuesta es de <strong>15 días hábiles improrrogables</strong> (Ley N° 31435) al correo <strong>${escapeHtml(saved.email)}</strong>.
          </p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
            <a class="btn btn-whatsapp btn-block" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">Enviar copia por WhatsApp</a>
            <button class="btn btn-outline btn-block" type="button" data-claims-close>Cerrar</button>
          </div>
        </div>
      `;
    }
    showToast(`Constancia generada: ${saved.code}`, 'success');
  });
}

export function initCookieBanner() {
  try {
    if (localStorage.getItem(COOKIE_CONSENT_KEY)) return;
  } catch {
    return;
  }
  if (document.getElementById('cookie-banner-el')) return;

  const banner = document.createElement('div');
  banner.id = 'cookie-banner-el';
  banner.className = 'cookie-banner';
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', 'Aviso de cookies y almacenamiento');
  banner.innerHTML = `
    <p>
      Usamos almacenamiento local técnico para tu carrito y tarjeta de sellos (sin publicidad de terceros).
      <button type="button" class="inline-legal-link" id="cb-open-policy">Política de Cookies</button>
    </p>
    <div class="cookie-banner-actions">
      <button type="button" class="btn btn-outline btn-sm" id="cb-essential">Solo esenciales</button>
      <button type="button" class="btn btn-primary btn-sm" id="cb-accept">Aceptar</button>
    </div>
  `;
  document.body.appendChild(banner);

  banner.querySelector('#cb-open-policy')?.addEventListener('click', () => openLegalDocModal('cookies'));
  banner.querySelector('#cb-essential')?.addEventListener('click', () => {
    saveCookiePreference('essential');
    banner.remove();
    showToast('Guardamos solo lo esencial');
  });
  banner.querySelector('#cb-accept')?.addEventListener('click', () => {
    saveCookiePreference('all');
    banner.remove();
    showToast('Preferencias guardadas', 'success');
  });
}
