// scene3d.js — Motor Físico WASM SpringBank, Ondas 3D en Perspectiva y Tarjeta 3D Interactiva PBR

/* ==========================================================================
   1. NÚCLEO WEBASSEMBLY NATIVO: RESORTES AMORTIGUADOS DE PRECISIÓN (F32)
   ========================================================================== */
const WASM_SPRING_CORE = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x09, 0x01, 0x60, 0x05, 0x7f, 0x7d, 0x7d, 0x7d, 0x7d, 0x00,
  0x03, 0x02, 0x01, 0x00,
  0x05, 0x03, 0x01, 0x00, 0x01,
  0x07, 0x0e, 0x02, 0x03, 0x6d, 0x65, 0x6d, 0x02, 0x00, 0x04, 0x73, 0x74, 0x65, 0x70, 0x00, 0x00,
  0x0a, 0x40, 0x01, 0x3e, 0x01, 0x02, 0x7d,
  0x20, 0x00, 0x2a, 0x02, 0x00, 0x21, 0x05,
  0x20, 0x00, 0x2a, 0x02, 0x04, 0x21, 0x06,
  0x20, 0x01, 0x20, 0x05, 0x93, 0x20, 0x02, 0x94, 0x20, 0x06, 0x20, 0x03, 0x94, 0x93,
  0x20, 0x04, 0x94, 0x20, 0x06, 0x92, 0x22, 0x06,
  0x20, 0x04, 0x94, 0x20, 0x05, 0x92, 0x21, 0x05,
  0x20, 0x00, 0x20, 0x05, 0x38, 0x02, 0x00,
  0x20, 0x00, 0x20, 0x06, 0x38, 0x02, 0x04,
  0x0b
]);

export class SpringBank {
  constructor(count) {
    this.count = count;
    this.targets = new Float32Array(count);
    this.stiffness = new Float32Array(count);
    this.damping = new Float32Array(count);
    this.fallback = new Float32Array(count * 2);
    this.wasm = null;
    this.f32 = null;

    if (typeof WebAssembly === 'object' && WebAssembly.instantiate) {
      WebAssembly.instantiate(WASM_SPRING_CORE)
        .then(({ instance }) => {
          this.wasm = instance.exports;
          this.f32 = new Float32Array(this.wasm.mem.buffer);
          this.f32.set(this.fallback.subarray(0, count * 2), 0);
        })
        .catch(() => {});
    }
  }

  setImmediate(idx, value) {
    this.targets[idx] = value;
    this.fallback[idx * 2] = value;
    this.fallback[idx * 2 + 1] = 0;
    if (this.f32) {
      this.f32[idx * 2] = value;
      this.f32[idx * 2 + 1] = 0;
    }
  }

  configure(idx, target, k = 175, c = 22) {
    this.targets[idx] = target;
    this.stiffness[idx] = k;
    this.damping[idx] = c;
  }

  stepAll(dt) {
    const subSteps = dt > 0.018 ? 2 : 1;
    const stepDuration = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      if (this.wasm && this.f32) {
        for (let i = 0; i < this.count; i++) {
          this.wasm.step(i * 8, this.targets[i], this.stiffness[i], this.damping[i], stepDuration);
        }
      } else {
        for (let i = 0; i < this.count; i++) {
          const ptr = i * 2;
          const pos = this.fallback[ptr];
          const vel = this.fallback[ptr + 1];
          const acc = (this.targets[i] - pos) * this.stiffness[i] - vel * this.damping[i];
          const nextVel = vel + acc * stepDuration;
          this.fallback[ptr + 1] = nextVel;
          this.fallback[ptr] = pos + nextVel * stepDuration;
        }
      }
    }
  }

  get(idx) {
    return this.f32 ? this.f32[idx * 2] : this.fallback[idx * 2];
  }
}

/* ==========================================================================
   2. INSTANCIACIÓN DE RESORTES (CANVAS FONDO, TARJETA 3D Y LOGO SUELTO)
   ========================================================================== */
export const springEngine = new SpringBank(12);
// 0: pointerX, 1: pointerY, 2: scrollY, 3: logoRotY, 4: logoRotX, 5: logoScale
// 6: vipRotY, 7: vipRotX, 8: vipFlip, 9: vipSheen, 10: horizonY, 11: unused
springEngine.setImmediate(5, 1.0);

