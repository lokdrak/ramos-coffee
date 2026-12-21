import { appConfig } from '../config/app-config.js';

const DELIVERY_STORAGE_KEY = 'ramos_coffee_delivery_v1';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadZones() {
  try {
    const raw = localStorage.getItem(DELIVERY_STORAGE_KEY);
    if (!raw) return clone(appConfig.deliveryZones);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) return parsed;
    return clone(appConfig.deliveryZones);
  } catch {
    return clone(appConfig.deliveryZones);
  }
}

let zones = loadZones();

function saveZones() {
  try {
    localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(zones));
  } catch {
    // Fallback silencioso si el almacenamiento está restringido
  }
}

export function getDeliveryZones() {
  return clone(zones);
}

export function updateDeliveryZone(id, { maxKm, fee }) {
  const zone = zones.find((z) => z.id === id);
  if (!zone) return { ok: false, error: 'Zona no encontrada.' };

  if (maxKm !== undefined && !zone.confirmOnWa) {
    const parsedKm = Number(maxKm);
    if (!Number.isFinite(parsedKm) || parsedKm <= 0) {
      return { ok: false, error: 'Ingresa un límite de km válido.' };
    }
    zone.maxKm = Number(parsedKm.toFixed(1));
  }

  if (fee !== undefined && !zone.confirmOnWa) {
    const parsedFee = Number(fee);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      return { ok: false, error: 'Ingresa una tarifa válida.' };
    }
    zone.fee = Number(parsedFee.toFixed(2));
  }

  saveZones();
  return { ok: true, zone: clone(zone) };
}

export function resetDeliveryZones() {
  zones = clone(appConfig.deliveryZones);
  saveZones();
  return getDeliveryZones();
}

export function calcRoadKm(lat, lng) {
  const origin = appConfig.storeCoords || { lat: -12.0628, lng: -77.1105 };
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat - origin.lat);
  const dLng = toRad(lng - origin.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(origin.lat)) *
      Math.cos(toRad(lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  const urbanKm = straightKm * 1.25;
  return Number(Math.max(0.1, urbanKm).toFixed(1));
}

export function findZoneByKm(km) {
  const sorted = [...zones].sort((a, b) => a.maxKm - b.maxKm);
  const match = sorted.find((z) => km <= z.maxKm);
  return clone(match || sorted[sorted.length - 1]);
}
