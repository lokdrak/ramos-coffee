import { appConfig } from './config/app-config.js';
import { BRAND_ICONS } from './data/category-icons.js';
import { getModeLabel, startCloudSync, subscribe } from './services/data-service.js';
import { hydrateDeliveryZonesFromCloud } from './services/delivery-service.js';
import { hydratePromosFromCloud, sendPwaNotification } from './services/loyalty-crm-service.js';
import { clearLocalCostingMemory, loadCostingFromCloud } from './services/costing-service.js';
import { renderAboutView } from './modules/about-view.js';
import { renderAdminPanel } from './modules/admin-panel.js';
import { openCartDrawer, renderFloatingCart } from './modules/cart-drawer.js';
import { renderClubView } from './modules/club-view.js';
import { initCookieBanner, openClaimsBookModal, openLegalDocModal } from './modules/legal-modals.js';
import { renderMenuView } from './modules/menu-view.js';
import { initSplashAndAudio } from './modules/splash-audio.js';
import { escapeHtml, showToast } from './modules/ui-feedback.js';

function parseHashView() {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'club') return 'club';
  if (hash === 'conocenos' || hash === 'about') return 'about';
  if (hash === 'admin') return 'admin';
  return 'menu';
}

const CART_STORAGE_KEY = 'ramos_coffee_cart_v1';

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && i.productId && i.name && Number(i.unitPrice) > 0 && Number(i.qty) > 0
    );
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  } catch {
    // Fallback silencioso si almacenamiento está restringido
  }
}

let currentView = parseHashView();
let orderMode = 'recojo';
let cartItems = loadCart();

const viewMenu = document.getElementById('view-menu');
const viewClub = document.getElementById('view-club');
const viewAbout = document.getElementById('view-about');
const viewAdmin = document.getElementById('view-admin');
const floatingCartRoot = document.getElementById('floating-cart-root');

function updateLiveStatus() {
  const pill = document.getElementById('live-status-pill');
  const text = document.getElementById('live-status-text');
  if (!pill || !text) return;

  const hour = new Date().getHours();
  const isOpen = hour >= appConfig.openHour && hour < appConfig.closeHour;
  pill.classList.toggle('is-closed', !isOpen);
  text.textContent = isOpen ? 'Abierto ahora' : 'Abre 8:00 a.m.';
}

function renderContextBanner() {
  const root = document.getElementById('context-banner-root');
  if (!root) return;

  if (currentView === 'admin') {
    root.innerHTML = `
      <div class="context-banner">
        <div class="context-banner-inner">
          <span>🔐 <strong>Vista interna (oculta al público):</strong> Panel Barista / Dueño.</span>
          <button class="btn btn-outline btn-sm" type="button" id="banner-back-menu">&larr; Volver a la Carta</button>
        </div>
      </div>
    `;
    root.querySelector('#banner-back-menu')?.addEventListener('click', () => switchView('menu'));
    return;
  }

  root.innerHTML = '';
}

