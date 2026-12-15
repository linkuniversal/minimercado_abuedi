// app.js — Controlador de Audio Sintético 0 KB, Horarios de Puerto Iguazú (UTC-3), Galería Pro y Video sin Freeze

const RAW_GITHUB_BASE = 'https://raw.githubusercontent.com/linkuniversal/minimercado_abuedi/main/';

/* ==========================================================================
   1. MICRO-AUDIO SINTÉTICO (0 KB, SIN ARCHIVOS EXTERNOS) + RESPUESTA HÁPTICA
   ========================================================================== */
let audioContextInstance = null;

function triggerHaptic(duration = 9) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(duration); } catch (_) {}
  }
}

function playSynthesizedAudio(soundType = 'click') {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioContextInstance) {
      audioContextInstance = new AudioContextClass();
    }
    if (audioContextInstance.state === 'suspended') {
      audioContextInstance.resume();
    }

    const now = audioContextInstance.currentTime;
    const oscillator = audioContextInstance.createOscillator();
    const gainNode = audioContextInstance.createGain();

    if (soundType === 'win') {
      // Fanfarria breve y brillante para acciones clave de WhatsApp
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(523.25, now); // C5
      oscillator.frequency.exponentialRampToValueAtTime(783.99, now + 0.08); // G5
      gainNode.gain.setValueAtTime(0.045, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      oscillator.connect(gainNode);
      gainNode.connect(audioContextInstance.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.16);
    } else {
      // Sonido de clic mecánico/táctil sobrio
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(540, now);
      oscillator.frequency.exponentialRampToValueAtTime(320, now + 0.05);
      gainNode.gain.setValueAtTime(0.026, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      oscillator.connect(gainNode);
      gainNode.connect(audioContextInstance.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.055);
    }
  } catch (_) {}
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-sound], a, button');
  if (!target) return;
  triggerHaptic(8);
  const soundAttr = target.getAttribute('data-sound') || 'click';
  playSynthesizedAudio(soundAttr);
});

/* ==========================================================================
   2. SMART VIDEO ENGINE CON PROTOCOLO ANTI-FREEZE (gondolas.mp4#t=0.1)
   ========================================================================== */
function setupSmartVideoEngine() {
  const video = document.getElementById('abuGondolasVideo');
  const btnSound = document.getElementById('btnVideoSound');
  const iconMuted = document.getElementById('iconSoundOff');
  const iconActive = document.getElementById('iconSoundOn');

  if (!video) return;

  // Blindaje para WebViews de Instagram y Safari en iOS
  video.defaultMuted = true;
  video.muted = true;
  video.setAttribute('muted', '');

  const startPlayback = () => {
    const promise = video.play();
    if (promise !== undefined) {
      promise.catch(() => {});
    }
  };

  video.addEventListener('error', () => {
    if (!video.dataset.fallbackUsed) {
      video.dataset.fallbackUsed = '1';
      video.src = RAW_GITHUB_BASE + 'gondolas.mp4#t=0.1';
      video.load();
      startPlayback();
    }
  });

  video.addEventListener('canplay', startPlayback, { once: true });
  video.addEventListener('loadeddata', startPlayback, { once: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
          startPlayback();
        } else {
          video.pause();
        }
      });
    }, { threshold: [0, 0.25] });
    observer.observe(video);
  } else {
    startPlayback();
  }

  if (btnSound) {
    btnSound.addEventListener('click', () => {
      video.muted = !video.muted;
      if (iconMuted) iconMuted.style.display = video.muted ? 'block' : 'none';
      if (iconActive) iconActive.style.display = video.muted ? 'none' : 'block';
    });
  }
}

/* ==========================================================================
   3. SMART SCROLL FLOTANTE: BOTÓN OFERTONES
   ========================================================================== */
function setupSmartFloatingCTA() {
  const heroBtn = document.getElementById('heroWhatsAppBtn');
  const floatBtn = document.getElementById('floatingOfertonBtn');
  if (!heroBtn || !floatBtn) return;

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          floatBtn.classList.remove('is-visible');
        } else {
          const rect = heroBtn.getBoundingClientRect();
          floatBtn.classList.toggle('is-visible', rect.top < 0);
        }
      });
    }, { threshold: 0 });
    observer.observe(heroBtn);
  } else {
    window.addEventListener('scroll', () => {
      const scrollPos = window.scrollY || window.pageYOffset;
      floatBtn.classList.toggle('is-visible', scrollPos > 360);
    }, { passive: true });
  }
}

/* ==========================================================================
   4. DIRECTORIO INTERACTIVO DE LAS 2 SUCURSALES & HORARIOS PUERTO IGUAZÚ
   ========================================================================== */
