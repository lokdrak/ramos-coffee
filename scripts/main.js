import { appConfig } from './config/app-config.js';
import { getModeLabel, subscribe } from './services/data-service.js';
import { renderAboutView } from './modules/about-view.js';
import { renderAdminPanel } from './modules/admin-panel.js';
import { openCartDrawer, renderFloatingCart } from './modules/cart-drawer.js';
import { renderClubView } from './modules/club-view.js';
import { renderMenuView } from './modules/menu-view.js';
import { escapeHtml } from './modules/ui-feedback.js';

const params = new URLSearchParams(window.location.search);
const mesaParam = Number(params.get('mesa'));

function parseHashView() {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'club') return 'club';
  if (hash === 'conocenos' || hash === 'about') return 'about';
  if (hash === 'admin') return 'admin';
  return 'menu';
}

let currentView = parseHashView();
let orderMode = Number.isInteger(mesaParam) && mesaParam >= 1 ? 'mesa' : 'recojo';
let tableNumber = Number.isInteger(mesaParam) && mesaParam >= 1 ? Math.min(mesaParam, appConfig.tablesCount) : 1;
let cartItems = [];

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

  if (orderMode === 'mesa' && currentView === 'menu') {
    root.innerHTML = `
      <div class="context-banner">
        <div class="context-banner-inner">
          <span>🍽 Estás en la carta digital de <strong>Mesa #${tableNumber}</strong>. Pide directo sin moverte.</span>
          <button class="btn btn-outline btn-sm" type="button" id="banner-switch-takeaway">Cambiar a Recojo</button>
        </div>
      </div>
    `;
    root.querySelector('#banner-switch-takeaway')?.addEventListener('click', () => {
      orderMode = 'recojo';
      renderAll();
    });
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
    <a class="btn btn-soft btn-sm" href="${escapeHtml(appConfig.instagramUrl)}" target="_blank" rel="noopener">Instagram</a>
    <a class="btn btn-soft btn-sm" href="${escapeHtml(appConfig.mapsUrl)}" target="_blank" rel="noopener">Google Maps</a>
    <a class="btn btn-outline btn-sm" href="${escapeHtml(appConfig.pedidosYaUrl)}" target="_blank" rel="noopener">PedidosYa</a>
  `;
}

function addToCart(entry) {
  const key = `${entry.productId}|${(entry.selectedLabels || []).join(',')}|${entry.note || ''}`;
  const existing = cartItems.find((i) => i.key === key);
  if (existing) existing.qty += entry.qty;
  else cartItems.push({ ...entry, key });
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
        tableNumber,
        onUpdateQty: (idx, delta) => {
          const item = cartItems[idx];
          if (!item) return;
          item.qty += delta;
          if (item.qty <= 0) cartItems.splice(idx, 1);
          refreshCartBar();
        },
        onClearCart: () => {
          cartItems = [];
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
    tableNumber,
    onOrderModeChange: (nextMode) => { orderMode = nextMode; renderAll(); },
    onTableChange: (nextTable) => { tableNumber = nextTable; renderAll(); },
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

  document.getElementById('brand-home-btn')?.addEventListener('click', () => switchView('menu'));
  document.getElementById('footer-admin-btn')?.addEventListener('click', () => switchView('admin'));
  document.querySelectorAll('[data-view-target]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.viewTarget));
  });

  subscribe(() => {
    if (currentView === 'club') renderClubView(viewClub);
  });

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => null);
  }
}

init();
