// app.js — Controlador de Audio Sintético 0 KB, Horarios en Vivo, Sucursales, Video y Lightbox
import { syncSceneTheme } from './scene3d.js';

const RAW_REPO_BASE = 'https://raw.githubusercontent.com/linkuniversal/minimercado_abuedi/main/';

/* ==========================================================================
   1. MICRO-AUDIO SINTÉTICO TÁCTIL (0 KB, SIN ARCHIVOS EXTERNOS) + HÁPTICA
   ========================================================================== */
let audioCtx = null;

function triggerHaptic() {
  if ('vibrate' in navigator) {
    try { navigator.vibrate(9); } catch {}
  }
}

function playSynthSound(type = 'click') {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.08);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.05);
      gain.gain.setValueAtTime(0.028, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }
  } catch {}
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-sound], a, button');
  if (!el) return;
  triggerHaptic();
  const sType = el.getAttribute('data-sound') || 'click';
  playSynthSound(sType);
});

/* ==========================================================================
   2. MODO DUAL DÍA (#FDE202) / NOCHE MAXIKIOSCO (#000000)
   ========================================================================== */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
  syncSceneTheme(theme);

  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = theme === 'night' ? '☀️' : '🌙';

  const meta = document.getElementById('metaThemeColor');
  if (meta) meta.setAttribute('content', theme === 'night' ? '#050505' : '#FDE202');

  try { localStorage.setItem('abuedi_theme', theme); } catch {}
}

function initThemeController() {
  let initial = 'day';
  try {
    const saved = localStorage.getItem('abuedi_theme');
    if (saved === 'night' || saved === 'day') {
      initial = saved;
    } else {
      // Detecta automáticamente hora de Iguazú (UTC-3): de 20hs a 05hs activa modo Maxikiosco Nocturno
      const argDate = new Date(Date.now() - 3 * 3600000);
      const hr = argDate.getUTCHours();
      if (hr >= 20 || hr < 5) initial = 'night';
    }
  } catch {}
  applyTheme(initial);

  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme') || 'day';
      applyTheme(curr === 'day' ? 'night' : 'day');
    });
  }
}

/* ==========================================================================
   3. VIDEO SMART VIEWPORT (gondolas.mp4) + FALLBACK AUTOMÁTICO
   ========================================================================== */
function initSmartVideo() {
  const vid = document.getElementById('gondolasReel');
  const btnSound = document.getElementById('btnVideoSound');
  const iconMuted = document.getElementById('iconSoundMuted');
  const iconActive = document.getElementById('iconSoundActive');

  if (!vid) return;

  vid.addEventListener('error', () => {
    if (!vid.dataset.fb) {
      vid.dataset.fb = '1';
      vid.src = RAW_REPO_BASE + 'gondolas.mp4';
      vid.load();
    }
  });

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    }, { threshold: [0, 0.25] });
    obs.observe(vid);
  } else {
    vid.play().catch(() => {});
  }

  if (btnSound) {
    btnSound.addEventListener('click', () => {
      vid.muted = !vid.muted;
      if (iconMuted) iconMuted.style.display = vid.muted ? 'block' : 'none';
      if (iconActive) iconActive.style.display = vid.muted ? 'none' : 'block';
    });
  }
}

/* ==========================================================================
   4. SMART SCROLL PARA BOTÓN FLOTANTE DE OFERTONES
   ========================================================================== */
function initSmartFloatingCTA() {
  const heroBtn = document.getElementById('heroWhatsAppBtn');
  const floatBtn = document.getElementById('floatingOfertonBtn');
  if (!heroBtn || !floatBtn) return;

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          floatBtn.classList.remove('is-visible');
        } else {
          const rect = heroBtn.getBoundingClientRect();
          floatBtn.classList.toggle('is-visible', rect.top < 0);
        }
      });
    }, { threshold: 0 });
    obs.observe(heroBtn);
  }
}

