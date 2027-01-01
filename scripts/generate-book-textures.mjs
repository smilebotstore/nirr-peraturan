import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../frontend/public/textures');

// Fast deterministic PRNG + 2D value noise for organic aging, grain, fibers & foxing
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2d(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y, seed, octaves = 4) {
  let total = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    total += valueNoise(x * freq, y * freq, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return total / norm;
}

// Pure Node PNG encoder (RGB 24-bit, zlib deflated)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function writeRgbPng(filePath, width, height, rgbBuffer) {
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    raw[rowOff] = 1; // Sub filter makes smooth organic grain compress ~50% smaller
    const srcOff = y * width * 3;
    for (let x = 0; x < width * 3; x++) {
      const left = x >= 3 ? rgbBuffer[srcOff + x - 3] : 0;
      raw[rowOff + 1 + x] = (rgbBuffer[srcOff + x] - left) & 0xff;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(filePath, png);
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

// Generate weathered antique morocco leather cover (425x570)
function generateLeather(width, height, spineSide) {
  const buf = Buffer.alloc(width * height * 3);
  const rng = createRng(spineSide === 'left' ? 4011 : 4099);

  // Random scuff / crease lines across leather
  const scuffs = Array.from({ length: 28 }, () => ({
    x0: rng() * width,
    y0: rng() * height,
    dx: (rng() - 0.5) * 90,
    dy: (rng() - 0.5) * 90,
    bright: rng() > 0.45 ? 1 : -1
  }));

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const sx = spineSide === 'left' ? x : width - 1 - x;

      // Multi-scale pebble grain + fine leather pores + broad mottled leather patina
      const macro = fbm(nx * 5.2, ny * 6.5, 101, 4);
      const pebble = fbm(nx * 96, ny * 124, 307, 3);
      const fine = hash2d(x, y, 719) * 0.14;

      // Worn lighter center + dark scuffed vignette edges + subtle worn corners
      const dx = (nx - 0.5) * 2;
      const dy = (ny - 0.5) * 2;
      const radial = Math.min(1, Math.sqrt(dx * dx + dy * dy));
      const edgeWear = Math.pow(radial, 2.1);

      // Spine hinge & grooves near binding edge
      let spineShade = 0;
      if (sx < 34) {
        const u = sx / 34;
        if (u < 0.42) spineShade = -24 * (1 - u / 0.42);
        else if (u < 0.6) spineShade = +14; // rubbed leather highlight on hinge ridge
        else if (u < 0.78) spineShade = -21; // deep pressed hinge groove
        else spineShade = -7 * (1 - (u - 0.78) / 0.22);
      }

      // Outer edge scuffing & corner wear (exposed worn tan-russet leather fibers)
      const borderDist = Math.min(x, y, width - 1 - x, height - 1 - y);
      const cornerDist = Math.min(
        Math.hypot(x, y),
        Math.hypot(width - 1 - x, y),
        Math.hypot(x, height - 1 - y),
        Math.hypot(width - 1 - x, height - 1 - y)
      );
      const cornerRub = cornerDist < 26 ? Math.pow(1 - cornerDist / 26, 1.5) * 16 * macro : 0;
      const edgeRub = borderDist < 8 ? (8 - borderDist) * 2.1 * macro : 0;

      // Base aged walnut-mahogany leather tone with crisp pebble relief
      let r = 72 + (macro - 0.5) * 32 + (pebble - 0.5) * 26 - edgeWear * 28 + spineShade + edgeRub + cornerRub + fine * 16;
      let g = 43 + (macro - 0.5) * 21 + (pebble - 0.5) * 17 - edgeWear * 18 + spineShade * 0.7 + edgeRub * 0.72 + cornerRub * 0.75 + fine * 10;
      let b = 25 + (macro - 0.5) * 14 + (pebble - 0.5) * 11 - edgeWear * 12 + spineShade * 0.45 + edgeRub * 0.48 + cornerRub * 0.5 + fine * 7;

      // Subtle worn scratch hints
      for (let s = 0; s < scuffs.length; s++) {
        const sc = scuffs[s];
        const t = ((x - sc.x0) * sc.dx + (y - sc.y0) * sc.dy) / (sc.dx * sc.dx + sc.dy * sc.dy + 1);
        if (t >= 0 && t <= 1) {
          const px = sc.x0 + t * sc.dx;
          const py = sc.y0 + t * sc.dy;
          const dist2 = (x - px) * (x - px) + (y - py) * (y - py);
          if (dist2 < 1.6) {
            const k = (1 - dist2 / 1.6) * 6 * sc.bright;
            r += k * 1.2;
            g += k * 0.85;
            b += k * 0.55;
          }
        }
      }

      const idx = (y * width + x) * 3;
      buf[idx] = clampByte(r);
      buf[idx + 1] = clampByte(g);
      buf[idx + 2] = clampByte(b);
    }
  }
  return buf;
}

