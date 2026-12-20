/**
 * Carta completa de Ramos Coffee transcrita de la carta física
 * + lanzamiento destacado en Instagram (Affogato con Brownie S/ 18).
 *
 * FOTOS LOCALES: Cada producto carga su propia foto referencial desde
 *   ./assets/productos/<id>.jpg
 * Cuando el negocio tome sus fotos propias, solo reemplaza ese archivo.
 */
export const MENU_CATEGORIES = [
  { id: 'combos', name: 'Combos', shortName: 'Combos' },
  { id: 'espresso-bar', name: 'Espresso Bar', shortName: 'Espresso' },
  { id: 'metodos', name: 'Métodos', shortName: 'Métodos' },
  { id: 'salados', name: 'Salados', shortName: 'Salados' },
  { id: 'postres', name: 'Postres', shortName: 'Postres' },
  { id: 'adicionales', name: 'Adicionales y Milkshakes', shortName: 'Fríos' },
  { id: 'cafe-250g', name: 'Café 250g', shortName: 'Café 250g' }
];

export const FEATURED_OFFER_IDS = [
  'cmb-triple-pasado',
  'esp-affogato-brownie',
  'cmb-ice-brownie',
  'cmb-cappu-croissant'
];

export function getProductImage(product) {
  if (product.image) return product.image;
  return `./assets/productos/${product.id}.jpg`;
}

const EXTRA_MILK_VEGETAL = {
  id: 'extras',
  title: 'Personalizar',
  type: 'checkbox',
  required: false,
  options: [{ id: 'leche-vegetal', label: 'Leche vegetal', priceDelta: 2 }]
};

const ACOMP_QUEQUE_MIXTO_ROLL = {
  id: 'acompanante',
  title: 'Elige 1 acompañante',
  type: 'radio',
  required: true,
  options: [
    { id: 'queque', label: 'Queque', priceDelta: 0 },
    { id: 'mixto', label: 'Mixto', priceDelta: 0 },
    { id: 'roll', label: 'Rol de canela', priceDelta: 0 }
  ]
};

const ACOMP_CROISSANT_EMPANADA = {
  id: 'acompanante',
  title: 'Elige 1 acompañante',
  type: 'radio',
  required: true,
  options: [
    { id: 'croissant-relleno', label: 'Croissant relleno', priceDelta: 0 },
    { id: 'empanada', label: 'Empanada', priceDelta: 0 }
  ]
};

const GRIND_SELECTOR = {
  id: 'molienda',
  title: 'Molienda según tu preferencia',
  type: 'radio',
  required: true,
  options: [
    { id: 'espresso', label: 'Espresso', priceDelta: 0 },
    { id: 'v60', label: 'V60 / Filtrado', priceDelta: 0 },
    { id: 'prensa', label: 'Prensa Francesa', priceDelta: 0 },
    { id: 'moka', label: 'Moka Italiana', priceDelta: 0 },
    { id: 'tradicional', label: 'Cafetera tradicional', priceDelta: 0 }
  ]
};

