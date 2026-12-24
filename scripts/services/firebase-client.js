import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { appConfig } from '../config/app-config.js';

let firebaseApp = null;
let firestoreDb = null;
let firebaseAuth = null;

export function isFirebaseConfigured() {
  return Boolean(
    appConfig.firebaseConfig &&
      appConfig.firebaseConfig.projectId &&
      appConfig.firebaseConfig.apiKey
  );
}

export function getFirebaseServices() {
  if (!isFirebaseConfigured()) return null;
  if (!firebaseApp) {
    firebaseApp = initializeApp(appConfig.firebaseConfig);
    firestoreDb = getFirestore(firebaseApp);
    firebaseAuth = getAuth(firebaseApp);
  }
  return { app: firebaseApp, db: firestoreDb, auth: firebaseAuth };
}

export function getCurrentBarista() {
  const services = getFirebaseServices();
  return services ? services.auth.currentUser : null;
}

export function onBaristaAuthChange(callback) {
  const services = getFirebaseServices();
  if (!services) return () => {};
  return onAuthStateChanged(services.auth, callback);
}

export async function signInBarista(email, password) {
  const services = getFirebaseServices();
  if (!services) return { ok: false, error: 'Firebase no está configurado.' };
  try {
    const cred = await signInWithEmailAndPassword(
      services.auth,
      String(email || '').trim(),
      String(password || '')
    );
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = err?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return { ok: false, error: 'Correo o contraseña incorrectos.' };
    }
    if (code === 'auth/invalid-email') {
      return { ok: false, error: 'Ingresa un correo electrónico válido.' };
    }
    if (code === 'auth/too-many-requests') {
      return { ok: false, error: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' };
    }
    return { ok: false, error: 'No se pudo iniciar sesión. Revisa tu conexión.' };
  }
}

export async function signOutBarista() {
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export async function sendBaristaPasswordReset(email) {
  const services = getFirebaseServices();
  if (!services) return { ok: false, error: 'Firebase no está configurado.' };
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Escribe tu correo electrónico arriba primero.' };
  }
  try {
    await sendPasswordResetEmail(services.auth, cleanEmail);
    return { ok: true };
  } catch {
    return { ok: false, error: 'No se pudo enviar el enlace. Verifica el correo.' };
  }
}

export { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc };
