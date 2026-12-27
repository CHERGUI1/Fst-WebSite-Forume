import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '..', 'public');

// CRC32 lookup table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type: None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeICO(entries) {
  // Standard PNG-encoded ICO container (supported by Googlebot, Chrome, Firefox, Safari, Edge, Windows)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);

  const dirEntries = [];
  let offset = 6 + entries.length * 16;
  for (const { size, png } of entries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0; // color palette
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.png)]);
}

function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function cubicPoint(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return [
    mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
    mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
  ];
}

// Precompute the exact UniShare "U" polyline from public/favicon.svg:
// M19 19 V34.5 C19 42.5081 24.8203 48 32 48 C39.1797 48 45 42.5081 45 34.5 V19
const uCurveSegments = [];
{
  const pts = [];
  const steps = 64;
  for (let i = 0; i <= steps; i += 1) {
    pts.push(cubicPoint([19, 34.5], [19, 42.5081], [24.8203, 48], [32, 48], i / steps));
  }
  for (let i = 1; i <= steps; i += 1) {
    pts.push(cubicPoint([32, 48], [39.1797, 48], [45, 42.5081], [45, 34.5], i / steps));
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    uCurveSegments.push({ x1, y1, dx, dy, len2: dx * dx + dy * dy });
  }
}

// Precompute highlight arc bottom curve y(u) for u in [4, 60]
// C44 26 20 26 4 20 (symmetric from (4,20) to (60,20) with control points (20,26) and (44,26))
const highlightYTable = new Float64Array(561); // 0.1px resolution
{
  const samples = [];
  for (let i = 0; i <= 1000; i += 1) {
    samples.push(cubicPoint([4, 20], [20, 26], [44, 26], [60, 20], i / 1000));
  }
  let idx = 0;
  for (let k = 0; k < highlightYTable.length; k += 1) {
    const targetX = 4 + k * 0.1;
    while (idx < samples.length - 2 && samples[idx + 1][0] < targetX) {
      idx += 1;
    }
    const [x0, y0] = samples[idx];
    const [x1, y1] = samples[idx + 1];
    const frac = x1 > x0 ? (targetX - x0) / (x1 - x0) : 0;
    highlightYTable[k] = y0 + (y1 - y0) * frac;
  }
}

function distSqToSegment(u, v, x1, y1, dx, dy, len2) {
  let t = ((u - x1) * dx + (v - y1) * dy) / len2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  const rx = u - px;
  const ry = v - py;
  return rx * rx + ry * ry;
}

function isOnUStroke(u, v) {
  if (u < 15.5 || u > 48.5 || v < 15.5 || v > 51.5) return false;
  const r2 = 3.25 * 3.25; // half of stroke-width="6.5"

  // Left vertical bar: (19, 19) -> (19, 34.5)
  const lv = clamp(v, 19, 34.5);
  const dLeft = (u - 19) * (u - 19) + (v - lv) * (v - lv);
  if (dLeft <= r2) return true;

  // Right vertical bar: (45, 19) -> (45, 34.5)
  const dRight = (u - 45) * (u - 45) + (v - lv) * (v - lv);
  if (dRight <= r2) return true;

  // Curved bottom of the U
  if (v >= 31) {
    for (let i = 0; i < uCurveSegments.length; i += 1) {
      const s = uCurveSegments[i];
      if (distSqToSegment(u, v, s.x1, s.y1, s.dx, s.dy, s.len2) <= r2) {
        return true;
      }
    }
  }
  return false;
}

function roundedBoxSDF(u, v, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(u - cx) - (halfW - radius);
  const qy = Math.abs(v - cy) - (halfH - radius);
  const mx = Math.max(qx, 0);
  const my = Math.max(qy, 0);
  return Math.hypot(mx, my) + Math.min(Math.max(qx, qy), 0) - radius;
}

