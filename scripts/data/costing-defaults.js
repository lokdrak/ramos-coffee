/**
 * Valores iniciales referenciales para el Sistema de Costeos, Inventario, Compras y Márgenes
 * de Ramos Coffee (precios estimados en soles peruanos - PEN).
 * Erik puede editar cada insumo, compra, stock o receta directamente desde el panel.
 */
export const INGREDIENT_CATEGORIES = ['Café', 'Lácteos', 'Pastelería', 'Empaques', 'Otros'];

export const PACK_UNIT_OPTIONS = [
  { id: 'g', baseUnit: 'g', factor: 1, label: 'Gramos (g)', shortLabel: 'g' },
  { id: 'kg', baseUnit: 'g', factor: 1000, label: 'Kilogramos (kg → g)', shortLabel: 'kg' },
  { id: 'ml', baseUnit: 'ml', factor: 1, label: 'Mililitros (ml)', shortLabel: 'ml' },
  { id: 'L', baseUnit: 'ml', factor: 1000, label: 'Litros (L → ml)', shortLabel: 'L' },
  { id: 'und', baseUnit: 'und', factor: 1, label: 'Unidades / tajadas (und)', shortLabel: 'und' }
];

export const PORTION_PRESETS = {
  g: [9, 14, 18, 25, 35, 50, 70, 100],
  ml: [15, 30, 60, 120, 180, 200, 240],
  und: [0.5, 1, 2, 3, 4]
};

export const UNIT_GUIDE_ITEMS = [
  {
    badge: 'REGLA DE ORO',
    title: '¿Lo compras hecho o lo preparas tú?',
    tone: 'gold',
    body: 'Registra en Inventario exactamente lo que dice tu boleta. Comprado hecho (brownie, empanada, vaso) = insumo en "und". Preparado en casa (Triple, Mixto) = producto en Recetario usando sus ingredientes (pan en tajadas "und", pollo en "kg→g", mayonesa en "g", huevo en "und").'
  },
  {
    badge: 'PESO (kg / g)',
    title: 'Granos, polvos, carnes y cremas',
    tone: 'forest',
    body: 'Café en grano, azúcar, cacao, base frappé, helado, pollo, mayonesa, palta. Si compras 1 kg, elige "kg" y la app lo convierte sola a 1000 g.'
  },
  {
    badge: 'LÍQUIDOS (L / ml)',
    title: 'Leches, aguas, salsas y jarabes',
    tone: 'forest',
    body: 'Leche entera o vegetal, agua filtrada, agua tónica, syrup de caramelo, chocolate líquido, jugos. Si compras 1 caja de 12 L, elige "L" → 12000 ml.'
  },
  {
    badge: 'UNIDADES (und)',
    title: 'Empaques, tajadas y piezas listas',
    tone: 'forest',
    body: 'Vasos, tapas, bolsas, servilletas, huevos, tajadas de pan molde/jamón/queso y postres que compras ya listos de un proveedor.'
  },
  {
    badge: 'ATENCIÓN',
    title: 'Medidas rápidas de cafetería',
    tone: 'cream',
    body: '1 shot espresso = 9 g · Doble espresso = 18 g · Vaso 8oz = 240 ml · 1 pump syrup = 10 ml · 1 cucharada = 15 g / 15 ml. ¿No sabes el peso exacto? Divide el paquete entre cuántas porciones rinde (ej. 1000 g ÷ 16 triples = 62 g).'
  }
];

export const DEFAULT_INGREDIENTS = [
  { id: 'ing-cafe-grano', name: 'Café de especialidad en grano', category: 'Café', packPrice: 78, packQty: 1000, unit: 'g', prevUnitCost: 0.072, stock: 2000, minStock: 500 },
  { id: 'ing-agua-filtrada', name: 'Agua filtrada / hielo', category: 'Otros', packPrice: 6, packQty: 5000, unit: 'ml', stock: 10000, minStock: 2000 },
  { id: 'ing-leche-entera', name: 'Leche entera fresca', category: 'Lácteos', packPrice: 5.8, packQty: 1000, unit: 'ml', prevUnitCost: 0.0054, stock: 6000, minStock: 2000 },
  { id: 'ing-leche-vegetal', name: 'Leche vegetal (almendra/avena)', category: 'Lácteos', packPrice: 14.5, packQty: 1000, unit: 'ml', stock: 2000, minStock: 1000 },
  { id: 'ing-leche-cond', name: 'Leche condensada', category: 'Lácteos', packPrice: 6.5, packQty: 393, unit: 'g', stock: 786, minStock: 393 },
  { id: 'ing-helado-vainilla', name: 'Helado de vainilla artesanal', category: 'Lácteos', packPrice: 32, packQty: 1000, unit: 'g', stock: 1500, minStock: 400 },
  { id: 'ing-salsa-choc', name: 'Salsa / chocolate artesanal', category: 'Otros', packPrice: 28, packQty: 1000, unit: 'ml', stock: 900, minStock: 250 },
  { id: 'ing-base-frappe', name: 'Base crema frappé', category: 'Otros', packPrice: 36, packQty: 1000, unit: 'g', stock: 800, minStock: 250 },
  { id: 'ing-syrup-caramel', name: 'Syrup de caramelo', category: 'Otros', packPrice: 34, packQty: 750, unit: 'ml', stock: 600, minStock: 200 },
  { id: 'ing-crema-chantilly', name: 'Crema batida / chantilly', category: 'Lácteos', packPrice: 22, packQty: 500, unit: 'g', stock: 500, minStock: 150 },
  { id: 'ing-brownie', name: 'Brownie de chocolate (porción)', category: 'Pastelería', packPrice: 36, packQty: 8, unit: 'und', prevUnitCost: 4.1, stock: 8, minStock: 3 },
  { id: 'ing-galleta', name: 'Galleta artesanal', category: 'Pastelería', packPrice: 30, packQty: 10, unit: 'und', stock: 12, minStock: 4 },
  { id: 'ing-triple', name: 'Sandwich triple clásico', category: 'Pastelería', packPrice: 44, packQty: 8, unit: 'und', stock: 6, minStock: 3 },
  { id: 'ing-croissant-pollo', name: 'Croissant de pollo con apio', category: 'Pastelería', packPrice: 48, packQty: 6, unit: 'und', prevUnitCost: 7.2, stock: 6, minStock: 2 },
  { id: 'ing-empanada', name: 'Empanada horneada', category: 'Pastelería', packPrice: 38, packQty: 10, unit: 'und', stock: 10, minStock: 3 },
  { id: 'ing-queque', name: 'Porción de queque', category: 'Pastelería', packPrice: 32, packQty: 10, unit: 'und', stock: 8, minStock: 3 },
  { id: 'ing-vaso-cal', name: 'Vaso térmico 8oz + tapa', category: 'Empaques', packPrice: 28, packQty: 50, unit: 'und', stock: 80, minStock: 25 },
  { id: 'ing-vaso-frio', name: 'Vaso PET 12oz + tapa + cañita', category: 'Empaques', packPrice: 34, packQty: 50, unit: 'und', stock: 60, minStock: 20 },
  { id: 'ing-servilleta', name: 'Servilleta + removedor + azúcar', category: 'Empaques', packPrice: 12, packQty: 100, unit: 'und', stock: 140, minStock: 40 },
  { id: 'ing-bolsa-kraft', name: 'Bolsa kraft / caja postre', category: 'Empaques', packPrice: 26, packQty: 50, unit: 'und', stock: 45, minStock: 15 },
  { id: 'ing-miel', name: 'Miel de abeja natural', category: 'Otros', packPrice: 28, packQty: 500, unit: 'g', stock: 400, minStock: 150 },
  { id: 'ing-oreo', name: 'Galleta Oreo / topping', category: 'Otros', packPrice: 16, packQty: 36, unit: 'und', stock: 24, minStock: 10 }
];

