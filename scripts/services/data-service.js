import { appConfig } from '../config/app-config.js';
import {
  collection,
  doc,
  getCurrentBarista,
  getDoc,
  getFirebaseServices,
  onBaristaAuthChange,
  onSnapshot,
  setDoc
} from './firebase-client.js';

const STORAGE_KEY = 'ramos_coffee_state_v1';
const ACTIVE_CUSTOMER_KEY = 'ramos_coffee_active_phone_v1';

const EMPTY_CLOUD_STATE = {
  customers: [],
  soldOutIds: [],
  priceOverrides: {},
  activityLog: []
};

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
  soldOutIds: [],
  priceOverrides: {},
  activityLog: [
    { id: 'act-1', time: 'Hoy 10:15', text: 'Sello #8 sumado a Diego Mendoza (Premio listo)' }
  ]
};

const listeners = new Set();
let state = loadState();
let cloudSyncStarted = false;
let baristaCustomersUnsub = null;
let baristaActivityUnsub = null;
let activeCustomerUnsub = null;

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
  if (isCloudEnabled()) {
    return clone(EMPTY_CLOUD_STATE);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const customers = Array.isArray(parsed.customers) ? parsed.customers.map(normalizeCustomer) : clone(DEFAULT_STATE.customers);
    return {
      ...clone(DEFAULT_STATE),
      ...parsed,
      customers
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

function notifyListeners() {
  const snapshot = getState();
  listeners.forEach((fn) => fn(snapshot));
}

function commit() {
  if (!isCloudEnabled()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Fallback silencioso si el almacenamiento está restringido
    }
  }
  notifyListeners();
}

function syncStoreConfigField(patch) {
  if (!isCloudEnabled() || !getCurrentBarista()) return;
  const services = getFirebaseServices();
  if (!services) return;
  setDoc(doc(services.db, 'store', 'config'), patch, { merge: true }).catch(() => null);
}

function syncActivityToCloud() {
  if (!isCloudEnabled() || !getCurrentBarista()) return;
  const services = getFirebaseServices();
  if (!services) return;
  setDoc(doc(services.db, 'admin', 'activity'), { activityLog: state.activityLog }, { merge: true }).catch(() => null);
}

function syncCustomerToCloud(customer) {
  if (!isCloudEnabled() || !customer?.phone) return;
  const services = getFirebaseServices();
  if (!services) return;
  const payload = { ...customer };
  setDoc(doc(services.db, 'customers', customer.phone), payload, { merge: Boolean(getCurrentBarista()) }).catch(() => null);
}

function upsertLocalCustomer(rawCustomer) {
  const normalized = normalizeCustomer(rawCustomer);
  const idx = state.customers.findIndex((c) => c.phone === normalized.phone);
  if (idx >= 0) state.customers[idx] = normalized;
  else state.customers.unshift(normalized);
  return normalized;
}

export async function fetchCustomerFromCloud(phone) {
  const clean = normalizePhone(phone);
  if (clean.length !== 9) return null;
  if (!isCloudEnabled()) return findCustomerByPhone(clean);
  const services = getFirebaseServices();
  if (!services) return null;
  try {
    const snap = await getDoc(doc(services.db, 'customers', clean));
    if (!snap.exists()) return null;
    const customer = upsertLocalCustomer({ ...snap.data(), phone: clean });
    notifyListeners();
    return clone(customer);
  } catch {
    return null;
  }
}

function watchActiveCustomer(phone) {
  if (activeCustomerUnsub) {
    activeCustomerUnsub();
    activeCustomerUnsub = null;
  }
  const clean = normalizePhone(phone);
  if (!isCloudEnabled() || clean.length !== 9) return;
  const services = getFirebaseServices();
  if (!services) return;

  activeCustomerUnsub = onSnapshot(
    doc(services.db, 'customers', clean),
    (snap) => {
      if (!snap.exists()) return;
      const prevExisting = state.customers.find((c) => c.phone === clean);
      const prev = prevExisting ? clone(prevExisting) : null;
      const next = upsertLocalCustomer({ ...snap.data(), phone: clean });
      notifyListeners();

      if (prev && typeof window !== 'undefined') {
        const stampsUp = Number(next.stamps || 0) > Number(prev.stamps || 0);
        const rewardsUp = Number(next.rewardsRedeemed || 0) > Number(prev.rewardsRedeemed || 0);
        if (stampsUp || rewardsUp) {
          window.dispatchEvent(
            new CustomEvent('ramos:stamp-updated', {
              detail: {
                customer: clone(next),
                prevStamps: Number(prev.stamps || 0),
                nextStamps: Number(next.stamps || 0),
                prevRewards: Number(prev.rewardsRedeemed || 0),
                nextRewards: Number(next.rewardsRedeemed || 0)
              }
            })
          );
        }

        const nextPromo = Array.isArray(next.promoHistory) ? next.promoHistory[0] : null;
        const prevPromo = Array.isArray(prev.promoHistory) ? prev.promoHistory[0] : null;
        const promoChanged =
          nextPromo &&
          (!prevPromo ||
            nextPromo.promoTitle !== prevPromo.promoTitle ||
            nextPromo.date !== prevPromo.date ||
            nextPromo.channel !== prevPromo.channel);
        if (promoChanged) {
          window.dispatchEvent(
            new CustomEvent('ramos:promo-received', {
              detail: { customer: clone(next), promo: clone(nextPromo) }
            })
          );
        }
      }
    },
    () => null
  );
}

export function startCloudSync({ onStoreConfig, onBaristaAuth } = {}) {
  if (!isCloudEnabled() || cloudSyncStarted) return;
  const services = getFirebaseServices();
  if (!services) return;
  cloudSyncStarted = true;

  // Config pública en tiempo real (agotados, precios, promos, delivery)
  onSnapshot(
    doc(services.db, 'store', 'config'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() || {};
        if (Array.isArray(data.soldOutIds)) state.soldOutIds = data.soldOutIds;
        if (data.priceOverrides && typeof data.priceOverrides === 'object') {
          state.priceOverrides = data.priceOverrides;
        }
        if (typeof onStoreConfig === 'function') onStoreConfig(data);
        notifyListeners();
      }
    },
    () => null
  );

  // Escuchar en tiempo real la tarjeta activa del cliente si ya estaba guardada
  const activePhone = getActiveCustomerPhone();
  if (activePhone) {
    watchActiveCustomer(activePhone);
  }

  // Suscripción a sesión de barista (lista completa de clientes y actividad privada)
  onBaristaAuthChange((user) => {
    if (baristaCustomersUnsub) { baristaCustomersUnsub(); baristaCustomersUnsub = null; }
    if (baristaActivityUnsub) { baristaActivityUnsub(); baristaActivityUnsub = null; }

    if (user) {
      baristaCustomersUnsub = onSnapshot(
        collection(services.db, 'customers'),
        (snap) => {
          const list = [];
          snap.forEach((d) => list.push(normalizeCustomer({ ...d.data(), phone: d.id })));
          list.sort((a, b) => String(b.lastVisit || '').localeCompare(String(a.lastVisit || '')));
          state.customers = list;
          notifyListeners();
        },
        () => null
      );
      baristaActivityUnsub = onSnapshot(
        doc(services.db, 'admin', 'activity'),
        (snap) => {
          if (snap.exists() && Array.isArray(snap.data()?.activityLog)) {
            state.activityLog = snap.data().activityLog;
            notifyListeners();
          }
        },
        () => null
      );
    } else {
      const keep = getActiveCustomerPhone();
      state.customers = keep ? state.customers.filter((c) => c.phone === keep) : [];
      state.activityLog = [];
      notifyListeners();
    }

    if (typeof onBaristaAuth === 'function') onBaristaAuth(user);
  });
}