/* ==========================================================================
   3. WEB WORKER: TEXTURA PROCEDURAL Y PRECARGA DE ACTIVOS
   ========================================================================== */
function initBackgroundWorker() {
  try {
    const worker = new Worker('./engine.worker.js', { type: 'module' });
    worker.postMessage({ type: 'BUILD_RELIEF', size: 160 });

    const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 320));
    scheduleIdle(() => {
      worker.postMessage({
        type: 'PREFETCH_ASSETS',
        urls: [
          './fachadalocalfuera.webp',
          './gondola.webp',
          './gondolaii.webp',
          './gondolas.mp4'
        ]
      });
    });

    worker.onmessage = (event) => {
      if (event.data?.type === 'RELIEF_READY') {
        const { size, buffer } = event.data;
        const offCanvas = document.createElement('canvas');
        offCanvas.width = size;
        offCanvas.height = size;
        const offCtx = offCanvas.getContext('2d');
        const imgData = new ImageData(new Uint8ClampedArray(buffer), size, size);
        offCtx.putImageData(imgData, 0, 0);

        const reliefLayer = document.getElementById('workerReliefLayer');
        if (reliefLayer) {
          reliefLayer.style.backgroundImage = `url(${offCanvas.toDataURL()})`;
        }
      }
    };
  } catch (_) {}
}

/* ==========================================================================
   4. MOTOR 3D CANVAS EN PERSPECTIVA (ONDAS Y PARTÍCULAS AMBIENTALES ABU EDI)
   ========================================================================== */
