import test from 'node:test';
import assert from 'node:assert/strict';
import { chromaKeyImageData } from './chromaKey';

function createRgbaGrid(width: number, height: number, fill: [number, number, number, number]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return data;
}

function setPixel(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rgba: [number, number, number, number]
): void {
  const o = (y * width + x) * 4;
  data[o] = rgba[0];
  data[o + 1] = rgba[1];
  data[o + 2] = rgba[2];
  data[o + 3] = rgba[3];
}

test('chromaKeyImageData removes exterior green screen and interior green pockets while preserving cat fur & eyes', () => {
  const w = 12;
  const h = 12;
  // Bright green screen background
  const data = createRgbaGrid(w, h, [22, 238, 35, 255]);

  // Draw a 6x6 cat body centered at (3..8, 3..8) in warm tabby/white/red colors
  for (let y = 3; y <= 8; y++) {
    for (let x = 3; x <= 8; x++) {
      setPixel(data, w, x, y, [215, 165, 118, 255]); // ginger tabby fur
    }
  }
  // White collar pixel
  setPixel(data, w, 5, 6, [246, 246, 244, 255]);
  // Red tie pixel
  setPixel(data, w, 6, 6, [210, 32, 36, 255]);
  // Warm hazel-yellow cat eye pixel (g slightly higher than r, NOT chroma green!)
  setPixel(data, w, 5, 4, [168, 174, 108, 255]);
  // Enclosed pure green pocket (e.g. inside coffee mug handle)
  setPixel(data, w, 7, 7, [15, 232, 28, 255]);

  const bounds = chromaKeyImageData(data, w, h);

  // Exterior corners must be fully transparent
  assert.equal(data[3], 0);
  assert.equal(data[((h - 1) * w + (w - 1)) * 4 + 3], 0);

  // Interior mug-handle green pocket must also be removed
  assert.equal(data[(7 * w + 7) * 4 + 3], 0);

  // Cat fur, white collar, red tie, and hazel eyes remain fully opaque
  assert.equal(data[(5 * w + 5) * 4 + 3], 255);
  assert.equal(data[(6 * w + 5) * 4 + 3], 255);
  assert.equal(data[(6 * w + 6) * 4 + 3], 255);
  assert.equal(data[(4 * w + 5) * 4 + 3], 255);

  // Tight bounding box wraps exactly (3..8, 3..8)
  assert.equal(bounds.minX, 3);
  assert.equal(bounds.minY, 3);
  assert.equal(bounds.maxX, 8);
  assert.equal(bounds.maxY, 8);
});

test('chromaKeyImageData despills green bounce light on fur boundary pixels', () => {
  const w = 7;
  const h = 7;
  const data = createRgbaGrid(w, h, [18, 224, 30, 255]);

  // White fur pixel with slight green studio bounce on the edge
  for (let y = 2; y <= 4; y++) {
    for (let x = 2; x <= 4; x++) {
      setPixel(data, w, x, y, [205, 224, 202, 255]);
    }
  }

  chromaKeyImageData(data, w, h);

  // Edge pixel (2,2) should have green clamped close to max(r,b) = 205
  const edgeOffset = (2 * w + 2) * 4;
  assert.ok(data[edgeOffset + 1] <= 212, `Expected despilled green <= 212, got ${data[edgeOffset + 1]}`);
  assert.ok(data[edgeOffset + 3] > 0, 'White fur edge pixel should remain visible');
});
