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
  // TODO: Reemplazar con el número real de WhatsApp de Ramos Coffee
  whatsappPhone: '51999999999',
  isWhatsappPlaceholder: true,
  instagramUrl: 'https://www.instagram.com/ramoscoffee.pe/',
  pedidosYaUrl:
    'https://www.pedidosya.com.pe/restaurantes/lima/ramos-coffee-24a74556-a6cc-42ef-9841-14b9da35bab6-menu',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Av.+Oscar+R.+Benavides+3170,+Bellavista,+Callao,+Peru',
  tablesCount: 10,
  loyalty: {
    stampsTarget: 8,
    rewardText: '1 café de especialidad gratis',
    readingClubDiscount: '25%'
  },
  // PIN demo para probar el Panel Barista
  adminPin: '2026',
  // Cuando se complete con credenciales de Firebase, la app cambia de Modo Demo a Firestore
  firebaseConfig: null
};
