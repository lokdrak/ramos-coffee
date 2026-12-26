import { appConfig } from '../config/app-config.js';
import { CATEGORY_ICONS, FALLBACK_THUMB_SVG } from '../data/category-icons.js';
import {
  FEATURED_OFFER_IDS,
  MENU_CATEGORIES,
  MENU_PRODUCTS,
  getProductImage
} from '../data/menu-catalog.js';
import { getEffectivePrice, isProductSoldOut } from '../services/data-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { escapeHtml, showToast } from './ui-feedback.js';

let activeCategory = 'all';
let searchTerm = '';

function renderBadge(tag) {
  if (tag === 'Nuevo') return `<span class="badge badge-new">Nuevo</span>`;
  if (tag === 'Popular') return `<span class="badge badge-pop">Popular</span>`;
  return `<span class="badge badge-pop">${escapeHtml(tag)}</span>`;
}

function getFilteredProducts() {
  const q = searchTerm.trim().toLowerCase();
  return MENU_PRODUCTS.filter((item) => {
    const matchCat =
      activeCategory === 'all' ||
      (activeCategory === 'ofertas'
        ? FEATURED_OFFER_IDS.includes(item.id)
        : item.category === activeCategory);
    if (!matchCat) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.desc || '').toLowerCase().includes(q)
    );
  });
}

