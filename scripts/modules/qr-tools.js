import { escapeHtml } from './ui-feedback.js';

let qrLibPromise = null;
let jsQrPromise = null;

function loadQrLib() {
  if (!qrLibPromise) {
    qrLibPromise = import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')
      .then((mod) => mod.default || mod)
      .catch(() => null);
  }
  return qrLibPromise;
}

function loadJsQr() {
  if (!jsQrPromise) {
    jsQrPromise = import('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm')
      .then((mod) => mod.default || mod)
      .catch(() => null);
  }
  return jsQrPromise;
}

export function buildCustomerQrPayload(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const clean = digits.startsWith('51') && digits.length === 11 ? digits.slice(2) : digits.slice(0, 9);
  return `RAMOS:${clean}`;
}

export function parseQrCustomerToken(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;

  const upper = text.toUpperCase();
  if (upper.startsWith('RAMOS:')) {
    const digits = upper.slice(6).replace(/\D/g, '');
    const clean = digits.startsWith('51') && digits.length === 11 ? digits.slice(2) : digits;
    if (clean.length === 9) return { phone: clean };
  }

  const onlyDigits = text.replace(/\D/g, '');
  if (onlyDigits.length === 11 && onlyDigits.startsWith('51')) {
    return { phone: onlyDigits.slice(2) };
  }
  if (onlyDigits.length === 9 && onlyDigits.startsWith('9')) {
    return { phone: onlyDigits };
  }

  const codeMatch = upper.match(/\bRC-[0-9]{4}\b/);
  if (codeMatch) return { code: codeMatch[0] };

  return null;
}

export async function mountQrCode(containerEl, payload, size = 200) {
  if (!containerEl) return;
  containerEl.innerHTML = `<span class="qr-loading-label">QR...</span>`;

  const QRCode = await loadQrLib();
  if (!QRCode || typeof QRCode.toString !== 'function') {
    containerEl.innerHTML = `<span class="qr-fallback-label">${escapeHtml(payload)}</span>`;
    return;
  }

  try {
    const svg = await QRCode.toString(String(payload || ''), {
      type: 'svg',
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#082f2d', light: '#ffffff' }
    });
    containerEl.innerHTML = svg;
  } catch {
    containerEl.innerHTML = `<span class="qr-fallback-label">${escapeHtml(payload)}</span>`;
  }
}

export function openQrZoomModal(customer, stampsTarget = 8) {
  const root = document.getElementById('modal-root');
  if (!root || !customer) return;

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const backdrop = document.createElement('div');
  backdrop.className = 'qr-zoom-backdrop';
  backdrop.innerHTML = `
    <div class="qr-zoom-card" role="dialog" aria-modal="true" aria-label="Código QR de ${escapeHtml(customer.name)}">
      <div class="qr-zoom-header">
        <span class="badge badge-pop">Club Ramo's</span>
        <h3>${escapeHtml(customer.name)}</h3>
        <p class="muted" style="font-size:0.82rem;">Muestra este QR en barra para sumar tu sello</p>
      </div>
      <div class="qr-zoom-box" id="qr-zoom-svg-host"></div>
      <div class="qr-zoom-code">${escapeHtml(customer.code)}</div>
      <div class="qr-zoom-meta">
        <span>Cel: <strong>${escapeHtml(customer.phone)}</strong></span>
        <span>·</span>
        <span><strong>${customer.stamps} / ${stampsTarget}</strong> sellos</span>
      </div>
      <button class="btn btn-primary btn-block" type="button" id="qr-zoom-close-btn">Cerrar</button>
    </div>
  `;

  root.appendChild(backdrop);
  mountQrCode(backdrop.querySelector('#qr-zoom-svg-host'), buildCustomerQrPayload(customer.phone), 220);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') close();
  };

  const onStampUpdated = (e) => {
    if (e.detail?.customer?.phone === customer.phone) {
      try {
        navigator.vibrate?.([80, 40, 120]);
      } catch {
        // Ignorar si vibración no está disponible
      }
      close();
    }
  };

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('ramos:stamp-updated', onStampUpdated);
    document.body.style.overflow = prevOverflow;
    backdrop.remove();
  };

  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('ramos:stamp-updated', onStampUpdated);
  backdrop.querySelector('#qr-zoom-close-btn')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
}