export const MENU_PRODUCTS = [
  // COMBOS
  { id: 'cmb-triple-pasado', category: 'combos', name: 'Triple + Café pasado', price: 12, desc: 'Clásico desayuno Ramos con café recién pasado.', tags: ['Popular'], offerBadge: 'Ahorro' },
  { id: 'cmb-cappu-galleta', category: 'combos', name: 'Cappu o Latte + Galleta', price: 15, desc: 'Bebida caliente a elección más galleta artesanal.', optionGroups: [{ id: 'bebida', title: 'Bebida', type: 'radio', required: true, options: [{ id: 'cappu', label: 'Cappuccino', priceDelta: 0 }, { id: 'latte', label: 'Latte', priceDelta: 0 }] }, EXTRA_MILK_VEGETAL] },
  { id: 'cmb-amer-empanada', category: 'combos', name: 'Americano + Empanada', price: 15, desc: 'Americano caliente con empanada horneada.' },
  { id: 'cmb-ice-brownie', category: 'combos', name: 'Ice Latte o Ice Cappu + Brownie', price: 17, desc: 'Refrescante bebida fría con brownie chocolatosísimo.', tags: ['Popular'], offerBadge: 'Combo Top', optionGroups: [{ id: 'bebida', title: 'Bebida fría', type: 'radio', required: true, options: [{ id: 'ice-latte', label: 'Ice Latte', priceDelta: 0 }, { id: 'ice-cappu', label: 'Ice Cappu', priceDelta: 0 }] }, EXTRA_MILK_VEGETAL] },
  { id: 'cmb-amer-acomp', category: 'combos', name: 'Americano + 1 acompañante', price: 12, desc: 'Elige entre queque, mixto o rol de canela.', optionGroups: [ACOMP_QUEQUE_MIXTO_ROLL] },
  { id: 'cmb-cappu-acomp', category: 'combos', name: 'Cappuccino + 1 acompañante', price: 14, desc: 'Elige entre queque, mixto o rol de canela.', optionGroups: [ACOMP_QUEQUE_MIXTO_ROLL, EXTRA_MILK_VEGETAL] },
  { id: 'cmb-amer-esp', category: 'combos', name: 'Americano + 1 acompañante especial', price: 15, desc: 'Elige croissant relleno o empanada.', optionGroups: [ACOMP_CROISSANT_EMPANADA] },
  { id: 'cmb-cappu-croissant', category: 'combos', name: 'Cappuccino + Croissant de pollo con apio', price: 18, desc: 'El combo más completo para la mañana o tarde.', tags: ['Popular'], offerBadge: 'Favorito', optionGroups: [EXTRA_MILK_VEGETAL] },

  // ESPRESSO BAR
  { id: 'esp-americano', category: 'espresso-bar', name: 'Americano', price: 8, desc: 'Espresso de especialidad alargado con agua caliente.' },
  { id: 'esp-cappuccino', category: 'espresso-bar', name: 'Cappuccino', price: 10, desc: 'Balance perfecto entre espresso, leche vaporizada y espuma.', tags: ['Popular'], optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-latte', category: 'espresso-bar', name: 'Latte', price: 12, desc: 'Suave y cremoso con leche vaporizada sedosa.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-mochaccino', category: 'espresso-bar', name: 'Mochaccino', price: 12, desc: 'Espresso intenso con chocolate artesanal y leche.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-doble', category: 'espresso-bar', name: 'Espresso Doble', price: 7, desc: 'Extracción corta e intensa de café de especialidad.' },
  { id: 'esp-flat-white', category: 'espresso-bar', name: 'Flat White', price: 13, desc: 'Doble shot con microespuma fina y aterciopelada.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-bombon', category: 'espresso-bar', name: 'Café Bombón', price: 13, desc: 'Espresso servido sobre leche condensada.' },
  { id: 'esp-affogato', category: 'espresso-bar', name: 'Affogato', price: 15, desc: 'Helado cremoso bañado con espresso recién extraído.' },
  { id: 'esp-affogato-brownie', category: 'espresso-bar', name: 'Affogato con Brownie', price: 18, desc: 'Helado cremoso, espresso recién servido y brownie de chocolate.', tags: ['Nuevo', 'Popular'], offerBadge: 'Nuevo' },
  { id: 'esp-caramel-latte', category: 'espresso-bar', name: 'Caramel Latte', price: 13, desc: 'Latte aromático con toque de caramelo.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-cold-brew', category: 'espresso-bar', name: 'Cold Brew', price: 12, desc: 'Extracción en frío de baja acidez y sabor intenso.' },
  { id: 'esp-orange-cb', category: 'espresso-bar', name: 'Orange Cold Brew', price: 15, desc: 'Cold brew infusionado con notas frescas de naranja.' },
  { id: 'esp-cb-tonic', category: 'espresso-bar', name: 'Cold Brew Tonic', price: 15, desc: 'Cold brew sobre agua tónica bien fría.' },
  { id: 'esp-ice-americano', category: 'espresso-bar', name: 'Ice Americano', price: 13, desc: 'Espresso doble servido sobre hielo y agua fría.' },
  { id: 'esp-ice-cappu', category: 'espresso-bar', name: 'Ice Cappu', price: 12, desc: 'Cappuccino frío con espuma cremosa.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-ice-latte', category: 'espresso-bar', name: 'Ice Latte', price: 13, desc: 'Espresso con leche fría sobre hielo.', tags: ['Popular'], optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-ice-mocha', category: 'espresso-bar', name: 'Ice Mochaccino', price: 13, desc: 'Chocolate, leche fría y espresso de especialidad.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-amer-honey', category: 'espresso-bar', name: 'Americano Honey', price: 10, desc: 'Americano endulzado naturalmente con miel.' },
  {
    id: 'esp-frappuccino',
    category: 'espresso-bar',
    name: 'Frappuccino',
    price: 14,
    desc: 'Bebida helada batida. Disponible en Brownie u Oreo.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Versión',
        type: 'radio',
        required: true,
        options: [
          { id: 'clasico', label: 'Clásico', priceDelta: 0 },
          { id: 'brownie', label: 'Brownie', priceDelta: 3 },
          { id: 'oreo', label: 'Oreo', priceDelta: 3 }
        ]
      },
      EXTRA_MILK_VEGETAL
    ]
  },
  { id: 'esp-moka-frap', category: 'espresso-bar', name: 'Moka Frap', price: 15, desc: 'Frappé helado con cacao y espresso.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-caramel-frap', category: 'espresso-bar', name: 'Caramel Frap', price: 15, desc: 'Frappé cremoso con sirope de caramelo.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-helado-frap', category: 'espresso-bar', name: 'Helado Frap', price: 17, desc: 'Frappé extra cremoso coronado con helado.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-algarrobina-frap', category: 'espresso-bar', name: 'Algarrobina Frap', price: 15, desc: 'Toque peruano de algarrobina con café frío.', optionGroups: [EXTRA_MILK_VEGETAL] },
  { id: 'esp-coffee-ramos', category: 'espresso-bar', name: 'The Coffee Of Ramos', price: 15, desc: 'Bebida insignia de la casa.', tags: ['Especialidad'] },
  { id: 'esp-coffee-tonic', category: 'espresso-bar', name: 'Coffee Tonic', price: 15, desc: 'Espresso brillante sobre tónica helada.' },

  // MÉTODOS DE ESPECIALIDAD
  { id: 'met-v60', category: 'metodos', name: 'V60', price: 15, desc: 'Taza limpia, brillante y aromática de filtro cónico.', tags: ['Especialidad', 'Popular'] },
  { id: 'met-chemex', category: 'metodos', name: 'Chemex', price: 15, desc: 'Filtrado delicado que resalta notas florales y dulces.', tags: ['Especialidad'] },
  { id: 'met-aeropress', category: 'metodos', name: 'AeroPress', price: 15, desc: 'Cuerpo medio-alto con extracción versátil y balanceada.', tags: ['Especialidad'] },
  { id: 'met-prensa', category: 'metodos', name: 'Prensa Francesa', price: 15, desc: 'Inmersión total con textura rica y aceites naturales.', tags: ['Especialidad'] },
  { id: 'met-moka', category: 'metodos', name: 'Moka Italiana', price: 15, desc: 'Concentrado aromático estilo tradicional italiano.', tags: ['Especialidad'] },

  // SALADOS
  { id: 'sal-triple-pollo', category: 'salados', name: 'Triple de pollo con apio, jamón y queso', price: 8, desc: 'Clásico triple bien servido.' },
  { id: 'sal-triple-palta', category: 'salados', name: 'Triple de palta con huevo', price: 7, desc: 'Fresco y ligero para cualquier hora.' },
  { id: 'sal-mixto', category: 'salados', name: 'Mixto', price: 10, desc: 'Jamón y queso fundido al grill.' },
  { id: 'sal-mixto-esp', category: 'salados', name: 'Mixto Especial', price: 12, desc: 'Versión especial de la casa bien crocante.' },
  { id: 'sal-mixto-ramos', category: 'salados', name: 'Mixto Ramos', price: 15, desc: 'Nuestro mixto insignia de tamaño generoso.', tags: ['Popular'] },
  { id: 'sal-toston-palta', category: 'salados', name: 'Tostón de palta', price: 15, desc: 'Pan tostado artesanal con palta fresca sazonada.' },
  { id: 'sal-hojaldre-mixto', category: 'salados', name: 'Hojaldre Mixto', price: 7, desc: 'Masa hojaldrada crocante rellena de jamón y queso.' },
  { id: 'sal-croissant-mant', category: 'salados', name: 'Croissant de Mantequilla', price: 5, desc: 'Horneado dorado y suave.' },
  { id: 'sal-croissant-mixto', category: 'salados', name: 'Croissant Relleno Mixto', price: 8, desc: 'Croissant tibio relleno de jamón y queso.' },
  { id: 'sal-croissant-pollo', category: 'salados', name: 'Croissant Relleno Pollo con Apio', price: 10, desc: 'Relleno cremoso de pollo con apio fresco.' },
  { id: 'sal-croissant-ramos', category: 'salados', name: 'Croissant Ramos', price: 15, desc: 'Nuestra versión especial más contundente.', tags: ['Popular'] },
  {
    id: 'sal-empanada',
    category: 'salados',
    name: 'Empanada',
    price: 8,
    desc: 'Horneada al momento. Elige tu relleno favorito.',
    optionGroups: [
      {
        id: 'relleno',
        title: 'Sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'lomo', label: 'Lomo', priceDelta: 0 },
          { id: 'ranchera', label: 'Ranchera', priceDelta: 0 },
          { id: 'pollo-champ', label: 'Pollo en salsa champiñones', priceDelta: 0 }
        ]
      }
    ]
  },

  // POSTRES
  { id: 'pos-torta-choc', category: 'postres', name: 'Torta de Chocolate', price: 10, desc: 'Húmeda y con intenso fudge de cacao.', tags: ['Popular'] },
  { id: 'pos-crema-volteada', category: 'postres', name: 'Crema Volteada', price: 8, desc: 'Receta casera suave con caramelo dorado.' },
  { id: 'pos-rol-canela', category: 'postres', name: 'Rol de Canela', price: 7, desc: 'Esponjoso, aromático y con glaseado.' },
  { id: 'pos-pie-limon', category: 'postres', name: 'Pie de Limón', price: 8, desc: 'Equilibrio cítrico con merengue suave.' },
  { id: 'pos-pie-manzana', category: 'postres', name: 'Pie de Manzana', price: 8, desc: 'Manzanas especiadas en masa crocante.' },
  { id: 'pos-tartaleta-fresa', category: 'postres', name: 'Tartaleta de Fresa', price: 8, desc: 'Base dulce con crema pastelera y fresas.' },
  { id: 'pos-brownie', category: 'postres', name: 'Brownie', price: 7, desc: 'Textura húmeda y concentrado de chocolate.' },
  { id: 'pos-tiramisu', category: 'postres', name: 'Tiramisú', price: 15, desc: 'Postre italiano elaborado con nuestro espresso.', tags: ['Especialidad'] },
  { id: 'pos-gelatina-flan', category: 'postres', name: 'Gelatina con Flan', price: 6, desc: 'Clásico postre fresco y suave.' },
  { id: 'pos-flan', category: 'postres', name: 'Flan', price: 6, desc: 'Porción individual de flan casero.' },
  { id: 'pos-gelatina', category: 'postres', name: 'Gelatina', price: 4, desc: 'Ligera y refrescante.' },
  { id: 'pos-galleta-choco', category: 'postres', name: 'Galleta Chocochips', price: 5, desc: 'Con generosos trozos de chocolate.' },
  { id: 'pos-galleta-nutella', category: 'postres', name: 'Galleta Nutella', price: 7, desc: 'Rellena con crema de avellanas.' },
  { id: 'pos-tres-leches-coco', category: 'postres', name: 'Tres Leches Coco', price: 12, desc: 'Bizcocho húmedo con notas de coco.' },
  { id: 'pos-tres-leches-cafe', category: 'postres', name: 'Tres Leches Café', price: 12, desc: 'Bañada con esencia de nuestro café.' },
  { id: 'pos-tres-leches-lucuma', category: 'postres', name: 'Tres Leches Choco Lúcuma', price: 10, desc: 'Combinación peruana de chocolate y lúcuma.' },
  { id: 'pos-tres-leches-manjar', category: 'postres', name: 'Tres Leches Choco Manjar', price: 10, desc: 'Bizcocho húmedo con chocolate y manjar.' },
  {
    id: 'pos-queque',
    category: 'postres',
    name: 'Queque artesanal',
    price: 8,
    desc: 'Porción esponjosa recién horneada.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige tu sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'platano-chispas', label: 'Plátano con chispas de chocolate', priceDelta: 0 },
          { id: 'higo-pecanas', label: 'Higo con pecanas', priceDelta: 0 }
        ]
      }
    ]
  },

  // ADICIONALES Y MILKSHAKES
  { id: 'adi-choc-caliente', category: 'adicionales', name: 'Chocolate Caliente', price: 12, desc: 'Espeso y reconfortante.' },
  { id: 'adi-infusiones', category: 'adicionales', name: 'Infusiones', price: 8, desc: 'Variedad de hierbas aromáticas.' },
  {
    id: 'adi-jugos',
    category: 'adicionales',
    name: 'Jugos Naturales',
    price: 10,
    desc: 'Preparados al momento con fruta fresca.',
    optionGroups: [{ id: 'extras', title: 'Opcional', type: 'checkbox', required: false, options: [{ id: 'leche', label: '+ Leche', priceDelta: 2 }] }]
  },
  {
    id: 'adi-sodas',
    category: 'adicionales',
    name: 'Sodas Naturales',
    price: 10,
    desc: 'Burbujas artesanales bien heladas.',
    optionGroups: [{ id: 'sabor', title: 'Sabor', type: 'radio', required: true, options: [{ id: 'maracumango', label: 'Maracumango', priceDelta: 0 }, { id: 'frutos-rojos', label: 'Frutos Rojos', priceDelta: 0 }] }]
  },
  { id: 'adi-cremoladas', category: 'adicionales', name: 'Cremoladas', price: 7, desc: 'Fruta helada para refrescar el día.' },
  { id: 'adi-ms-mango', category: 'adicionales', name: 'Milkshake Mango', price: 15, desc: 'Cremoso batido de mango natural.' },
  { id: 'adi-ms-frutos', category: 'adicionales', name: 'Milkshake Frutos Rojos', price: 15, desc: 'Intenso y refrescante con frutos del bosque.' },
  { id: 'adi-ms-brownie-oreo', category: 'adicionales', name: 'Milkshake Brownie / Oreo', price: 17, desc: 'Súper cremoso.', optionGroups: [{ id: 'sabor', title: 'Elige sabor', type: 'radio', required: true, options: [{ id: 'brownie', label: 'Brownie', priceDelta: 0 }, { id: 'oreo', label: 'Oreo', priceDelta: 0 }] }] },
  { id: 'adi-shake-ramos', category: 'adicionales', name: 'Shake of Ramos', price: 18, desc: 'El milkshake especial de la casa.', tags: ['Especialidad'] },

  // CAFÉ 250G
  { id: 'caf-granos-250', category: 'cafe-250g', name: '250g de Granos de Café', price: 30, desc: 'Bolsa de café de especialidad en grano entero para moler en casa.', tags: ['Especialidad'] },
  { id: 'caf-molido-250', category: 'cafe-250g', name: '250g de Café Molido', price: 30, desc: 'Lo molemos al instante según tu método de preparación.', tags: ['Popular'], optionGroups: [GRIND_SELECTOR] }
];
