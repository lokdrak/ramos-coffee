/**
 * Nueva carta oficial de Ramos Coffee (actualizada según PDF oficial).
 * 7 categorías · 33 productos esenciales.
 *
 * FOTOS LOCALES: Cada producto carga su foto desde `./assets/productos/<id>.jpg`
 * o mediante la propiedad `image` cuando el archivo existente tiene otro nombre.
 */
export const MENU_CATEGORIES = [
  { id: 'clasicos', name: 'Clásicos', shortName: 'Clásicos' },
  { id: 'cold-brew', name: 'Cold Brew', shortName: 'Cold Brew' },
  { id: 'especiales', name: 'Especiales', shortName: 'Especiales' },
  { id: 'frappes', name: 'Frappes', shortName: 'Frappes' },
  { id: 'extras', name: 'Extras', shortName: 'Extras' },
  { id: 'postres', name: 'Postres', shortName: 'Postres' },
  { id: 'salados', name: 'Salados', shortName: 'Salados' }
];

export const FEATURED_OFFER_IDS = [
  'esp-coffee-ramos',
  'esp-cb-sunset',
  'esp-affogato-brownie',
  'esp-frap-oreo-brownie'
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

function tempOptions(iceDelta = 0) {
  return {
    id: 'temperatura',
    title: 'Temperatura',
    type: 'radio',
    required: true,
    options: [
      { id: 'hot', label: 'Hot (caliente)', priceDelta: 0 },
      { id: 'ice', label: 'Ice (frío)', priceDelta: iceDelta }
    ]
  };
}

export const MENU_PRODUCTS = [
  // CLÁSICOS (5)
  {
    id: 'esp-americano',
    category: 'clasicos',
    name: 'Americano',
    price: 8,
    priceHint: 'Hot S/ 8 · Ice S/ 10',
    desc: 'Espresso de especialidad en versión caliente o helada.',
    optionGroups: [tempOptions(2)]
  },
  {
    id: 'esp-cappuccino',
    category: 'clasicos',
    name: 'Cappuccino',
    price: 10,
    priceHint: 'Hot S/ 10 · Ice S/ 12',
    desc: 'Balance perfecto entre espresso, leche vaporizada y espuma.',
    tags: ['Popular'],
    optionGroups: [tempOptions(2), EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-latte',
    category: 'clasicos',
    name: 'Latte',
    price: 13,
    priceHint: 'Hot S/ 13 · Ice S/ 13',
    desc: 'Suave y cremoso con leche sedosa, caliente o sobre hielo.',
    optionGroups: [tempOptions(0), EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-mochaccino',
    category: 'clasicos',
    name: 'Mochaccino',
    price: 13,
    priceHint: 'Hot S/ 13 · Ice S/ 13',
    desc: 'Espresso intenso con chocolate artesanal y leche.',
    optionGroups: [tempOptions(0), EXTRA_MILK_VEGETAL]
  },
  {
    id: 'adi-choc-caliente',
    category: 'clasicos',
    name: 'Chocolate',
    price: 12,
    priceHint: 'Hot S/ 12 · Ice S/ 13',
    desc: 'Chocolate artesanal espeso y cremoso, caliente o frío.',
    optionGroups: [tempOptions(1), EXTRA_MILK_VEGETAL]
  },

  // COLD BREW (2)
  {
    id: 'esp-cold-brew',
    category: 'cold-brew',
    name: 'Cold Brew',
    price: 13,
    desc: 'Extracción en frío de baja acidez y sabor intenso.'
  },
  {
    id: 'esp-cb-especial',
    category: 'cold-brew',
    name: 'CB Pasión / Orange / Tonic',
    price: 15,
    image: './assets/productos/esp-orange-cb.jpg',
    desc: 'Cold brew infusionado con fruta fresca o agua tónica bien fría.',
    optionGroups: [
      {
        id: 'version',
        title: 'Elige tu versión',
        type: 'radio',
        required: true,
        options: [
          { id: 'pasion', label: 'Pasión', priceDelta: 0 },
          { id: 'orange', label: 'Orange', priceDelta: 0 },
          { id: 'tonic', label: 'Tonic', priceDelta: 0 }
        ]
      }
    ]
  },

  // ESPECIALES (3)
  {
    id: 'esp-coffee-ramos',
    category: 'especiales',
    name: "The Coffee Ramo's",
    price: 16,
    desc: 'Bebida insignia de la casa.',
    tags: ['Especialidad'],
    offerBadge: 'Insignia'
  },
  {
    id: 'esp-cb-sunset',
    category: 'especiales',
    name: 'Cold Brew Sunset',
    price: 17,
    image: './assets/productos/esp-cb-tonic.jpg',
    desc: 'Cold brew refrescante en capas con notas cítricas vibrantes.',
    tags: ['Nuevo'],
    offerBadge: 'Nuevo'
  },
  {
    id: 'esp-affogato-brownie',
    category: 'especiales',
    name: 'Affogato con Brownie',
    price: 18,
    desc: 'Helado cremoso, espresso recién extraído y brownie de chocolate.',
    tags: ['Popular'],
    offerBadge: 'Favorito'
  },

  // FRAPPES (6)
  {
    id: 'esp-frappuccino',
    category: 'frappes',
    name: 'Frappuccino',
    price: 14,
    desc: 'Bebida helada batida con espresso de especialidad.',
    optionGroups: [EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-moka-frap',
    category: 'frappes',
    name: 'Moka Frap',
    price: 15,
    desc: 'Frappé helado con cacao artesanal y espresso.',
    optionGroups: [EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-caramel-frap',
    category: 'frappes',
    name: 'Caramel Frap',
    price: 15,
    desc: 'Frappé cremoso con sirope de caramelo.',
    optionGroups: [EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-algarrobina-frap',
    category: 'frappes',
    name: 'Algarrobina Frap',
    price: 15,
    desc: 'Toque peruano de algarrobina con café frío.',
    optionGroups: [EXTRA_MILK_VEGETAL]
  },
  {
    id: 'esp-frap-oreo-brownie',
    category: 'frappes',
    name: 'Frappuccino Oreo / Brownie',
    price: 17,
    image: './assets/productos/esp-frappuccino.jpg',
    desc: 'Frappé extra cremoso coronado con trozos de Oreo o brownie.',
    tags: ['Popular'],
    offerBadge: 'Top',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'oreo', label: 'Oreo', priceDelta: 0 },
          { id: 'brownie', label: 'Brownie', priceDelta: 0 }
        ]
      },
      EXTRA_MILK_VEGETAL
    ]
  },
  {
    id: 'esp-helado-frap',
    category: 'frappes',
    name: 'Helado Frap',
    price: 17,
    desc: 'Frappé ultra cremoso coronado con bola de helado.',
    optionGroups: [EXTRA_MILK_VEGETAL]
  },

  // EXTRAS (4)
  {
    id: 'adi-cremoladas',
    category: 'extras',
    name: 'Cremoladas',
    price: 7,
    desc: 'Fruta helada para refrescar el día.'
  },
  {
    id: 'adi-jugos-sodas',
    category: 'extras',
    name: 'Jugos y Sodas Naturales',
    price: 10,
    image: './assets/productos/adi-sodas.jpg',
    desc: 'Preparados al momento con fruta fresca o burbujas artesanales.',
    optionGroups: [
      {
        id: 'opcion',
        title: 'Elige tu opción',
        type: 'radio',
        required: true,
        options: [
          { id: 'jugo-natural', label: 'Jugo Natural', priceDelta: 0 },
          { id: 'soda-maracumango', label: 'Soda Maracumango', priceDelta: 0 },
          { id: 'soda-frutos-rojos', label: 'Soda Frutos Rojos', priceDelta: 0 }
        ]
      }
    ]
  },
  {
    id: 'adi-ms-frutas',
    category: 'extras',
    name: 'Milkshake Mango / Frutos Rojos',
    price: 15,
    image: './assets/productos/adi-ms-frutos.jpg',
    desc: 'Batido cremoso preparado con fruta natural.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'mango', label: 'Mango', priceDelta: 0 },
          { id: 'frutos-rojos', label: 'Frutos Rojos', priceDelta: 0 }
        ]
      }
    ]
  },
  {
    id: 'adi-ms-brownie-oreo',
    category: 'extras',
    name: 'Milkshake Brownie / Oreo',
    price: 17,
    desc: 'Milkshake súper cremoso con brownie o galleta Oreo.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'brownie', label: 'Brownie', priceDelta: 0 },
          { id: 'oreo', label: 'Oreo', priceDelta: 0 }
        ]
      }
    ]
  },

  // POSTRES (7)
  { id: 'pos-brownie', category: 'postres', name: 'Brownie', price: 5, desc: 'Textura húmeda y concentrado de chocolate.' },
  { id: 'pos-rol-canela', category: 'postres', name: 'Rol de Canela', price: 7, desc: 'Esponjoso, aromático y con glaseado.' },
  {
    id: 'pos-galleta',
    category: 'postres',
    name: 'Galleta',
    price: 6,
    image: './assets/productos/pos-galleta-choco.jpg',
    desc: 'Galleta artesanal recién horneada.'
  },
  {
    id: 'pos-pie',
    category: 'postres',
    name: 'Pie',
    price: 8,
    image: './assets/productos/pos-pie-limon.jpg',
    desc: 'Porción artesanal de pie del día.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'limon', label: 'Pie de Limón', priceDelta: 0 },
          { id: 'manzana', label: 'Pie de Manzana', priceDelta: 0 }
        ]
      }
    ]
  },
  {
    id: 'pos-queque',
    category: 'postres',
    name: 'Queques',
    price: 8,
    desc: 'Porción esponjosa recién horneada.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'platano-chispas', label: 'Plátano con chispas', priceDelta: 0 },
          { id: 'higo-pecanas', label: 'Higo con pecanas', priceDelta: 0 }
        ]
      }
    ]
  },
  {
    id: 'pos-torta-choc',
    category: 'postres',
    name: 'Torta de Chocolate',
    price: 10,
    desc: 'Húmeda y con intenso fudge de cacao.',
    tags: ['Popular']
  },
  {
    id: 'pos-tres-leches',
    category: 'postres',
    name: 'Tres Leches',
    price: 12,
    image: './assets/productos/pos-tres-leches-cafe.jpg',
    desc: 'Bizcocho húmedo artesanal recién preparado.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige sabor',
        type: 'radio',
        required: true,
        options: [
          { id: 'cafe', label: 'Café', priceDelta: 0 },
          { id: 'coco', label: 'Coco', priceDelta: 0 },
          { id: 'choco-lucuma', label: 'Choco Lúcuma', priceDelta: 0 },
          { id: 'choco-manjar', label: 'Choco Manjar', priceDelta: 0 }
        ]
      }
    ]
  },

  // SALADOS (6)
  { id: 'sal-hojaldre-mixto', category: 'salados', name: 'Hojaldre Mixto', price: 7, desc: 'Masa hojaldrada crocante rellena de jamón y queso.' },
  {
    id: 'sal-triples',
    category: 'salados',
    name: 'Triples',
    price: 8,
    image: './assets/productos/sal-triple-pollo.jpg',
    desc: 'Fresco y bien servido para cualquier hora.',
    optionGroups: [
      {
        id: 'sabor',
        title: 'Elige relleno',
        type: 'radio',
        required: true,
        options: [
          { id: 'pollo-apio', label: 'Pollo con apio, jamón y queso', priceDelta: 0 },
          { id: 'palta-huevo', label: 'Palta con huevo', priceDelta: 0 }
        ]
      }
    ]
  },
  {
    id: 'sal-empanada',
    category: 'salados',
    name: 'Empanadas',
    price: 8,
    desc: 'Horneada al momento. Elige tu relleno favorito.',
    optionGroups: [
      {
        id: 'relleno',
        title: 'Elige relleno',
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
  { id: 'sal-mixto', category: 'salados', name: 'Mixto', price: 10, desc: 'Jamón y queso fundido al grill.' },
  { id: 'sal-mixto-esp', category: 'salados', name: 'Mixto Especial', price: 12, desc: 'Versión especial de la casa bien crocante.' },
  {
    id: 'sal-croissant',
    category: 'salados',
    name: 'Croissant',
    price: 11,
    image: './assets/productos/sal-croissant-pollo.jpg',
    desc: 'Croissant horneado tibio y relleno al momento.',
    tags: ['Popular'],
    optionGroups: [
      {
        id: 'relleno',
        title: 'Elige relleno',
        type: 'radio',
        required: true,
        options: [
          { id: 'pollo-apio', label: 'Pollo con apio', priceDelta: 0 },
          { id: 'mixto', label: 'Mixto', priceDelta: 0 },
          { id: 'mantequilla', label: 'Mantequilla', priceDelta: 0 }
        ]
      }
    ]
  }
];
