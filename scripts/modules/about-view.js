import { appConfig } from '../config/app-config.js';
import { CATEGORY_ICONS } from '../data/category-icons.js';
import { buildWhatsappUrl } from '../services/whatsapp-service.js';
import { escapeHtml } from './ui-feedback.js';

export function renderAboutView(container, { onOpenClub, onOpenMenu }) {
  if (!container) return;

  const waUrl = buildWhatsappUrl(`Hola ${appConfig.businessName}, tengo una consulta sobre su cafetería.`);

  container.innerHTML = `
    <div class="module-stack">
      <div class="module-header-card">
        <h2>Conócenos</h2>
        <p>${escapeHtml(appConfig.tagline)}. Un espacio acogedor en Bellavista para disfrutar café bien hecho, postres artesanales y buena conversación.</p>
      </div>

      <div class="card about-story-card">
        <div class="about-logo-row">
          <img src="./assets/logo-ramos.jpeg" alt="Logo Ramos Coffee" />
          <div>
            <h3 style="font-family:var(--font-serif);font-size:1.3rem;color:var(--forest-900);">Tu rincón cafetero</h3>
            <p class="muted" style="font-size:0.84rem;">${escapeHtml(appConfig.address)}</p>
          </div>
        </div>
        <p style="font-size:0.9rem;color:var(--ink-soft);">
          En <strong>Ramos Coffee</strong> creemos que un buen café transforma la rutina. Por eso preparamos cada taza con granos de especialidad, métodos filtrados al momento y una carta pensada tanto para trabajar tranquilo como para compartir en buena compañía.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" type="button" data-about-menu>Ver la carta</button>
          <button class="btn btn-accent btn-sm" type="button" data-about-club>★ Ir al Club Ramos</button>
        </div>
      </div>

      <div class="about-pillars">
        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS.metodos}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">5 Métodos de Especialidad</h4>
            <p class="muted" style="font-size:0.82rem;">V60, Chemex, AeroPress, Prensa Francesa y Moka Italiana preparados al instante.</p>
          </div>
        </div>

        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS['cafe-250g']}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">Café 250g a tu Molienda</h4>
            <p class="muted" style="font-size:0.82rem;">Lleva grano entero o molido según tu cafetera en casa (S/ 30).</p>
          </div>
        </div>

        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS.ofertas}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">Club Ramos · 8 Sellos</h4>
            <p class="muted" style="font-size:0.82rem;">Acumula sellos digitales con tu celular y llévate <strong>1 café de especialidad gratis</strong>.</p>
          </div>
        </div>
      </div>

      <div class="card about-visit-card">
        <div>
          <h3 style="font-family:var(--font-serif);color:var(--forest-900);font-size:1.2rem;">Visítanos o escríbenos</h3>
          <p class="muted" style="font-size:0.84rem;margin-top:4px;">
            <strong>Horario:</strong> ${escapeHtml(appConfig.hoursLabel)}<br />
            <strong>Dirección:</strong> ${escapeHtml(appConfig.address)}
          </p>
        </div>
        <div class="about-actions-grid">
          <a class="btn btn-primary btn-sm" href="${escapeHtml(appConfig.mapsUrl)}" target="_blank" rel="noopener">Abrir Google Maps</a>
          <a class="btn btn-whatsapp btn-sm" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">WhatsApp Directo</a>
          <a class="btn btn-soft btn-sm" href="${escapeHtml(appConfig.instagramUrl)}" target="_blank" rel="noopener">Instagram @ramoscoffee.pe</a>
          <a class="btn btn-outline btn-sm" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener">PedidosYa</a>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-about-club]')?.addEventListener('click', onOpenClub);
  container.querySelector('[data-about-menu]')?.addEventListener('click', onOpenMenu);
}
