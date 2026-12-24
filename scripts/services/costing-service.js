import {
  DEFAULT_INGREDIENTS,
  DEFAULT_PURCHASES,
  DEFAULT_RECIPES,
  INGREDIENT_CATEGORIES,
  PACK_UNIT_OPTIONS
} from '../data/costing-defaults.js';
import {
  doc,
  getCurrentBarista,
  getDoc,
  getFirebaseServices,
  isFirebaseConfigured,
  setDoc
} from './firebase-client.js';

const COSTING_STORAGE_KEY = 'ramos_coffee_costing_v1';
const PEDIDOS_YA_COMMISSION = 0.28;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizeNumber(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

export function normalizeIngredient(ing) {
  if (!ing || typeof ing !== 'object') return null;
  const unit = ['g', 'ml', 'und'].includes(ing.unit) ? ing.unit : 'und';
  return {
    ...ing,
    category: INGREDIENT_CATEGORIES.includes(ing.category) ? ing.category : 'Otros',
    unit,
    packPrice: normalizeNumber(ing.packPrice, 0),
    packQty: normalizeNumber(ing.packQty, 1) || 1,
    stock: Number(normalizeNumber(ing.stock, 0).toFixed(2)),
    minStock: Number(normalizeNumber(ing.minStock, 0).toFixed(2))
  };
}

export function convertPackToBase(qty, packUnit = 'und') {
  const option = PACK_UNIT_OPTIONS.find((o) => o.id === packUnit) || PACK_UNIT_OPTIONS[4];
  const raw = Number(qty);
  const safeQty = Number.isFinite(raw) && raw > 0 ? raw : 0;
  return {
    baseQty: Number((safeQty * option.factor).toFixed(2)),
    baseUnit: option.baseUnit,
    factor: option.factor,
    packUnit: option.id
  };
}

function defaultState() {
  return {
    initialized: true,
    ingredients: clone(DEFAULT_INGREDIENTS).map(normalizeIngredient),
    recipes: clone(DEFAULT_RECIPES),
    purchases: clone(DEFAULT_PURCHASES),
    targetMarginPct: 65
  };
}

function emptyState() {
  return {
    initialized: true,
    ingredients: [],
    recipes: {},
    purchases: [],
    targetMarginPct: 65
  };
}

function loadState() {
  if (isFirebaseConfigured()) return emptyState();
  try {
    const raw = localStorage.getItem(COSTING_STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const isInitialized = parsed.initialized === true;
    const rawIngredients = Array.isArray(parsed.ingredients) ? parsed.ingredients : [];
    const ingredients = (isInitialized || rawIngredients.length > 0)
      ? rawIngredients.map(normalizeIngredient).filter(Boolean)
      : clone(DEFAULT_INGREDIENTS).map(normalizeIngredient);

    return {
      initialized: true,
      ingredients,
      recipes: parsed.recipes && typeof parsed.recipes === 'object' ? parsed.recipes : (isInitialized ? {} : clone(DEFAULT_RECIPES)),
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : (isInitialized ? [] : clone(DEFAULT_PURCHASES)),
      targetMarginPct: Number.isFinite(Number(parsed.targetMarginPct)) ? Number(parsed.targetMarginPct) : 65
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();

function persist(syncCloud = true) {
  if (!isFirebaseConfigured()) {
    try {
      localStorage.setItem(COSTING_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Fallback silencioso si el almacenamiento está restringido
    }
    return;
  }
  if (syncCloud && getCurrentBarista()) {
    const services = getFirebaseServices();
    if (services) {
      setDoc(doc(services.db, 'admin', 'costing'), state, { merge: true }).catch(() => null);
    }
  }
}

export async function loadCostingFromCloud() {
  if (!isFirebaseConfigured() || !getCurrentBarista()) return getCostingState();
  const services = getFirebaseServices();
  if (!services) return getCostingState();
  try {
    const snap = await getDoc(doc(services.db, 'admin', 'costing'));
    if (snap.exists()) {
      const data = snap.data() || {};
      state = {
        initialized: true,
        ingredients: Array.isArray(data.ingredients) ? data.ingredients.map(normalizeIngredient).filter(Boolean) : [],
        recipes: data.recipes && typeof data.recipes === 'object' ? data.recipes : {},
        purchases: Array.isArray(data.purchases) ? data.purchases : [],
        targetMarginPct: Number.isFinite(Number(data.targetMarginPct)) ? Number(data.targetMarginPct) : 65
      };
    } else {
      state = emptyState();
    }
  } catch {
    state = emptyState();
  }
  return getCostingState();
}

export function clearLocalCostingMemory() {
  if (isFirebaseConfigured()) state = emptyState();
}

export function getCostingState() {
  return clone(state);
}

export function resetCostingDemo() {
  state = defaultState();
  persist();
  return getCostingState();
}

export function clearCostingData() {
  state = {
    initialized: true,
    ingredients: [],
    recipes: {},
    purchases: [],
    targetMarginPct: 65
  };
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

export function getInventorySummary() {
  let totalValue = 0;
  let lowStockCount = 0;
  state.ingredients.forEach((ing) => {
    const unitCost = getIngredientUnitCost(ing);
    const stock = normalizeNumber(ing.stock, 0);
    const minStock = normalizeNumber(ing.minStock, 0);
    totalValue += unitCost * stock;
    if (minStock > 0 && stock <= minStock) lowStockCount += 1;
  });
  return {
    totalValue: Number(totalValue.toFixed(2)),
    lowStockCount,
    totalIngredients: state.ingredients.length
  };
}

export function addIngredient({ name, category, packPrice, packQty, unit, packUnit, stock = 0, minStock = 0, stockInPackUnit = false }) {
  const cleanName = String(name || '').trim();
  const price = Number(packPrice);
  const converted = convertPackToBase(packQty, packUnit || unit || 'und');

  if (cleanName.length < 2) return { ok: false, error: 'Escribe el nombre del insumo.' };
  if (!Number.isFinite(price) || price <= 0) return { ok: false, error: 'Ingresa un precio de compra válido.' };
  if (converted.baseQty <= 0) return { ok: false, error: 'Ingresa una cantidad válida.' };

  const factor = stockInPackUnit ? converted.factor : 1;
  const newIng = normalizeIngredient({
    id: `ing-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    name: cleanName,
    category: INGREDIENT_CATEGORIES.includes(category) ? category : 'Otros',
    packPrice: Number(price.toFixed(2)),
    packQty: converted.baseQty,
    unit: converted.baseUnit,
    stock: normalizeNumber(stock, 0) * factor,
    minStock: normalizeNumber(minStock, 0) * factor
  });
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
  if (patch.packUnit && patch.packQty !== undefined) {
    const converted = convertPackToBase(patch.packQty, patch.packUnit);
    if (converted.baseQty <= 0) return { ok: false, error: 'Cantidad inválida.' };
    ing.packQty = converted.baseQty;
    ing.unit = converted.baseUnit;
  } else {
    if (patch.packQty !== undefined) {
      const q = Number(patch.packQty);
      if (!Number.isFinite(q) || q <= 0) return { ok: false, error: 'Cantidad inválida.' };
      ing.packQty = Number(q);
    }
    if (patch.unit && ['g', 'ml', 'und'].includes(patch.unit)) {
      ing.unit = patch.unit;
    }
  }
  if (patch.stock !== undefined) {
    ing.stock = Number(normalizeNumber(patch.stock, ing.stock || 0).toFixed(2));
  }
  if (patch.minStock !== undefined) {
    ing.minStock = Number(normalizeNumber(patch.minStock, ing.minStock || 0).toFixed(2));
  }

  const newUnitCost = getIngredientUnitCost(ing);
  if (Math.abs(newUnitCost - oldUnitCost) > 0.0001) {
    ing.prevUnitCost = oldUnitCost;
  }

  persist();
  return { ok: true, ingredient: clone(ing) };
}

export function adjustIngredientStock(id, delta) {
  const ing = state.ingredients.find((i) => i.id === id);
  if (!ing) return { ok: false, error: 'Insumo no encontrado.' };
  const next = Math.max(0, Number(ing.stock || 0) + Number(delta || 0));
  ing.stock = Number(next.toFixed(2));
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

export function registerPurchase({ date, ingredientId, qty, packUnit, totalPaid, supplier, note, syncCost = true, addToStock = true }) {
  const ing = getIngredientById(ingredientId);
  if (!ing) return { ok: false, error: 'Selecciona un insumo válido.' };
  const converted = convertPackToBase(qty, packUnit || ing.unit);
  const parsedPaid = Number(totalPaid);

  if (converted.baseUnit !== ing.unit) {
    return { ok: false, error: `Usa una unidad compatible con ${ing.unit}.` };
  }
  if (converted.baseQty <= 0) return { ok: false, error: 'Ingresa una cantidad válida.' };
  if (!Number.isFinite(parsedPaid) || parsedPaid <= 0) return { ok: false, error: 'Ingresa el monto pagado en S/.' };

  const purchase = {
    id: `pur-${Date.now()}`,
    date: date || new Date().toISOString().slice(0, 10),
    ingredientId,
    qty: converted.baseQty,
    totalPaid: Number(parsedPaid.toFixed(2)),
    supplier: String(supplier || '').trim() || 'Proveedor local',
    note: String(note || '').trim()
  };
  state.purchases.unshift(purchase);

  if (addToStock) {
    ing.stock = Number((normalizeNumber(ing.stock, 0) + converted.baseQty).toFixed(2));
  }

  let updatedCost = false;
  if (syncCost) {
    const oldUnit = getIngredientUnitCost(ing);
    const newUnit = parsedPaid / converted.baseQty;
    if (Math.abs(newUnit - oldUnit) > 0.0001) {
      ing.prevUnitCost = oldUnit;
    }
    ing.packPrice = Number(parsedPaid.toFixed(2));
    ing.packQty = converted.baseQty;
    updatedCost = true;
  }

  persist();
  return { ok: true, purchase: clone(purchase), updatedCost, addedToStock: Boolean(addToStock) };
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

export function exportCostingBackupJson() {
  return JSON.stringify(
    {
      app: 'ramos-coffee-costing',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: state
    },
    null,
    2
  );
}

export function importCostingBackupJson(jsonText) {
  try {
    const parsed = JSON.parse(String(jsonText || ''));
    const data = parsed?.data || parsed;
    if (!data || !Array.isArray(data.ingredients) || typeof data.recipes !== 'object' || !Array.isArray(data.purchases)) {
      return { ok: false, error: 'El archivo no tiene el formato de respaldo válido.' };
    }
    state = {
      initialized: true,
      ingredients: data.ingredients.map(normalizeIngredient).filter(Boolean),
      recipes: data.recipes && !Array.isArray(data.recipes) ? data.recipes : {},
      purchases: data.purchases,
      targetMarginPct: Number.isFinite(Number(data.targetMarginPct)) ? Number(data.targetMarginPct) : 65
    };
    persist();
    return {
      ok: true,
      counts: {
        ingredients: state.ingredients.length,
        recipes: Object.keys(state.recipes).length,
        purchases: state.purchases.length
      }
    };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON.' };
  }
}

export function buildCostingCsv(products, getEffectivePriceFn) {
  const header = [
    'Producto', 'Categoria', 'Precio Venta (S/)', 'Costo Insumos (S/)',
    'Ganancia Carta (S/)', 'Margen Carta (%)', 'Precio Sugerido 65% (S/)', 'Ganancia PedidosYa -28% (S/)'
  ].join(',');

  const rows = products
    .map((p) => computeProductEconomics(p, getEffectivePriceFn(p)))
    .filter((e) => e.hasRecipe)
    .map((e) => [
      `"${String(e.name).replace(/"/g, '""')}"`, e.category, e.price.toFixed(2),
      e.cost.toFixed(2), e.profit.toFixed(2), e.marginPct.toFixed(1),
      e.suggestedPrice.toFixed(2), e.pedidosYaProfit.toFixed(2)
    ].join(','));

  return [header, ...rows].join('\n');
}
