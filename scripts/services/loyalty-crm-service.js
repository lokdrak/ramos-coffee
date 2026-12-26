import { appConfig } from '../config/app-config.js';
import {
  doc,
  getCurrentBarista,
  getFirebaseServices,
  isFirebaseConfigured,
  setDoc
} from './firebase-client.js';

const PROMOS_STORAGE_KEY = 'ramos_coffee_promos_v1';

const DEFAULT_PROMOS = [
  {
    id: 'promo-1',
    title: '2x1 en Americano',
    detail: "Martes y Jueves de 3:00 p.m. a 6:00 p.m. mostrando tu tarjeta Club Ramo's.",
    badge: 'Socios',
    active: true,
    createdAt: '2026-12-18'
  },
  {
    id: 'promo-2',
    title: '15% OFF en Postres',
    detail: 'Válido acompañando cualquier bebida caliente o fría de Espresso Bar.',
    badge: 'Beneficio',
    active: true,
    createdAt: '2026-12-20'
  }
];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadPromoState() {
  try {
    const raw = localStorage.getItem(PROMOS_STORAGE_KEY);
    if (!raw) return { promos: clone(DEFAULT_PROMOS), notifOptIn: false };
    const parsed = JSON.parse(raw);
    return {
      promos: Array.isArray(parsed.promos) && parsed.promos.length ? parsed.promos : clone(DEFAULT_PROMOS),
      notifOptIn: Boolean(parsed.notifOptIn)
    };
  } catch {
    return { promos: clone(DEFAULT_PROMOS), notifOptIn: false };
  }
}

let promoState = loadPromoState();

function persist(syncCloud = true) {
  try {
    localStorage.setItem(PROMOS_STORAGE_KEY, JSON.stringify(promoState));
  } catch {
    // Fallback silencioso
  }
  if (syncCloud && isFirebaseConfigured() && getCurrentBarista()) {
    const services = getFirebaseServices();
    if (services) {
      setDoc(doc(services.db, 'store', 'config'), { promos: promoState.promos }, { merge: true }).catch(() => null);
    }
  }
}

export function hydratePromosFromCloud(promos) {
  if (!Array.isArray(promos)) return;
  promoState.promos = clone(promos);
  persist(false);
}

export function getDaysSinceVisit(isoDate) {
  if (!isoDate) return 0;
  const parts = String(isoDate).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  const visitDate = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - visitDate.getTime();
  return Math.max(0, Math.floor(diffMs / 86400000));
}

export function formatDaysAgo(days) {
  const d = Number(days || 0);
  if (d <= 0) return 'Hoy';
  if (d === 1) return 'Ayer';
  return `Hace ${d} días`;
}

export function getAvgVisitCadenceDays(visitDates = []) {
  if (!Array.isArray(visitDates) || visitDates.length < 2) return null;
  const sorted = [...visitDates].sort();
  let totalGap = 0;
  let gaps = 0;
  for (let i = 1; i < sorted.length; i++) {
    const a = new Date(`${sorted[i - 1]}T00:00:00`);
    const b = new Date(`${sorted[i]}T00:00:00`);
    const diff = Math.round((b - a) / 86400000);
    if (Number.isFinite(diff) && diff > 0) {
      totalGap += diff;
      gaps++;
    }
  }
  if (!gaps) return null;
  return Math.max(1, Math.round(totalGap / gaps));
}

export function getCustomerRetentionInfo(customer, stampsTarget = appConfig.loyalty.stampsTarget) {
  const daysAgo = getDaysSinceVisit(customer.lastVisit);
  const totalVisits = Number(customer.totalVisits || customer.stamps || 0);
  const cadenceDays = getAvgVisitCadenceDays(customer.visitDates);
  const isVip = totalVisits >= 10;
  const stamps = Number(customer.stamps || 0);

  let segment = 'active';
  let statusLabel = 'Activo';
  let statusClass = 'is-active';

  if (stamps >= stampsTarget) {
    segment = 'ready';
    statusLabel = 'Premio listo';
    statusClass = 'is-ready';
  } else if (daysAgo >= 15) {
    segment = 'inactive';
    statusLabel = `Inactivo (${daysAgo}d)`;
    statusClass = 'is-inactive';
  } else if (daysAgo >= 7) {
    segment = 'risk';
    statusLabel = `En riesgo (${daysAgo}d)`;
    statusClass = 'is-risk';
  } else if (stamps >= stampsTarget - 2) {
    segment = 'near';
    statusLabel = `A ${stampsTarget - stamps} sello(s)`;
    statusClass = 'is-near';
  }

  return {
    daysAgo,
    daysLabel: formatDaysAgo(daysAgo),
    cadenceDays,
    totalVisits,
    isVip,
    segment,
    statusLabel,
    statusClass
  };
}

export const PROMO_TEMPLATES = [
  { id: 'auto', label: 'Auto según estado del cliente' },
  { id: 'miss_you', label: 'Te extrañamos (7+ días sin venir)' },
  { id: 'near_reward', label: 'Te faltan pocos sellos' },
  { id: 'reward_ready', label: '¡Premio gratis listo!' },
  { id: 'active_promo', label: 'Promo activa del Club' }
];

