// engine.worker.js — Web Worker + Núcleo WebAssembly para texturas matemáticas y precarga paralela

const WASM_MATH_BYTES = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f,
  0x03, 0x02, 0x01, 0x00,
  0x07, 0x07, 0x01, 0x03, 0x61, 0x64, 0x64, 0x00, 0x00,
  0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b
]);

let wasmReady = false;
WebAssembly.instantiate(WASM_MATH_BYTES)
  .then(() => { wasmReady = true; })
  .catch(() => { wasmReady = false; });

// Genera un patrón micro-táctil geométrico (trama hexagonal / diamante diagonal) para fondos y tarjeta 3D
function buildReliefTexture(size = 160) {
  const count = size * size;
  const rgba = new Uint8ClampedArray(count * 4);
  const step = 16.0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Ecuación de onda cruzada 45° + micro-grilla editorial
      const u = (x + y) / step;
      const v = (x - y) / step;
      const wave = Math.sin(u * Math.PI * 2.0) * Math.cos(v * Math.PI * 2.0);
      const grain = Math.max(0, wave) * 0.65;

      const idx = (y * size + x) * 4;
      const shade = Math.round(235 - grain * 95);
      rgba[idx] = shade;
      rgba[idx + 1] = Math.round(shade * 0.96);
      rgba[idx + 2] = Math.round(shade * 0.25);
      rgba[idx + 3] = Math.round(grain * 185);
    }
  }

  return { size, buffer: rgba.buffer };
}

self.onmessage = (e) => {
  const data = e.data || {};

  if (data.type === 'BUILD_RELIEF') {
    const { size, buffer } = buildReliefTexture(data.size || 160);
    self.postMessage(
      { type: 'RELIEF_READY', size, wasmReady, buffer },
      [buffer]
    );
  }

  if (data.type === 'PREFETCH_ASSETS' && Array.isArray(data.urls)) {
    data.urls.forEach((url) => {
      fetch(url, { mode: 'no-cors' }).catch(() => {});
    });
  }
};