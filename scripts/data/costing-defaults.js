/**
 * Valores iniciales referenciales para el Sistema de Costeos, Compras y Márgenes
 * de Ramos Coffee (precios estimados en soles peruanos - PEN).
 * Erik puede editar cada insumo, compra o receta directamente desde el panel.
 */
export const INGREDIENT_CATEGORIES = ['Café', 'Lácteos', 'Pastelería', 'Empaques', 'Otros'];

export const DEFAULT_INGREDIENTS = [
  { id: 'ing-cafe-grano', name: 'Café de especialidad en grano', category: 'Café', packPrice: 78, packQty: 1000, unit: 'g', prevUnitCost: 0.072 },
  { id: 'ing-agua-filtrada', name: 'Agua filtrada / hielo', category: 'Otros', packPrice: 6, packQty: 5000, unit: 'ml' },
  { id: 'ing-leche-entera', name: 'Leche entera fresca', category: 'Lácteos', packPrice: 5.8, packQty: 1000, unit: 'ml', prevUnitCost: 0.0054 },
  { id: 'ing-leche-vegetal', name: 'Leche vegetal (almendra/avena)', category: 'Lácteos', packPrice: 14.5, packQty: 1000, unit: 'ml' },
  { id: 'ing-leche-cond', name: 'Leche condensada', category: 'Lácteos', packPrice: 6.5, packQty: 393, unit: 'g' },
  { id: 'ing-helado-vainilla', name: 'Helado de vainilla artesanal', category: 'Lácteos', packPrice: 32, packQty: 1000, unit: 'g' },
  { id: 'ing-salsa-choc', name: 'Salsa / chocolate artesanal', category: 'Otros', packPrice: 28, packQty: 1000, unit: 'ml' },
  { id: 'ing-base-frappe', name: 'Base crema frappé', category: 'Otros', packPrice: 36, packQty: 1000, unit: 'g' },
  { id: 'ing-syrup-caramel', name: 'Syrup de caramelo', category: 'Otros', packPrice: 34, packQty: 750, unit: 'ml' },
  { id: 'ing-crema-chantilly', name: 'Crema batida / chantilly', category: 'Lácteos', packPrice: 22, packQty: 500, unit: 'g' },
  { id: 'ing-brownie', name: 'Brownie de chocolate (porción)', category: 'Pastelería', packPrice: 36, packQty: 8, unit: 'und', prevUnitCost: 4.1 },
  { id: 'ing-galleta', name: 'Galleta artesanal', category: 'Pastelería', packPrice: 30, packQty: 10, unit: 'und' },
  { id: 'ing-triple', name: 'Sandwich triple clásico', category: 'Pastelería', packPrice: 44, packQty: 8, unit: 'und' },
  { id: 'ing-croissant-pollo', name: 'Croissant de pollo con apio', category: 'Pastelería', packPrice: 48, packQty: 6, unit: 'und', prevUnitCost: 7.2 },
  { id: 'ing-empanada', name: 'Empanada horneada', category: 'Pastelería', packPrice: 38, packQty: 10, unit: 'und' },
  { id: 'ing-queque', name: 'Porción de queque', category: 'Pastelería', packPrice: 32, packQty: 10, unit: 'und' },
  { id: 'ing-vaso-cal', name: 'Vaso térmico 8oz + tapa', category: 'Empaques', packPrice: 28, packQty: 50, unit: 'und' },
  { id: 'ing-vaso-frio', name: 'Vaso PET 12oz + tapa + cañita', category: 'Empaques', packPrice: 34, packQty: 50, unit: 'und' },
  { id: 'ing-servilleta', name: 'Servilleta + removedor + azúcar', category: 'Empaques', packPrice: 12, packQty: 100, unit: 'und' },
  { id: 'ing-bolsa-kraft', name: 'Bolsa kraft / caja postre', category: 'Empaques', packPrice: 26, packQty: 50, unit: 'und' },
  { id: 'ing-miel', name: 'Miel de abeja natural', category: 'Otros', packPrice: 28, packQty: 500, unit: 'g' },
  { id: 'ing-oreo', name: 'Galleta Oreo / topping', category: 'Otros', packPrice: 16, packQty: 36, unit: 'und' }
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