// Generate aged dull stained/kusam vintage paper (425x570)
function generateAgedPaper(width, height, spineSide) {
  const buf = Buffer.alloc(width * height * 3);
  const rng = createRng(spineSide === 'left' ? 881 : spineSide === 'right' ? 883 : 887);

  // Subtle organic foxing / age stains concentrated softly near borders/corners
  const stains = Array.from({ length: 42 }, () => {
    const nearEdge = rng() < 0.72;
    let cx = rng() * width;
    let cy = rng() * height;
    if (nearEdge) {
      if (rng() < 0.5) cx = rng() < 0.5 ? rng() * 68 : width - rng() * 68;
      else cy = rng() < 0.5 ? rng() * 75 : height - rng() * 75;
    }
    return {
      cx,
      cy,
      rad: 8 + rng() * 28,
      strength: 6 + rng() * 14
    };
  });

  // Short fine paper fibers
  const fibers = Array.from({ length: 240 }, () => ({
    x0: rng() * width,
    y0: rng() * height,
    dx: (rng() - 0.5) * 14,
    dy: (rng() - 0.5) * 14,
    dark: rng() > 0.35
  }));

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;

      // Dull mottled tea-stained parchment clouds + fine rag grain
      const stainCloud = fbm(nx * 4.2, ny * 5.2, 503, 4);
      const midMottle = fbm(nx * 16, ny * 21, 613, 3);
      const tooth = hash2d(x, y, 911) * 8 - 4;

      // Aged oxidized edges (yellow-brown tarnish darker around outer border)
      const edgeX = Math.min(nx, 1 - nx) * 2;
      const edgeY = Math.min(ny, 1 - ny) * 2;
      const edgeMin = Math.min(edgeX, edgeY);
      const oxidation = edgeMin < 0.22 ? Math.pow((0.22 - edgeMin) / 0.22, 1.55) : 0;

      // Subtle center crease / spine shadow
      let gutter = 0;
      if (spineSide === 'right') {
        // left edge is spine
        if (x < 34) gutter = Math.pow(1 - x / 34, 1.7) * 34;
      } else if (spineSide === 'left') {
        // right edge is spine
        const rx = width - 1 - x;
        if (rx < 34) gutter = Math.pow(1 - rx / 34, 1.7) * 34;
      } else {
        // portrait subtle left spine shadow
        if (x < 24) gutter = Math.pow(1 - x / 24, 1.7) * 24;
      }

      // Base dull kusam yellowed antique parchment (#cdb88d - #dac79d)
      let r = 213 + (stainCloud - 0.5) * 20 + (midMottle - 0.5) * 11 - oxidation * 26 - gutter * 0.9 + tooth;
      let g = 192 + (stainCloud - 0.5) * 21 + (midMottle - 0.5) * 11 - oxidation * 31 - gutter * 0.95 + tooth;
      let b = 149 + (stainCloud - 0.5) * 22 + (midMottle - 0.5) * 12 - oxidation * 38 - gutter * 1.0 + tooth * 0.85;

      // Apply foxing stains
      for (let i = 0; i < stains.length; i++) {
        const st = stains[i];
        const dx = x - st.cx;
        const dy = y - st.cy;
        const d2 = dx * dx + dy * dy;
        const r2 = st.rad * st.rad;
        if (d2 < r2) {
          const w = (1 - Math.sqrt(d2) / st.rad);
          const spot = w * w * st.strength;
          r -= spot * 0.95;
          g -= spot * 1.25;
          b -= spot * 1.65;
        }
      }

      const idx = (y * width + x) * 3;
      buf[idx] = clampByte(r);
      buf[idx + 1] = clampByte(g);
      buf[idx + 2] = clampByte(b);
    }
  }

  // Paint delicate random cellulose fibers into paper buffer
  for (let f = 0; f < fibers.length; f++) {
    const fb = fibers[f];
    const steps = 8;
    for (let s = 0; s <= steps; s++) {
      const px = Math.round(fb.x0 + (fb.dx * s) / steps);
      const py = Math.round(fb.y0 + (fb.dy * s) / steps);
      if (px >= 0 && px < width && py >= 0 && py < height) {
        const idx = (py * width + px) * 3;
        const delta = fb.dark ? -9 : 6;
        buf[idx] = clampByte(buf[idx] + delta);
        buf[idx + 1] = clampByte(buf[idx + 1] + delta * 1.05);
        buf[idx + 2] = clampByte(buf[idx + 2] + delta * 1.1);
      }
    }
  }

  return buf;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const W = 425;
const H = 570;

writeRgbPng(path.join(OUT_DIR, 'old-leather-front.png'), W, H, generateLeather(W, H, 'left'));
writeRgbPng(path.join(OUT_DIR, 'old-leather-back.png'), W, H, generateLeather(W, H, 'right'));
writeRgbPng(path.join(OUT_DIR, 'old-paper-left.png'), W, H, generateAgedPaper(W, H, 'left'));
writeRgbPng(path.join(OUT_DIR, 'old-paper-right.png'), W, H, generateAgedPaper(W, H, 'right'));
writeRgbPng(path.join(OUT_DIR, 'old-paper-portrait.png'), W, H, generateAgedPaper(W, H, 'portrait'));

const files = fs.readdirSync(OUT_DIR);
for (const f of files) {
  const sz = fs.statSync(path.join(OUT_DIR, f)).size;
  console.log(`✓ ${f.padEnd(26)} ${(sz / 1024).toFixed(1)} KB`);
}