/* ==========================================================================
   5. SELECTOR INTERACTIVO DE LAS 2 SUCURSALES + HORARIOS EN VIVO (UTC-3)
   ========================================================================== */
const BRANCHES = {
  minimercado: {
    name: 'Minimercado Abu Edi',
    rating: '★ 5.0 (26 opiniones)',
    address: 'Av. Antártida Argentina, Barrio Santa Rosa, Puerto Iguazú, Misiones',
    hours: 'Horario Google: Abierto · Cierra a las 11 p.m. (23:00 hs)',
    review: '“El mejor de Igua🫶🏻 recomendadisimo!” — Reseña en Google',
    embed: 'https://maps.google.com/maps?q=Minimercado+Abu+Edi,+Ant%C3%A1rtida+Argentina,+Puerto+Iguaz%C3%BA,+Misiones&t=&z=16&ie=UTF8&iwloc=&output=embed',
    link: 'https://maps.google.com/?q=Minimercado+Abu+Edi,+Ant%C3%A1rtida+Argentina,+Puerto+Iguaz%C3%BA',
    cta: 'Abrir Minimercado Abu Edi en Google Maps'
  },
  maxikiosco: {
    name: 'Maxikiosco Abu Edi',
    rating: '★ 5.0 (6 opiniones)',
    address: 'Felipe Varela 107 (frente a la cancha Galaxia), N3370 Puerto Iguazú, Misiones',
    hours: 'Horario Google: Abierto · Cierra a las 4 a.m. · Vier/Sáb/Dom noches de comida 🍕',
    review: 'Noches de comida en Maxikiosco: pizzas, panchos, sándwiches y promos en bebidas.',
    embed: 'https://maps.google.com/maps?q=Maxikiosco+Abu+Edi,+Felipe+Varela+107,+Puerto+Iguaz%C3%BA,+Misiones&t=&z=16&ie=UTF8&iwloc=&output=embed',
    link: 'https://maps.google.com/?q=Maxikiosco+Abu+Edi,+Felipe+Varela+107,+Puerto+Iguaz%C3%BA',
    cta: 'Abrir Maxikiosco Abu Edi en Google Maps'
  }
};

let activeBranchKey = 'minimercado';

function updateLiveBranchStatus() {
  const arg = new Date(Date.now() - 3 * 3600000);
  const hr = arg.getUTCHours();

  const miniOpen = hr >= 8 && hr < 23;
  const maxiOpen = hr >= 8 || hr < 4;

  const globalText = document.getElementById('liveBeaconText');
  const globalDot = document.getElementById('liveBeaconDot');
  const branchStatus = document.getElementById('branchStatusPill');

  if (globalText && globalDot) {
    if (miniOpen) {
      globalText.textContent = 'Abiertos en Iguazú';
      globalDot.style.background = '#16A34A';
    } else if (maxiOpen) {
      globalText.textContent = 'Maxikiosco hasta 4 AM';
      globalDot.style.background = '#16A34A';
    } else {
      globalText.textContent = 'Puerto Iguazú';
      globalDot.style.background = '#F59E0B';
    }
  }

  if (branchStatus) {
    const isOpen = activeBranchKey === 'minimercado' ? miniOpen : maxiOpen;
    branchStatus.textContent = isOpen
      ? (activeBranchKey === 'minimercado' ? '● Abierto hasta 23 hs' : '● Abierto hasta 4 a.m.')
      : 'Consultar horario';
  }
}

function selectBranch(key) {
  const b = BRANCHES[key];
  if (!b) return;
  activeBranchKey = key;

  document.querySelectorAll('.branch-tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.branch === key);
  });

  document.getElementById('branchName').textContent = b.name;
  document.getElementById('branchRating').textContent = b.rating;
  document.getElementById('branchAddress').textContent = b.address;
  document.getElementById('branchHours').textContent = b.hours;
  document.getElementById('branchReview').textContent = b.review;
  document.getElementById('branchMapFrame').src = b.embed;
  document.getElementById('branchMapsLink').href = b.link;
  document.getElementById('branchMapsCtaLabel').textContent = b.cta;

  updateLiveBranchStatus();
}

