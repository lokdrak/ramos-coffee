import { MENU_CATEGORIES, MENU_PRODUCTS } from '../data/menu-catalog.js';
import {
  buildCostingCsv,
  computeProductEconomics,
  deletePurchase,
  getCostingState,
  getIngredientById,
  getInventorySummary,
  getMonthlySpendSummary,
  registerPurchase,
  resetCostingDemo
} from '../services/costing-service.js';
import { getEffectivePrice, updateProductPrice } from '../services/data-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { renderMarginBarChart, renderSpendByCategoryChart } from './costing-charts.js';
import { renderInventoryView } from './inventory-view.js';
import { openRecipeEditorModal } from './recipe-editor-modal.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let activeCostTab = 'summary';
let recipeFilter = 'all';
let recipeCategory = 'all';
let recipeSearch = '';
let onboardingOpen = true;

function statusLabel(status) {
  if (status === 'ok') return 'Saludable';
  if (status === 'warn') return 'Revisar';
  if (status === 'danger') return 'Alerta';
  return 'Sin receta';
}

function downloadCsv(filename, csvContent) {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function compatibleUnitOptions(baseUnit) {
  if (baseUnit === 'g') {
    return [
      { value: 'g', label: 'Gramos (g)' },
      { value: 'kg', label: 'Kilogramos (kg → g)' }
    ];
  }
  if (baseUnit === 'ml') {
    return [
      { value: 'ml', label: 'Mililitros (ml)' },
      { value: 'L', label: 'Litros (L → ml)' }
    ];
  }
  return [{ value: 'und', label: 'Unidades (und)' }];
}

function renderSummaryTab(economics, costed, alerts, avgMargin, spend, invSummary) {
  const alertRows = alerts.slice(0, 6).map((e) => `
    <div class="cost-alert-row">
      <div>
        <strong>${escapeHtml(e.name)}</strong>
        <div class="muted" style="font-size:0.75rem;">Costo ${formatMoney(e.cost)} · Carta ${formatMoney(e.price)} · Margen <strong style="color:${e.status === 'danger' ? '#b43c2c' : '#9c621d'};">${e.marginPct.toFixed(0)}%</strong></div>
      </div>
      ${e.suggestedPrice > e.price
        ? `<button class="btn btn-accent btn-sm" type="button" data-apply-price="${escapeHtml(e.productId)}" data-new-price="${e.suggestedPrice}" data-prod-name="${escapeHtml(e.name)}">Subir a ${formatMoney(e.suggestedPrice)}</button>`
        : `<button class="btn btn-soft btn-sm" type="button" data-edit-recipe="${escapeHtml(e.productId)}">Revisar</button>`
      }
    </div>
  `).join('');

  return `
    <div class="card guide-card">
      <button class="guide-toggle-btn" type="button" id="sum-onboarding-toggle">
        <span><strong>Guía rápida en 3 pasos</strong> (para registrar todo hoy)</span>
        <span>${onboardingOpen ? 'Ocultar ▲' : 'Ver pasos ▼'}</span>
      </button>
      ${onboardingOpen
        ? `
          <div class="onboarding-steps">
            <div class="onboarding-step">
              <span class="step-num">1</span>
              <div>
                <strong>Carga tu Inventario</strong>
                <p>Anota los insumos tal como los compras en boleta (kg/g, L/ml o und).</p>
              </div>
              <button class="btn btn-soft btn-sm" type="button" data-jump-tab="inventory">Ir</button>
            </div>
            <div class="onboarding-step">
              <span class="step-num">2</span>
              <div>
                <strong>Arma tu Recetario</strong>
                <p>Usa "Copiar receta de…" y chips rápidos para costear los ${MENU_PRODUCTS.length} productos en minutos.</p>
              </div>
              <button class="btn btn-soft btn-sm" type="button" data-jump-tab="recipes">Ir</button>
            </div>
            <div class="onboarding-step">
              <span class="step-num">3</span>
              <div>
                <strong>Revisa tus márgenes</strong>
                <p>Aquí verás cuáles te dejan menos del 60% y el precio sugerido para tu carta.</p>
              </div>
            </div>
          </div>
        `
        : ''
      }
    </div>

    <div class="cost-kpi-grid">
      <div class="card cost-kpi"><strong>${avgMargin.toFixed(0)}%</strong><span>Margen prom.</span></div>
      <div class="card cost-kpi ${alerts.length ? 'is-warn' : ''}"><strong>${alerts.length}</strong><span>En alerta (&lt;60%)</span></div>
      <div class="card cost-kpi"><strong>${formatMoney(invSummary.totalValue)}</strong><span>Valor inventario</span></div>
      <div class="card cost-kpi"><strong>${costed.length}/${MENU_PRODUCTS.length}</strong><span>Costeados</span></div>
    </div>

    <div class="card cost-chart-card">
      <div class="cost-chart-head">
        <h4>Margen bruto por producto (%)</h4>
        <span class="muted" style="font-size:0.74rem;">Ordenado del menor al mayor</span>
      </div>
      ${renderMarginBarChart(economics)}
    </div>

    <div class="card cost-chart-card">
      <div class="cost-chart-head">
        <h4>Compras de insumos por categoría</h4>
        <span class="muted" style="font-size:0.74rem;">${spend.count} compras · Total ${formatMoney(spend.totalSpend)}</span>
      </div>
      ${renderSpendByCategoryChart(spend)}
    </div>

    <div class="card" style="padding:14px;">
      <h4 style="color:var(--forest-900);margin-bottom:8px;">Productos a revisar hoy</h4>
      ${alertRows || `<p class="muted" style="font-size:0.84rem;">¡Excelente! Todos tus productos costeados están sobre 60% de margen.</p>`}
    </div>
  `;
}

function renderRecipesTab(economics, costed, alerts) {
  const q = recipeSearch.trim().toLowerCase();
  const missingCount = MENU_PRODUCTS.length - costed.length;
  const pct = MENU_PRODUCTS.length ? Math.round((costed.length / MENU_PRODUCTS.length) * 100) : 0;

  const filtered = economics.filter((e) => {
    if (recipeCategory !== 'all' && e.category !== recipeCategory) return false;
    if (q && !e.name.toLowerCase().includes(q)) return false;
    if (recipeFilter === 'costed') return e.hasRecipe;
    if (recipeFilter === 'alert') return e.status === 'danger' || e.status === 'warn';
    if (recipeFilter === 'missing') return !e.hasRecipe;
    return true;
  });

  const catOpts = MENU_CATEGORIES
    .map((c) => `<option value="${escapeHtml(c.id)}" ${recipeCategory === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
    .join('');

  const cards = filtered.map((e) => `
    <div class="card recipe-card">
      <div class="recipe-card-top">
        <div>
          <strong>${escapeHtml(e.name)}</strong>
          <div class="muted" style="font-size:0.74rem;">Carta: <strong>${formatMoney(e.price)}</strong>${e.hasRecipe ? ` · Costo: ${formatMoney(e.cost)} · Sugerido 65%: <strong>${formatMoney(e.suggestedPrice)}</strong>` : ''}</div>
        </div>
        <span class="cost-pill pill-${e.status}">${e.hasRecipe ? `${e.marginPct.toFixed(0)}% · ${statusLabel(e.status)}` : 'Sin receta'}</span>
      </div>
      ${e.hasRecipe
        ? `<div class="recipe-compare">
             <span>Tu Carta (0%): <strong style="color:#166542;">+${formatMoney(e.profit)}</strong></span>
             <span>PedidosYa (-28%): <strong style="color:${e.pedidosYaProfit < 2 ? '#b43c2c' : '#9c621d'};">+${formatMoney(e.pedidosYaProfit)}</strong></span>
           </div>`
        : ''
      }
      <div class="recipe-card-actions">
        <button class="btn btn-soft btn-sm" type="button" data-edit-recipe="${escapeHtml(e.productId)}">${e.hasRecipe ? 'Editar receta' : '+ Crear receta'}</button>
        ${e.hasRecipe && e.suggestedPrice > e.price
          ? `<button class="btn btn-primary btn-sm" type="button" data-apply-price="${escapeHtml(e.productId)}" data-new-price="${e.suggestedPrice}" data-prod-name="${escapeHtml(e.name)}">Aplicar ${formatMoney(e.suggestedPrice)}</button>`
          : ''
        }
      </div>
    </div>
  `).join('');

  return `
    <div class="card progress-card">
      <div class="progress-head">
        <strong>Progreso del recetario</strong>
        <span>${costed.length} de ${MENU_PRODUCTS.length} costeados · <strong>${pct}%</strong></span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
    </div>

    <div class="cost-filter-bar">
      <button class="cost-filter-btn ${recipeFilter === 'all' ? 'is-active' : ''}" data-rc-filter="all" type="button">Todos (${MENU_PRODUCTS.length})</button>
      <button class="cost-filter-btn ${recipeFilter === 'missing' ? 'is-active' : ''}" data-rc-filter="missing" type="button">Sin receta (${missingCount})</button>
      <button class="cost-filter-btn ${recipeFilter === 'costed' ? 'is-active' : ''}" data-rc-filter="costed" type="button">Costeados (${costed.length})</button>
      <button class="cost-filter-btn ${recipeFilter === 'alert' ? 'is-active' : ''}" data-rc-filter="alert" type="button">Alerta (${alerts.length})</button>
    </div>

    <div class="cost-filter-row">
      <select id="cost-recipe-cat" class="select" aria-label="Filtrar por categoría">
        <option value="all">Todas las categorías</option>
        ${catOpts}
      </select>
      <input id="cost-recipe-search" class="input" type="search" placeholder="Buscar producto..." value="${escapeHtml(recipeSearch)}" />
    </div>

    <div class="admin-list">${cards || `<p class="muted" style="padding:12px;">Sin coincidencias.</p>`}</div>
  `;
}

function renderPurchasesTab(state) {
  const firstIng = state.ingredients[0];
  const ingOpts = state.ingredients
    .map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.name)} (${escapeHtml(i.unit)})</option>`)
    .join('');
  const unitOpts = compatibleUnitOptions(firstIng?.unit || 'und')
    .map((u) => `<option value="${escapeHtml(u.value)}">${escapeHtml(u.label)}</option>`)
    .join('');

  const purchaseRows = state.purchases.slice(0, 20).map((p) => {
    const ing = getIngredientById(p.ingredientId);
    return `
      <div class="card purchase-row">
        <div>
          <strong>${escapeHtml(ing?.name || 'Insumo')}</strong>
          <div class="muted" style="font-size:0.74rem;">${escapeHtml(p.date)} · ${p.qty} ${escapeHtml(ing?.unit || '')} · ${escapeHtml(p.supplier)}</div>
        </div>
        <div class="admin-row-actions">
          <strong style="color:var(--forest-900);">${formatMoney(p.totalPaid)}</strong>
          <button class="btn btn-danger-soft btn-sm" type="button" data-del-pur="${escapeHtml(p.id)}" aria-label="Eliminar">&times;</button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="card" style="padding:14px;">
      <h4 style="color:var(--forest-900);margin-bottom:8px;">Registrar compra (suma stock y recalcula recetas)</h4>
      ${state.ingredients.length
        ? `
          <form id="cost-purchase-form" class="cost-form-grid">
            <div class="field" style="grid-column:1/-1;">
              <label for="pur-ing">Insumo comprado</label>
              <select id="pur-ing" class="select">${ingOpts}</select>
            </div>
            <div class="field">
              <label for="pur-qty">Cantidad</label>
              <input id="pur-qty" class="input" type="number" step="0.1" min="0.1" placeholder="Ej. 1 o 12" required />
            </div>
            <div class="field">
              <label for="pur-unit">Unidad</label>
              <select id="pur-unit" class="select">${unitOpts}</select>
            </div>
            <div class="field">
              <label for="pur-paid">Total pagado (S/)</label>
              <input id="pur-paid" class="input" type="number" step="0.10" min="0.1" placeholder="Ej. 82" required />
            </div>
            <div class="field">
              <label for="pur-supplier">Proveedor (opcional)</label>
              <input id="pur-supplier" class="input" type="text" placeholder="Ej. Metro / Mercado" />
            </div>
            <label class="option-row" style="grid-column:1/-1;padding:8px 10px;">
              <span class="option-row-left">
                <input id="pur-add-stock" type="checkbox" checked />
                <span style="font-size:0.8rem;">Sumar cantidad al stock actual</span>
              </span>
            </label>
            <label class="option-row" style="grid-column:1/-1;padding:8px 10px;">
              <span class="option-row-left">
                <input id="pur-sync" type="checkbox" checked />
                <span style="font-size:0.8rem;">Actualizar costo del insumo y recalcular recetas</span>
              </span>
            </label>
            <button class="btn btn-primary btn-sm" type="submit" style="grid-column:1/-1;">Guardar compra</button>
          </form>
        `
        : `<p class="muted" style="font-size:0.82rem;">Primero agrega insumos en <strong>1. Inventario</strong> para registrar compras.</p>`
      }
    </div>

    <div class="card" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
        <h4 style="color:var(--forest-900);">Historial de compras (${state.purchases.length})</h4>
        <button class="btn btn-outline btn-sm" type="button" id="cost-export-csv">Exportar CSV</button>
      </div>
      <div class="admin-list">${purchaseRows || `<p class="muted">Sin compras registradas.</p>`}</div>
    </div>
  `;
}

export function renderCostingView(container, { onMenuDataChanged }) {
  if (!container) return;

  const state = getCostingState();
  const invSummary = getInventorySummary();
  const economics = MENU_PRODUCTS.map((p) => computeProductEconomics(p, getEffectivePrice(p)));
  const costed = economics.filter((e) => e.hasRecipe);
  const alerts = costed.filter((e) => e.status === 'danger' || e.status === 'warn').sort((a, b) => a.marginPct - b.marginPct);
  const avgMargin = costed.length ? costed.reduce((s, e) => s + e.marginPct, 0) / costed.length : 0;
  const spend = getMonthlySpendSummary();

  const contentHtml = activeCostTab === 'summary'
    ? renderSummaryTab(economics, costed, alerts, avgMargin, spend, invSummary)
    : activeCostTab === 'inventory'
      ? `<div id="inv-view-mount"></div>`
      : activeCostTab === 'recipes'
        ? renderRecipesTab(economics, costed, alerts)
        : renderPurchasesTab(state);

  container.innerHTML = `
    <div class="costing-shell">
      <div class="cost-subtabs is-four" role="tablist">
        <button class="cost-subtab ${activeCostTab === 'summary' ? 'is-active' : ''}" data-cost-tab="summary" type="button">Resumen</button>
        <button class="cost-subtab ${activeCostTab === 'inventory' ? 'is-active' : ''}" data-cost-tab="inventory" type="button">1. Inventario</button>
        <button class="cost-subtab ${activeCostTab === 'recipes' ? 'is-active' : ''}" data-cost-tab="recipes" type="button">2. Recetario</button>
        <button class="cost-subtab ${activeCostTab === 'purchases' ? 'is-active' : ''}" data-cost-tab="purchases" type="button">3. Compras</button>
      </div>
      ${contentHtml}
      <div style="text-align:right;margin-top:4px;">
        <button class="btn btn-danger-soft btn-sm" type="button" id="cost-reset-demo">Restaurar datos demo de costeos</button>
      </div>
    </div>
  `;

  if (activeCostTab === 'inventory') {
    const mount = container.querySelector('#inv-view-mount');
    renderInventoryView(mount, {
      onChanged: () => renderCostingView(container, { onMenuDataChanged })
    });
  }

  container.querySelectorAll('[data-cost-tab], [data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCostTab = btn.dataset.costTab || btn.dataset.jumpTab;
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  container.querySelector('#sum-onboarding-toggle')?.addEventListener('click', () => {
    onboardingOpen = !onboardingOpen;
    renderCostingView(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-rc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      recipeFilter = btn.dataset.rcFilter;
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  container.querySelector('#cost-recipe-cat')?.addEventListener('change', (e) => {
    recipeCategory = e.target.value;
    renderCostingView(container, { onMenuDataChanged });
  });

  container.querySelector('#cost-recipe-search')?.addEventListener('input', (e) => {
    recipeSearch = e.target.value;
    renderCostingView(container, { onMenuDataChanged });
    const next = container.querySelector('#cost-recipe-search');
    if (next) {
      next.focus();
      next.setSelectionRange(recipeSearch.length, recipeSearch.length);
    }
  });

  container.querySelectorAll('[data-edit-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = MENU_PRODUCTS.find((p) => p.id === btn.dataset.editRecipe);
      if (prod) openRecipeEditorModal(prod, { onSaved: () => renderCostingView(container, { onMenuDataChanged }) });
    });
  });

  container.querySelectorAll('[data-apply-price]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = btn.dataset.applyPrice;
      const nextPrice = Number(btn.dataset.newPrice);
      const name = btn.dataset.prodName;
      const ok = await showConfirmModal({
        title: 'Actualizar precio en la carta',
        message: `¿Cambiar "${name}" a ${formatMoney(nextPrice)} para asegurar tu margen meta de 65%?`,
        confirmText: 'Sí, actualizar'
      });
      if (!ok) return;
      updateProductPrice(pid, nextPrice);
      showToast(`Precio actualizado a ${formatMoney(nextPrice)}`, 'success');
      onMenuDataChanged();
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  const purIngSel = container.querySelector('#pur-ing');
  const purUnitSel = container.querySelector('#pur-unit');
  purIngSel?.addEventListener('change', () => {
    const ing = getIngredientById(purIngSel.value);
    if (ing && purUnitSel) {
      purUnitSel.innerHTML = compatibleUnitOptions(ing.unit)
        .map((u) => `<option value="${escapeHtml(u.value)}">${escapeHtml(u.label)}</option>`)
        .join('');
    }
  });

  container.querySelector('#cost-purchase-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registerPurchase({
      ingredientId: container.querySelector('#pur-ing').value,
      qty: container.querySelector('#pur-qty').value,
      packUnit: container.querySelector('#pur-unit').value,
      totalPaid: container.querySelector('#pur-paid').value,
      supplier: container.querySelector('#pur-supplier').value,
      syncCost: container.querySelector('#pur-sync').checked,
      addToStock: container.querySelector('#pur-add-stock').checked
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast(res.updatedCost ? 'Compra guardada · stock y recetas actualizados' : 'Compra registrada', 'success');
    renderCostingView(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-del-pur]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deletePurchase(btn.dataset.delPur);
      showToast('Compra eliminada');
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  container.querySelector('#cost-export-csv')?.addEventListener('click', () => {
    const csv = buildCostingCsv(MENU_PRODUCTS, getEffectivePrice);
    downloadCsv(`costeos-ramos-coffee-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    showToast('CSV de costeos descargado', 'success');
  });

  container.querySelector('#cost-reset-demo')?.addEventListener('click', async () => {
    const ok = await showConfirmModal({
      title: 'Restaurar datos demo',
      message: 'Se volverán a cargar los 22 insumos, 12 recetas y 5 compras iniciales de ejemplo.',
      confirmText: 'Sí, restaurar',
      danger: true
    });
    if (!ok) return;
    resetCostingDemo();
    showToast('Datos demo restaurados', 'success');
    renderCostingView(container, { onMenuDataChanged });
  });
}