function openProductModal(product, onAddToCart) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const basePrice = getEffectivePrice(product);
  const imgSrc = getProductImage(product);
  const groups = product.optionGroups || [];
  let qty = 1;

  const groupsHtml = groups
    .map((group) => {
      const inputs = group.options
        .map((opt, idx) => {
          const checked = group.type === 'radio' && idx === 0 ? 'checked' : '';
          const delta = opt.priceDelta > 0 ? `<span>+${formatMoney(opt.priceDelta)}</span>` : '';
          return `
            <label class="option-row">
              <span class="option-row-left">
                <input
                  type="${group.type}"
                  name="opt-${escapeHtml(group.id)}"
                  value="${escapeHtml(opt.id)}"
                  data-label="${escapeHtml(opt.label)}"
                  data-delta="${opt.priceDelta}"
                  ${checked}
                />
                <span>${escapeHtml(opt.label)}</span>
              </span>
              ${delta}
            </label>
          `;
        })
        .join('');
      return `
        <div class="option-group">
          <div class="option-group-title">
            <span>${escapeHtml(group.title)}</span>
            <span class="badge ${group.required ? 'badge-new' : 'badge-pop'}">${group.required ? 'Obligatorio' : 'Opcional'}</span>
          </div>
          ${inputs}
        </div>
      `;
    })
    .join('');

  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-head">
        <div>
          <h3>${escapeHtml(product.name)}</h3>
          <p class="muted" style="font-size:0.84rem;margin-top:3px;">${escapeHtml(product.desc || '')}</p>
        </div>
        <button class="sheet-close" type="button" data-close-modal aria-label="Cerrar">&times;</button>
      </div>
      <div class="sheet-body">
        <img class="modal-hero-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='${FALLBACK_THUMB_SVG}';" />
        ${groupsHtml}
        <div class="field">
          <label for="prod-note">Nota para el barista (opcional)</label>
          <input id="prod-note" class="input" type="text" placeholder="Ej. Sin azúcar, extra caliente, poca espuma..." maxlength="120" />
        </div>
      </div>
      <div class="sheet-foot">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div class="qty-stepper">
            <button type="button" data-qty="-1" aria-label="Quitar uno">&minus;</button>
            <span data-qty-val>1</span>
            <button type="button" data-qty="1" aria-label="Sumar uno">+</button>
          </div>
          <button class="btn btn-primary" type="button" data-confirm-add style="flex:1;">
            Agregar · ${formatMoney(basePrice)}
          </button>
        </div>
      </div>
    </div>
  `;

  function computeSelection() {
    let deltaTotal = 0;
    const selectedLabels = [];
    overlay.querySelectorAll('input[name^="opt-"]:checked').forEach((input) => {
      deltaTotal += Number(input.dataset.delta || 0);
      selectedLabels.push(input.dataset.label || '');
    });
    return { unitPrice: basePrice + deltaTotal, selectedLabels };
  }

  function refreshAddBtn() {
    const { unitPrice } = computeSelection();
    overlay.querySelector('[data-qty-val]').textContent = String(qty);
    overlay.querySelector('[data-confirm-add]').textContent = `Agregar · ${formatMoney(unitPrice * qty)}`;
  }

  overlay.addEventListener('change', refreshAddBtn);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close-modal]')) {
      overlay.remove();
      return;
    }
    const qBtn = e.target.closest('[data-qty]');
    if (qBtn) {
      qty = Math.max(1, Math.min(20, qty + Number(qBtn.dataset.qty)));
      refreshAddBtn();
      return;
    }
    if (e.target.closest('[data-confirm-add]')) {
      const { unitPrice, selectedLabels } = computeSelection();
      const note = overlay.querySelector('#prod-note')?.value.trim() || '';
      onAddToCart({
        productId: product.id,
        name: product.name,
        unitPrice,
        qty,
        selectedLabels,
        note
      });
      overlay.remove();
      showToast(`${product.name} agregado al pedido`, 'success');
    }
  });

  modalRoot.appendChild(overlay);
}

function renderWaveDivider(direction) {
  if (direction === 'to-forest') {
    return `
      <div class="wave-divider wave-to-forest" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0,48 C220,108 420,4 690,52 C960,100 1190,18 1440,54 L1440,120 L0,120 Z" style="fill: var(--wave-back-dark);"/>
          <path d="M0,68 C260,16 500,114 780,66 C1060,18 1260,96 1440,44 L1440,120 L0,120 Z" style="fill: var(--wave-mid-dark); opacity:0.65;"/>
          <path d="M0,82 C290,116 560,26 850,74 C1120,118 1290,52 1440,70 L1440,120 L0,120 Z" fill="#082f2d"/>
        </svg>
      </div>
    `;
  }
  return `
    <div class="wave-divider wave-to-cream" aria-hidden="true">
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d="M0,44 C260,96 510,8 790,56 C1060,104 1270,22 1440,60 L1440,120 L0,120 Z" style="fill: var(--wave-back-light);"/>
        <path d="M0,66 C230,12 490,106 760,64 C1030,22 1250,92 1440,48 L1440,120 L0,120 Z" style="fill: var(--wave-mid-light); opacity:0.42;"/>
        <path d="M0,78 C310,36 580,116 880,68 C1150,24 1320,86 1440,72 L1440,120 L0,120 Z" fill="#fbf8f2"/>
      </svg>
    </div>
  `;
}

function renderOffersSection() {
  const offerProducts = FEATURED_OFFER_IDS
    .map((id) => MENU_PRODUCTS.find((p) => p.id === id))
    .filter(Boolean);

  const cards = offerProducts
    .map((item) => {
      const soldOut = isProductSoldOut(item.id);
      const price = getEffectivePrice(item);
      return `
        <article class="offer-card">
          <div class="offer-photo-wrap">
            <img src="${escapeHtml(getProductImage(item))}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_THUMB_SVG}';" />
            <span class="offer-ribbon">${escapeHtml(item.offerBadge || 'Destacado')}</span>
          </div>
          <div class="offer-body">
            <h4 class="offer-name">${escapeHtml(item.name)}</h4>
            <div class="offer-foot">
              <span class="offer-price">${formatMoney(price)}</span>
              <button class="btn btn-primary btn-sm" type="button" data-add-id="${escapeHtml(item.id)}" ${soldOut ? 'disabled' : ''}>
                ${soldOut ? 'Agotado' : '+ Agregar'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <div class="offers-section">
      <div class="offers-head">
        <h2 class="offers-title">Ofertas y Destacados de Hoy</h2>
        <span class="offers-sub">Desliza &rarr;</span>
      </div>
      <div class="offers-rail">
        ${cards}
        <article class="offer-card offer-card-club">
          <div>
            <span class="badge badge-new" style="margin-bottom:8px;">Club Ramo's</span>
            <div class="offer-club-big">8 SELLOS</div>
            <p style="font-size:0.8rem;color:rgba(251,248,242,0.88);margin-top:6px;">Acumula 8 sellos y elige 1 premio: 1 café de la lista, 1 postre o S/ 8.00 de descuento.</p>
          </div>
          <button class="btn btn-accent btn-sm btn-block" type="button" data-go-club>Activar mi tarjeta</button>
        </article>
      </div>
    </div>
  `;
}

function buildMenuResultsHtml() {
  const filtered = getFilteredProducts();
  const visibleSections = MENU_CATEGORIES.map((cat) => ({
    cat,
    items: filtered.filter((p) => p.category === cat.id)
  })).filter((entry) => entry.items.length > 0);

  if (!visibleSections.length) {
    return `<div class="card empty-state"><strong>No encontramos productos para "${escapeHtml(searchTerm)}"</strong><p style="margin-top:4px;font-size:0.86rem;">Prueba buscando "americano", "cold brew", "frappe" o "croissant".</p></div>`;
  }

  const bands = visibleSections
    .map(({ cat, items }, idx) => {
      const isForest = idx % 2 === 0;
      const bandClass = isForest ? 'menu-band-forest' : 'menu-band-cream';
      const waveHtml = renderWaveDivider(isForest ? 'to-forest' : 'to-cream');

      const cards = items
        .map((item) => {
          const soldOut = isProductSoldOut(item.id);
          const price = getEffectivePrice(item);
          const tags = (item.tags || []).map(renderBadge).join('');
          const soldOutBadge = soldOut ? `<span class="badge badge-soldout">Agotado hoy</span>` : '';
          const hasOptions = Boolean(item.optionGroups && item.optionGroups.length);
          const hintHtml = item.priceHint ? `<span class="product-price-hint">${escapeHtml(item.priceHint)}</span>` : '';

          return `
            <article class="product-card ${soldOut ? 'is-soldout' : ''}">
              <img class="product-thumb" src="${escapeHtml(getProductImage(item))}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_THUMB_SVG}';" />
              <div class="product-info">
                <div>
                  ${(tags || soldOutBadge) ? `<div class="product-badges">${soldOutBadge}${tags}</div>` : ''}
                  <h4 class="product-name">${escapeHtml(item.name)}</h4>
                  <p class="product-desc">${escapeHtml(item.desc || '')}${hasOptions ? ' · <em>Personalizable</em>' : ''}</p>
                  ${hintHtml}
                </div>
                <div class="product-bottom-row">
                  <span class="product-price">${formatMoney(price)}</span>
                  <button
                    class="add-btn"
                    type="button"
                    data-add-id="${escapeHtml(item.id)}"
                    ${soldOut ? 'disabled aria-label="Producto agotado"' : `aria-label="Agregar ${escapeHtml(item.name)}"`}
                  >+</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      return `
        ${waveHtml}
        <div class="menu-band-wrap ${bandClass}">
          <div class="menu-band-inner">
            <div class="menu-section">
              <div class="menu-section-head">
                <div>
                  <span class="menu-band-eyebrow">${isForest ? "Especialidad Ramo's" : "Carta Ramo's Coffee"}</span>
                  <h3 class="menu-section-title">${escapeHtml(cat.name)}</h3>
                </div>
                <span class="menu-section-count">${items.length} ${items.length === 1 ? 'opción' : 'opciones'}</span>
              </div>
              <div class="products-grid">${cards}</div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const lastIsForest = (visibleSections.length - 1) % 2 === 0;
  const closingWave = lastIsForest ? renderWaveDivider('to-cream') : '';
  return `<div class="menu-bands-flow">${bands}${closingWave}</div>`;
}

function updateMenuResults(container, { scrollToControls = false } = {}) {
  const resultsRoot = container.querySelector('#menu-results-root');
  if (resultsRoot) {
    resultsRoot.innerHTML = buildMenuResultsHtml();
  }

  container.querySelectorAll('[data-cat]').forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.cat === activeCategory);
  });

  const clearBtn = container.querySelector('#menu-search-clear');
  if (clearBtn) clearBtn.hidden = !searchTerm.trim();

  if (scrollToControls && resultsRoot) {
    const headerEl = document.querySelector('.app-header');
    const controlsEl = container.querySelector('.menu-controls');
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : 64;
    const controlsH = controlsEl ? controlsEl.getBoundingClientRect().height : 120;
    const targetTop = resultsRoot.getBoundingClientRect().top + window.scrollY - headerH - controlsH + 6;
    if (window.scrollY > targetTop + 8) {
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  }
}

export function renderMenuView(ctx) {
  const { container, orderMode, onOrderModeChange, onAddToCart, onOpenClub } = ctx;
  if (!container) return;

  const buildTile = (id, label, count) => `
    <button class="cat-chip ${activeCategory === id ? 'is-active' : ''}" data-cat="${id}" type="button">
      <span class="cat-icon-box">${CATEGORY_ICONS[id] || CATEGORY_ICONS.all}</span>
      <span class="cat-label">${escapeHtml(label)}</span>
      <span class="cat-count">${count}</span>
    </button>
  `;

  const categoryTiles = [
    buildTile('all', 'Todos', MENU_PRODUCTS.length),
    buildTile('ofertas', 'Ofertas', FEATURED_OFFER_IDS.length),
    ...MENU_CATEGORIES.map((cat) => {
      const count = MENU_PRODUCTS.filter((p) => p.category === cat.id).length;
      return buildTile(cat.id, cat.shortName || cat.name, count);
    })
  ].join('');

  container.innerHTML = `
    <div class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">☕ ${escapeHtml(appConfig.tagline)}</span>
        <h1 class="hero-title">Tu rincón cafetero, para llevar o por delivery directo</h1>
        <p class="hero-sub">Sin comisiones ni esperas. Elige tu café de especialidad, arma tu combo y junta sellos en Club Ramo's (8 sellos = 1 café, 1 postre o S/ 8 dscto. a elegir).</p>
        <div class="hero-actions">
          <button class="btn btn-accent btn-sm" type="button" data-go-club>★ Ver mis sellos · Club Ramo's</button>
          <a class="btn btn-soft btn-sm" href="${escapeHtml(appConfig.mapsUrl)}" target="_blank" rel="noopener">Cómo llegar</a>
        </div>
      </div>
      <div class="hero-logo-card">
        <img src="./assets/logo-ramos.jpeg" alt="Ramo's Coffee logo oficial" />
      </div>
    </div>

    <div class="card order-mode-panel">
      <div class="mode-tabs" role="tablist" aria-label="Modalidad de pedido">
        <button class="mode-tab ${orderMode === 'recojo' ? 'is-active' : ''}" data-mode="recojo" type="button">🛍 Para llevar / Recojo</button>
        <button class="mode-tab ${orderMode === 'delivery' ? 'is-active' : ''}" data-mode="delivery" type="button">🛵 Delivery</button>
      </div>
      ${orderMode === 'delivery'
        ? `<p class="muted" style="font-size:0.82rem;">Pide directo por WhatsApp con <strong>0% comisión de app</strong>. Delivery propio en Bellavista y alrededores (Zona 1 S/ 4 · Zona 2 S/ 6).</p>`
        : `<p class="muted" style="font-size:0.82rem;">Ordena antes de llegar y recoge tu pedido listo en barra (${escapeHtml(appConfig.address)}).</p>`
      }
    </div>

    ${renderOffersSection()}

    <div class="menu-controls">
      <div class="menu-controls-inner">
        <div class="search-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input id="menu-search-input" class="input search-input" type="search" placeholder="Buscar americano, cold brew, frappe, croissant..." value="${escapeHtml(searchTerm)}" />
          <button class="search-clear-btn" type="button" id="menu-search-clear" aria-label="Limpiar búsqueda" ${searchTerm.trim() ? '' : 'hidden'}>&times;</button>
        </div>
        <div class="category-rail">${categoryTiles}</div>
      </div>
    </div>

    <p class="ref-photo-note">* Imágenes referenciales mientras renovamos nuestra sesión de fotos propias.</p>

    <div id="menu-results-root">${buildMenuResultsHtml()}</div>
  `;

  container.querySelectorAll('[data-go-club]').forEach((b) => b.addEventListener('click', onOpenClub));
  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => onOrderModeChange(btn.dataset.mode));
  });
  container.querySelectorAll('[data-cat]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (activeCategory === chip.dataset.cat) return;
      activeCategory = chip.dataset.cat;
      updateMenuResults(container, { scrollToControls: true });
    });
  });

  const searchInput = container.querySelector('#menu-search-input');
  searchInput?.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    updateMenuResults(container);
  });
  container.querySelector('#menu-search-clear')?.addEventListener('click', () => {
    searchTerm = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    updateMenuResults(container);
  });

  container.onclick = (e) => {
    const btn = e.target.closest('[data-add-id]');
    if (!btn || !container.contains(btn)) return;
    const product = MENU_PRODUCTS.find((p) => p.id === btn.dataset.addId);
    if (!product || isProductSoldOut(product.id)) return;
    if (product.optionGroups && product.optionGroups.length) {
      openProductModal(product, onAddToCart);
    } else {
      onAddToCart({
        productId: product.id,
        name: product.name,
        unitPrice: getEffectivePrice(product),
        qty: 1,
        selectedLabels: [],
        note: ''
      });
      showToast(`${product.name} agregado al pedido`, 'success');
    }
  };
}
