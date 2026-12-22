import {
  INGREDIENT_CATEGORIES,
  PACK_UNIT_OPTIONS,
  PORTION_PRESETS
} from '../data/costing-defaults.js';
import { MENU_PRODUCTS } from '../data/menu-catalog.js';
import {
  addIngredient,
  computeRecipeCost,
  convertPackToBase,
  getCostingState,
  getIngredientById,
  getIngredientUnitCost,
  getRecipe,
  saveRecipe
} from '../services/costing-service.js';
import { getEffectivePrice } from '../services/data-service.js';
import { formatMoney } from '../services/whatsapp-service.js';
import { escapeHtml, showToast } from './ui-feedback.js';

function buildGroupedIngredientOptions(ingredients, selectedId) {
  const byCat = {};
  INGREDIENT_CATEGORIES.forEach((cat) => { byCat[cat] = []; });
  ingredients.forEach((item) => {
    const cat = byCat[item.category] ? item.category : 'Otros';
    byCat[cat].push(item);
  });

  return INGREDIENT_CATEGORIES
    .filter((cat) => byCat[cat].length > 0)
    .map((cat) => {
      const opts = byCat[cat]
        .map(
          (item) =>
            `<option value="${escapeHtml(item.id)}" ${item.id === selectedId ? 'selected' : ''}>${escapeHtml(item.name)} (${escapeHtml(item.unit)})</option>`
        )
        .join('');
      return `<optgroup label="${escapeHtml(cat)}">${opts}</optgroup>`;
    })
    .join('');
}

function formatUnitMoney(amount) {
  return `S/ ${Number(amount || 0).toFixed(3)}`;
}

function buildQuickIngPreview(qty, packUnit, price) {
  const numPrice = Number(price);
  const converted = convertPackToBase(qty, packUnit);
  if (!Number.isFinite(numPrice) || numPrice <= 0 || converted.baseQty <= 0) {
    return 'Escribe cantidad y precio para ver el costo unitario.';
  }
  const unitCost = numPrice / converted.baseQty;
  const sampleQty = converted.baseUnit === 'und' ? 1 : (converted.baseUnit === 'g' ? 18 : 180);
  return `${qty} ${packUnit} = ${converted.baseQty} ${converted.baseUnit} · ${formatUnitMoney(unitCost)}/${converted.baseUnit} (ej. ${sampleQty} ${converted.baseUnit} = ${formatMoney(unitCost * sampleQty)})`;
}

