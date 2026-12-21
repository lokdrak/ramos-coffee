import {
  DEFAULT_INGREDIENTS,
  DEFAULT_PURCHASES,
  DEFAULT_RECIPES,
  INGREDIENT_CATEGORIES
} from '../data/costing-defaults.js';

const COSTING_STORAGE_KEY = 'ramos_coffee_costing_v1';
const PEDIDOS_YA_COMMISSION = 0.28;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function defaultState() {
  return {
    ingredients: clone(DEFAULT_INGREDIENTS),
    recipes: clone(DEFAULT_RECIPES),
    purchases: clone(DEFAULT_PURCHASES),
    targetMarginPct: 65
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(COSTING_STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ingredients: Array.isArray(parsed.ingredients) && parsed.ingredients.length ? parsed.ingredients : clone(DEFAULT_INGREDIENTS),
      recipes: parsed.recipes && typeof parsed.recipes === 'object' ? parsed.recipes : clone(DEFAULT_RECIPES),
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : clone(DEFAULT_PURCHASES),
      targetMarginPct: Number.isFinite(Number(parsed.targetMarginPct)) ? Number(parsed.targetMarginPct) : 65
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();

function persist() {
  try {
    localStorage.setItem(COSTING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback silencioso si el almacenamiento está restringido
  }
}

export function getCostingState() {
  return clone(state);
}

export function resetCostingDemo() {
  state = defaultState();
  persist();
  return getCostingState();
}

export function getIngredientUnitCost(ing) {
  if (!ing) return 0;
  const qty = Number(ing.packQty);
  const price = Number(ing.packPrice);
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) return 0;
  return price / qty;
}

export function getIngredientById(id) {
  return state.ingredients.find((i) => i.id === id) || null;
}

export function addIngredient({ name, category, packPrice, packQty, unit }) {
  const cleanName = String(name || '').trim();
  const price = Number(packPrice);
  const qty = Number(packQty);
  if (cleanName.length < 2) return { ok: false, error: 'Escribe el nombre del insumo.' };
  if (!Number.isFinite(price) || price <= 0) return { ok: false, error: 'Ingresa un precio de compra válido.' };
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Ingresa una cantidad válida.' };

  const newIng = {
    id: `ing-${Date.now()}`,
    name: cleanName,
    category: INGREDIENT_CATEGORIES.includes(category) ? category : 'Otros',
    packPrice: Number(price.toFixed(2)),
    packQty: Number(qty),
    unit: ['g', 'ml', 'und'].includes(unit) ? unit : 'und'
  };
  state.ingredients.unshift(newIng);
  persist();
  return { ok: true, ingredient: clone(newIng) };
}

export function updateIngredient(id, patch = {}) {
  const ing = state.ingredients.find((i) => i.id === id);
  if (!ing) return { ok: false, error: 'Insumo no encontrado.' };

  const oldUnitCost = getIngredientUnitCost(ing);

  if (patch.name !== undefined && String(patch.name).trim().length >= 2) {
    ing.name = String(patch.name).trim();
  }
  if (patch.category && INGREDIENT_CATEGORIES.includes(patch.category)) {
    ing.category = patch.category;
  }
  if (patch.packPrice !== undefined) {
    const p = Number(patch.packPrice);
    if (!Number.isFinite(p) || p <= 0) return { ok: false, error: 'Precio inválido.' };
    ing.packPrice = Number(p.toFixed(2));
  }
  if (patch.packQty !== undefined) {
    const q = Number(patch.packQty);
    if (!Number.isFinite(q) || q <= 0) return { ok: false, error: 'Cantidad inválida.' };
    ing.packQty = Number(q);
  }
  if (patch.unit && ['g', 'ml', 'und'].includes(patch.unit)) {
    ing.unit = patch.unit;
  }

  const newUnitCost = getIngredientUnitCost(ing);
  if (Math.abs(newUnitCost - oldUnitCost) > 0.0001) {
    ing.prevUnitCost = oldUnitCost;
  }

  persist();
  return { ok: true, ingredient: clone(ing) };
}

export function deleteIngredient(id) {
  const before = state.ingredients.length;
  state.ingredients = state.ingredients.filter((i) => i.id !== id);
  if (state.ingredients.length === before) return { ok: false, error: 'Insumo no encontrado.' };

  Object.keys(state.recipes).forEach((pid) => {
    state.recipes[pid] = (state.recipes[pid] || []).filter((line) => line.ingredientId !== id);
    if (!state.recipes[pid].length) delete state.recipes[pid];
  });
  persist();
  return { ok: true };
}

export function getRecipe(productId) {
  return clone(state.recipes[productId] || []);
}

export function saveRecipe(productId, lines) {
  const clean = (lines || [])
    .map((l) => ({
      ingredientId: String(l.ingredientId || ''),
      qty: Number(l.qty)
    }))
    .filter((l) => l.ingredientId && Number.isFinite(l.qty) && l.qty > 0);

  if (!clean.length) {
    delete state.recipes[productId];
  } else {
    state.recipes[productId] = clean;
  }
  persist();
  return { ok: true, lines: clone(clean) };
}

export function computeRecipeCost(lines) {
  return (lines || []).reduce((sum, line) => {
    const ing = getIngredientById(line.ingredientId);
    return sum + getIngredientUnitCost(ing) * Number(line.qty || 0);
  }, 0);
}

export function computeProductEconomics(product, effectivePrice, targetMarginPct = state.targetMarginPct || 65) {
  const lines = state.recipes[product.id] || [];
  const price = Number(effectivePrice ?? product.price ?? 0);
  const hasRecipe = lines.length > 0;
  const cost = hasRecipe ? computeRecipeCost(lines) : 0;
  const profit = price - cost;
  const marginPct = hasRecipe && price > 0 ? (profit / price) * 100 : 0;

  let status = 'none';
  if (hasRecipe) {
    if (marginPct >= 60) status = 'ok';
    else if (marginPct >= 45) status = 'warn';
    else status = 'danger';
  }

  const ratio = 1 - Math.min(0.85, Math.max(0.2, targetMarginPct / 100));
  const suggestedRaw = hasRecipe ? cost / ratio : price;
  const suggestedPrice = hasRecipe ? Math.ceil(suggestedRaw * 2) / 2 : price;

  const pedidosYaNet = price * (1 - PEDIDOS_YA_COMMISSION);
  const pedidosYaProfit = pedidosYaNet - cost;
  const pedidosYaMarginPct = hasRecipe && price > 0 ? (pedidosYaProfit / price) * 100 : 0;

  return {
    productId: product.id,
    name: product.name,
    category: product.category,
    hasRecipe,
    linesCount: lines.length,
    cost: Number(cost.toFixed(2)),
    price: Number(price.toFixed(2)),
    profit: Number(profit.toFixed(2)),
    marginPct: Number(marginPct.toFixed(1)),
    status,
    suggestedPrice: Number(suggestedPrice.toFixed(2)),
    pedidosYaNet: Number(pedidosYaNet.toFixed(2)),
    pedidosYaProfit: Number(pedidosYaProfit.toFixed(2)),
    pedidosYaMarginPct: Number(pedidosYaMarginPct.toFixed(1))
  };
}

export function registerPurchase({ date, ingredientId, qty, totalPaid, supplier, note, syncCost = true }) {
  const ing = getIngredientById(ingredientId);
  if (!ing) return { ok: false, error: 'Selecciona un insumo válido.' };
  const parsedQty = Number(qty);
  const parsedPaid = Number(totalPaid);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) return { ok: false, error: 'Ingresa una cantidad válida.' };
  if (!Number.isFinite(parsedPaid) || parsedPaid <= 0) return { ok: false, error: 'Ingresa el monto pagado en S/.' };

  const purchase = {
    id: `pur-${Date.now()}`,
    date: date || new Date().toISOString().slice(0, 10),
    ingredientId,
    qty: parsedQty,
    totalPaid: Number(parsedPaid.toFixed(2)),
    supplier: String(supplier || '').trim() || 'Proveedor local',
    note: String(note || '').trim()
  };
  state.purchases.unshift(purchase);

  let updatedCost = false;
  if (syncCost) {
    const oldUnit = getIngredientUnitCost(ing);
    const newUnit = parsedPaid / parsedQty;
    if (Math.abs(newUnit - oldUnit) > 0.0001) {
      ing.prevUnitCost = oldUnit;
    }
    ing.packPrice = Number(parsedPaid.toFixed(2));
    ing.packQty = parsedQty;
    updatedCost = true;
  }

  persist();
  return { ok: true, purchase: clone(purchase), updatedCost };
}

export function deletePurchase(id) {
  const before = state.purchases.length;
  state.purchases = state.purchases.filter((p) => p.id !== id);
  if (state.purchases.length === before) return { ok: false };
  persist();
  return { ok: true };
}

export function getMonthlySpendSummary() {
  const totals = {};
  INGREDIENT_CATEGORIES.forEach((cat) => { totals[cat] = 0; });
  let totalSpend = 0;

  state.purchases.forEach((p) => {
    const amt = Number(p.totalPaid || 0);
    totalSpend += amt;
    const ing = getIngredientById(p.ingredientId);
    const cat = ing?.category || 'Otros';
    totals[cat] = (totals[cat] || 0) + amt;
  });

  const breakdown = INGREDIENT_CATEGORIES.map((category) => {
    const amount = Number((totals[category] || 0).toFixed(2));
    const pct = totalSpend > 0 ? Number(((amount / totalSpend) * 100).toFixed(1)) : 0;
    return { category, amount, pct };
  }).sort((a, b) => b.amount - a.amount);

  return {
    totalSpend: Number(totalSpend.toFixed(2)),
    count: state.purchases.length,
    breakdown
  };
}

export function buildCostingCsv(products, getEffectivePriceFn) {
  const header = [
    'Producto',
    'Categoria',
    'Precio Venta (S/)',
    'Costo Insumos (S/)',
    'Ganancia Carta (S/)',
    'Margen Carta (%)',
    'Precio Sugerido 65% (S/)',
    'Ganancia PedidosYa -28% (S/)'
  ].join(',');

  const rows = products
    .map((p) => computeProductEconomics(p, getEffectivePriceFn(p)))
    .filter((e) => e.hasRecipe)
    .map((e) =>
      [
        `"${String(e.name).replace(/"/g, '""')}"`,
        e.category,
        e.price.toFixed(2),
        e.cost.toFixed(2),
        e.profit.toFixed(2),
        e.marginPct.toFixed(1),
        e.suggestedPrice.toFixed(2),
        e.pedidosYaProfit.toFixed(2)
      ].join(',')
    );

  return [header, ...rows].join('\n');
}
