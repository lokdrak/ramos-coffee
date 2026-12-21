import { INGREDIENT_CATEGORIES } from '../data/costing-defaults.js';
import { MENU_PRODUCTS } from '../data/menu-catalog.js';
import {
  addIngredient,
  buildCostingCsv,
  computeProductEconomics,
  computeRecipeCost,
  deletePurchase,
  getCostingState,
  getIngredientById,
  getIngredientUnitCost,
  getMonthlySpendSummary,
  getRecipe,
  registerPurchase,
  resetCostingDemo,
  saveRecipe,
  updateIngredient
} from '../services/costing-service.js';
import { getEffectivePrice, updateProductPrice } from '../services/data-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { renderMarginBarChart, renderSpendByCategoryChart } from './costing-charts.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let activeCostTab = 'summary';
let recipeFilter = 'all';
let recipeSearch = '';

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

function openRecipeEditorModal(product, { onSaved }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const state = getCostingState();
  const workingLines = getRecipe(product.id);
  const currentPrice = getEffectivePrice(product);

  const renderModal = () => {
    const totalCost = computeRecipeCost(workingLines);
    const profit = currentPrice - totalCost;
    const marginPct = currentPrice > 0 && workingLines.length ? (profit / currentPrice) * 100 : 0;
    const suggested = workingLines.length ? Math.ceil((totalCost / 0.35) * 2) / 2 : currentPrice;

    const lineRows = workingLines
      .map((line, idx) => {
        const ing = getIngredientById(line.ingredientId);
        const lineCost = getIngredientUnitCost(ing) * Number(line.qty || 0);
        const opts = state.ingredients
          .map(
            (item) =>
              `<option value="${escapeHtml(item.id)}" ${item.id === line.ingredientId ? 'selected' : ''}>${escapeHtml(item.name)} (${escapeHtml(item.unit)})</option>`
          )
          .join('');
        return `
          <div class="recipe-line-row">
            <select class="select" data-rl-ing="${idx}">${opts}</select>
            <input class="input" type="number" step="0.5" min="0.5" value="${line.qty}" data-rl-qty="${idx}" aria-label="Cantidad" />
            <span class="recipe-line-cost">${formatMoney(lineCost)}</span>
            <button class="btn btn-danger-soft btn-sm" type="button" data-rl-del="${idx}" aria-label="Quitar">&times;</button>
          </div>
        `;
      })
      .join('');

    modalRoot.innerHTML = `
      <div class="overlay" id="recipe-modal-overlay">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Editar receta">
          <div class="sheet-head">
            <div>
              <h3>Receta: ${escapeHtml(product.name)}</h3>
              <p class="muted" style="font-size:0.78rem;">Precio actual en carta: <strong>${formatMoney(currentPrice)}</strong></p>
            </div>
            <button class="sheet-close" type="button" data-rm-close aria-label="Cerrar">&times;</button>
          </div>
          <div class="sheet-body">
            <div class="recipe-live-bar">
              <div><span>Costo insumos</span><strong>${formatMoney(totalCost)}</strong></div>
              <div><span>Ganancia</span><strong>${formatMoney(profit)}</strong></div>
              <div><span>Margen</span><strong>${marginPct.toFixed(0)}%</strong></div>
              <div><span>Sugerido 65%</span><strong>${formatMoney(suggested)}</strong></div>
            </div>
            <div class="recipe-lines-list">
              ${lineRows || `<p class="muted" style="font-size:0.82rem;text-align:center;padding:12px;">Agrega ingredientes para calcular el costo real.</p>`}
            </div>
            <button class="btn btn-soft btn-sm" type="button" id="rm-add-line">+ Agregar ingrediente</button>
          </div>
          <div class="sheet-foot" style="display:flex;gap:8px;">
            <button class="btn btn-outline" type="button" data-rm-close style="flex:1;">Cancelar</button>
            <button class="btn btn-primary" type="button" id="rm-save-btn" style="flex:1.4;">Guardar receta</button>
          </div>
        </div>
      </div>
    `;

    const overlay = modalRoot.querySelector('#recipe-modal-overlay');
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-rm-close]')) {
        modalRoot.innerHTML = '';
        return;
      }
      const del = e.target.closest('[data-rl-del]');
      if (del) {
        workingLines.splice(Number(del.dataset.rlDel), 1);
        renderModal();
        return;
      }
      if (e.target.closest('#rm-add-line')) {
        const first = state.ingredients[0];
        if (first) workingLines.push({ ingredientId: first.id, qty: first.unit === 'und' ? 1 : 20 });
        renderModal();
        return;
      }
      if (e.target.closest('#rm-save-btn')) {
        saveRecipe(product.id, workingLines);
        modalRoot.innerHTML = '';
        showToast('Receta guardada y margen actualizado', 'success');
        onSaved();
      }
    });

    modalRoot.querySelectorAll('[data-rl-ing]').forEach((sel) => {
      sel.addEventListener('change', () => {
        workingLines[Number(sel.dataset.rlIng)].ingredientId = sel.value;
        renderModal();
      });
    });

    modalRoot.querySelectorAll('[data-rl-qty]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const val = Number(inp.value);
        if (Number.isFinite(val) && val > 0) {
          workingLines[Number(inp.dataset.rlQty)].qty = val;
          renderModal();
        }
      });
    });
  };

  renderModal();
}