const ABU_BRANCHES = {
  minimercado: {
    title: 'Minimercado Abu Edi',
    rating: '★ 5.0 (26 opiniones)',
    address: 'Av. Antártida Argentina, Barrio Santa Rosa, Puerto Iguazú, Misiones',
    hours: 'Horario Google: Abierto · Cierra a las 11 p.m. (23:00 hs)',
    review: '“El mejor de Igua🫶🏻 recomendadisimo!” — Opinión en Google',
    mapUrl: 'https://maps.google.com/maps?q=Minimercado+Abu+Edi,+Ant%C3%A1rtida+Argentina,+Puerto+Iguaz%C3%BA,+Misiones&t=&z=16&ie=UTF8&iwloc=&output=embed',
    directGmaps: 'https://maps.google.com/?q=Minimercado+Abu+Edi,+Ant%C3%A1rtida+Argentina,+Puerto+Iguaz%C3%BA',
    ctaText: 'Abrir Minimercado en Google Maps'
  },
  maxikiosco: {
    title: 'Maxikiosco Abu Edi',
    rating: '★ 5.0 (6 opiniones)',
    address: 'Felipe Varela 107 (frente a cancha Galaxia), N3370 Puerto Iguazú, Misiones',
    hours: 'Horario Google: Abierto · Cierra a las 4 a.m. · Vier, Sáb y Dom comidas 🍕',
    review: 'Noches de comida en Maxikiosco: pizzas, panchos, sándwiches y promos en bebidas.',
    mapUrl: 'https://maps.google.com/maps?q=Maxikiosco+Abu+Edi,+Felipe+Varela+107,+Puerto+Iguaz%C3%BA,+Misiones&t=&z=16&ie=UTF8&iwloc=&output=embed',
    directGmaps: 'https://maps.google.com/?q=Maxikiosco+Abu+Edi,+Felipe+Varela+107,+Puerto+Iguaz%C3%BA',
    ctaText: 'Abrir Maxikiosco en Google Maps'
  }
};

let currentBranchKey = 'minimercado';

function refreshIguazuLiveHours() {
  // Cálculo exacto de hora en Puerto Iguazú (UTC-3)
  const iguazuDate = new Date(Date.now() - 3 * 3600000);
  const currentHour = iguazuDate.getUTCHours();

  const isMinimercadoOpen = currentHour >= 8 && currentHour < 23;
  const isMaxikioscoOpen = currentHour >= 8 || currentHour < 4;

  const beaconLabel = document.getElementById('beaconStatusText');
  const clockTag = document.getElementById('branchLiveClockTag');

  if (beaconLabel) {
    if (isMinimercadoOpen && isMaxikioscoOpen) {
      beaconLabel.textContent = 'Abiertos en Iguazú';
    } else if (isMaxikioscoOpen) {
      beaconLabel.textContent = 'Maxikiosco abierto hasta 4 AM';
    } else {
      beaconLabel.textContent = 'Puerto Iguazú';
    }
  }

  if (clockTag) {
    const isOpen = currentBranchKey === 'minimercado' ? isMinimercadoOpen : isMaxikioscoOpen;
    clockTag.textContent = isOpen
      ? (currentBranchKey === 'minimercado' ? '● Abierto hasta 23 hs' : '● Abierto hasta 4 a.m.')
      : 'Consultar horario';
    clockTag.style.background = isOpen ? '#DCFCE7' : '#FEE2E2';
    clockTag.style.color = isOpen ? '#15803D' : '#B91C1C';
    clockTag.style.borderColor = isOpen ? '#15803D' : '#B91C1C';
  }
}

function setBranch(branchKey) {
  const branch = ABU_BRANCHES[branchKey];
  if (!branch) return;

  currentBranchKey = branchKey;

  const tabMini = document.getElementById('btnTabMini');
  const tabMaxi = document.getElementById('btnTabMaxi');
  if (tabMini) tabMini.classList.toggle('active', branchKey === 'minimercado');
  if (tabMaxi) tabMaxi.classList.toggle('active', branchKey === 'maxikiosco');

  document.getElementById('branchCardTitle').textContent = branch.title;
  document.getElementById('branchCardRating').textContent = branch.rating;
  document.getElementById('branchCardAddress').textContent = branch.address;
  document.getElementById('branchCardHours').textContent = branch.hours;
  document.getElementById('branchCardReview').textContent = branch.review;
  document.getElementById('branchMapIframe').src = branch.mapUrl;
  document.getElementById('branchDirectionsLink').href = branch.directGmaps;
  document.getElementById('branchDirectionsLabel').textContent = branch.ctaText;

  refreshIguazuLiveHours();
}