function pushActivity(text) {
  state.activityLog.unshift({
    id: `act-${Date.now()}`,
    time: nowLabel(),
    text
  });
  state.activityLog = state.activityLog.slice(0, 20);
  syncActivityToCloud();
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
  const clean = phone ? normalizePhone(phone) : '';
  try {
    if (clean) localStorage.setItem(ACTIVE_CUSTOMER_KEY, clean);
    else localStorage.removeItem(ACTIVE_CUSTOMER_KEY);
  } catch {
    // Sin acción
  }
  watchActiveCustomer(clean);
}

export function findCustomerByPhone(phone) {
  const clean = normalizePhone(phone);
  return state.customers.find((c) => c.phone === clean) || null;
}

export function registerOrLoginCustomer({ name, phone, privacyAccepted = false, marketingConsent = false }) {
  const cleanPhone = normalizePhone(phone);
  const cleanName = String(name || '').trim();
  if (cleanPhone.length !== 9) {
    return { ok: false, error: 'Ingresa un celular peruano de 9 dígitos (ej. 987654321).' };
  }

  let customer = state.customers.find((c) => c.phone === cleanPhone);
  let isNew = false;
  const consentAt = new Date().toISOString();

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
      promoHistory: [],
      privacyAccepted: Boolean(privacyAccepted),
      marketingConsent: Boolean(marketingConsent),
      consentAt
    };
    state.customers.unshift(customer);
    pushActivity(`Nuevo socio en Club Ramo's: ${customer.name} (+1 sello de bienvenida)`);
    syncCustomerToCloud(customer);
    commit();
  } else {
    let changed = false;
    if (cleanName && cleanName.length >= 2 && customer.name !== cleanName) {
      customer.name = cleanName;
      changed = true;
    }
    if (privacyAccepted) {
      customer.privacyAccepted = true;
      customer.marketingConsent = Boolean(marketingConsent);
      customer.consentAt = consentAt;
      changed = true;
    }
    if (changed) {
      if (getCurrentBarista()) syncCustomerToCloud(customer);
      commit();
    }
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
  syncCustomerToCloud(customer);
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
  syncCustomerToCloud(customer);
  commit();
  return { ok: true, customer: clone(customer) };
}

export function toggleSoldOut(productId) {
  const idx = state.soldOutIds.indexOf(productId);
  if (idx >= 0) state.soldOutIds.splice(idx, 1);
  else state.soldOutIds.push(productId);
  syncStoreConfigField({ soldOutIds: [...state.soldOutIds] });
  commit();
  return idx < 0;
}

export function updateProductPrice(productId, newPrice) {
  const value = Number(newPrice);
  if (!Number.isFinite(value) || value <= 0) return { ok: false };
  state.priceOverrides[productId] = Number(value.toFixed(2));
  syncStoreConfigField({ priceOverrides: { ...state.priceOverrides } });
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
  syncCustomerToCloud(customer);
  commit();
  return { ok: true, customer: clone(customer) };
}
