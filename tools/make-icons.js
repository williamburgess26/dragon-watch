// Draws the Home Screen icon (a dragon head on indigo) and writes it as PNGs in icons/.
// Run with `node tools/make-icons.js`. Pure Node, so no image library is needed.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const ICON_SIZES = { 'icon-180.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };
const SAMPLES_PER_AXIS = 4; // 4 Ã— 4 samples per pixel smooths the edges

const PALETTE = {
  background: '#2b2f55',
  backdrop: '#f4dca6',
  dragonSkin: '#3b4a8f',
  dragonSnout: '#5a6bc0',
  dragonLine: '#262f63',
  hornLight: '#ffb547',
  hornDark: '#f0952e',
  ink: '#2b1f3a',
  white: '#ffffff',
};

// The head matches drawDragonHead in src/render/scene.js. Sizes are in head units,
// placed so the whole head sits inside the middle 75% (safe for masked icons).
const HEAD_SIZE = 0.19;
const HEAD_CENTER = { x: 0.505, y: 0.565 };
const OUTLINE = 0.09; // outline thickness in head units

function toIcon([x, y]) {
  return [HEAD_CENTER.x + x * HEAD_SIZE, HEAD_CENTER.y + y * HEAD_SIZE];
}

function ellipse(centerX, centerY, radiusX, radiusY, color) {
  const [x0, y0] = toIcon([centerX, centerY]);
  const scaledX = radiusX * HEAD_SIZE;
  const scaledY = radiusY * HEAD_SIZE;
  return { color, contains: (x, y) => ((x - x0) / scaledX) ** 2 + ((y - y0) / scaledY) ** 2 <= 1 };
}

function outlinedEllipse(centerX, centerY, radiusX, radiusY, color) {
  return [
    ellipse(centerX, centerY, radiusX + OUTLINE, radiusY + OUTLINE, PALETTE.dragonLine),
    ellipse(centerX, centerY, radiusX, radiusY, color),
  ];
}

function triangle(points, color) {
  const [a, b, c] = points.map(toIcon);
  const side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  return {
    color,
    contains: (x, y) => {
      const signs = [side(a, b, x, y), side(b, c, x, y), side(c, a, x, y)];
      return signs.every((s) => s >= 0) || signs.every((s) => s <= 0);
    },
  };
}

function iconShapes() {
  const teeth = [0, 1, 2].map((i) => {
    const left = 0.75 + i * 0.28;
    return triangle([[left, 0.72], [left + 0.14, 0.98], [left + 0.28, 0.72]], PALETTE.white);
  });
  return [
    { color: PALETTE.backdrop, contains: (x, y) => (x - 0.5) ** 2 + (y - 0.5) ** 2 <= 0.42 ** 2 },
    triangle([[-0.5, -0.8], [-1.4, -1.65], [-0.05, -0.95]], PALETTE.hornLight),
    triangle([[-0.95, -0.55], [-1.9, -1.05], [-0.5, -0.85]], PALETTE.hornDark),
    ...outlinedEllipse(0, 0, 1.35, 1.05, PALETTE.dragonSkin),
    ...outlinedEllipse(1, 0.25, 0.85, 0.6, PALETTE.dragonSnout),
    ...teeth,
    ellipse(1.55, 0.05, 0.1, 0.1, PALETTE.ink),
    ...outlinedEllipse(0.2, -0.35, 0.38, 0.38, PALETTE.white),
    ellipse(0.32, -0.3, 0.18, 0.18, PALETTE.ink),
    ellipse(0.38, -0.38, 0.06, 0.06, PALETTE.white),
  ];
}

function hexToRgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function colorAt(shapes, x, y) {
  let color = PALETTE.background;
  for (const shape of shapes) if (shape.contains(x, y)) color = shape.color;
  return hexToRgb(color);
}

/** Returns RGB rows, each starting with PNG filter byte 0. */
function renderPixels(shapes, size) {
  const rowLength = size * 3 + 1;
  const pixels = Buffer.alloc(rowLength * size);
  const sampleCount = SAMPLES_PER_AXIS ** 2;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const total = [0, 0, 0];
      for (let i = 0; i < sampleCount; i++) {
        const x = (col + ((i % SAMPLES_PER_AXIS) + 0.5) / SAMPLES_PER_AXIS) / size;
        const y = (row + (Math.floor(i / SAMPLES_PER_AXIS) + 0.5) / SAMPLES_PER_AXIS) / size;
        colorAt(shapes, x, y).forEach((channel, c) => (total[c] += channel));
      }
      const offset = row * rowLength + 1 + col * 3;
      total.forEach((sum, c) => (pixels[offset + c] = Math.round(sum / sampleCount)));
    }
  }
  return pixels;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let value = n;
  for (let k = 0; k < 8; k++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function encodePng(pixels, size) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB, no interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputFolder = new URL('../icons/', import.meta.url);
mkdirSync(outputFolder, { recursive: true });
const shapes = iconShapes();
for (const [fileName, size] of Object.entries(ICON_SIZES)) {
  writeFileSync(new URL(fileName, outputFolder), encodePng(renderPixels(shapes, size), size));
}
