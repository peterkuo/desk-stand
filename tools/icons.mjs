// MUJI-minimalist folded A4 tent-stand icon generator (zero external dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function lerpColor(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  const br = (bg >> 16) & 255, bgc = (bg >> 8) & 255, bb = bg & 255;
  const fr = (fg >> 16) & 255, fgc = (fg >> 8) & 255, fb = fg & 255;
  const r = Math.round(br + (fr - br) * a);
  const g = Math.round(bgc + (fgc - bgc) * a);
  const b = Math.round(bb + (fb - bb) * a);
  return (r << 16) | (g << 8) | b;
}

function renderIcon(n) {
  const BG = 0x2f4f42;       // Calm MUJI pine-ink green
  const PAPER = 0xf4f2ec;    // Warm rice paper front face
  const FOLD = 0xd2d7cf;     // Soft shaded back leg of tent
  const LINE = 0x2f4f42;     // Crisp etched line inside card
  const SHADOW = 0x223b31;   // Subtle base shadow

  const data = Buffer.alloc((n * 3 + 1) * n);
  // Precompute anti-aliased tent stand geometry in normalized [0..1] coords.
  const sub = 3;
  const inv = 1 / (sub * sub);

  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1) + 1;
    for (let x = 0; x < n; x++) {
      let rSum = 0, gSum = 0, bSum = 0;
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const u = (x + (sx + 0.5) / sub) / n;
          const v = (y + (sy + 0.5) / sub) / n;

          let col = BG;
          // Base subtle ground strip
          if (v >= 0.725 && v <= 0.76 && u >= 0.19 && u <= 0.81) {
            const dx = (u - 0.5) / 0.31;
            const dy = (v - 0.742) / 0.018;
            if (dx * dx + dy * dy <= 1) col = SHADOW;
          }

          // Front tent face (angled trapezoid slightly leaning right-to-left)
          const tTop = 0.25, tBot = 0.73;
          if (v >= tTop && v <= tBot) {
            const p = (v - tTop) / (tBot - tTop);
            // Front card face
            const fLeft = 0.34 - 0.10 * p;
            const fRight = 0.66 - 0.04 * p;
            // Back folded leg peeking on right
            const bLeft = 0.34 + 0.06 * p;
            const bRight = 0.66 + 0.11 * p;

            if (u >= bLeft && u <= bRight && u > fRight - 0.008) {
              col = FOLD;
            }
            if (u >= fLeft && u <= fRight) {
              col = PAPER;
              // Etched minimal horizontal typographic bars on the card face
              const bar1 = v >= 0.43 && v <= 0.47 && u >= fLeft + 0.055 && u <= fRight - 0.055;
              const bar2 = v >= 0.53 && v <= 0.562 && u >= fLeft + 0.075 && u <= fRight - 0.075;
              const bar3 = v >= 0.60 && v <= 0.628 && u >= fLeft + 0.10 && u <= fRight - 0.10;
              if (bar1 || bar2 || bar3) col = LINE;
            }
            // Top fold crease highlight
            if (v >= tTop && v <= tTop + 0.02 && u >= 0.34 && u <= 0.66) {
              col = lerpColor(PAPER, 0xffffff, 0.4);
            }
          }

          rSum += (col >> 16) & 255;
          gSum += (col >> 8) & 255;
          bSum += col & 255;
        }
      }
      data[rowStart + x * 3] = Math.round(rSum * inv);
      data[rowStart + x * 3 + 1] = Math.round(gSum * inv);
      data[rowStart + x * 3 + 2] = Math.round(bSum * inv);
    }
  }

  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  writeFileSync(`icons/app-${n}.png`, renderIcon(n));
}
console.log('Generated folded tent-stand icons: 180, 192, 512');
