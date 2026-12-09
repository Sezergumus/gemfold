import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const iconsDir = resolve(rootDir, 'public/icons');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function sdRoundedRect(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - halfW + r;
  const qy = Math.abs(py - cy) - halfH + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdSparkle(px, py, cx, cy, radius) {
  // 4-point Gemini sparkle using superellipse / astroid approximation
  const dx = Math.abs(px - cx) / radius;
  const dy = Math.abs(py - cy) / radius;
  return Math.pow(dx, 0.58) + Math.pow(dy, 0.58) - 1.0;
}

function mix(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function samplePixel(nx, ny) {
  // Background rounded badge: [0.06..0.94]
  const bgDist = sdRoundedRect(nx, ny, 0.5, 0.5, 0.44, 0.44, 0.2);
  if (bgDist > 0) {
    return [0, 0, 0, 0];
  }

  // Deep Gemini slate gradient with subtle blue accent top-left
  const gradT = Math.max(0, Math.min(1, nx * 0.6 + ny * 0.4));
  let r = mix(28, 19, gradT);
  let g = mix(34, 21, gradT);
  let b = mix(52, 28, gradT);

  // Subtle inner border highlight
  if (bgDist > -0.025) {
    const rim = 1 - Math.abs(bgDist) / 0.025;
    r = mix(r, 120, rim * 0.25);
    g = mix(g, 155, rim * 0.25);
    b = mix(b, 220, rim * 0.28);
  }

  // Folder tab (top-left of folder)
  const tabDist = sdRoundedRect(nx, ny, 0.35, 0.33, 0.145, 0.075, 0.045);
  // Folder body
  const bodyDist = sdRoundedRect(nx, ny, 0.5, 0.54, 0.295, 0.205, 0.065);
  const folderDist = Math.min(tabDist, bodyDist);

  if (folderDist <= 0) {
    // Folder surface: Gemini blue gradient
    const fGrad = Math.max(0, Math.min(1, (ny - 0.26) / 0.48));
    let fr = mix(168, 108, fGrad);
    let fg = mix(199, 156, fGrad);
    let fb = mix(250, 248, fGrad);

    // Subtle top crease line separating tab from body
    if (ny > 0.365 && ny < 0.395 && nx > 0.22 && nx < 0.78) {
      fr = mix(fr, 210, 0.22);
      fg = mix(fg, 227, 0.22);
      fb = mix(fb, 255, 0.22);
    }

    r = fr;
    g = fg;
    b = fb;
  }

  // 4-point Gemini sparkle near bottom-right / inside folder
  const sparkleDist = sdSparkle(nx, ny, 0.62, 0.56, 0.115);
  if (sparkleDist <= 0) {
    r = 22;
    g = 34;
    b = 62;
  }

  // Small secondary sparkle top-right
  const miniSparkleDist = sdSparkle(nx, ny, 0.75, 0.32, 0.06);
  if (miniSparkleDist <= 0) {
    r = 168;
    g = 199;
    b = 250;
  }

  return [Math.round(r), Math.round(g), Math.round(b), 255];
}

function renderIcon(size) {
  const ss = 4;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const nx = (x + (sx + 0.5) / ss) / size;
          const ny = (y + (sy + 0.5) / ss) / size;
          const [sr, sg, sb, sa] = samplePixel(nx, ny);
          const alphaNorm = sa / 255;
          rAcc += sr * alphaNorm;
          gAcc += sg * alphaNorm;
          bAcc += sb * alphaNorm;
          aAcc += sa;
        }
      }

      const samples = ss * ss;
      const avgAlpha = aAcc / samples;
      const idx = (y * size + x) * 4;
      if (avgAlpha > 0) {
        const norm = avgAlpha / 255;
        rgba[idx] = Math.min(255, Math.round(rAcc / samples / norm));
        rgba[idx + 1] = Math.min(255, Math.round(gAcc / samples / norm));
        rgba[idx + 2] = Math.min(255, Math.round(bAcc / samples / norm));
        rgba[idx + 3] = Math.min(255, Math.round(avgAlpha));
      }
    }
  }
  return encodePng(size, size, rgba);
}

mkdirSync(iconsDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const png = renderIcon(size);
  writeFileSync(resolve(iconsDir, `icon-${size}.png`), png);
}
console.log('Generated extension icons in public/icons/');
