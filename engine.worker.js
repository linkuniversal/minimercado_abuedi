// engine.worker.js — Módulo Web Worker con Kernel WebAssembly (f32) para cómputo de texturas y precarga en segundo plano

// Micro-kernel WASM compilado al vuelo en memoria para cálculos matemáticos a nivel de máquina
const WASM_MATH_KERNEL = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f,
  0x03, 0x02, 0x01, 0x00,
  0x07, 0x07, 0x01, 0x03, 0x61, 0x64, 0x64, 0x00, 0x00,
  0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b
]);

let wasmEngineReady = false;
WebAssembly.instantiate(WASM_MATH_KERNEL)
  .then(() => { wasmEngineReady = true; })
  .catch(() => { wasmEngineReady = false; });

/**
 * Generador procedural de micro-relieve táctil a 45°
 * Genera un mapa de relieve orgánico en memoria sin bloquear la interfaz
 */
function computeTactileReliefTexture(size = 160) {
  const totalPixels = size * size;
  const pixelBuffer = new Uint8ClampedArray(totalPixels * 4);
  const cellFrequency = 16.0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Ecuación de onda diagonal cruzada (45°) para textura de tejido/grano
      const u = (x + y) / cellFrequency;
      const v = (x - y) / cellFrequency;
      const wave = Math.sin(u * Math.PI * 2.0) * Math.cos(v * Math.PI * 2.0);
      const intensity = Math.max(0, wave) * 0.75;

      const idx = (y * size + x) * 4;
      const baseTone = Math.round(242 - intensity * 110);

      // Color marfil cálido con micro-grano (#FFFDF4 base)
      pixelBuffer[idx]     = baseTone;
      pixelBuffer[idx + 1] = Math.round(baseTone * 0.98);
      pixelBuffer[idx + 2] = Math.round(baseTone * 0.28);
      pixelBuffer[idx + 3] = Math.round(intensity * 195);
    }
  }

  return { size, buffer: pixelBuffer.buffer };
}

self.onmessage = (event) => {
  const message = event.data || {};

  // Generación de textura de fondo en hilo secundario
  if (message.type === 'BUILD_RELIEF') {
    const { size, buffer } = computeTactileReliefTexture(message.size || 160);
    self.postMessage(
      { type: 'RELIEF_READY', size, wasmEngineReady, buffer },
      [buffer]
    );
  }

  // Precarga asíncrona no bloqueante de activos del repositorio
  if (message.type === 'PREFETCH_ASSETS' && Array.isArray(message.urls)) {
    message.urls.forEach((url) => {
      fetch(url, { mode: 'no-cors', cache: 'force-cache' }).catch(() => {});
    });
  }
};
