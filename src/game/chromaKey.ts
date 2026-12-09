export interface CutoutBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  opaqueCount: number;
}

/**
 * Pure chroma-key & green-spill removal for studio green-screen (#00FF00 / bright green)
 * photographic character cutouts.
 *
 * Strategy:
 * 1. Flood-fill from all 4 borders through green-dominant studio pixels (including soft
 *    shadowed studio floor green around paws).
 * 2. Also remove interior pure-chroma pockets (e.g., inside a coffee mug handle or gaps
 *    between cat legs) where green dominance is unmistakable.
 * 3. Feather the immediate 1-2px fur edge and run green-spill suppression (despill) so
 *    white whiskers, fur, bread, and mugs have zero green halo.
 * 4. Compute tight bounding box of remaining opaque pixels for crisp centering.
 */
export function chromaKeyImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number
): CutoutBounds {
  const total = width * height;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  // Determine whether a pixel is connected exterior studio green (tolerant of darker floor shadows)
  const isExteriorGreen = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxRB = r > b ? r : b;
    const excess = g - maxRB;
    return excess >= 26 && g >= 62 && g >= maxRB * 1.16;
  };

  // Unmistakable interior chroma pocket (mug handle, gaps between legs)
  const isInteriorChroma = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxRB = r > b ? r : b;
    const excess = g - maxRB;
    return excess >= 50 && g >= 110 && g >= maxRB * 1.32;
  };

  const enqueue = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isExteriorGreen(idx)) {
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  // Seed BFS along all 4 image edges
  for (let x = 0; x < width; x++) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(y * width);
    enqueue(y * width + (width - 1));
  }

  // BFS flood-fill through exterior green screen
  while (qHead < qTail) {
    const cur = queue[qHead++];
    const x = cur % width;
    const y = (cur - x) / width;
    if (x > 0) enqueue(cur - 1);
    if (x < width - 1) enqueue(cur + 1);
    if (y > 0) enqueue(cur - width);
    if (y < height - 1) enqueue(cur + width);
  }

  // Also punch out enclosed pure-chroma pockets (e.g. mug handle interior, leg gaps)
  for (let i = 0; i < total; i++) {
    if (!isBg[i] && isInteriorChroma(i)) {
      isBg[i] = 1;
    }
  }

  // Apply transparency to background pixels
  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Soft edge feathering + green-spill suppression (despill) for pixels adjacent to removed bg
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x;
      if (isBg[idx]) continue;

      let bgNeighbors = 0;
      if (x > 0 && isBg[idx - 1]) bgNeighbors++;
      if (x < width - 1 && isBg[idx + 1]) bgNeighbors++;
      if (y > 0 && isBg[idx - width]) bgNeighbors++;
      if (y < height - 1 && isBg[idx + width]) bgNeighbors++;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxRB = r > b ? r : b;
      const excess = g - maxRB;

      if (bgNeighbors > 0) {
        // Feather soft green-tinted fur fringe
        if (excess > 12) {
          const fade = Math.min(1, (excess - 10) / 28);
          data[o + 3] = Math.round(data[o + 3] * (1 - fade * 0.85));
        } else if (bgNeighbors >= 3 && excess > 4) {
          data[o + 3] = Math.round(data[o + 3] * 0.45);
        }
        // Despill boundary pixels strongly so zero neon-green rim remains
        if (g > maxRB) {
          data[o + 1] = Math.round(maxRB + (g - maxRB) * 0.12);
        }
      } else if (excess > 10 && g > 70) {
        // Gentle ambient bounce-light despill on white fur / mugs near the green studio backdrop
        data[o + 1] = Math.round(maxRB + (g - maxRB) * 0.35);
      }
    }
  }

  // Compute tight bounding box of visible subject
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let opaqueCount = 0;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const a = data[(rowOffset + x) * 4 + 3];
      if (a > 28) {
        opaqueCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (opaqueCount === 0) {
    return { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1, opaqueCount: 0 };
  }

  return { minX, minY, maxX, maxY, opaqueCount };
}
