import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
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
    raw[y * stride] = 0; // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function renderArcadeIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.28;
  const borderPad = size * 0.06;
  const borderWidth = Math.max(2, size * 0.025);
  const pelletRadius = size * 0.042;
  const pelletX = cx + size * 0.24;
  const pelletX2 = cx + size * 0.36;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Base dark navy #0B1026
      let r = 11;
      let g = 16;
      let b = 38;
      const a = 255;

      // Subtle grid lines
      const gridStep = Math.max(12, Math.floor(size / 12));
      if (x % gridStep === 0 || y % gridStep === 0) {
        r = 19;
        g = 27;
        b = 58;
      }

      // Inner dark card rounded square border in cyan #00E5FF
      const inOuterBox =
        x >= borderPad &&
        x <= size - borderPad &&
        y >= borderPad &&
        y <= size - borderPad;
      const inInnerBox =
        x >= borderPad + borderWidth &&
        x <= size - borderPad - borderWidth &&
        y >= borderPad + borderWidth &&
        y <= size - borderPad - borderWidth;

      if (inOuterBox && !inInnerBox) {
        r = 0;
        g = 229;
        b = 255;
      }

      // Gold arcade Pac-Man facing left (or right for icon) with open mouth
      const dx = x - (cx - size * 0.08);
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius) {
        const angle = Math.atan2(dy, dx);
        const inMouth = Math.abs(angle) < 0.55; // mouth open to right
        if (!inMouth) {
          r = 255;
          g = 184;
          b = 0;
          // Eye cutout
          const ex = x - (cx - size * 0.08 + size * 0.03);
          const ey = y - (cy - size * 0.13);
          if (Math.hypot(ex, ey) <= size * 0.035) {
            r = 11;
            g = 16;
            b = 38;
          }
        }
      }

      // Two glowing pellets ahead of Pac-Man
      if (Math.hypot(x - pelletX, y - cy) <= pelletRadius) {
        r = 0;
        g = 229;
        b = 255;
      }
      if (Math.hypot(x - pelletX2, y - cy) <= pelletRadius * 0.85) {
        r = 255;
        g = 215;
        b = 64;
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }
  return encodePng(size, size, rgba);
}

const publicDir = path.join(process.cwd(), "public");
const outDir = path.join(publicDir, "icons");
fs.mkdirSync(outDir, { recursive: true });

const icon192 = renderArcadeIcon(192);
const icon512 = renderArcadeIcon(512);
const apple180 = renderArcadeIcon(180);

fs.writeFileSync(path.join(publicDir, "icon-192.png"), icon192);
fs.writeFileSync(path.join(publicDir, "icon-512.png"), icon512);
fs.writeFileSync(path.join(publicDir, "apple-touch-icon.png"), apple180);

fs.writeFileSync(path.join(outDir, "icon-192.png"), icon192);
fs.writeFileSync(path.join(outDir, "icon-512.png"), icon512);
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), apple180);
console.log("Generated PWA icons in public/ and public/icons/");