export function openQrScannerModal({ onScanned }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const backdrop = document.createElement('div');
  backdrop.className = 'qr-zoom-backdrop';
  backdrop.innerHTML = `
    <div class="qr-scan-card" role="dialog" aria-modal="true" aria-label="Escanear QR de Club Ramo's">
      <div class="qr-zoom-header">
        <span class="badge badge-ok">Cámara activa</span>
        <h3>Escanear QR Club Ramo's</h3>
        <p class="muted" style="font-size:0.8rem;">Apunta al código QR del cliente para sumar <strong>+1 sello</strong> automáticamente.</p>
      </div>
      <div class="qr-scan-viewport">
        <video class="qr-scan-video" id="qr-scan-video" playsinline muted autoplay></video>
        <div class="qr-scan-guide" aria-hidden="true"></div>
      </div>
      <p class="qr-scan-status" id="qr-scan-status">Iniciando cámara trasera...</p>
      <button class="btn btn-outline btn-block" type="button" id="qr-scan-close-btn">Cancelar</button>
    </div>
  `;

  root.appendChild(backdrop);

  const video = backdrop.querySelector('#qr-scan-video');
  const statusEl = backdrop.querySelector('#qr-scan-status');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  let stream = null;
  let rafId = null;
  let closed = false;
  let handled = false;
  let detector = null;
  let jsQrFn = null;
  let lastCheck = 0;

  const stopStream = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') close();
  };

  const close = () => {
    if (closed) return;
    closed = true;
    stopStream();
    document.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = prevOverflow;
    backdrop.remove();
  };

  document.addEventListener('keydown', onKeyDown);
  backdrop.querySelector('#qr-scan-close-btn')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  const handleMatch = (rawText) => {
    if (handled || closed) return;
    handled = true;
    try {
      navigator.vibrate?.(80);
    } catch {
      // Ignorar si vibración no está disponible
    }
    close();
    if (typeof onScanned === 'function') onScanned(rawText);
  };

  const scanLoop = async (now) => {
    if (closed || handled) return;
    if (video && video.readyState >= 2 && now - lastCheck >= 160) {
      lastCheck = now;
      try {
        if (detector) {
          const hits = await detector.detect(video);
          if (hits && hits.length > 0 && hits[0].rawValue) {
            handleMatch(hits[0].rawValue);
            return;
          }
        } else if (jsQrFn && ctx) {
          const w = video.videoWidth;
          const h = video.videoHeight;
          if (w > 0 && h > 0) {
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const result = jsQrFn(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
            if (result && result.data) {
              handleMatch(result.data);
              return;
            }
          }
        }
      } catch {
        // Reintentar en el siguiente fotograma
      }
    }
    rafId = requestAnimationFrame(scanLoop);
  };

  const start = async () => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      if (statusEl) statusEl.textContent = 'Tu navegador no permite usar la cámara aquí. Usa HTTPS o busca al socio por celular.';
      return;
    }

    if ('BarcodeDetector' in window) {
      try {
        detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch {
        detector = null;
      }
    }
    if (!detector) {
      jsQrFn = await loadJsQr();
      if (!jsQrFn) {
        if (statusEl) statusEl.textContent = 'No se pudo cargar el lector QR. Revisa tu conexión e intenta de nuevo.';
        return;
      }
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      if (closed) {
        stopStream();
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (statusEl) statusEl.textContent = 'Centra el código QR dentro del recuadro...';
      rafId = requestAnimationFrame(scanLoop);
    } catch {
      if (statusEl) statusEl.textContent = 'Permiso de cámara denegado o no disponible. Habilítalo en tu navegador para escanear.';
    }
  };

  start();
}