export function openRecipeEditorModal(product, { onSaved }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const workingLines = getRecipe(product.id);
  const currentPrice = getEffectivePrice(product);
  let showQuickIngForm = false;

  const renderModal = () => {
    const state = getCostingState();
    const totalCost = computeRecipeCost(workingLines);
    const profit = currentPrice - totalCost;
    const marginPct = currentPrice > 0 && workingLines.length ? (profit / currentPrice) * 100 : 0;
    const suggested = workingLines.length ? Math.ceil((totalCost / 0.35) * 2) / 2 : currentPrice;

    const copyCandidates = MENU_PRODUCTS.filter(
      (p) => p.id !== product.id && Array.isArray(state.recipes[p.id]) && state.recipes[p.id].length > 0
    );
    const copyOptions = copyCandidates
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${state.recipes[p.id].length} ins.)</option>`)
      .join('');

    const catOpts = INGREDIENT_CATEGORIES
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');
    const packUnitOpts = PACK_UNIT_OPTIONS
      .map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.label)}</option>`)
      .join('');

    const lineRows = workingLines
      .map((line, idx) => {
        const ing = getIngredientById(line.ingredientId);
        const unit = ing?.unit || 'und';
        const lineCost = getIngredientUnitCost(ing) * Number(line.qty || 0);
        const presets = PORTION_PRESETS[unit] || PORTION_PRESETS.und;
        const chipsHtml = presets
          .map(
            (val) =>
              `<button class="portion-chip ${Number(line.qty) === val ? 'is-active' : ''}" type="button" data-rl-chip="${idx}" data-chip-val="${val}">${val}${escapeHtml(unit)}</button>`
          )
          .join('');

        return `
          <div class="recipe-line-card">
            <div class="recipe-line-row">
              <select class="select" data-rl-ing="${idx}" aria-label="Ingrediente">${buildGroupedIngredientOptions(state.ingredients, line.ingredientId)}</select>
              <input class="input" type="number" step="0.5" min="0.1" value="${line.qty}" data-rl-qty="${idx}" aria-label="Cantidad" />
              <span class="recipe-line-cost">${formatMoney(lineCost)}</span>
              <button class="btn btn-danger-soft btn-sm" type="button" data-rl-del="${idx}" aria-label="Quitar">&times;</button>
            </div>
            <div class="portion-chips-row">
              <span class="portion-unit-label">Rápido (${escapeHtml(unit)}):</span>
              ${chipsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    const quickFormHtml = showQuickIngForm
      ? `
        <div class="quick-ing-box">
          <div class="quick-ing-head">
            <strong>Crear insumo nuevo sin salir</strong>
            <button class="btn btn-soft btn-sm" type="button" id="qi-close">Cerrar</button>
          </div>
          <div class="cost-form-grid">
            <input id="qi-name" class="input" type="text" placeholder="Ej. Agua tónica, Pan molde, Palta..." style="grid-column:1/-1;" />
            <select id="qi-cat" class="select">${catOpts}</select>
            <select id="qi-pack-unit" class="select">${packUnitOpts}</select>
            <input id="qi-qty" class="input" type="number" step="0.1" min="0.1" placeholder="Cant. paquete (ej. 1)" />
            <input id="qi-price" class="input" type="number" step="0.10" min="0.1" placeholder="Precio S/ (ej. 12)" />
            <div id="qi-preview" class="unit-preview-box" style="grid-column:1/-1;">Escribe cantidad y precio para ver el costo unitario.</div>
            <button class="btn btn-accent btn-sm" type="button" id="qi-create-btn" style="grid-column:1/-1;">Guardar y agregar a esta receta</button>
          </div>
        </div>
      `
      : '';

    modalRoot.innerHTML = `
      <div class="overlay" id="recipe-modal-overlay">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Editar receta">
          <div class="sheet-head">
            <div>
              <h3>Receta: ${escapeHtml(product.name)}</h3>
              <p class="muted" style="font-size:0.78rem;">Precio actual en carta: <strong>${formatMoney(currentPrice)}</strong> · Regla: 1 porción</p>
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

            ${copyCandidates.length
              ? `
                <div class="copy-recipe-bar">
                  <select id="rm-copy-source" class="select" aria-label="Copiar receta de otro producto">
                    <option value="">Copiar receta de...</option>
                    ${copyOptions}
                  </select>
                  <button class="btn btn-soft btn-sm" type="button" id="rm-copy-btn">Copiar</button>
                </div>
              `
              : ''
            }

            <div class="recipe-lines-list">
              ${lineRows || `<p class="muted" style="font-size:0.82rem;text-align:center;padding:12px;">Agrega ingredientes o copia una receta parecida para avanzar rápido.</p>`}
            </div>

            <div class="recipe-modal-actions-row">
              <button class="btn btn-soft btn-sm" type="button" id="rm-add-line" style="flex:1;">+ Agregar ingrediente</button>
              <button class="btn btn-outline btn-sm" type="button" id="rm-toggle-quick" style="flex:1;">+ Insumo rápido</button>
            </div>

            ${quickFormHtml}
          </div>
          <div class="sheet-foot" style="display:flex;gap:8px;">
            <button class="btn btn-outline" type="button" data-rm-close style="flex:1;">Cancelar</button>
            <button class="btn btn-primary" type="button" id="rm-save-btn" style="flex:1.4;">Guardar receta</button>
          </div>
        </div>
      </div>
    `;

    const overlay = modalRoot.querySelector('#recipe-modal-overlay');
    const updateQiPreview = () => {
      const box = modalRoot.querySelector('#qi-preview');
      if (!box) return;
      box.textContent = buildQuickIngPreview(
        modalRoot.querySelector('#qi-qty')?.value,
        modalRoot.querySelector('#qi-pack-unit')?.value,
        modalRoot.querySelector('#qi-price')?.value
      );
    };

    modalRoot.querySelectorAll('#qi-qty, #qi-pack-unit, #qi-price').forEach((el) => {
      el.addEventListener('input', updateQiPreview);
      el.addEventListener('change', updateQiPreview);
    });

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

      const chip = e.target.closest('[data-rl-chip]');
      if (chip) {
        const idx = Number(chip.dataset.rlChip);
        const val = Number(chip.dataset.chipVal);
        if (workingLines[idx] && Number.isFinite(val)) {
          workingLines[idx].qty = val;
          renderModal();
        }
        return;
      }

      if (e.target.closest('#rm-copy-btn')) {
        const srcId = modalRoot.querySelector('#rm-copy-source')?.value;
        if (!srcId) return showToast('Elige un producto para copiar su receta', 'danger');
        const srcLines = getRecipe(srcId);
        if (!srcLines.length) return showToast('Ese producto aún no tiene receta', 'danger');
        workingLines.splice(0, workingLines.length, ...srcLines);
        showToast('Receta copiada · ajusta las cantidades', 'success');
        renderModal();
        return;
      }

      if (e.target.closest('#rm-add-line')) {
        const first = state.ingredients[0];
        if (!first) {
          showQuickIngForm = true;
          showToast('Primero crea tu primer insumo aquí mismo');
          renderModal();
          return;
        }
        workingLines.push({
          ingredientId: first.id,
          qty: first.unit === 'und' ? 1 : (first.unit === 'g' ? 18 : 180)
        });
        renderModal();
        return;
      }

      if (e.target.closest('#rm-toggle-quick')) {
        showQuickIngForm = !showQuickIngForm;
        renderModal();
        return;
      }

      if (e.target.closest('#qi-close')) {
        showQuickIngForm = false;
        renderModal();
        return;
      }

      if (e.target.closest('#qi-create-btn')) {
        const res = addIngredient({
          name: modalRoot.querySelector('#qi-name')?.value,
          category: modalRoot.querySelector('#qi-cat')?.value,
          packUnit: modalRoot.querySelector('#qi-pack-unit')?.value,
          packQty: modalRoot.querySelector('#qi-qty')?.value,
          packPrice: modalRoot.querySelector('#qi-price')?.value
        });
        if (!res.ok) return showToast(res.error, 'danger');
        const ing = res.ingredient;
        workingLines.push({
          ingredientId: ing.id,
          qty: ing.unit === 'und' ? 1 : (ing.unit === 'g' ? 18 : 180)
        });
        showQuickIngForm = false;
        showToast(`"${ing.name}" creado y agregado a la receta`, 'success');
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
        const idx = Number(sel.dataset.rlIng);
        workingLines[idx].ingredientId = sel.value;
        const ing = getIngredientById(sel.value);
        if (ing) {
          workingLines[idx].qty = ing.unit === 'und' ? 1 : (ing.unit === 'g' ? 18 : 180);
        }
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
