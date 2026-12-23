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
  document.documentElement.classList.remove('has-splash');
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

  const overlay = document.getElementById('splash-overlay');
  if (seen) {
    document.documentElement.classList.remove('has-splash');
    overlay?.remove();
    return;
  }

  if (!overlay) return;
  document.documentElement.classList.add('has-splash');

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const caption = overlay.querySelector('#splash-caption');
  const percentEl = overlay.querySelector('#splash-percent');
  const enterBtn = overlay.querySelector('#splash-enter-btn');
  if (!caption || !percentEl || !enterBtn) return;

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
