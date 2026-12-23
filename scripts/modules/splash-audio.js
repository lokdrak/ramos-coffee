const SPLASH_SEEN_KEY = 'ramos_coffee_splash_seen_v1';
const AUDIO_SRC = './assets/audio/ambient-music.mp3';
const TARGET_VOLUME = 0.32;
const MIN_DURATION_MS = 1700;
const MAX_DURATION_MS = 3500;

const PRELOAD_IMAGES = [
  './assets/icon-ramos.jpeg',
  './assets/productos/esp-coffee-ramos.jpg',
  './assets/productos/esp-cb-tonic.jpg',
  './assets/productos/esp-affogato-brownie.jpg',
  './assets/productos/esp-frappuccino.jpg'
];

let audioEl = null;
let isPlaying = false;
let userEnabledAudio = false;
let pausedByVisibility = false;
let fadeRafId = null;

function getAudio() {
  if (!audioEl) {
    audioEl = new Audio(AUDIO_SRC);
    audioEl.loop = true;
    audioEl.preload = 'auto';
    audioEl.volume = 0;
  }
  return audioEl;
}

function fadeVolume(targetEl, from, to, durationMs, onDone) {
  if (fadeRafId) cancelAnimationFrame(fadeRafId);
  const start = performance.now();
  const safeFrom = Math.max(0, Math.min(1, from));
  const safeTo = Math.max(0, Math.min(1, to));
  targetEl.volume = safeFrom;

  function step(now) {
    const t = Math.min(1, (now - start) / Math.max(1, durationMs));
    const eased = 1 - Math.pow(1 - t, 3);
    targetEl.volume = safeFrom + (safeTo - safeFrom) * eased;
    if (t < 1) {
      fadeRafId = requestAnimationFrame(step);
    } else {
      fadeRafId = null;
      if (typeof onDone === 'function') onDone();
    }
  }
  fadeRafId = requestAnimationFrame(step);
}

function getHeaderButtonMarkup(playing) {
  if (playing) {
    return `
      <span class="eq-bars" aria-hidden="true">
        <span class="eq-bar"></span>
        <span class="eq-bar"></span>
        <span class="eq-bar"></span>
      </span>
    `;
  }
  return `
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <line x1="23" y1="9" x2="17" y2="15"/>
      <line x1="17" y1="9" x2="23" y2="15"/>
    </svg>
  `;
}

function updateHeaderButton() {
  const btn = document.getElementById('audio-toggle-btn');
  if (!btn) return;
  btn.classList.toggle('is-playing', isPlaying);
  btn.setAttribute('aria-pressed', String(isPlaying));
  btn.title = isPlaying ? 'Pausar música ambiental' : 'Activar música ambiental';
  btn.innerHTML = getHeaderButtonMarkup(isPlaying);
}

function startAudioSync() {
  const audio = getAudio();
  userEnabledAudio = true;
  pausedByVisibility = false;
  audio.volume = 0.01;
  isPlaying = true;
  updateHeaderButton();

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => fadeVolume(audio, audio.volume, TARGET_VOLUME, 900))
      .catch(() => {
        isPlaying = false;
        userEnabledAudio = false;
        updateHeaderButton();
      });
  } else {
    fadeVolume(audio, 0.01, TARGET_VOLUME, 900);
  }
}

function pauseAudioSmooth() {
  const audio = getAudio();
  isPlaying = false;
  updateHeaderButton();
  fadeVolume(audio, audio.volume, 0, 260, () => {
    if (!isPlaying) audio.pause();
  });
}

function bindHeaderToggleAndVisibility() {
  const btn = document.getElementById('audio-toggle-btn');
  if (btn && !btn.dataset.audioBound) {
    btn.dataset.audioBound = '1';
    btn.addEventListener('click', () => {
      if (isPlaying) {
        userEnabledAudio = false;
        pauseAudioSmooth();
      } else {
        startAudioSync();
      }
    });
  }
  updateHeaderButton();

  document.addEventListener('visibilitychange', () => {
    const audio = getAudio();
    if (document.hidden && isPlaying) {
      pausedByVisibility = true;
      audio.pause();
      isPlaying = false;
      updateHeaderButton();
    } else if (!document.hidden && pausedByVisibility && userEnabledAudio) {
      pausedByVisibility = false;
      audio.play()
        .then(() => {
          isPlaying = true;
          updateHeaderButton();
          fadeVolume(audio, 0.02, TARGET_VOLUME, 500);
        })
        .catch(() => null);
    }
  });
}

function buildMokaSvg() {
  return `
    <svg class="moka-svg" viewBox="0 0 120 144" aria-hidden="true">
      <line class="coffee-stream" x1="97" y1="68" x2="97" y2="140" stroke="#6e3c20" stroke-width="5.2" stroke-linecap="round"/>
      <line class="coffee-stream" x1="95.8" y1="70" x2="95.8" y2="138" stroke="#c48b47" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>
      <g class="moka-pot-group">
        <!-- Asa oscura -->
        <path d="M31 40 C13 40, 11 72, 29 74 L33 68 C22 66, 22 48, 33 48 Z" fill="#102321" stroke="#081615" stroke-width="2" stroke-linejoin="round"/>
        <!-- Cuerpo superior octogonal -->
        <path d="M34 38 L74 38 L86 35 L78 49 L70 72 L38 72 Z" fill="#efe7d6" stroke="#102321" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Brillo y facetado -->
        <path d="M44 38 L46 72 L58 72 L60 38 Z" fill="#fbf8f2" opacity="0.72"/>
        <path d="M60 38 L58 72 L70 72 L74 38 Z" fill="#d8ccb4" opacity="0.88"/>
        <!-- Aro caramelo central -->
        <rect x="37" y="70" width="34" height="6" rx="2.5" fill="#c48b47" stroke="#102321" stroke-width="2"/>
        <!-- Base inferior -->
        <path d="M38 76 L70 76 L75 106 L33 106 Z" fill="#e5dac2" stroke="#102321" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M54 76 L70 76 L75 106 L54 106 Z" fill="#d0c2a7" opacity="0.86"/>
        <!-- Válvula lateral -->
        <circle cx="43" cy="90" r="2.6" fill="#c48b47" stroke="#102321" stroke-width="1.3"/>
        <!-- Tapa y perilla -->
        <path d="M32 38 L54 24 L76 38 Z" fill="#dfd3bc" stroke="#102321" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M50 25 L50 18 C50 15.5, 58 15.5, 58 18 L58 25 Z" fill="#102321" stroke="#081615" stroke-width="1.6"/>
      </g>
    </svg>
  `;
}