function setupBranchTabs() {
  const tabMini = document.getElementById('btnTabMini');
  const tabMaxi = document.getElementById('btnTabMaxi');

  if (tabMini) tabMini.addEventListener('click', () => setBranch('minimercado'));
  if (tabMaxi) tabMaxi.addEventListener('click', () => setBranch('maxikiosco'));

  // Si son más de las 23 hs o madrugada antes de las 4 AM, activa el Maxikiosco
  const hour = new Date(Date.now() - 3 * 3600000).getUTCHours();
  setBranch(hour >= 23 || hour < 4 ? 'maxikiosco' : 'minimercado');
  setInterval(refreshIguazuLiveHours, 60000);
}

/* ==========================================================================
   5. GALERÍA PRO DE FOTOS CON MORPH ZOOM & LIGHTBOX INTEGRAL
   ========================================================================== */
const ABU_PHOTOS = [
  { file: 'fachadalocalfuera.webp', label: 'Fachada Exterior · Barrio Santa Rosa' },
  { file: 'gondola.webp', label: 'Góndolas Surtidas · Variedad y Calidad' },
  { file: 'gondolaii.webp', label: 'Salón Cómodo y Productos de Calidad' }
];

let activeLightboxIndex = 0;

function setupImageFallbacks() {
  document.querySelectorAll('.pro-img-frame img').forEach((img) => {
    img.addEventListener('error', () => {
      if (!img.dataset.fallbackUsed) {
        img.dataset.fallbackUsed = '1';
        const fileName = img.getAttribute('src').replace('./', '');
        img.src = RAW_GITHUB_BASE + fileName;
      }
    });
  });
}

function updateProLightboxUI() {
  const photo = ABU_PHOTOS[activeLightboxIndex];
  const imgEl = document.getElementById('proLbImage');
  const counterEl = document.getElementById('proLbCounter');
  const captionEl = document.getElementById('proLbCaption');

  if (!photo || !imgEl) return;

  imgEl.dataset.fallbackUsed = '';
  imgEl.onerror = () => {
    if (!imgEl.dataset.fallbackUsed) {
      imgEl.dataset.fallbackUsed = '1';
      imgEl.src = RAW_GITHUB_BASE + photo.file;
    }
  };

  imgEl.src = './' + photo.file;
  if (counterEl) counterEl.textContent = `${activeLightboxIndex + 1} / ${ABU_PHOTOS.length}`;
  if (captionEl) captionEl.textContent = photo.label;
}

window.openProLightbox = (index) => {
  triggerHaptic(10);
  activeLightboxIndex = index;
  updateProLightboxUI();
  const modal = document.getElementById('proLightboxModal');
  if (modal) modal.classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.closeProLightbox = (event) => {
  if (event && event.stopPropagation) event.stopPropagation();
  triggerHaptic(8);
  const modal = document.getElementById('proLightboxModal');
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
};

window.navProLightbox = (direction) => {
  triggerHaptic(8);
  activeLightboxIndex = (activeLightboxIndex + direction + ABU_PHOTOS.length) % ABU_PHOTOS.length;
  updateProLightboxUI();
};

/* ==========================================================================
   6. CONTROL DE MODALES EDITORIALES
   ========================================================================== */
window.openModalBox = (modalId) => {
  triggerHaptic(8);
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.closeModalBox = (modalId) => {
  triggerHaptic(8);
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
};

/* ==========================================================================
   7. GESTOS TÁCTILES Y EVENTOS DE TECLADO
   ========================================================================== */
function setupGesturesAndKeyboard() {
  const touchStage = document.getElementById('proLbTouchStage');
  let startX = 0;

  if (touchStage) {
    touchStage.addEventListener('touchstart', (e) => {
      startX = e.changedTouches[0].clientX;
    }, { passive: true });

    touchStage.addEventListener('touchend', (e) => {
      const deltaX = e.changedTouches[0].clientX - startX;
      if (Math.abs(deltaX) > 40) {
        window.navProLightbox(deltaX < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  window.addEventListener('keydown', (event) => {
    const lbModal = document.getElementById('proLightboxModal');
    if (lbModal && lbModal.classList.contains('active')) {
      if (event.key === 'ArrowLeft') window.navProLightbox(-1);
      else if (event.key === 'ArrowRight') window.navProLightbox(1);
      else if (event.key === 'Escape') window.closeProLightbox();
    } else if (event.key === 'Escape') {
      document.querySelectorAll('.modal-dialog-layer.active').forEach((m) => {
        m.classList.remove('active');
      });
      document.body.style.overflow = '';
    }
  });
}

/* ==========================================================================
   INICIALIZACIÓN ÓPTIMA
   ========================================================================== */
window.addEventListener('DOMContentLoaded', () => {
  setupSmartVideoEngine();
  setupSmartFloatingCTA();
  setupBranchTabs();
  setupImageFallbacks();
  setupGesturesAndKeyboard();
});