export function resolveTemplateKey(templateKey, customer, stampsTarget = appConfig.loyalty.stampsTarget) {
  if (templateKey && templateKey !== 'auto') return templateKey;
  const info = getCustomerRetentionInfo(customer, stampsTarget);
  if (info.segment === 'ready') return 'reward_ready';
  if (info.segment === 'inactive' || info.segment === 'risk') return 'miss_you';
  if (info.segment === 'near') return 'near_reward';
  return 'active_promo';
}

export function buildPromoMessage(templateKey, customer, activePromo = null, stampsTarget = appConfig.loyalty.stampsTarget) {
  const key = resolveTemplateKey(templateKey, customer, stampsTarget);
  const firstName = String(customer.name || 'amigo').trim().split(' ')[0];
  const info = getCustomerRetentionInfo(customer, stampsTarget);
  const remaining = Math.max(0, stampsTarget - Number(customer.stamps || 0));

  if (key === 'reward_ready') {
    return {
      title: `¡${firstName}, tu premio gratis te espera!`,
      body: `Ya completaste ${customer.stamps}/${stampsTarget} sellos en Ramo's Coffee. Muestra tu código ${customer.code} en barra para canjear ${appConfig.loyalty.rewardText}.`
    };
  }
  if (key === 'miss_you') {
    const promoExtra = activePromo ? ` Además hoy tienes: *${activePromo.title}*.` : '';
    return {
      title: `¡Te extrañamos en Ramo's Coffee, ${firstName}!`,
      body: `Ya pasaron ${info.daysAgo} días desde tu última visita. Tienes ${customer.stamps}/${stampsTarget} sellos acumulados.${promoExtra} ¡Pásate por un café de especialidad!`
    };
  }
  if (key === 'near_reward') {
    return {
      title: `¡Casi llegas a tu premio gratis, ${firstName}!`,
      body: `Solo te falta${remaining === 1 ? '' : 'n'} ${remaining} sello${remaining === 1 ? '' : 's'} (${customer.stamps}/${stampsTarget}) en Club Ramo's. ¡Ven hoy y suma tu próximo sello!`
    };
  }
  if (activePromo) {
    return {
      title: `${activePromo.title} · Club Ramo's`,
      body: `Hola ${firstName}, promo exclusiva para socios: ${activePromo.title}. ${activePromo.detail} Muestra tu código ${customer.code}.`
    };
  }
  return {
    title: "Beneficio Club Ramo's",
    body: `Hola ${firstName}, tienes ${customer.stamps}/${stampsTarget} sellos en Club Ramo's. ¡Te esperamos en Bellavista!`
  };
}

export function buildCustomerWhatsappUrl(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.startsWith('51') ? digits : `51${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

/* CRUD de Promociones del Club */
export function getClubPromos() {
  return clone(promoState.promos);
}

export function getActivePromos() {
  return clone(promoState.promos.filter((p) => p.active));
}

export function addClubPromo({ title, detail, badge }) {
  const cleanTitle = String(title || '').trim();
  const cleanDetail = String(detail || '').trim();
  if (cleanTitle.length < 3) return { ok: false, error: 'Escribe el título de la promoción.' };
  const promo = {
    id: `promo-${Date.now()}`,
    title: cleanTitle,
    detail: cleanDetail || "Muestra tu tarjeta Club Ramo's en barra.",
    badge: String(badge || 'Socios').trim() || 'Socios',
    active: true,
    createdAt: new Date().toISOString().slice(0, 10)
  };
  promoState.promos.unshift(promo);
  persist();
  return { ok: true, promo: clone(promo) };
}

export function toggleClubPromo(id) {
  const p = promoState.promos.find((x) => x.id === id);
  if (!p) return { ok: false };
  p.active = !p.active;
  persist();
  return { ok: true, active: p.active };
}

export function deleteClubPromo(id) {
  const before = promoState.promos.length;
  promoState.promos = promoState.promos.filter((x) => x.id !== id);
  if (promoState.promos.length === before) return { ok: false };
  persist();
  return { ok: true };
}

/* Notificaciones PWA reales */
export function getPwaNotificationStatus() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestPwaNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, status: 'unsupported', error: 'Tu navegador no soporta notificaciones PWA.' };
  }
  try {
    const permission = await Notification.requestPermission();
    promoState.notifOptIn = permission === 'granted';
    persist(false);
    return { ok: permission === 'granted', status: permission };
  } catch {
    return { ok: false, status: Notification.permission, error: 'No se pudo solicitar permiso.' };
  }
}

export async function sendPwaNotification({ title, body, tag = 'ramos-promo' }) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, channel: 'inapp', error: 'Notificaciones no disponibles en este navegador.' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, channel: 'inapp', error: "Activa primero las notificaciones en Club Ramo's." };
  }

  const options = {
    body,
    icon: './assets/icon-ramos.jpeg',
    badge: './assets/icon-ramos.jpeg',
    tag,
    vibrate: [150, 80, 150],
    data: { url: './index.html#club' }
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return { ok: true, channel: 'sw' };
      }
    }
    new Notification(title, options);
    return { ok: true, channel: 'window' };
  } catch {
    return { ok: false, channel: 'inapp', error: 'No se pudo mostrar la notificación del sistema.' };
  }
}