export function renderCostingView(container, { onMenuDataChanged }) {
  if (!container) return;

  const state = getCostingState();
  const economics = MENU_PRODUCTS.map((p) => computeProductEconomics(p, getEffectivePrice(p)));
  const costed = economics.filter((e) => e.hasRecipe);
  const alerts = costed.filter((e) => e.status === 'danger' || e.status === 'warn').sort((a, b) => a.marginPct - b.marginPct);
  const avgMargin = costed.length ? costed.reduce((s, e) => s + e.marginPct, 0) / costed.length : 0;
  const spend = getMonthlySpendSummary();

  let contentHtml = '';

  if (activeCostTab === 'summary') {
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

    contentHtml = `
      <div class="cost-kpi-grid">
        <div class="card cost-kpi"><strong>${avgMargin.toFixed(0)}%</strong><span>Margen prom.</span></div>
        <div class="card cost-kpi ${alerts.length ? 'is-warn' : ''}"><strong>${alerts.length}</strong><span>En alerta (&lt;60%)</span></div>
        <div class="card cost-kpi"><strong>${formatMoney(spend.totalSpend)}</strong><span>Compras reg.</span></div>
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
  } else if (activeCostTab === 'recipes') {
    const q = recipeSearch.trim().toLowerCase();
    const filtered = economics.filter((e) => {
      if (q && !e.name.toLowerCase().includes(q)) return false;
      if (recipeFilter === 'costed') return e.hasRecipe;
      if (recipeFilter === 'alert') return e.status === 'danger' || e.status === 'warn';
      if (recipeFilter === 'missing') return !e.hasRecipe;
      return true;
    });

    const cards = filtered.slice(0, 40).map((e) => `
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

    contentHtml = `
      <div class="cost-filter-bar">
        <button class="cost-filter-btn ${recipeFilter === 'all' ? 'is-active' : ''}" data-rc-filter="all" type="button">Todos (${MENU_PRODUCTS.length})</button>
        <button class="cost-filter-btn ${recipeFilter === 'costed' ? 'is-active' : ''}" data-rc-filter="costed" type="button">Costeados (${costed.length})</button>
        <button class="cost-filter-btn ${recipeFilter === 'alert' ? 'is-active' : ''}" data-rc-filter="alert" type="button">Alerta (${alerts.length})</button>
        <button class="cost-filter-btn ${recipeFilter === 'missing' ? 'is-active' : ''}" data-rc-filter="missing" type="button">Sin receta</button>
      </div>
      <input id="cost-recipe-search" class="input" type="search" placeholder="Buscar producto para ver o armar su receta..." value="${escapeHtml(recipeSearch)}" />
      <div class="admin-list">${cards || `<p class="muted" style="padding:12px;">Sin coincidencias.</p>`}</div>
    `;
  } else {
    const ingOpts = state.ingredients
      .map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.name)} (${escapeHtml(i.unit)})</option>`)
      .join('');
    const catOpts = INGREDIENT_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

    const ingRows = state.ingredients.map((ing) => {
      const unitCost = getIngredientUnitCost(ing);
      const prev = Number(ing.prevUnitCost || 0);
      let deltaHtml = '';
      if (prev > 0 && Math.abs(unitCost - prev) > 0.0001) {
        const pct = ((unitCost - prev) / prev) * 100;
        const up = pct > 0;
        deltaHtml = `<span class="cost-delta ${up ? 'is-up' : 'is-down'}">${up ? '▲' : '▼'} ${Math.abs(pct).toFixed(0)}%</span>`;
      }
      return `
        <div class="card ing-row">
          <div style="flex:1;min-width:140px;">
            <strong>${escapeHtml(ing.name)}</strong> ${deltaHtml}
            <div class="muted" style="font-size:0.74rem;">${escapeHtml(ing.category)} · ${ing.packQty} ${escapeHtml(ing.unit)} · ${formatMoney(unitCost)}/${escapeHtml(ing.unit)}</div>
          </div>
          <div class="admin-row-actions">
            <input class="price-inline-input" type="number" step="0.10" min="0.5" value="${ing.packPrice}" data-ing-price="${escapeHtml(ing.id)}" aria-label="Precio de ${escapeHtml(ing.name)}" />
            <button class="btn btn-soft btn-sm" type="button" data-save-ing="${escapeHtml(ing.id)}">OK</button>
          </div>
        </div>
      `;
    }).join('');

    const purchaseRows = state.purchases.slice(0, 12).map((p) => {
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

    contentHtml = `
      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:8px;">Registrar compra (recalcula toda tu carta)</h4>
        <form id="cost-purchase-form" class="cost-form-grid">
          <div class="field" style="grid-column:1/-1;">
            <label for="pur-ing">Insumo comprado</label>
            <select id="pur-ing" class="select">${ingOpts}</select>
          </div>
          <div class="field">
            <label for="pur-qty">Cantidad (g / ml / und)</label>
            <input id="pur-qty" class="input" type="number" step="0.5" min="1" placeholder="Ej. 1000" required />
          </div>
          <div class="field">
            <label for="pur-paid">Total pagado (S/)</label>
            <input id="pur-paid" class="input" type="number" step="0.10" min="0.5" placeholder="Ej. 82" required />
          </div>
          <div class="field" style="grid-column:1/-1;">
            <label for="pur-supplier">Proveedor / mercado (opcional)</label>
            <input id="pur-supplier" class="input" type="text" placeholder="Ej. Tostaduría / Metro / Mercado" />
          </div>
          <label class="option-row" style="grid-column:1/-1;padding:8px 10px;">
            <span class="option-row-left">
              <input id="pur-sync" type="checkbox" checked />
              <span style="font-size:0.8rem;">Actualizar costo del insumo y recalcular recetas</span>
            </span>
          </label>
          <button class="btn btn-primary btn-sm" type="submit" style="grid-column:1/-1;">Guardar compra</button>
        </form>
      </div>

      <div class="card" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <h4 style="color:var(--forest-900);">Historial de compras (${state.purchases.length})</h4>
          <button class="btn btn-outline btn-sm" type="button" id="cost-export-csv">Exportar CSV</button>
        </div>
        <div class="admin-list">${purchaseRows || `<p class="muted">Sin compras registradas.</p>`}</div>
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:8px;">Agregar nuevo insumo</h4>
        <form id="cost-new-ing-form" class="cost-form-grid">
          <div class="field" style="grid-column:1/-1;">
            <input id="ni-name" class="input" type="text" placeholder="Nombre del insumo (ej. Matcha en polvo)" required />
          </div>
          <select id="ni-cat" class="select">${catOpts}</select>
          <select id="ni-unit" class="select">
            <option value="g">Gramos (g)</option>
            <option value="ml">Mililitros (ml)</option>
            <option value="und">Unidades (und)</option>
          </select>
          <input id="ni-qty" class="input" type="number" step="0.5" min="1" placeholder="Cant. paquete" required />
          <input id="ni-price" class="input" type="number" step="0.10" min="0.5" placeholder="Precio S/" required />
          <button class="btn btn-soft btn-sm" type="submit" style="grid-column:1/-1;">+ Agregar insumo</button>
        </form>
      </div>

      <h4 style="color:var(--forest-900);">Catálogo de insumos (${state.ingredients.length})</h4>
      <div class="admin-list">${ingRows}</div>
    `;
  }

  container.innerHTML = `
    <div class="costing-shell">
      <div class="cost-subtabs" role="tablist">
        <button class="cost-subtab ${activeCostTab === 'summary' ? 'is-active' : ''}" data-cost-tab="summary" type="button">Resumen</button>
        <button class="cost-subtab ${activeCostTab === 'recipes' ? 'is-active' : ''}" data-cost-tab="recipes" type="button">Recetas</button>
        <button class="cost-subtab ${activeCostTab === 'purchases' ? 'is-active' : ''}" data-cost-tab="purchases" type="button">Compras / Insumos</button>
      </div>
      ${contentHtml}
      <div style="text-align:right;margin-top:4px;">
        <button class="btn btn-danger-soft btn-sm" type="button" id="cost-reset-demo">Restaurar datos demo de costeos</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-cost-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCostTab = btn.dataset.costTab;
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  container.querySelectorAll('[data-rc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      recipeFilter = btn.dataset.rcFilter;
      renderCostingView(container, { onMenuDataChanged });
    });
  });

  const searchInput = container.querySelector('#cost-recipe-search');
  searchInput?.addEventListener('input', (e) => {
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

  container.querySelector('#cost-purchase-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registerPurchase({
      ingredientId: container.querySelector('#pur-ing').value,
      qty: container.querySelector('#pur-qty').value,
      totalPaid: container.querySelector('#pur-paid').value,
      supplier: container.querySelector('#pur-supplier').value,
      syncCost: container.querySelector('#pur-sync').checked
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast(res.updatedCost ? 'Compra guardada y recetas recalculadas' : 'Compra registrada', 'success');
    renderCostingView(container, { onMenuDataChanged });
  });

  container.querySelector('#cost-new-ing-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addIngredient({
      name: container.querySelector('#ni-name').value,
      category: container.querySelector('#ni-cat').value,
      unit: container.querySelector('#ni-unit').value,
      packQty: container.querySelector('#ni-qty').value,
      packPrice: container.querySelector('#ni-price').value
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast('Insumo agregado al catálogo', 'success');
    renderCostingView(container, { onMenuDataChanged });
  });

  container.querySelectorAll('[data-save-ing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.saveIng;
      const val = container.querySelector(`[data-ing-price="${id}"]`)?.value;
      const res = updateIngredient(id, { packPrice: val });
      if (!res.ok) return showToast(res.error, 'danger');
      showToast('Insumo actualizado · Carta recalculada', 'success');
      renderCostingView(container, { onMenuDataChanged });
    });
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
