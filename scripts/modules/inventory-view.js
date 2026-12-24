import {
  INGREDIENT_CATEGORIES,
  PACK_UNIT_OPTIONS,
  UNIT_GUIDE_ITEMS
} from '../data/costing-defaults.js';
import {
  addIngredient,
  adjustIngredientStock,
  clearCostingData,
  convertPackToBase,
  deleteIngredient,
  exportCostingBackupJson,
  getCostingState,
  getIngredientById,
  getIngredientUnitCost,
  getInventorySummary,
  importCostingBackupJson,
  updateIngredient
} from '../services/costing-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { escapeHtml, showConfirmModal, showToast } from './ui-feedback.js';

let invCategoryFilter = 'all';
let invSearch = '';
let guideOpen = false;

function formatStock(qty, unit) {
  const num = Number(qty || 0);
  if (unit === 'g' && num >= 1000) return `${num.toFixed(0)} g (${(num / 1000).toFixed(2)} kg)`;
  if (unit === 'ml' && num >= 1000) return `${num.toFixed(0)} ml (${(num / 1000).toFixed(2)} L)`;
  return `${Number.isInteger(num) ? num : num.toFixed(1)} ${unit}`;
}

function formatUnitMoney(amount) {
  return `S/ ${Number(amount || 0).toFixed(3)}`;
}

function buildUnitPreviewText(qty, packUnit, price) {
  const numPrice = Number(price);
  const converted = convertPackToBase(qty, packUnit);
  if (!Number.isFinite(numPrice) || numPrice <= 0 || converted.baseQty <= 0) {
    return 'Vista previa: elige cantidad, unidad y precio para calcular el costo real.';
  }
  const unitCost = numPrice / converted.baseQty;
  const sampleQty = converted.baseUnit === 'und' ? 1 : (converted.baseUnit === 'g' ? 18 : 180);
  return `${qty} ${packUnit} = ${converted.baseQty} ${converted.baseUnit} · Sale ${formatUnitMoney(unitCost)} / ${converted.baseUnit} (ej. ${sampleQty} ${converted.baseUnit} = ${formatMoney(unitCost * sampleQty)})`;
}

function downloadJsonFile(filename, jsonString) {
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function openEditIngredientModal(ing, { onSaved }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !ing) return;

  const catOpts = INGREDIENT_CATEGORIES
    .map((c) => `<option value="${escapeHtml(c)}" ${c === ing.category ? 'selected' : ''}>${escapeHtml(c)}</option>`)
    .join('');

  modalRoot.innerHTML = `
    <div class="overlay" id="ing-edit-overlay">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="Editar insumo">
        <div class="sheet-head">
          <div>
            <h3>Editar insumo</h3>
            <p class="muted" style="font-size:0.78rem;">Unidad base: <strong>${escapeHtml(ing.unit)}</strong> · Costo actual: ${formatUnitMoney(getIngredientUnitCost(ing))}/${escapeHtml(ing.unit)}</p>
          </div>
          <button class="sheet-close" type="button" data-ie-close aria-label="Cerrar">&times;</button>
        </div>
        <div class="sheet-body">
          <div class="cost-form-grid">
            <div class="field" style="grid-column:1/-1;">
              <label for="ie-name">Nombre</label>
              <input id="ie-name" class="input" type="text" value="${escapeHtml(ing.name)}" />
            </div>
            <div class="field">
              <label for="ie-cat">Categoría</label>
              <select id="ie-cat" class="select">${catOpts}</select>
            </div>
            <div class="field">
              <label for="ie-unit">Unidad base</label>
              <select id="ie-unit" class="select">
                <option value="g" ${ing.unit === 'g' ? 'selected' : ''}>Gramos (g)</option>
                <option value="ml" ${ing.unit === 'ml' ? 'selected' : ''}>Mililitros (ml)</option>
                <option value="und" ${ing.unit === 'und' ? 'selected' : ''}>Unidades (und)</option>
              </select>
            </div>
            <div class="field">
              <label for="ie-pack-qty">Cant. compra (${escapeHtml(ing.unit)})</label>
              <input id="ie-pack-qty" class="input" type="number" step="0.5" min="0.5" value="${ing.packQty}" />
            </div>
            <div class="field">
              <label for="ie-pack-price">Precio paquete (S/)</label>
              <input id="ie-pack-price" class="input" type="number" step="0.10" min="0.1" value="${ing.packPrice}" />
            </div>
            <div class="field">
              <label for="ie-stock">Stock actual (${escapeHtml(ing.unit)})</label>
              <input id="ie-stock" class="input" type="number" step="1" min="0" value="${ing.stock || 0}" />
            </div>
            <div class="field">
              <label for="ie-min-stock">Alerta stock mínimo</label>
              <input id="ie-min-stock" class="input" type="number" step="1" min="0" value="${ing.minStock || 0}" />
            </div>
          </div>
          <div style="margin-top:14px;border-top:1px dashed var(--line);padding-top:12px;">
            <button class="btn btn-danger-soft btn-sm" type="button" id="ie-delete-btn">Eliminar este insumo</button>
          </div>
        </div>
        <div class="sheet-foot" style="display:flex;gap:8px;">
          <button class="btn btn-outline" type="button" data-ie-close style="flex:1;">Cancelar</button>
          <button class="btn btn-primary" type="button" id="ie-save-btn" style="flex:1.4;">Guardar cambios</button>
        </div>
      </div>
    </div>
  `;

  const overlay = modalRoot.querySelector('#ing-edit-overlay');
  overlay?.addEventListener('click', async (e) => {
    if (e.target === overlay || e.target.closest('[data-ie-close]')) {
      modalRoot.innerHTML = '';
      return;
    }

    if (e.target.closest('#ie-save-btn')) {
      const res = updateIngredient(ing.id, {
        name: modalRoot.querySelector('#ie-name').value,
        category: modalRoot.querySelector('#ie-cat').value,
        unit: modalRoot.querySelector('#ie-unit').value,
        packQty: modalRoot.querySelector('#ie-pack-qty').value,
        packPrice: modalRoot.querySelector('#ie-pack-price').value,
        stock: modalRoot.querySelector('#ie-stock').value,
        minStock: modalRoot.querySelector('#ie-min-stock').value
      });
      if (!res.ok) return showToast(res.error, 'danger');
      modalRoot.innerHTML = '';
      showToast('Insumo actualizado · Carta recalculada', 'success');
      onSaved();
      return;
    }

    if (e.target.closest('#ie-delete-btn')) {
      const ok = await showConfirmModal({
        title: 'Eliminar insumo',
        message: `¿Eliminar "${ing.name}"? También se quitará de las recetas donde aparezca.`,
        confirmText: 'Sí, eliminar',
        danger: true
      });
      if (!ok) return;
      deleteIngredient(ing.id);
      modalRoot.innerHTML = '';
      showToast('Insumo eliminado');
      onSaved();
    }
  });
}