export const DEFAULT_RECIPES = {
  'esp-americano': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-agua-filtrada', qty: 200 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-cappuccino': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 180 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-latte': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 230 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-mochaccino': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 190 },
    { ingredientId: 'ing-salsa-choc', qty: 28 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-bombon': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-cond', qty: 50 },
    { ingredientId: 'ing-leche-entera', qty: 60 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-ice-latte': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 200 },
    { ingredientId: 'ing-agua-filtrada', qty: 120 },
    { ingredientId: 'ing-vaso-frio', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-affogato-brownie': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-helado-vainilla', qty: 90 },
    { ingredientId: 'ing-brownie', qty: 1 },
    { ingredientId: 'ing-bolsa-kraft', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'esp-frappuccino': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 150 },
    { ingredientId: 'ing-base-frappe', qty: 35 },
    { ingredientId: 'ing-crema-chantilly', qty: 25 },
    { ingredientId: 'ing-agua-filtrada', qty: 140 },
    { ingredientId: 'ing-vaso-frio', qty: 1 }
  ],
  'cmb-triple-pasado': [
    { ingredientId: 'ing-triple', qty: 1 },
    { ingredientId: 'ing-cafe-grano', qty: 14 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-bolsa-kraft', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'cmb-cappu-galleta': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 180 },
    { ingredientId: 'ing-galleta', qty: 1 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-servilleta', qty: 1 }
  ],
  'cmb-ice-brownie': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 190 },
    { ingredientId: 'ing-brownie', qty: 1 },
    { ingredientId: 'ing-vaso-frio', qty: 1 },
    { ingredientId: 'ing-bolsa-kraft', qty: 1 }
  ],
  'cmb-cappu-croissant': [
    { ingredientId: 'ing-cafe-grano', qty: 18 },
    { ingredientId: 'ing-leche-entera', qty: 180 },
    { ingredientId: 'ing-croissant-pollo', qty: 1 },
    { ingredientId: 'ing-vaso-cal', qty: 1 },
    { ingredientId: 'ing-bolsa-kraft', qty: 1 }
  ]
};

export const DEFAULT_PURCHASES = [
  {
    id: 'pur-1',
    date: '2026-12-18',
    ingredientId: 'ing-cafe-grano',
    qty: 2000,
    totalPaid: 156,
    supplier: 'Tostaduría Origen Lima',
    note: 'Subió S/ 6 por kg respecto al mes pasado'
  },
  {
    id: 'pur-2',
    date: '2026-12-19',
    ingredientId: 'ing-leche-entera',
    qty: 12000,
    totalPaid: 69.6,
    supplier: 'Distribuidora Laive / Mayorista',
    note: 'Caja x 12 L'
  },
  {
    id: 'pur-3',
    date: '2026-12-19',
    ingredientId: 'ing-croissant-pollo',
    qty: 12,
    totalPaid: 96,
    supplier: 'Panadería Artesanal Callao',
    note: 'Pedido fin de semana'
  },
  {
    id: 'pur-4',
    date: '2026-12-20',
    ingredientId: 'ing-brownie',
    qty: 16,
    totalPaid: 72,
    supplier: 'Taller Dulce Local',
    note: '2 bandejas frescas'
  },
  {
    id: 'pur-5',
    date: '2026-12-20',
    ingredientId: 'ing-vaso-cal',
    qty: 100,
    totalPaid: 56,
    supplier: 'Empaques Bellavista',
    note: '2 paquetes térmicos 8oz'
  }
];