function initBranches() {
  document.querySelectorAll('.branch-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectBranch(btn.dataset.branch));
  });
  // Si es de madrugada (23hs a 4am), preselecciona automáticamente el Maxikiosco abierto
  const arg = new Date(Date.now() - 3 * 3600000);
  const hr = arg.getUTCHours();
  selectBranch((hr >= 23 || hr < 4) ? 'maxikiosco' : 'minimercado');
  setInterval(updateLiveBranchStatus, 60000);
}

/* ==========================================================================
   6. GALERÍA DE FOTOS REALES & LIGHTBOX TÁCTIL + FALLBACK GITHUB RAW
   ========================================================================== */
const PHOTOS = [
  { file: 'fachadalocalfuera.webp', caption: 'Abu Edi Minimercado · Frente del local' },
  { file: 'gondola.webp', caption: 'Góndolas surtidas y últimos ingresos' },
  { file: 'gondolaii.webp', caption: 'Variedad y comodidad para nuestros vecinos' }
];

let lbIndex = 0;

function attachImageFallbacks() {
  document.querySelectorAll('.photo-frame img').forEach((img) => {
    img.addEventListener('error', () => {
      if (!img.dataset.fb) {
        img.dataset.fb = '1';
        const fileName = img.getAttribute('src').replace('./', '');
        img.src = RAW_REPO_BASE + fileName;
      }
    });
  });
}

function updateLightbox() {
  const item = PHOTOS[lbIndex];
  const img = document.getElementById('lbMainImg');
  const counter = document.getElementById('lbCounter');
  const caption = document.getElementById('lbCaption');

  if (!item || !img) return;
  img.dataset.fb = '';
  img.onerror = () => {
    if (!img.dataset.fb) {
      img.dataset.fb = '1';
      img.src = RAW_REPO_BASE + item.file;
    }
  };
  img.src = './' + item.file;
  counter.textContent = `${lbIndex + 1} / ${PHOTOS.length}`;
  caption.textContent = item.caption;
}

window.openLightbox = (idx) => {
  lbIndex = idx;
  updateLightbox();
  document.getElementById('galleryLightbox').classList.add('active');
};

window.closeLightbox = (e) => {
  if (e && e.stopPropagation) e.stopPropagation();
  document.getElementById('galleryLightbox').classList.remove('active');
};

window.navLightbox = (dir) => {
  lbIndex = (lbIndex + dir + PHOTOS.length) % PHOTOS.length;
  updateLightbox();
};

/* ==========================================================================
   7. MODALES GENERALES & SOPORTE TECLADO / SWIPE
   ========================================================================== */
window.openModal = (id) => {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
};

window.closeModal = (id) => {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
};

function initGesturesAndKeys() {
  const stage = document.getElementById('lbTouchStage');
  let startX = 0;
  if (stage) {
    stage.addEventListener('touchstart', (e) => {
      startX = e.changedTouches[0].clientX;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - startX;
      if (Math.abs(diff) > 38) window.navLightbox(diff < 0 ? 1 : -1);
    });
  }

  window.addEventListener('keydown', (e) => {
    const lb = document.getElementById('galleryLightbox');
    if (lb && lb.classList.contains('active')) {
      if (e.key === 'ArrowLeft') window.navLightbox(-1);
      else if (e.key === 'ArrowRight') window.navLightbox(1);
      else if (e.key === 'Escape') window.closeLightbox();
    } else if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.active').forEach((m) => m.classList.remove('active'));
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  initThemeController();
  initSmartVideo();
  initSmartFloatingCTA();
  initBranches();
  attachImageFallbacks();
  initGesturesAndKeys();
});