export function renderInventoryView(container, { onChanged }) {
  if (!container) return;

  const state = getCostingState();
  const invSummary = getInventorySummary();
  const catOpts = INGREDIENT_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  const packUnitOpts = PACK_UNIT_OPTIONS.map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.label)}</option>`).join('');

  const guideHtml = UNIT_GUIDE_ITEMS.map(
    (item) => `
      <div class="guide-item tone-${escapeHtml(item.tone)}">
        <span class="guide-badge">${escapeHtml(item.badge)}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.body)}</p>
      </div>
    `
  ).join('');

  const q = invSearch.trim().toLowerCase();
  const filtered = state.ingredients.filter((ing) => {
    if (invCategoryFilter === 'low') return ing.minStock > 0 && ing.stock <= ing.minStock;
    if (invCategoryFilter !== 'all' && ing.category !== invCategoryFilter) return false;
    if (q && !ing.name.toLowerCase().includes(q)) return false;
    return true;
  });

  const ingRows = filtered.map((ing) => {
    const unitCost = getIngredientUnitCost(ing);
    const prev = Number(ing.prevUnitCost || 0);
    let deltaHtml = '';
    if (prev > 0 && Math.abs(unitCost - prev) > 0.0001) {
      const pct = ((unitCost - prev) / prev) * 100;
      const up = pct > 0;
      deltaHtml = `<span class="cost-delta ${up ? 'is-up' : 'is-down'}">${up ? '▲' : '▼'} ${Math.abs(pct).toFixed(0)}%</span>`;
    }
    const isLow = ing.minStock > 0 && ing.stock <= ing.minStock;
    const step = ing.unit === 'und' ? 1 : 100;

    return `
      <div class="card ing-card ${isLow ? 'is-low-stock' : ''}">
        <div class="ing-card-top">
          <div style="flex:1;min-width:150px;">
            <strong>${escapeHtml(ing.name)}</strong> ${deltaHtml}
            ${isLow ? `<span class="low-stock-pill">Stock bajo</span>` : ''}
            <div class="muted" style="font-size:0.74rem;">
              ${escapeHtml(ing.category)} · ${ing.packQty} ${escapeHtml(ing.unit)} por <strong>${formatMoney(ing.packPrice)}</strong> · ${formatUnitMoney(unitCost)}/${escapeHtml(ing.unit)}
            </div>
          </div>
          <button class="btn btn-outline btn-sm" type="button" data-inv-edit="${escapeHtml(ing.id)}">Editar</button>
        </div>
        <div class="ing-stock-bar">
          <span class="muted" style="font-size:0.74rem;">Stock: <strong>${formatStock(ing.stock, ing.unit)}</strong></span>
          <div class="stock-controls">
            <button class="stock-step-btn" type="button" data-inv-delta="${escapeHtml(ing.id)}" data-delta="${-step}" aria-label="Restar">−${step}</button>
            <input class="stock-inline-input" type="number" step="1" min="0" value="${ing.stock || 0}" data-inv-stock="${escapeHtml(ing.id)}" aria-label="Stock de ${escapeHtml(ing.name)}" />
            <button class="stock-step-btn" type="button" data-inv-delta="${escapeHtml(ing.id)}" data-delta="${step}" aria-label="Sumar">+${step}</button>
            <button class="btn btn-soft btn-sm" type="button" data-inv-save-stock="${escapeHtml(ing.id)}">OK</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const catFiltersHtml = INGREDIENT_CATEGORIES
    .map(
      (cat) =>
        `<button class="cost-filter-btn ${invCategoryFilter === cat ? 'is-active' : ''}" data-inv-cat="${escapeHtml(cat)}" type="button">${escapeHtml(cat)}</button>`
    )
    .join('');

  container.innerHTML = `
    <div class="costing-shell">
      <div class="card guide-card">
        <button class="guide-toggle-btn" type="button" id="inv-guide-toggle">
          <span><strong>¿Cómo medir cada insumo?</strong> (Guía rápida: g / ml / und)</span>
          <span>${guideOpen ? 'Ocultar ▲' : 'Ver guía ▼'}</span>
        </button>
        ${guideOpen ? `<div class="guide-grid">${guideHtml}</div>` : ''}
      </div>

      <div class="inv-kpi-strip">
        <div class="card cost-kpi"><strong>${formatMoney(invSummary.totalValue)}</strong><span>Valor inventario</span></div>
        <div class="card cost-kpi"><strong>${invSummary.totalIngredients}</strong><span>Insumos reg.</span></div>
        <div class="card cost-kpi ${invSummary.lowStockCount ? 'is-warn' : ''}"><strong>${invSummary.lowStockCount}</strong><span>Stock bajo</span></div>
      </div>

      <div class="card" style="padding:14px;">
        <h4 style="color:var(--forest-900);margin-bottom:8px;">+ Agregar insumo (con conversor automático)</h4>
        <form id="inv-new-ing-form" class="cost-form-grid">
          <input id="inv-ni-name" class="input" type="text" placeholder="Nombre tal como lo compras (ej. Pan de molde, Leche entera)" style="grid-column:1/-1;" required />
          <select id="inv-ni-cat" class="select">${catOpts}</select>
          <select id="inv-ni-unit" class="select">${packUnitOpts}</select>
          <div class="field">
            <label for="inv-ni-qty">Cantidad del paquete</label>
            <input id="inv-ni-qty" class="input" type="number" step="0.1" min="0.1" placeholder="Ej. 1 o 12" required />
          </div>
          <div class="field">
            <label for="inv-ni-price">Precio pagado (S/)</label>
            <input id="inv-ni-price" class="input" type="number" step="0.10" min="0.1" placeholder="Ej. 78" required />
          </div>
          <div class="field" style="grid-column:1/-1;">
            <label for="inv-ni-stock">Stock actual (opcional, misma unidad elegida arriba)</label>
            <input id="inv-ni-stock" class="input" type="number" step="0.5" min="0" placeholder="Ej. 2 si hoy tienes 2 paquetes/kg/L" />
          </div>
          <div id="inv-ni-preview" class="unit-preview-box" style="grid-column:1/-1;">
            Vista previa: elige cantidad, unidad y precio para calcular el costo real.
          </div>
          <button class="btn btn-primary btn-sm" type="submit" style="grid-column:1/-1;">+ Guardar insumo en inventario</button>
        </form>
      </div>

      <div class="card backup-bar">
        <div>
          <strong style="color:var(--forest-900);font-size:0.84rem;">Respaldo de hoy (JSON)</strong>
          <div class="muted" style="font-size:0.72rem;">Guarda una copia de todo lo que carguen en la reunión.</div>
        </div>
        <div class="backup-bar-actions">
          <button class="btn btn-soft btn-sm" type="button" id="inv-export-json">Exportar .json</button>
          <button class="btn btn-outline btn-sm" type="button" id="inv-import-btn">Importar</button>
          <input id="inv-import-file" type="file" accept="application/json,.json" hidden />
          <button class="btn btn-danger-soft btn-sm" type="button" id="inv-clear-all">Empezar en blanco</button>
        </div>
      </div>

      <div class="cost-filter-bar">
        <button class="cost-filter-btn ${invCategoryFilter === 'all' ? 'is-active' : ''}" data-inv-cat="all" type="button">Todos (${state.ingredients.length})</button>
        <button class="cost-filter-btn ${invCategoryFilter === 'low' ? 'is-active' : ''}" data-inv-cat="low" type="button">Stock bajo (${invSummary.lowStockCount})</button>
        ${catFiltersHtml}
      </div>

      <input id="inv-search-input" class="input" type="search" placeholder="Buscar insumo en inventario..." value="${escapeHtml(invSearch)}" />

      <div class="admin-list">
        ${ingRows || `<p class="muted" style="text-align:center;padding:16px;">No hay insumos en esta vista. Agrega el primero arriba.</p>`}
      </div>
    </div>
  `;

  container.querySelector('#inv-guide-toggle')?.addEventListener('click', () => {
    guideOpen = !guideOpen;
    renderInventoryView(container, { onChanged });
  });

  const updatePreview = () => {
    const box = container.querySelector('#inv-ni-preview');
    if (!box) return;
    box.textContent = buildUnitPreviewText(
      container.querySelector('#inv-ni-qty')?.value,
      container.querySelector('#inv-ni-unit')?.value,
      container.querySelector('#inv-ni-price')?.value
    );
  };
  container.querySelectorAll('#inv-ni-qty, #inv-ni-unit, #inv-ni-price').forEach((el) => {
    el.addEventListener('input', updatePreview);
    el.addEventListener('change', updatePreview);
  });

  container.querySelector('#inv-new-ing-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addIngredient({
      name: container.querySelector('#inv-ni-name').value,
      category: container.querySelector('#inv-ni-cat').value,
      packUnit: container.querySelector('#inv-ni-unit').value,
      packQty: container.querySelector('#inv-ni-qty').value,
      packPrice: container.querySelector('#inv-ni-price').value,
      stock: container.querySelector('#inv-ni-stock').value || 0,
      stockInPackUnit: true
    });
    if (!res.ok) return showToast(res.error, 'danger');
    showToast(`"${res.ingredient.name}" guardado en inventario`, 'success');
    onChanged();
  });

  container.querySelectorAll('[data-inv-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      invCategoryFilter = btn.dataset.invCat;
      renderInventoryView(container, { onChanged });
    });
  });

  container.querySelector('#inv-search-input')?.addEventListener('input', (e) => {
    invSearch = e.target.value;
    renderInventoryView(container, { onChanged });
    const next = container.querySelector('#inv-search-input');
    if (next) {
      next.focus();
      next.setSelectionRange(invSearch.length, invSearch.length);
    }
  });

  container.querySelectorAll('[data-inv-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = adjustIngredientStock(btn.dataset.invDelta, Number(btn.dataset.delta));
      if (res.ok) onChanged();
    });
  });

  container.querySelectorAll('[data-inv-save-stock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.invSaveStock;
      const val = container.querySelector(`[data-inv-stock="${id}"]`)?.value;
      const res = updateIngredient(id, { stock: val });
      if (!res.ok) return showToast(res.error, 'danger');
      showToast('Stock actualizado', 'success');
      onChanged();
    });
  });

  container.querySelectorAll('[data-inv-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ing = getIngredientById(btn.dataset.invEdit);
      if (ing) openEditIngredientModal(ing, { onSaved: onChanged });
    });
  });

  container.querySelector('#inv-export-json')?.addEventListener('click', () => {
    const json = exportCostingBackupJson();
    downloadJsonFile(`respaldo-costeos-ramos-${new Date().toISOString().slice(0, 10)}.json`, json);
    showToast('Respaldo JSON descargado', 'success');
  });

  container.querySelector('#inv-import-btn')?.addEventListener('click', () => {
    container.querySelector('#inv-import-file')?.click();
  });

  container.querySelector('#inv-import-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importCostingBackupJson(String(reader.result || ''));
      if (!res.ok) return showToast(res.error, 'danger');
      showToast(`Importado: ${res.counts.ingredients} insumos · ${res.counts.recipes} recetas`, 'success');
      onChanged();
    };
    reader.readAsText(file);
  });

  container.querySelector('#inv-clear-all')?.addEventListener('click', async () => {
    const ok = await showConfirmModal({
      title: 'Empezar inventario en blanco',
      message: "Se borrarán los insumos, recetas y compras demo para cargar solo los datos reales de Ramo's Coffee. Tip: exporta un respaldo .json antes si tienes dudas.",
      confirmText: 'Sí, dejar en blanco',
      danger: true
    });
    if (!ok) return;
    clearCostingData();
    showToast('Inventario listo en blanco para cargar datos reales', 'success');
    onChanged();
  });
}