function renderFooterLinks() {
  const root = document.getElementById('footer-links-root');
  const badge = document.getElementById('sync-mode-badge');
  if (badge) badge.textContent = getModeLabel();
  if (!root) return;

  root.innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;width:100%;">
      <a class="social-brand-btn" href="${escapeHtml(appConfig.instagramUrl)}" target="_blank" rel="noopener">
        <span class="social-brand-icon">${BRAND_ICONS.instagram}</span>
        <span>Instagram</span>
      </a>
      <a class="social-brand-btn" href="${escapeHtml(appConfig.tiktokUrl)}" target="_blank" rel="noopener">
        <span class="social-brand-icon">${BRAND_ICONS.tiktok}</span>
        <span>TikTok</span>
      </a>
      <a class="social-brand-btn is-maps" href="${escapeHtml(appConfig.mapsUrl)}" target="_blank" rel="noopener">
        <span class="social-brand-icon">${BRAND_ICONS.maps}</span>
        <span>Google Maps</span>
      </a>
      <a class="btn-pedidosya" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener">
        <span class="pedidosya-logo-badge">${BRAND_ICONS.pedidosya}</span>
        <span>PedidosYa</span>
      </a>
    </div>
    <div class="footer-legal-row">
      <button type="button" class="inline-legal-link" data-footer-legal="terms">Términos y Condiciones</button>
      <button type="button" class="inline-legal-link" data-footer-legal="privacy">Política de Privacidad</button>
      <button type="button" class="inline-legal-link" data-footer-legal="cookies">Cookies</button>
      <button type="button" class="claims-book-btn" id="open-claims-book-btn">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
        Libro de Reclamaciones
      </button>
    </div>
    <p class="footer-music-credit">♪ Música ambiental: "Matt's Blues" — Kevin MacLeod (incompetech.com · CC BY 4.0)</p>
  `;

  root.querySelectorAll('[data-footer-legal]').forEach((btn) => {
    btn.addEventListener('click', () => openLegalDocModal(btn.dataset.footerLegal));
  });
  root.querySelector('#open-claims-book-btn')?.addEventListener('click', openClaimsBookModal);
}

function addToCart(entry) {
  const key = `${entry.productId}|${(entry.selectedLabels || []).join(',')}|${entry.note || ''}`;
  const existing = cartItems.find((i) => i.key === key);
  if (existing) existing.qty += entry.qty;
  else cartItems.push({ ...entry, key });
  saveCart();
  refreshCartBar();
}

function refreshCartBar() {
  renderFloatingCart({
    root: floatingCartRoot,
    items: currentView === 'menu' ? cartItems : [],
    onOpen: () =>
      openCartDrawer({
        items: cartItems,
        orderMode,
        onUpdateQty: (idx, delta) => {
          const item = cartItems[idx];
          if (!item) return;
          item.qty += delta;
          if (item.qty <= 0) cartItems.splice(idx, 1);
          saveCart();
          refreshCartBar();
        },
        onClearCart: () => {
          cartItems = [];
          saveCart();
          refreshCartBar();
        }
      })
  });
}

function switchView(nextView) {
  currentView = nextView;
  const hashMap = { menu: '', club: '#club', about: '#conocenos', admin: '#admin' };
  window.location.hash = hashMap[nextView] ?? '';

  viewMenu.hidden = nextView !== 'menu';
  viewClub.hidden = nextView !== 'club';
  if (viewAbout) viewAbout.hidden = nextView !== 'about';
  viewAdmin.hidden = nextView !== 'admin';

  document.querySelectorAll('[data-view-target]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.viewTarget === nextView);
  });

  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function buildMenuContext() {
  return {
    container: viewMenu,
    orderMode,
    onOrderModeChange: (nextMode) => { orderMode = nextMode; renderAll(); },
    onAddToCart: addToCart,
    onOpenClub: () => switchView('club')
  };
}

function renderAll() {
  renderContextBanner();
  renderMenuView(buildMenuContext());
  if (currentView === 'club') renderClubView(viewClub);
  if (currentView === 'about' && viewAbout) {
    renderAboutView(viewAbout, {
      onOpenClub: () => switchView('club'),
      onOpenMenu: () => switchView('menu')
    });
  }
  if (currentView === 'admin') {
    renderAdminPanel(viewAdmin, {
      onMenuDataChanged: () => renderMenuView(buildMenuContext())
    });
  }
  refreshCartBar();
}

function init() {
  updateLiveStatus();
  renderFooterLinks();
  switchView(currentView);
  initCookieBanner();
  initSplashAndAudio();

  document.getElementById('brand-home-btn')?.addEventListener('click', () => switchView('menu'));
  document.getElementById('footer-admin-btn')?.addEventListener('click', () => switchView('admin'));
  document.querySelectorAll('[data-view-target]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.viewTarget));
  });

  subscribe(() => {
    if (currentView === 'menu') renderMenuView(buildMenuContext());
    if (currentView === 'club') renderClubView(viewClub);
    if (currentView === 'admin') {
      renderAdminPanel(viewAdmin, {
        onMenuDataChanged: () => renderMenuView(buildMenuContext())
      });
    }
  });

  window.addEventListener('ramos:stamp-updated', (e) => {
    if (currentView === 'admin') return;
    const { customer, nextStamps, prevRewards, nextRewards } = e.detail || {};
    if (!customer) return;
    const target = appConfig.loyalty.stampsTarget;
    if (nextRewards > prevRewards) {
      showToast("🎁 ¡Premio canjeado! Disfruta tu premio de Club Ramo's.", 'success');
    } else if (nextStamps >= target) {
      showToast(`🎉 ¡Felicidades! Completaste ${nextStamps}/${target} sellos. Ya puedes elegir tu premio gratis.`, 'success');
    } else {
      showToast(`🎉 ¡Sumaste un nuevo sello! Ahora tienes ${nextStamps}/${target}.`, 'success');
    }
  });

  window.addEventListener('ramos:promo-received', (e) => {
    if (currentView === 'admin') return;
    const promo = e.detail?.promo;
    if (!promo) return;
    showToast(`🔔 Club Ramo's: ${promo.promoTitle}`, 'success');
    sendPwaNotification({
      title: `Club Ramo's · ${promo.promoTitle}`,
      body: 'Tienes un nuevo beneficio o recordatorio en tu tarjeta digital.',
      tag: 'ramos-promo-live'
    }).catch(() => null);
  });

  startCloudSync({
    onStoreConfig: (cfg) => {
      if (Array.isArray(cfg.promos)) hydratePromosFromCloud(cfg.promos);
      if (Array.isArray(cfg.deliveryZones)) hydrateDeliveryZonesFromCloud(cfg.deliveryZones);
    },
    onBaristaAuth: async (user) => {
      if (user) {
        await loadCostingFromCloud();
      } else {
        clearLocalCostingMemory();
      }
      if (currentView === 'admin') {
        renderAdminPanel(viewAdmin, {
          onMenuDataChanged: () => renderMenuView(buildMenuContext())
        });
      }
    }
  });

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !swReloading) {
        swReloading = true;
        window.location.reload();
      }
    });

    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => null);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => null);
          }
        });
      })
      .catch(() => null);
  }
}

init();