function createSplashMarkup() {
  return `
    <div class="splash-overlay" id="splash-overlay" role="dialog" aria-modal="true" aria-label="Cargando Ramos Coffee">
      <div class="splash-brand">
        <img src="./assets/icon-ramos.jpeg" alt="Ramos Coffee" class="splash-logo" />
        <h1 class="splash-title">Ramos Coffee</h1>
        <p class="splash-subtitle">Café de Especialidad · Bellavista</p>
      </div>

      <div class="splash-loader-stage">
        <div class="moka-stage">
          <div class="moka-mover">${buildMokaSvg()}</div>
          <div class="coffee-bar-track" aria-hidden="true">
            <div class="coffee-bar-fill"></div>
          </div>
        </div>

        <div class="splash-meta-row">
          <span class="splash-caption" id="splash-caption">CARGANDO MOTIVACIÓN...</span>
          <span class="splash-percent" id="splash-percent">0%</span>
        </div>
      </div>

      <div class="splash-actions">
        <button class="splash-enter-btn" id="splash-enter-btn" type="button" disabled>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 18V5l12-2v13"/>
            <circle cx="6" cy="18" r="3"/>
            <circle cx="18" cy="16" r="3"/>
          </svg>
          <span>Ingresar</span>
        </button>
      </div>
    </div>
  `;
}

function trackRealAssets(onProgress) {
  const audio = getAudio();
  const tasks = [
    document.fonts ? document.fonts.ready.catch(() => null) : Promise.resolve(),
    ...PRELOAD_IMAGES.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = resolve;
          img.onerror = resolve;
          img.src = src;
        })
    ),
    new Promise((resolve) => {
      if (audio.readyState >= 2) {
        resolve();
        return;
      }
      const done = () => {
        clearTimeout(timer);
        audio.removeEventListener('canplay', done);
        audio.removeEventListener('loadedmetadata', done);
        audio.removeEventListener('error', done);
        resolve();
      };
      const timer = setTimeout(done, 1500);
      audio.addEventListener('canplay', done, { once: true });
      audio.addEventListener('loadedmetadata', done, { once: true });
      audio.addEventListener('error', done, { once: true });
    })
  ];

  let completed = 0;
  const total = tasks.length;
  tasks.forEach((task) => {
    Promise.resolve(task).finally(() => {
      completed += 1;
      onProgress(completed / total);
    });
  });
}

function closeSplash(overlay, prevOverflow) {
  try {
    sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
  overlay.classList.add('is-leaving');
  document.body.style.overflow = prevOverflow;
  setTimeout(() => {
    overlay.remove();
  }, 480);
}

export function initSplashAndAudio() {
  bindHeaderToggleAndVisibility();

  let seen = false;
  try {
    seen = sessionStorage.getItem(SPLASH_SEEN_KEY) === '1';
  } catch {
    seen = false;
  }
  if (seen) return;

  const root = document.getElementById('splash-root');
  if (!root) return;

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  root.innerHTML = createSplashMarkup();

  const overlay = root.querySelector('#splash-overlay');
  const caption = root.querySelector('#splash-caption');
  const percentEl = root.querySelector('#splash-percent');
  const enterBtn = root.querySelector('#splash-enter-btn');
  if (!overlay || !caption || !percentEl || !enterBtn) return;

  let realProgress = 0;
  let displayed = 0;
  let ready = false;
  const startedAt = performance.now();

  trackRealAssets((ratio) => {
    realProgress = Math.max(realProgress, ratio * 100);
  });

  function markReady() {
    if (ready) return;
    ready = true;
    overlay.style.setProperty('--progress', '100');
    percentEl.textContent = '100%';
    caption.textContent = '¡LISTO TU CAFÉ!';
    overlay.classList.add('is-ready');
    enterBtn.disabled = false;
  }

  function tick(now) {
    if (ready) return;
    const elapsed = now - startedAt;
    const timeCap = (elapsed / MIN_DURATION_MS) * 100;
    const target = elapsed >= MAX_DURATION_MS ? 100 : Math.min(realProgress, timeCap);
    displayed += (target - displayed) * 0.16;
    if (elapsed >= MAX_DURATION_MS || (realProgress >= 100 && elapsed >= MIN_DURATION_MS && displayed >= 99)) {
      markReady();
      return;
    }
    const clamped = Math.max(0, Math.min(99.6, displayed));
    overlay.style.setProperty('--progress', clamped.toFixed(2));
    percentEl.textContent = `${Math.round(clamped)}%`;
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  enterBtn.addEventListener('click', () => {
    if (!ready) return;
    startAudioSync();
    closeSplash(overlay, prevOverflow);
  });
}
