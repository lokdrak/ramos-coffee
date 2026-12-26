/**
 * Configuración central de Ramos Coffee.
 * Para pasar a producción:
 * 1) Reemplazar `whatsappPhone` con el número oficial (formato 519XXXXXXXX).
 * 2) Cambiar `adminPin` por el PIN privado del dueño/baristas.
 * 3) (Opcional) Pegar `firebaseConfig` para activar sincronización en la nube (Firestore).
 */
export const appConfig = {
  businessName: "Ramo's Coffee",
  tagline: 'El 1° café de especialidad de Bellavista',
  address: 'Av. Óscar R. Benavides 3170, Bellavista, Callao',
  hoursLabel: 'Lun a Dom · 8:00 a.m. – 10:00 p.m.',
  openHour: 8,
  closeHour: 22,
  // Número oficial de WhatsApp de pedidos (+51 947 706 993)
  whatsappPhone: '51947706993',
  isWhatsappPlaceholder: false,
  storeCoords: { lat: -12.0568, lng: -77.1072 },
  deliveryZones: [
    {
      id: 'zona-1',
      label: 'Zona 1 · Bellavista cercano (Santa Rosa ↔ Mallplaza · Pérez Salmón ↔ antes de Venezuela)',
      maxKm: 1.2,
      fee: 4,
      polygon: [
        [-12.0525, -77.1146], // NO: Av. Santa Rosa × Av. Pérez Salmón (Parque Olímpico)
        [-12.0518, -77.1016], // NE: Av. Pérez Salmón altura Mallplaza / Faucett
        [-12.0622, -77.1016], // SE: Mallplaza / Faucett antes de cruzar Av. Venezuela
        [-12.0629, -77.1146]  // SO: Av. Santa Rosa antes de cruzar Av. Venezuela
      ]
    },
    {
      id: 'zona-2',
      label: 'Zona 2 · Alcance Motorizado (Villanova · Faucett×Argentina · Precursores×Insurgentes · Óvalo La Perla)',
      maxKm: 3.0,
      fee: 6,
      polygon: [
        [-12.0498, -77.1165], // NO: Condominios Villanova (Av. Argentina / Santa Rosa cdra. 4)
        [-12.0478, -77.0990], // NE: Av. Faucett × Av. Argentina
        [-12.0732, -77.0865], // SE: Av. Precursores × Av. Insurgentes (Maranga / San Miguel)
        [-12.0678, -77.1168]  // SO: Óvalo de La Perla (Av. La Marina / Santa Rosa)
      ]
    }
  ],
  instagramUrl: 'https://www.instagram.com/ramoscoffee.pe/',
  tiktokUrl: 'https://www.tiktok.com/@ramoscoffee.pe?_r=1&_t=ZS-9CTUg3k3elU',
  pedidosYaUrl:
    'https://www.pedidosya.com.pe/restaurantes/lima/ramos-coffee-24a74556-a6cc-42ef-9841-14b9da35bab6-menu',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Av.+Oscar+R.+Benavides+3170,+Bellavista,+Callao,+Peru',
  loyalty: {
    stampsTarget: 8,
    rewardText: '1 premio a elegir (1 café, 1 postre de la lista o S/ 8.00 de descuento)',
    rewardOptions: [
      {
        category: '☕ 1 Café a elegir',
        items: ['Americano o Ice Americano', 'Cappuccino o Ice Cappuccino']
      },
      {
        category: '🍰 1 Postre u horneado a elegir',
        items: ['Queques', 'Pie de manzana', 'Pie de limón', 'Tartaleta', 'Roll de canela', 'Hojaldrado']
      },
      {
        category: '🏷️ O elige el descuento',
        items: ['Descuento de S/ 8.00 en tu consumo']
      }
    ]
  },
  legal: {
    razonSocial: "Ramo's Coffee (Razón Social por confirmar)",
    ruc: 'Por confirmar (RUC)',
    emailContacto: 'contacto@ramoscoffee.pe',
    direccionFiscal: 'Av. Óscar R. Benavides 3170, Bellavista, Callao, Perú'
  },
  // Fallback solo si firebaseConfig es null
  adminPin: null,
  // Credenciales reales de Firebase (Firestore + Auth)
  firebaseConfig: {
    projectId: 'ramos-coffee-pe-2026',
    appId: '1:513877019654:web:c7a3879e280e7982fb8787',
    storageBucket: 'ramos-coffee-pe-2026.firebasestorage.app',
    apiKey: 'AIzaSyC3IOF_TmFxmKeJ0r3q3IP0Oj8QUv99cII',
    authDomain: 'ramos-coffee-pe-2026.firebaseapp.com',
    messagingSenderId: '513877019654',
    projectNumber: '513877019654'
  }
};
