import { appConfig } from '../config/app-config.js';

const STORAGE_KEY = 'ramos_coffee_state_v1';
const ACTIVE_CUSTOMER_KEY = 'ramos_coffee_active_phone_v1';

const DEFAULT_STATE = {
  customers: [
    {
      phone: '987654321',
      name: 'Camila Paredes',
      code: 'RC-4321',
      stamps: 5,
      rewardsRedeemed: 1,
      totalVisits: 13,
      joinedAt: '2026-10-10',
      lastVisit: '2026-12-17',
      visitDates: ['2026-11-28', '2026-12-03', '2026-12-08', '2026-12-12', '2026-12-17'],
      lastPromoSent: ''
    },
    {
      phone: '955112233',
      name: 'Diego Mendoza',
      code: 'RC-2233',
      stamps: 8,
      rewardsRedeemed: 0,
      totalVisits: 8,
      joinedAt: '2026-11-02',
      lastVisit: '2026-12-19',
      visitDates: ['2026-12-01', '2026-12-06', '2026-12-12', '2026-12-16', '2026-12-19'],
      lastPromoSent: ''
    },
    {
      phone: '944778899',
      name: 'Valeria Soto',
      code: 'RC-8899',
      stamps: 3,
      rewardsRedeemed: 0,
      totalVisits: 3,
      joinedAt: '2026-11-20',
      lastVisit: '2026-12-12',
      visitDates: ['2026-11-20', '2026-12-01', '2026-12-12'],
      lastPromoSent: ''
    },
    {
      phone: '966334455',
      name: 'Mateo Quispe',
      code: 'RC-4455',
      stamps: 6,
      rewardsRedeemed: 1,
      totalVisits: 14,
      joinedAt: '2026-09-18',
      lastVisit: '2026-12-13',
      visitDates: ['2026-11-25', '2026-12-01', '2026-12-07', '2026-12-13'],
      lastPromoSent: ''
    },
    {
      phone: '933887766',
      name: 'Sofía Ramos',
      code: 'RC-7766',
      stamps: 2,
      rewardsRedeemed: 0,
      totalVisits: 4,
      joinedAt: '2026-10-05',
      lastVisit: '2026-12-03',
      visitDates: ['2026-10-15', '2026-11-02', '2026-11-18', '2026-12-03'],
      lastPromoSent: ''
    }
  ],
  readingClub: {
    bookTitle: 'El mundo de Sofía',
    author: 'Jostein Gaarder',
    nextDate: 'Miércoles 23 · 7:30 p.m.',
    location: 'Salón Ramos Coffee · Bellavista',
    capacity: 15,
    attendees: [
      { phone: '987654321', name: 'Camila Paredes', joinedAt: '2026-12-14', checkedIn: false },
      { phone: '944778899', name: 'Valeria Soto', joinedAt: '2026-12-16', checkedIn: true }
    ]
  },
  soldOutIds: ['pos-tiramisu'],
  priceOverrides: {},
  activityLog: [
    { id: 'act-1', time: 'Hoy 10:15', text: 'Sello #8 sumado a Diego Mendoza (Premio listo)' },
    { id: 'act-2', time: 'Ayer 19:40', text: 'Valeria Soto se inscribió al Club de Lectura' }
  ]
};

const listeners = new Set();
let state = loadState();

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizePhone(raw = '') {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('51') && digits.length === 11) {
    return digits.slice(2);
  }
  return digits.slice(0, 9);
}

function normalizeCustomer(c) {
  const lastVisit = c.lastVisit || todayIso();
  const baseVisits = Number(c.stamps || 0) + Number(c.rewardsRedeemed || 0) * appConfig.loyalty.stampsTarget;
  return {
    ...c,
    totalVisits: Number.isFinite(Number(c.totalVisits)) ? Number(c.totalVisits) : Math.max(1, baseVisits),
    visitDates: Array.isArray(c.visitDates) && c.visitDates.length ? c.visitDates : [lastVisit],
    lastVisit,
    lastPromoSent: c.lastPromoSent || '',
    promoHistory: Array.isArray(c.promoHistory) ? c.promoHistory : []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const customers = Array.isArray(parsed.customers) ? parsed.customers.map(normalizeCustomer) : clone(DEFAULT_STATE.customers);
    return {
      ...clone(DEFAULT_STATE),
      ...parsed,
      customers,
      readingClub: {
        ...clone(DEFAULT_STATE.readingClub),
        ...(parsed.readingClub || {})
      }
    };
  } catch {
    return clone(DEFAULT_STATE);
  }
}

