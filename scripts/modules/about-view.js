import { appConfig } from '../config/app-config.js';
import { BRAND_ICONS, CATEGORY_ICONS } from '../data/category-icons.js';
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
          <img src="./assets/logo-ramos.jpeg" alt="Logo Ramo's Coffee" />
          <div>
            <h3 style="font-family:var(--font-serif);font-size:1.3rem;color:var(--forest-900);">Tu rincón cafetero</h3>
            <p class="muted" style="font-size:0.84rem;">${escapeHtml(appConfig.address)}</p>
          </div>
        </div>
        <p style="font-size:0.9rem;color:var(--ink-soft);">
          En <strong>Ramo's Coffee</strong> creemos que un buen café transforma la rutina. Por eso preparamos cada taza con granos de especialidad, métodos filtrados al momento y una carta pensada tanto para trabajar tranquilo como para compartir en buena compañía.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" type="button" data-about-menu>Ver la carta</button>
          <button class="btn btn-accent btn-sm" type="button" data-about-club>★ Ir al Club Ramo's</button>
        </div>
      </div>

      <div class="about-pillars">
        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS.clasicos}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">Clásicos Hot &amp; Ice</h4>
            <p class="muted" style="font-size:0.82rem;">Americano, Cappuccino, Latte, Mochaccino y Chocolate preparados al instante.</p>
          </div>
        </div>

        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS.especiales}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">Especiales de la Casa</h4>
            <p class="muted" style="font-size:0.82rem;">The Coffee Ramo's, Cold Brew Sunset y Affogato con Brownie.</p>
          </div>
        </div>

        <div class="card about-pillar">
          <span class="about-pillar-icon">${CATEGORY_ICONS.ofertas}</span>
          <div>
            <h4 style="color:var(--forest-900);margin-bottom:3px;">Club Ramo's · 8 Sellos</h4>
            <p class="muted" style="font-size:0.82rem;">Acumula 8 sellos digitales y elige <strong>1 café, 1 postre de la lista o S/ 8.00 de descuento</strong>.</p>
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
          <a class="social-brand-btn is-maps" href="${escapeHtml(appConfig.mapsUrl)}" target="_blank" rel="noopener">
            <span class="social-brand-icon">${BRAND_ICONS.maps}</span>
            <span>Google Maps</span>
          </a>
          <a class="btn btn-whatsapp btn-sm" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" style="border-radius:999px;">WhatsApp Directo</a>
          <a class="social-brand-btn" href="${escapeHtml(appConfig.instagramUrl)}" target="_blank" rel="noopener">
            <span class="social-brand-icon">${BRAND_ICONS.instagram}</span>
            <span>Instagram</span>
          </a>
          <a class="social-brand-btn" href="${escapeHtml(appConfig.tiktokUrl)}" target="_blank" rel="noopener">
            <span class="social-brand-icon">${BRAND_ICONS.tiktok}</span>
            <span>TikTok</span>
          </a>
          <a class="btn-pedidosya" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener">
            <span class="pedidosya-logo-badge">${BRAND_ICONS.pedidosya}</span>
            <span>Pedir por PedidosYa</span>
          </a>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-about-club]')?.addEventListener('click', onOpenClub);
  container.querySelector('[data-about-menu]')?.addEventListener('click', onOpenMenu);
}