function sampleLogo(u, v, fullBleed) {
  // Background squircle (or full square for Apple Touch Icon so iOS never adds black corners)
  if (!fullBleed && roundedBoxSDF(u, v, 32, 32, 32, 32, 16) > 0) {
    return [0, 0, 0, 0];
  }

  // Linear gradient unishareGrad: (6,4) -> (58,60)
  const tg = clamp(((u - 6) * 52 + (v - 4) * 56) / (52 * 52 + 56 * 56), 0, 1);
  let r;
  let g;
  let b;
  if (tg <= 0.55) {
    const f = tg / 0.55;
    r = 30 + (29 - 30) * f;
    g = 58 + (78 - 58) * f;
    b = 138 + (216 - 138) * f;
  } else {
    const f = (tg - 0.55) / 0.45;
    r = 29 + (37 - 29) * f;
    g = 78 + (99 - 78) * f;
    b = 216 + (235 - 216) * f;
  }

  // Subtle top highlight arc (#ffffff at 8% opacity)
  if (u >= 4 && u <= 60 && v >= 4 && v <= 26) {
    if (roundedBoxSDF(u, v, 32, 32, 28, 28, 12) <= 0) {
      const idx = clamp(Math.round((u - 4) * 10), 0, highlightYTable.length - 1);
      if (v <= highlightYTable[idx]) {
        r = r * 0.92 + 255 * 0.08;
        g = g * 0.92 + 255 * 0.08;
        b = b * 0.92 + 255 * 0.08;
      }
    }
  }

  // Stylized geometric "U"
  if (isOnUStroke(u, v)) {
    const tu = clamp(((u - 16) + (v - 16)) / 64, 0, 1);
    r = 255 + (219 - 255) * tu;
    g = 255 + (234 - 255) * tu;
    b = 255 + (254 - 255) * tu;
  }

  // Academic spark / share node at (32, 21)
  const dx = u - 32;
  const dy = v - 21;
  const d2 = dx * dx + dy * dy;
  if (d2 <= 16) { // r = 4 -> #60a5fa
    r = 96;
    g = 165;
    b = 250;
    if (d2 <= 4) { // r = 2 -> #ffffff
      r = 255;
      g = 255;
      b = 255;
    }
  }

  return [r, g, b, 255];
}

function renderLogoPNG(size, { fullBleed = false, samples = 4 } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const invSamples2 = 1 / (samples * samples);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let ar = 0;
      let ag = 0;
      let ab = 0;
      let aa = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        const v = ((py + (sy + 0.5) / samples) / size) * 64;
        for (let sx = 0; sx < samples; sx += 1) {
          const u = ((px + (sx + 0.5) / samples) / size) * 64;
          const [sr, sg, sb, sa] = sampleLogo(u, v, fullBleed);
          if (sa > 0) {
            ar += sr * sa;
            ag += sg * sa;
            ab += sb * sa;
            aa += sa;
          }
        }
      }

      const idx = (py * size + px) * 4;
      if (aa > 0) {
        rgba[idx] = Math.round(ar / aa);
        rgba[idx + 1] = Math.round(ag / aa);
        rgba[idx + 2] = Math.round(ab / aa);
        rgba[idx + 3] = Math.round(aa * invSamples2);
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }

  return encodePNG(size, size, rgba);
}

fs.mkdirSync(publicDir, { recursive: true });

const targets = [
  { file: 'favicon-48x48.png', size: 48, fullBleed: false, samples: 4 },
  { file: 'favicon-96x96.png', size: 96, fullBleed: false, samples: 4 },
  { file: 'apple-touch-icon.png', size: 180, fullBleed: true, samples: 4 },
  { file: 'icon-192x192.png', size: 192, fullBleed: false, samples: 4 },
  { file: 'icon-512x512.png', size: 512, fullBleed: false, samples: 3 },
];

const cachedBySize = new Map();
for (const t of targets) {
  const png = renderLogoPNG(t.size, { fullBleed: t.fullBleed, samples: t.samples });
  fs.writeFileSync(path.join(publicDir, t.file), png);
  if (!t.fullBleed) cachedBySize.set(t.size, png);
  console.log(`Generated public/${t.file} (${t.size}x${t.size}, ${png.length} bytes)`);
}

// Multi-resolution favicon.ico (16x16, 32x32, 48x48)
const icoEntries = [
  { size: 16, png: renderLogoPNG(16, { fullBleed: false, samples: 6 }) },
  { size: 32, png: renderLogoPNG(32, { fullBleed: false, samples: 5 }) },
  { size: 48, png: cachedBySize.get(48) },
];
const icoBuf = encodeICO(icoEntries);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuf);
console.log(`Generated public/favicon.ico (16/32/48px, ${icoBuf.length} bytes)`);