function nowLabel() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hoy ${hh}:${mm}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function commit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback silencioso si el almacenamiento está restringido
  }
  const snapshot = getState();
  listeners.forEach((fn) => fn(snapshot));
}

function pushActivity(text) {
  state.activityLog.unshift({
    id: `act-${Date.now()}`,
    time: nowLabel(),
    text
  });
  state.activityLog = state.activityLog.slice(0, 20);
}

export function isCloudEnabled() {
  return Boolean(appConfig.firebaseConfig && appConfig.firebaseConfig.projectId);
}

export function getModeLabel() {
  return isCloudEnabled()
    ? 'Conectado a Firebase Firestore (Tiempo real)'
    : 'Modo Demo Local · Listo para conectar a Firebase Firestore';
}

export function getState() {
  return clone(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getActiveCustomerPhone() {
  try {
    return localStorage.getItem(ACTIVE_CUSTOMER_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveCustomerPhone(phone) {
  try {
    if (phone) localStorage.setItem(ACTIVE_CUSTOMER_KEY, normalizePhone(phone));
    else localStorage.removeItem(ACTIVE_CUSTOMER_KEY);
  } catch {
    // Sin acción
  }
}

export function findCustomerByPhone(phone) {
  const clean = normalizePhone(phone);
  return state.customers.find((c) => c.phone === clean) || null;
}

export function registerOrLoginCustomer({ name, phone }) {
  const cleanPhone = normalizePhone(phone);
  const cleanName = String(name || '').trim();
  if (cleanPhone.length !== 9) {
    return { ok: false, error: 'Ingresa un celular peruano de 9 dígitos (ej. 987654321).' };
  }

  let customer = state.customers.find((c) => c.phone === cleanPhone);
  let isNew = false;

  if (!customer) {
    if (cleanName.length < 2) {
      return { ok: false, error: 'Escribe tu nombre para crear tu tarjeta digital.' };
    }
    isNew = true;
    customer = {
      phone: cleanPhone,
      name: cleanName,
      code: `RC-${cleanPhone.slice(-4)}`,
      stamps: 1,
      rewardsRedeemed: 0,
      totalVisits: 1,
      joinedAt: todayIso(),
      lastVisit: todayIso(),
      visitDates: [todayIso()],
      lastPromoSent: '',
      promoHistory: []
    };
    state.customers.unshift(customer);
    pushActivity(`Nuevo socio en Club Ramos: ${customer.name} (+1 sello de bienvenida)`);
    commit();
  } else if (cleanName && cleanName.length >= 2 && customer.name !== cleanName) {
    customer.name = cleanName;
    commit();
  }

  setActiveCustomerPhone(cleanPhone);
  return { ok: true, customer: clone(customer), isNew };
}

export function addStamp(phone) {
  const clean = normalizePhone(phone);
  const customer = state.customers.find((c) => c.phone === clean);
  if (!customer) return { ok: false, error: 'Cliente no encontrado.' };

  const today = todayIso();
  customer.stamps = Math.min(appConfig.loyalty.stampsTarget + 4, customer.stamps + 1);
  customer.totalVisits = Number(customer.totalVisits || 0) + 1;
  customer.lastVisit = today;
  if (!Array.isArray(customer.visitDates)) customer.visitDates = [];
  if (customer.visitDates[customer.visitDates.length - 1] !== today) {
    customer.visitDates.push(today);
    if (customer.visitDates.length > 30) customer.visitDates = customer.visitDates.slice(-30);
  }
  const ready = customer.stamps >= appConfig.loyalty.stampsTarget;
  pushActivity(
    ready
      ? `Sello #${customer.stamps} sumado a ${customer.name} (Premio disponible)`
      : `Sello #${customer.stamps} sumado a ${customer.name}`
  );
  commit();
  return { ok: true, customer: clone(customer), rewardReady: ready };
}

export function redeemReward(phone) {
  const clean = normalizePhone(phone);
  const customer = state.customers.find((c) => c.phone === clean);
  if (!customer) return { ok: false, error: 'Cliente no encontrado.' };
  if (customer.stamps < appConfig.loyalty.stampsTarget) {
    return { ok: false, error: `Faltan ${appConfig.loyalty.stampsTarget - customer.stamps} sellos para canjear.` };
  }

  customer.stamps -= appConfig.loyalty.stampsTarget;
  customer.rewardsRedeemed += 1;
  customer.lastVisit = todayIso();
  pushActivity(`Premio canjeado por ${customer.name} (${appConfig.loyalty.rewardText})`);
  commit();
  return { ok: true, customer: clone(customer) };
}

export function reserveReadingClub({ name, phone }) {
  const cleanPhone = normalizePhone(phone);
  const cleanName = String(name || '').trim();
  if (cleanPhone.length !== 9 || cleanName.length < 2) {
    return { ok: false, error: 'Completa tu nombre y celular (9 dígitos) para guardar tu lugar.' };
  }
  if (state.readingClub.attendees.some((a) => a.phone === cleanPhone)) {
    return { ok: false, error: 'Ya tienes un lugar reservado para esta sesión.' };
  }
  if (state.readingClub.attendees.length >= state.readingClub.capacity) {
    return { ok: false, error: 'La sesión alcanzó su cupo máximo.' };
  }

  state.readingClub.attendees.push({
    phone: cleanPhone,
    name: cleanName,
    joinedAt: todayIso(),
    checkedIn: false
  });
  pushActivity(`${cleanName} reservó cupo en el Club de Lectura`);
  commit();
  return { ok: true };
}

export function cancelReadingClub(phone) {
  const clean = normalizePhone(phone);
  const before = state.readingClub.attendees.length;
  state.readingClub.attendees = state.readingClub.attendees.filter((a) => a.phone !== clean);
  if (state.readingClub.attendees.length === before) {
    return { ok: false, error: 'No se encontró la reserva.' };
  }
  pushActivity(`Reserva liberada en el Club de Lectura (${clean})`);
  commit();
  return { ok: true };
}

export function toggleReadingCheckIn(phone) {
  const clean = normalizePhone(phone);
  const attendee = state.readingClub.attendees.find((a) => a.phone === clean);
  if (!attendee) return { ok: false };
  attendee.checkedIn = !attendee.checkedIn;
  commit();
  return { ok: true, checkedIn: attendee.checkedIn };
}

export function updateReadingClubSession({ bookTitle, author, nextDate, capacity }) {
  if (bookTitle) state.readingClub.bookTitle = String(bookTitle).trim();
  if (author !== undefined) state.readingClub.author = String(author).trim();
  if (nextDate) state.readingClub.nextDate = String(nextDate).trim();
  const capNum = Number(capacity);
  if (Number.isFinite(capNum) && capNum >= 1 && capNum <= 100) {
    state.readingClub.capacity = Math.round(capNum);
  }
  pushActivity(`Sesión Club de Lectura actualizada: ${state.readingClub.bookTitle}`);
  commit();
  return { ok: true };
}

export function toggleSoldOut(productId) {
  const idx = state.soldOutIds.indexOf(productId);
  if (idx >= 0) state.soldOutIds.splice(idx, 1);
  else state.soldOutIds.push(productId);
  commit();
  return idx < 0;
}

export function updateProductPrice(productId, newPrice) {
  const value = Number(newPrice);
  if (!Number.isFinite(value) || value <= 0) return { ok: false };
  state.priceOverrides[productId] = Number(value.toFixed(2));
  commit();
  return { ok: true };
}

export function getEffectivePrice(product) {
  const override = state.priceOverrides[product.id];
  return Number.isFinite(override) ? override : product.price;
}

export function isProductSoldOut(productId) {
  return state.soldOutIds.includes(productId);
}

export function markPromoSent(phone, payload = 'Promo') {
  const clean = normalizePhone(phone);
  const customer = state.customers.find((c) => c.phone === clean);
  if (!customer) return { ok: false };
  const isObj = payload && typeof payload === 'object';
  const promoTitle = String(isObj ? payload.promoTitle : payload || 'Promo').trim();
  const channel = isObj && payload.channel ? String(payload.channel).toUpperCase() : 'PWA';
  const date = todayIso();

  customer.lastPromoSent = date;
  if (!Array.isArray(customer.promoHistory)) customer.promoHistory = [];
  customer.promoHistory.unshift({ promoTitle, channel, date });
  if (customer.promoHistory.length > 10) customer.promoHistory = customer.promoHistory.slice(0, 10);

  pushActivity(`${promoTitle} (${channel}) enviada a ${customer.name}`);
  commit();
  return { ok: true, customer: clone(customer) };
}
