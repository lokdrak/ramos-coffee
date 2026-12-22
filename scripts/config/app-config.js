/**
 * Configuración central de Ramos Coffee.
 * Para pasar a producción:
 * 1) Reemplazar `whatsappPhone` con el número oficial (formato 519XXXXXXXX).
 * 2) Cambiar `adminPin` por el PIN privado del dueño/baristas.
 * 3) (Opcional) Pegar `firebaseConfig` para activar sincronización en la nube (Firestore).
 */
export const appConfig = {
  businessName: 'Ramos Coffee',
  tagline: 'El 1° café de especialidad de Bellavista',
  address: 'Av. Óscar R. Benavides 3170, Bellavista, Callao',
  hoursLabel: 'Lun a Dom · 8:00 a.m. – 10:00 p.m.',
  openHour: 8,
  closeHour: 22,
  // Número oficial de WhatsApp (pruebas en vivo antes de entrega)
  whatsappPhone: '51918760291',
  isWhatsappPlaceholder: false,
  storeCoords: { lat: -12.0628, lng: -77.1105 },
  deliveryZones: [
    { id: 'zona-1', label: 'Zona 1 · 0 a 2 km (Bellavista cercano)', maxKm: 2, fee: 4 },
    { id: 'zona-2', label: 'Zona 2 · 2 a 5 km (Callao / La Perla / San Miguel)', maxKm: 5, fee: 9 },
    { id: 'zona-3', label: 'Zona 3 · 5 a 8 km (Zonas alejadas)', maxKm: 8, fee: 13 },
    { id: 'zona-custom', label: 'Más de 8 km (Tarifa a confirmar por WSP)', maxKm: 999, fee: 0, confirmOnWa: true }
  ],
  instagramUrl: 'https://www.instagram.com/ramoscoffee.pe/',
  pedidosYaUrl:
    'https://www.pedidosya.com.pe/restaurantes/lima/ramos-coffee-24a74556-a6cc-42ef-9841-14b9da35bab6-menu',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Av.+Oscar+R.+Benavides+3170,+Bellavista,+Callao,+Peru',
  tablesCount: 10,
  loyalty: {
    stampsTarget: 8,
    rewardText: '1 café de especialidad gratis'
  },
  legal: {
    razonSocial: 'Ramos Coffee (Razón Social por confirmar)',
    ruc: 'Por confirmar (RUC)',
    emailContacto: 'contacto@ramoscoffee.pe',
    direccionFiscal: 'Av. Óscar R. Benavides 3170, Bellavista, Callao, Perú'
  },
  // PIN demo para probar el Panel Barista
  adminPin: '2026',
  // Cuando se complete con credenciales de Firebase, la app cambia de Modo Demo a Firestore
  firebaseConfig: null
};