function startStage3DEngine() {
  const canvas = document.getElementById('stage3dCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let clockTime = 0;

  // Enjambre 3D de partículas doradas/carbón proyectadas matemáticamente
  const spatialNodes = Array.from({ length: 36 }, (_, i) => ({
    x: ((i * 47 % 200) - 100) / 14,
    y: ((i * 73 % 200) - 100) / 18,
    z: 5.5 + (i % 14) * 3.4,
    radius: 1.6 + (i % 3) * 1.2,
    phase: i * 0.68
  }));

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let lastFrameTime = performance.now();

  function renderLoop(currentTime) {
    requestAnimationFrame(renderLoop);
    const dt = Math.min(0.033, Math.max(0.001, (currentTime - lastFrameTime) / 1000));
    lastFrameTime = currentTime;
    clockTime += dt;

    springEngine.stepAll(dt);

    // Animación física del logo SVG suelto (sin recuadros)
    const logoBox = document.getElementById('logoInteractiveBox');
    if (logoBox) {
      const rotY = springEngine.get(3);
      const rotX = springEngine.get(4);
      const scale = springEngine.get(5);
      const naturalSway = Math.sin(clockTime * 1.5) * 2.5;
      logoBox.style.transform = `rotateY(${(rotY + naturalSway).toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    }

    ctx.clearRect(0, 0, width, height);

    const ptrX = springEngine.get(0);
    const ptrY = springEngine.get(1);
    const scrollY = springEngine.get(2);
    const horizon = height * 0.40 + ptrY * 14 - scrollY * 20;
    const focalLength = Math.max(width, height) * 0.86;
    const centerX = width * 0.5 + ptrX * 24;

    // 1. Rieles de profundidad hacia el horizonte
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    for (let lane = -6; lane <= 6; lane += 2) {
      const xFar = centerX + lane * (focalLength / 52) * 0.85;
      const yFar = horizon + 2.0 * (focalLength / 52) * 0.48;
      const xNear = centerX + lane * (focalLength / 3.4) * 0.85;
      const yNear = horizon + 2.0 * (focalLength / 3.4) * 0.48;
      ctx.beginPath();
      ctx.moveTo(xFar, yFar);
      ctx.lineTo(xNear, yNear);
      ctx.stroke();
    }

    // 2. Ondas paramétricas en perspectiva matemática (#FDE202 & Negro)
    const rowCount = 14;
    for (let r = rowCount; r >= 1; r--) {
      const z = 4.2 + r * 3.6 - ((clockTime * 1.5) % 3.6);
      if (z <= 1.2) continue;

      const scale = focalLength / z;
      const alpha = Math.max(0, Math.min(0.38, (1 - z / 60) * 0.42));
      ctx.strokeStyle = r % 2 === 0
        ? `rgba(253, 226, 2, ${(alpha * 1.4).toFixed(3)})`
        : `rgba(0, 0, 0, ${(alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.9, 1.6 * (8 / z));

      ctx.beginPath();
      for (let gx = -9; gx <= 9; gx += 0.75) {
        const wave = Math.sin(gx * 0.52 + clockTime * 1.2 + r * 0.4) * 0.45
                   + Math.cos(gx * 0.30 - clockTime * 0.75) * 0.22;
        const sx = centerX + gx * scale * 0.85;
        const sy = horizon + (2.2 - wave) * scale * 0.46;
        if (gx === -9) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // 3. Partículas 3D flotantes con proyección focal
    for (let i = 0; i < spatialNodes.length; i++) {
      const node = spatialNodes[i];
      const nz = ((node.z - clockTime * 1.5) % 45 + 45) % 45 + 4;
      const sc = focalLength / nz;
      const sx = centerX + (node.x + Math.sin(clockTime * 0.7 + node.phase) * 0.6) * sc * 0.55;
      const sy = height * 0.5 + (node.y + Math.cos(clockTime * 0.8 + node.phase) * 0.45) * sc * 0.45;
      const rad = Math.max(1.2, node.radius * (10 / nz));
      const pAlpha = Math.max(0.08, Math.min(0.65, 1 - nz / 50));

      ctx.fillStyle = i % 2 === 0
        ? `rgba(253, 226, 2, ${(pAlpha * 1.1).toFixed(3)})`
        : `rgba(0, 0, 0, ${(pAlpha * 0.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  requestAnimationFrame(renderLoop);
}

/* ==========================================================================
   5. TARJETA PASE VECINO 3D INTERACTIVA PBR (#vipCardCanvas)
   ========================================================================== */
function startVipCard3DEngine() {
  const canvas = document.getElementById('vipCardCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isFlipped = false;

  function resizeVipCanvas() {
    const parentRect = canvas.parentElement.getBoundingClientRect();
    width = parentRect.width || 420;
    height = parentRect.height || 215;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeVipCanvas();
  window.addEventListener('resize', resizeVipCanvas);

  canvas.addEventListener('click', () => {
    isFlipped = !isFlipped;
    springEngine.configure(8, isFlipped ? 1.0 : 0.0, 160, 18);
    springEngine.configure(9, 1.0, 140, 18);
    setTimeout(() => springEngine.configure(9, 0.0, 90, 16), 260);

    const tag = document.getElementById('vipFlipTag');
    if (tag) tag.textContent = isFlipped ? 'FRENTE ↺' : 'SUCURSALES ↻';
  });

  function renderVipFrame(now) {
    requestAnimationFrame(renderVipFrame);
    const time = now * 0.001;

    const rotY = springEngine.get(6) + Math.sin(time * 1.1) * 0.05;
    const rotX = springEngine.get(7) + Math.cos(time * 0.9) * 0.04;
    const flipProgress = springEngine.get(8);

    ctx.clearRect(0, 0, width, height);

    // Fondo interno de caja de lujo
    const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, 10, width * 0.5, height * 0.5, width * 0.7);
    bgGrad.addColorStop(0, '#1E1B02');
    bgGrad.addColorStop(1, '#060602');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const scaleX = Math.cos(flipProgress * Math.PI);
    const absScaleX = Math.max(0.06, Math.abs(scaleX));
    const cardW = Math.min(width * 0.86, 330);
    const cardH = Math.min(height * 0.78, 165);

    ctx.save();
    ctx.translate(width * 0.5 + rotY * 16, height * 0.5 + rotX * 12);
    ctx.rotate(rotY * 0.07);
    ctx.scale(absScaleX, 1);

    // Sombra proyectada del objeto 3D
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 6, -cardH / 2 + 10, cardW, cardH, 18);
    ctx.fill();

    const isBackFacing = scaleX < 0;

    // Cuerpo de la tarjeta (#FDE202 brillante o Negro Obsidian)
    if (!isBackFacing) {
      const frontGrad = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
      frontGrad.addColorStop(0, '#FFF258');
      frontGrad.addColorStop(0.5, '#FDE202');
      frontGrad.addColorStop(1, '#DFBF00');
      ctx.fillStyle = frontGrad;
    } else {
      ctx.fillStyle = '#0F0F0F';
    }
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
    ctx.fill();

    ctx.strokeStyle = isBackFacing ? '#FDE202' : '#000000';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Arcos concéntricos ornamentales en bajorrelieve
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = isBackFacing ? 'rgba(253, 226, 2, 0.16)' : 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1.4;
    for (let r = 26; r < 260; r += 20) {
      ctx.beginPath();
      ctx.arc(cardW * 0.32, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Reflejo especular satinado dinámico
    const sweepOffset = -cardW * 0.6 + ((rotY * 200 + Math.sin(time * 0.8) * 100) % (cardW * 1.5));
    const sheen = ctx.createLinearGradient(sweepOffset - 40, -cardH / 2, sweepOffset + 40, cardH / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, isBackFacing ? 'rgba(253,226,2,0.22)' : 'rgba(255,255,255,0.42)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);

    // Tipografía y branding interno
    if (!isBackFacing) {
      ctx.fillStyle = '#000000';
      ctx.font = '800 10.5px "JetBrains Mono", monospace';
      ctx.fillText('ABU EDI MINIMERCADO', -cardW / 2 + 18, -cardH / 2 + 28);

      ctx.font = '800 21px "Bricolage Grotesque", sans-serif';
      ctx.fillText('SIEMPRE OFERTONES', -cardW / 2 + 18, 6);

      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Antártida Arg. · Felipe Varela 107', -cardW / 2 + 18, 30);

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(-cardW / 2 + 18, cardH / 2 - 34, 136, 20, 999);
      ctx.fill();

      ctx.fillStyle = '#FDE202';
      ctx.font = '800 9.5px "JetBrains Mono", monospace';
      ctx.fillText('TOCÁ PARA GIRAR ↻', -cardW / 2 + 28, cardH / 2 - 20);
    } else {
      ctx.fillStyle = '#FDE202';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.fillText('PUERTO IGUAZÚ · 2 SUCURSALES', -cardW / 2 + 18, -cardH / 2 + 28);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px "Bricolage Grotesque", sans-serif';
      ctx.fillText('MINIMERCADO · Hasta 23:00h', -cardW / 2 + 18, -4);

      ctx.fillStyle = '#FDE202';
      ctx.fillText('MAXIKIOSCO · Hasta 04:00a.m.', -cardW / 2 + 18, 18);

      ctx.fillStyle = '#C8C29D';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('@somosabuedi · ★ 5.0 Google Reviews', -cardW / 2 + 18, cardH / 2 - 18);
    }

    ctx.restore();
    ctx.restore();
  }

  requestAnimationFrame(renderVipFrame);
}

/* ==========================================================================
   6. CAPTURA DE ENTRADAS (POINTER, GYRO Y SCROLL)
   ========================================================================== */
function setupInputListeners() {
  window.addEventListener('pointermove', (event) => {
    const nx = (event.clientX / window.innerWidth - 0.5) * 2;
    const ny = (event.clientY / window.innerHeight - 0.5) * 2;
    springEngine.configure(0, nx, 120, 20);
    springEngine.configure(1, ny, 120, 20);
    springEngine.configure(3, nx * 14, 150, 20);
    springEngine.configure(4, -ny * 10, 150, 20);
    springEngine.configure(6, nx * 0.28, 140, 20);
    springEngine.configure(7, ny * 0.20, 140, 20);
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const sy = Math.min(2.5, (window.scrollY || 0) * 0.0025);
    springEngine.configure(2, sy, 110, 20);
  }, { passive: true });

  const logoWrap = document.getElementById('logoInteractiveBox');
  if (logoWrap) {
    logoWrap.addEventListener('click', () => {
      springEngine.setImmediate(5, 0.92);
      springEngine.configure(5, 1.0, 240, 14);
      springEngine.setImmediate(3, -16);
      springEngine.configure(3, 0, 140, 16);
    });
  }

  // Soporte de giroscopio en móviles sin solicitar permisos invasivos
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', (event) => {
      if (event.gamma === null || event.beta === null) return;
      const gx = Math.max(-1, Math.min(1, event.gamma / 32));
      const gy = Math.max(-1, Math.min(1, (event.beta - 42) / 32));
      springEngine.configure(0, gx, 110, 20);
      springEngine.configure(1, gy, 110, 20);
      springEngine.configure(6, gx * 0.26, 130, 20);
    }, { passive: true });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initBackgroundWorker();
  startStage3DEngine();
  startVipCard3DEngine();
  setupInputListeners();
});