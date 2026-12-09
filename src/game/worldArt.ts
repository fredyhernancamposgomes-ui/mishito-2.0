import { BiomeId, ResourceInstance, TILE_SIZE, WorldLandmark, WorldMine, hash2D } from './worldGen';

/**
 * Procedural Painterly 2.5D World Art Renderer ("Estilo #2")
 * Renders lush multi-layered trees with canopy fade & wind sway, rich varied flora,
 * faceted rocks & shimmering ore veins, carved 2.5D mine entrances, water lilies,
 * and animated koi fish — zero blocky blobs or repetitive 3-circle shrubs.
 */

export function isColossalTreeKind(kind: string): boolean {
  return (
    kind === 'sequoia' ||
    kind === 'ancient_oak' ||
    kind === 'giant_pine' ||
    kind === 'imperial_cherry' ||
    kind === 'baobab' ||
    kind === 'giant_mushroom'
  );
}

export function isTreeKind(kind: string): boolean {
  return (
    kind === 'oak' ||
    kind === 'pine' ||
    kind === 'birch' ||
    kind === 'cherry_tree' ||
    kind === 'autumn_tree' ||
    kind === 'snow_pine' ||
    kind === 'willow' ||
    kind === 'bamboo' ||
    kind === 'palm' ||
    kind === 'dead_tree' ||
    kind === 'tree' ||
    kind === 'banana_tree' ||
    kind === 'cypress' ||
    isColossalTreeKind(kind)
  );
}

export function isOreOrRockKind(kind: string): boolean {
  return (
    kind === 'rock' ||
    kind === 'crystal' ||
    kind === 'veta_cobre' ||
    kind === 'veta_hierro' ||
    kind === 'veta_oro' ||
    kind === 'veta_cristal' ||
    kind === 'obsidiana'
  );
}

export function drawPainterlyResource(
  ctx: CanvasRenderingContext2D,
  r: ResourceInstance,
  elapsed: number,
  heroX: number,
  heroY: number
): void {
  ctx.save();
  const shake = r.shakeTimer > 0 ? Math.sin(elapsed * 55) * 2.5 : 0;
  ctx.translate(r.x + shake, r.y);
  const colossal = isColossalTreeKind(r.kind);
  const treeScale = colossal ? 1.42 : isTreeKind(r.kind) ? 1.24 : 1.0;
  ctx.scale(r.scale * treeScale, r.scale * treeScale);

  // Smooth canopy transparency when hero or piloted tank passes directly behind a tall/colossal tree!
  let canopyAlpha = 1;
  if (isTreeKind(r.kind)) {
    const dx = Math.abs(heroX - r.x);
    const dy = r.y - heroY;
    if (colossal) {
      if (dx < 60 && dy > 2 && dy < 138) {
        canopyAlpha = 0.42;
      }
    } else if (dx < 34 && dy > 2 && dy < 70) {
      canopyAlpha = 0.54;
    }
  }

  const seedHash = hash2D(Math.round(r.x), Math.round(r.y), 777);
  const flash = r.hitFlash > 0;

  switch (r.kind) {
    case 'oak':
    case 'tree':
      drawOakTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'ancient_oak':
      drawAncientOakTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'sequoia':
      drawSequoiaTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'pine':
      drawPineTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha, false);
      break;
    case 'giant_pine':
      drawGiantPineTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'snow_pine':
      drawPineTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha, true);
      break;
    case 'birch':
      drawBirchTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'cherry_tree':
      drawCherryTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'imperial_cherry':
      drawImperialCherryTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'autumn_tree':
      drawAutumnTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'willow':
      drawWillowTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'bamboo':
      drawBambooCluster(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'palm':
      drawPalmTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'banana_tree':
      drawBananaTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'baobab':
      drawBaobabTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'cypress':
      drawCypressTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'giant_mushroom':
      drawGiantMushroom(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'dead_tree':
      drawDeadTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
    case 'bush':
    case 'berry_bush':
      drawBerryShrub(ctx, elapsed, r.x, seedHash, flash, r.kind === 'berry_bush');
      break;
    case 'fern':
      drawFern(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'wildflower':
      drawWildflowerCluster(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'sunflower':
      drawSunflowerCluster(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'lavender':
      drawLavenderCluster(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'tropical_flower':
      drawTropicalFlower(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'mushroom':
      drawMushroomCluster(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'reed':
      drawReedCluster(ctx, elapsed, r.x, seedHash, flash);
      break;
    case 'cactus':
      drawCactus(ctx, seedHash, flash);
      break;
    case 'moss_log':
      drawMossLog(ctx, seedHash, flash);
      break;
    case 'rock':
      drawRockBoulder(ctx, seedHash, flash, 'stone', elapsed);
      break;
    case 'veta_cobre':
      drawRockBoulder(ctx, seedHash, flash, 'copper', elapsed);
      break;
    case 'veta_hierro':
      drawRockBoulder(ctx, seedHash, flash, 'iron', elapsed);
      break;
    case 'veta_oro':
      drawRockBoulder(ctx, seedHash, flash, 'gold', elapsed);
      break;
    case 'obsidiana':
      drawRockBoulder(ctx, seedHash, flash, 'obsidian', elapsed);
      break;
    case 'crystal':
    case 'veta_cristal':
      drawCrystalSpire(ctx, elapsed, r.x, seedHash, flash, r.kind === 'veta_cristal');
      break;
    default:
      drawOakTree(ctx, elapsed, r.x, seedHash, flash, canopyAlpha);
      break;
  }

  // Diegetic damage crack/bar when partially chopped or mined
  if (r.hp < r.maxHp && r.hp > 0) {
    const pct = Math.max(0, r.hp / r.maxHp);
    ctx.fillStyle = 'rgba(18, 16, 14, 0.72)';
    ctx.fillRect(-10, 6, 20, 3);
    ctx.fillStyle = isOreOrRockKind(r.kind) ? '#88dcff' : '#a8e878';
    ctx.fillRect(-9.5, 6.5, 19 * pct, 2);
  }

  ctx.restore();
}

function drawTreeShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number): void {
  ctx.fillStyle = 'rgba(14, 22, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(4, 4, rx, ry, 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function drawOakTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.45 + wx * 0.04) * 1.6;
  drawTreeShadow(ctx, 21, 9);

  // Tapered gnarled trunk with exposed roots
  ctx.fillStyle = flash ? '#ffffff' : '#5e4128';
  ctx.strokeStyle = '#24170d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7, 4);
  ctx.quadraticCurveTo(-4.5, -2, -4, -18);
  ctx.lineTo(4, -18);
  ctx.quadraticCurveTo(4.5, -2, 7.5, 4);
  ctx.quadraticCurveTo(0, 5.5, -7, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm sunlit bark highlight on left
  if (!flash) {
    ctx.fillStyle = '#7e5938';
    ctx.beginPath();
    ctx.moveTo(-3.2, 2);
    ctx.lineTo(-2.5, -16);
    ctx.lineTo(-0.5, -16);
    ctx.lineTo(-0.8, 2.5);
    ctx.closePath();
    ctx.fill();
  }

  // Multi-tiered painterly canopy (dark underside -> rich foliage -> warm sunlit top)
  ctx.save();
  ctx.globalAlpha = alpha;
  const darkCol = flash ? '#f0f0f0' : h > 0.5 ? '#2c4f24' : '#315826';
  const midCol = flash ? '#ffffff' : h > 0.5 ? '#487a32' : '#528736';
  const hiCol = flash ? '#ffffff' : h > 0.5 ? '#7db044' : '#8ac04c';

  const drawBough = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx + sway, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Underside shadow mass
  drawBough(-11, -21, 11.5, 8.5, darkCol);
  drawBough(11, -20, 11, 8, darkCol);
  drawBough(0, -25, 14, 10, darkCol);

  // Midtone lush leaf puffs
  drawBough(-10, -24, 10.5, 8, midCol);
  drawBough(10, -23.5, 10, 7.5, midCol);
  drawBough(0, -31, 13.5, 10, midCol);
  drawBough(-5, -35, 9, 7, midCol);
  drawBough(6, -34, 8.5, 6.5, midCol);

  // Sunlit crown highlights (upper-left sun)
  drawBough(-6, -36, 7.5, 5.2, hiCol);
  drawBough(4, -33, 6.2, 4.4, hiCol);
  drawBough(-11, -27, 5.8, 4.2, hiCol);

  // Crisp subtle leaf cluster stipples
  if (!flash) {
    ctx.fillStyle = '#a7d65e';
    ctx.beginPath();
    ctx.arc(-8 + sway, -38, 2.2, 0, Math.PI * 2);
    ctx.arc(-3 + sway, -39, 1.8, 0, Math.PI * 2);
    ctx.arc(5 + sway, -35, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number,
  snowy: boolean
): void {
  const sway = Math.sin(elapsed * 1.2 + wx * 0.05) * 1.4;
  drawTreeShadow(ctx, 16, 7.5);

  // Trunk
  ctx.fillStyle = flash ? '#ffffff' : '#4f3522';
  ctx.fillRect(-3, -11, 6, 15);

  ctx.save();
  ctx.globalAlpha = alpha;
  const tiers = [
    { y: -11, w: 17, h: 14 },
    { y: -21, w: 14.5, h: 14 },
    { y: -31, w: 11.5, h: 13 },
    { y: -40, w: 8, h: 12 },
  ];

  const baseDark = flash ? '#eeeeee' : snowy ? '#3b5c62' : h > 0.5 ? '#1f442a' : '#254d2d';
  const baseMid = flash ? '#ffffff' : snowy ? '#547b82' : h > 0.5 ? '#31633a' : '#3a7140';
  const baseLight = flash ? '#ffffff' : snowy ? '#e8f5f9' : '#58934f';

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const sw = sway * (0.4 + i * 0.25);
    // Scalloped pine bough shadow
    ctx.fillStyle = baseDark;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w + sw, t.y + 2);
    ctx.quadraticCurveTo(t.w * 0.45 + sw, t.y + 4, sw, t.y + 2.5);
    ctx.quadraticCurveTo(-t.w * 0.45 + sw, t.y + 4, -t.w + sw, t.y + 2);
    ctx.closePath();
    ctx.fill();

    // Sunlit left side & midtone needles
    ctx.fillStyle = baseMid;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w * 0.72 + sw, t.y);
    ctx.lineTo(-t.w * 0.88 + sw, t.y + 1);
    ctx.closePath();
    ctx.fill();

    // Snow cap or bright sunlit edge
    ctx.fillStyle = baseLight;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(snowy ? t.w * 0.65 + sw : -t.w * 0.1 + sw, t.y - t.h * (snowy ? 0.32 : 0.25));
    ctx.lineTo(-t.w * (snowy ? 0.75 : 0.72) + sw, t.y - t.h * (snowy ? 0.28 : 0.15));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBirchTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.8 + wx * 0.06) * 1.9;
  drawTreeShadow(ctx, 15, 6.5);

  // Iconic slender white birch trunk with dark horizontal lenticel dashes
  ctx.fillStyle = flash ? '#ffffff' : '#ece7dc';
  ctx.strokeStyle = '#47433b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(-2.8, -22);
  ctx.lineTo(2.8, -22);
  ctx.lineTo(4.2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = '#3b3730';
    ctx.fillRect(-2.5, -16, 3.2, 1.3);
    ctx.fillRect(-0.5, -10, 3.0, 1.2);
    ctx.fillRect(-2.8, -4, 3.4, 1.4);
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  const puffs = [
    { x: -8, y: -23, rx: 9, ry: 7, c: '#5c8c33' },
    { x: 8, y: -22, rx: 8.5, ry: 6.5, c: '#5c8c33' },
    { x: 0, y: -32, rx: 11, ry: 9, c: '#79ad3d' },
    { x: -5, y: -35, rx: 7, ry: 5.5, c: '#a6d252' },
    { x: 5, y: -29, rx: 6, ry: 5, c: '#96c449' },
  ];
  for (const p of puffs) {
    ctx.fillStyle = flash ? '#ffffff' : p.c;
    ctx.beginPath();
    ctx.ellipse(p.x + sway, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCherryTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.65 + wx * 0.05) * 1.8;
  drawTreeShadow(ctx, 21, 9);

  // Fallen pink petals on the ground beneath the sakura tree
  if (!flash) {
    ctx.fillStyle = 'rgba(247, 174, 206, 0.72)';
    ctx.fillRect(-14, 3, 2.5, 1.8);
    ctx.fillRect(10, 5, 2.2, 1.8);
    ctx.fillRect(-5, 7, 2.4, 1.6);
  }

  // Graceful curved dark-bark trunk
  ctx.fillStyle = flash ? '#ffffff' : '#4a3235';
  ctx.strokeStyle = '#241618';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.quadraticCurveTo(-2, -6, -3.5, -19);
  ctx.lineTo(3.5, -19);
  ctx.quadraticCurveTo(3.5, -6, 6.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const layers = [
    { x: -12, y: -21, rx: 11, ry: 8, c: '#b85c84' },
    { x: 11, y: -20, rx: 11, ry: 7.5, c: '#b85c84' },
    { x: 0, y: -25, rx: 14, ry: 9.5, c: '#d97aa4' },
    { x: -10, y: -25, rx: 10, ry: 7.5, c: '#f09bc0' },
    { x: 9, y: -24, rx: 10, ry: 7, c: '#f09bc0' },
    { x: 0, y: -32, rx: 13, ry: 9, c: '#f7b2d0' },
    { x: -5, y: -35, rx: 8, ry: 5.5, c: '#ffd4e7' },
    { x: 5, y: -31, rx: 6.5, ry: 4.5, c: '#ffd4e7' },
  ];
  for (const l of layers) {
    ctx.fillStyle = flash ? '#ffffff' : l.c;
    ctx.beginPath();
    ctx.ellipse(l.x + sway, l.y, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAutumnTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.55 + wx * 0.05) * 1.7;
  drawTreeShadow(ctx, 20, 8.5);

  if (!flash) {
    ctx.fillStyle = 'rgba(218, 114, 42, 0.72)';
    ctx.fillRect(-13, 4, 3, 2);
    ctx.fillRect(11, 5, 2.8, 1.8);
  }

  ctx.fillStyle = flash ? '#ffffff' : '#573923';
  ctx.strokeStyle = '#24160c';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-3.8, -18);
  ctx.lineTo(3.8, -18);
  ctx.lineTo(6.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const isCrimson = h > 0.55;
  const dark = isCrimson ? '#8a2b20' : '#9c4319';
  const mid = isCrimson ? '#c7482d' : '#d66e26';
  const hi = isCrimson ? '#f0873c' : '#f5b33d';

  const drawC = (x: number, y: number, rx: number, ry: number, c: string) => {
    ctx.fillStyle = flash ? '#ffffff' : c;
    ctx.beginPath();
    ctx.ellipse(x + sway, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawC(-11, -21, 11, 8, dark);
  drawC(11, -20, 10.5, 7.5, dark);
  drawC(0, -25, 13.5, 9.5, dark);
  drawC(-9, -25, 10, 7.5, mid);
  drawC(9, -24, 9.5, 7, mid);
  drawC(0, -32, 13, 9.5, mid);
  drawC(-5, -35, 8, 5.5, hi);
  drawC(5, -31, 6, 4.5, hi);
  ctx.restore();
}

function drawWillowTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.4 + wx * 0.04) * 2.2;
  drawTreeShadow(ctx, 22, 9.5);

  ctx.fillStyle = flash ? '#ffffff' : '#4a4332';
  ctx.beginPath();
  ctx.moveTo(-7.5, 4);
  ctx.quadraticCurveTo(-4, -8, -4.5, -20);
  ctx.lineTo(4.5, -20);
  ctx.quadraticCurveTo(5, -8, 8, 4);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = alpha;
  // Dome crown
  ctx.fillStyle = flash ? '#ffffff' : '#355c3c';
  ctx.beginPath();
  ctx.ellipse(sway * 0.6, -26, 17, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#53824d';
  ctx.beginPath();
  ctx.ellipse(-3 + sway * 0.6, -30, 12, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cascading weeping willow vine curtains
  ctx.strokeStyle = flash ? '#ffffff' : '#639457';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    const vx = i * 4.5;
    const len = 18 - Math.abs(i) * 1.6;
    ctx.beginPath();
    ctx.moveTo(vx + sway * 0.5, -22);
    ctx.quadraticCurveTo(vx + sway * 1.1, -22 + len * 0.55, vx + sway * 1.45, -22 + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBambooCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 2.1 + wx * 0.08) * 1.8;
  drawTreeShadow(ctx, 13, 5.5);

  ctx.save();
  ctx.globalAlpha = alpha;
  const stalks = [
    { x: -6, h: 32, lean: -2 },
    { x: 0, h: 39, lean: 1 },
    { x: 6, h: 29, lean: 2.5 },
  ];
  for (const s of stalks) {
    ctx.strokeStyle = flash ? '#ffffff' : '#4a8538';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, 3);
    ctx.quadraticCurveTo(s.x + s.lean * 0.5 + sway * 0.4, -s.h * 0.5, s.x + s.lean + sway, -s.h);
    ctx.stroke();

    // Bamboo segment rings
    if (!flash) {
      ctx.strokeStyle = '#a8d96e';
      ctx.lineWidth = 1.2;
      for (let y = -7; y > -s.h + 4; y -= 8) {
        const ratio = -y / s.h;
        const bx = s.x + (s.lean + sway) * ratio;
        ctx.beginPath();
        ctx.moveTo(bx - 2, y);
        ctx.lineTo(bx + 2, y);
        ctx.stroke();
      }
    }

    // Pointed bamboo leaf sprays at top
    const tx = s.x + s.lean + sway;
    const ty = -s.h;
    ctx.fillStyle = flash ? '#ffffff' : '#6fb346';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(tx + dir * 5.5, ty + 2, 5.5, 2.0, dir * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(tx + dir * 4.5, ty + 7, 4.8, 1.8, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.7 + wx * 0.05) * 1.8;
  drawTreeShadow(ctx, 18, 7.5);

  // Curved banded trunk
  ctx.strokeStyle = flash ? '#ffffff' : '#855f39';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 4);
  ctx.quadraticCurveTo(6, -12, 3 + sway * 0.6, -29);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = 3 + sway * 0.6;
  const cy = -30;
  // Coconuts
  if (!flash) {
    ctx.fillStyle = '#5a381e';
    ctx.beginPath();
    ctx.arc(cx - 2.5, cy + 3, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 2.5, cy + 3.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arching tropical palm fronds
  const angles = [-2.6, -1.9, -1.1, -0.4, 0.35, 2.7];
  for (const a of angles) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a + sway * 0.03);
    ctx.fillStyle = flash ? '#ffffff' : '#4f8c35';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(9, -5, 17, 1);
    ctx.quadraticCurveTo(9, 2.5, 0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#79b848';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -4, 14, -0.5);
    ctx.quadraticCurveTo(7, -1, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawDeadTree(
  ctx: CanvasRenderingContext2D,
  _elapsed: number,
  _wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  drawTreeShadow(ctx, 14, 6);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = flash ? '#ffffff' : '#3a2d2b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(-2, -10, 0, -24);
  ctx.stroke();

  // Gnarled twisted branches
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-1, -14);
  ctx.quadraticCurveTo(-9, -18, -12, -26);
  ctx.moveTo(1, -18);
  ctx.quadraticCurveTo(10, -22, 13, -30);
  ctx.moveTo(0, -22);
  ctx.lineTo(-4, -33);
  ctx.stroke();

  // Tiny glowing ember / moss accents
  if (!flash) {
    ctx.fillStyle = '#ff7b3b';
    ctx.beginPath();
    ctx.arc(-11, -25, 1.5, 0, Math.PI * 2);
    ctx.arc(12, -29, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSequoiaTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.0 + wx * 0.03) * 1.4;
  drawTreeShadow(ctx, 29, 12.5);

  // Massive buttressed reddish-cinnamon redwood trunk
  ctx.fillStyle = flash ? '#ffffff' : '#7d3a24';
  ctx.strokeStyle = '#29120b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13.5, 6);
  ctx.quadraticCurveTo(-8.5, -4, -7.2, -32);
  ctx.lineTo(7.2, -32);
  ctx.quadraticCurveTo(8.5, -4, 14, 6);
  ctx.quadraticCurveTo(0, 8.5, -13.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Warm sunlit reddish bark ridges
    ctx.fillStyle = '#a85132';
    ctx.fillRect(-6, -28, 3.2, 32);
    ctx.fillStyle = '#5c2817';
    ctx.fillRect(1.5, -26, 2.2, 30);
    // Moss patches on roots
    ctx.fillStyle = '#4e7d34';
    ctx.beginPath();
    ctx.ellipse(-8.5, 4.5, 4, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(8, 5, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  const tiers = [
    { y: -24, w: 28, h: 19 },
    { y: -38, w: 24.5, h: 18 },
    { y: -51, w: 20, h: 17 },
    { y: -63, w: 15, h: 15 },
    { y: -73, w: 10, h: 14 },
  ];
  const dark = flash ? '#eeeeee' : h > 0.5 ? '#1c3e24' : '#214526';
  const mid = flash ? '#ffffff' : h > 0.5 ? '#2f6134' : '#356b38';
  const hi = flash ? '#ffffff' : '#5e9947';

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const sw = sway * (0.35 + i * 0.22);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w + sw, t.y + 3);
    ctx.quadraticCurveTo(t.w * 0.4 + sw, t.y + 6, sw, t.y + 3.5);
    ctx.quadraticCurveTo(-t.w * 0.4 + sw, t.y + 6, -t.w + sw, t.y + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w * 0.72 + sw, t.y + 1);
    ctx.lineTo(-t.w * 0.88 + sw, t.y + 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(-t.w * 0.08 + sw, t.y - t.h * 0.2);
    ctx.lineTo(-t.w * 0.72 + sw, t.y - t.h * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAncientOakTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.15 + wx * 0.03) * 1.5;
  drawTreeShadow(ctx, 32, 13.5);

  // Broad ancestral gnarled trunk with sprawling roots & cozy dark knot
  ctx.fillStyle = flash ? '#ffffff' : '#573b24';
  ctx.strokeStyle = '#21140b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.quadraticCurveTo(-9, -4, -7.5, -26);
  ctx.lineTo(7.5, -26);
  ctx.quadraticCurveTo(9, -4, 14.5, 6);
  ctx.quadraticCurveTo(0, 8.5, -14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = '#795434';
    ctx.fillRect(-5.8, -23, 3.2, 26);
    // Cozy tree hollow
    ctx.fillStyle = '#25170d';
    ctx.beginPath();
    ctx.ellipse(1.5, -10, 2.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  const dark = flash ? '#eeeeee' : h > 0.5 ? '#244720' : '#2a5123';
  const mid = flash ? '#ffffff' : h > 0.5 ? '#3e732d' : '#4a8232';
  const hi = flash ? '#ffffff' : '#80b846';

  const puff = (x: number, y: number, rx: number, ry: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x + sway, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Massive multi-lobe umbrella crown
  puff(-19, -28, 15, 11, dark);
  puff(19, -27, 15, 10.5, dark);
  puff(0, -33, 21, 14, dark);
  puff(-16, -34, 15, 11, mid);
  puff(16, -33, 14.5, 10.5, mid);
  puff(0, -44, 19.5, 13.5, mid);
  puff(-10, -49, 13, 9.5, mid);
  puff(10, -47, 12.5, 9, mid);
  puff(-10, -51, 10.5, 7, hi);
  puff(7, -47, 9, 6, hi);
  puff(-18, -37, 8.5, 5.8, hi);

  if (!flash) {
    ctx.fillStyle = '#b4e064';
    ctx.beginPath();
    ctx.arc(-12 + sway, -53, 2.6, 0, Math.PI * 2);
    ctx.arc(-4 + sway, -55, 2.2, 0, Math.PI * 2);
    ctx.arc(8 + sway, -50, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGiantPineTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.1 + wx * 0.04) * 1.4;
  drawTreeShadow(ctx, 25, 10.5);

  ctx.fillStyle = flash ? '#ffffff' : '#4a311f';
  ctx.fillRect(-5, -18, 10, 24);

  ctx.save();
  ctx.globalAlpha = alpha;
  const snowy = h > 0.68;
  const tiers = [
    { y: -16, w: 24, h: 17 },
    { y: -29, w: 21, h: 16 },
    { y: -41, w: 17.5, h: 15 },
    { y: -52, w: 14, h: 14 },
    { y: -62, w: 10.5, h: 13 },
    { y: -71, w: 7, h: 12 },
  ];
  const dark = flash ? '#eeeeee' : snowy ? '#34545c' : '#1b3d25';
  const mid = flash ? '#ffffff' : snowy ? '#4f767f' : '#2d5e37';
  const hi = flash ? '#ffffff' : snowy ? '#eaf6fa' : '#538e4c';

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const sw = sway * (0.3 + i * 0.2);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w + sw, t.y + 2.5);
    ctx.quadraticCurveTo(0 + sw, t.y + 5.5, -t.w + sw, t.y + 2.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(t.w * 0.72 + sw, t.y);
    ctx.lineTo(-t.w * 0.86 + sw, t.y + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.moveTo(sw, t.y - t.h);
    ctx.lineTo(snowy ? t.w * 0.62 + sw : -t.w * 0.1 + sw, t.y - t.h * 0.3);
    ctx.lineTo(-t.w * 0.74 + sw, t.y - t.h * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawImperialCherryTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.45 + wx * 0.04) * 1.8;
  drawTreeShadow(ctx, 32, 13.5);

  if (!flash) {
    // Rich blanket of fallen sakura petals beneath
    ctx.fillStyle = 'rgba(250, 178, 212, 0.78)';
    for (const [px, py] of [[-18, 4], [-9, 8], [6, 7], [17, 5], [0, 10], [-14, 9]]) {
      ctx.fillRect(px, py, 3, 2);
    }
  }

  // Sweeping forked imperial sakura trunk
  ctx.fillStyle = flash ? '#ffffff' : '#4a2f34';
  ctx.strokeStyle = '#221316';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.quadraticCurveTo(-5, -8, -7, -26);
  ctx.lineTo(7, -26);
  ctx.quadraticCurveTo(6, -8, 12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const puffs = [
    { x: -20, y: -28, rx: 15, ry: 11, c: '#ad4f7a' },
    { x: 19, y: -27, rx: 15, ry: 10.5, c: '#ad4f7a' },
    { x: 0, y: -34, rx: 21, ry: 13.5, c: '#d16d9b' },
    { x: -16, y: -35, rx: 14.5, ry: 10.5, c: '#ee92ba' },
    { x: 16, y: -34, rx: 14, ry: 10, c: '#ee92ba' },
    { x: 0, y: -44, rx: 19, ry: 13, c: '#f7b2d1' },
    { x: -10, y: -49, rx: 12, ry: 8.5, c: '#ffd6e9' },
    { x: 10, y: -46, rx: 10, ry: 7, c: '#ffd6e9' },
  ];
  for (const p of puffs) {
    ctx.fillStyle = flash ? '#ffffff' : p.c;
    ctx.beginPath();
    ctx.ellipse(p.x + sway, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBaobabTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.1 + wx * 0.04) * 1.2;
  drawTreeShadow(ctx, 29, 12);

  // Iconic massive bottle-shaped baobab trunk
  ctx.fillStyle = flash ? '#ffffff' : '#8c6d52';
  ctx.strokeStyle = '#332419';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-15, 6);
  ctx.quadraticCurveTo(-16, -12, -10, -32);
  ctx.lineTo(10, -32);
  ctx.quadraticCurveTo(16, -12, 15, 6);
  ctx.quadraticCurveTo(0, 9, -15, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = '#ad8a6b';
    ctx.beginPath();
    ctx.ellipse(-6, -12, 4.2, 14, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thick gnarled upward branches
  ctx.strokeStyle = flash ? '#ffffff' : '#73573f';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.lineTo(-19, -44);
  ctx.moveTo(0, -31);
  ctx.lineTo(0, -48);
  ctx.moveTo(7, -30);
  ctx.lineTo(19, -43);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const pads = [
    { x: -19, y: -46, rx: 14, ry: 7, c: '#4c7830' },
    { x: 19, y: -45, rx: 14, ry: 7, c: '#4c7830' },
    { x: 0, y: -52, rx: 18, ry: 8.5, c: '#65963a' },
    { x: -16, y: -48, rx: 10, ry: 5, c: '#86b54b' },
    { x: 3, y: -55, rx: 12, ry: 5.5, c: '#8fc250' },
  ];
  for (const p of pads) {
    ctx.fillStyle = flash ? '#ffffff' : p.c;
    ctx.beginPath();
    ctx.ellipse(p.x + sway, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBananaTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.9 + wx * 0.06) * 1.7;
  drawTreeShadow(ctx, 19, 8);

  // Fibrous green-tan banana trunk
  ctx.strokeStyle = flash ? '#ffffff' : '#6c7c3e';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, 4);
  ctx.quadraticCurveTo(3, -10, 1 + sway * 0.5, -24);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = 1 + sway * 0.5;
  const cy = -25;

  // Wide sweeping tropical banana leaves
  const angles = [-2.7, -2.0, -1.2, -0.45, 0.3, 2.5];
  for (const a of angles) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a + sway * 0.03);
    ctx.fillStyle = flash ? '#ffffff' : '#3d8a34';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -7, 20, 0);
    ctx.quadraticCurveTo(10, 5, 0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#73bf45';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(9, -5.5, 17, -1);
    ctx.quadraticCurveTo(8, -1, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Bright golden hanging banana bunch!
  if (!flash) {
    ctx.fillStyle = '#ffd93d';
    ctx.strokeStyle = '#6b4d12';
    ctx.lineWidth = 0.8;
    for (const bx of [-4.5, -1.5, 1.5, 4]) {
      ctx.beginPath();
      ctx.ellipse(cx + bx, cy + 5.5, 2.1, 4.4, bx * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCypressTree(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.5 + wx * 0.06) * 1.6;
  drawTreeShadow(ctx, 11, 5.5);

  ctx.fillStyle = flash ? '#ffffff' : '#533923';
  ctx.fillRect(-2.6, -10, 5.2, 14);

  ctx.save();
  ctx.globalAlpha = alpha;
  // Tall slender flame-shaped dark cypress spire
  ctx.fillStyle = flash ? '#ffffff' : '#25522c';
  ctx.beginPath();
  ctx.moveTo(sway, -54);
  ctx.quadraticCurveTo(11 + sway * 0.5, -34, 9.5, -11);
  ctx.quadraticCurveTo(0, -6, -9.5, -11);
  ctx.quadraticCurveTo(-11 + sway * 0.5, -34, sway, -54);
  ctx.closePath();
  ctx.fill();

  // Sunlit left cypress flank
  ctx.fillStyle = flash ? '#ffffff' : '#3d783d';
  ctx.beginPath();
  ctx.moveTo(sway, -53);
  ctx.quadraticCurveTo(-2 + sway * 0.4, -32, -1, -10);
  ctx.quadraticCurveTo(-7, -9, -8.5, -12);
  ctx.quadraticCurveTo(-10 + sway * 0.5, -34, sway, -53);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    ctx.fillStyle = '#68a64c';
    ctx.beginPath();
    ctx.ellipse(-4 + sway * 0.6, -38, 2.8, 7, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGiantMushroom(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  alpha: number
): void {
  const sway = Math.sin(elapsed * 1.3 + wx * 0.04) * 1.2;
  const violet = h > 0.52;
  const pulse = 0.24 + Math.sin(elapsed * 2.6 + wx * 0.05) * 0.1;

  drawTreeShadow(ctx, 26, 11);

  // Ethereal bioluminescent ground aura!
  if (!flash) {
    ctx.fillStyle = violet
      ? `rgba(196, 132, 255, ${pulse})`
      : `rgba(110, 245, 218, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -4, 30, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thick ivory curved stalk
  ctx.fillStyle = flash ? '#ffffff' : '#e8dec9';
  ctx.strokeStyle = '#3b342b';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.quadraticCurveTo(-6, -12, -6.5 + sway * 0.5, -31);
  ctx.lineTo(6.5 + sway * 0.5, -31);
  ctx.quadraticCurveTo(7, -12, 9.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = alpha;
  // Underside glowing gills
  ctx.fillStyle = flash ? '#ffffff' : violet ? '#e0b8ff' : '#aafced';
  ctx.beginPath();
  ctx.ellipse(sway, -30, 23, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Huge domed mushroom cap
  ctx.fillStyle = flash ? '#ffffff' : violet ? '#8b46c9' : '#2aa69c';
  ctx.strokeStyle = '#1b1d29';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(sway, -33, 26, 16, 0, Math.PI, 0);
  ctx.quadraticCurveTo(sway, -27, -26 + sway, -33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing cap spots
  if (!flash) {
    ctx.fillStyle = violet ? '#f5dcff' : '#d6fff7';
    for (const [sx, sy, sr] of [
      [-12, -40, 3.8],
      [0, -44, 4.4],
      [12, -39, 3.5],
      [-5, -35, 2.6],
      [7, -34, 2.4],
    ]) {
      ctx.beginPath();
      ctx.arc(sx + sway, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBerryShrub(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  richBerries: boolean
): void {
  const sway = Math.sin(elapsed * 2.1 + wx * 0.1) * 0.9;
  ctx.fillStyle = 'rgba(14, 22, 14, 0.28)';
  ctx.beginPath();
  ctx.ellipse(1, 3.5, 11.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Multi-leaf layered rosette shrub (replaces ugly 3-circle blobs!)
  const leaves = [
    { x: -7, y: -1, rx: 6, ry: 4.2, a: -0.3, c: '#2d5724' },
    { x: 7, y: -1, rx: 6, ry: 4.2, a: 0.3, c: '#2d5724' },
    { x: 0, y: -2, rx: 7.5, ry: 5, a: 0, c: '#3d702c' },
    { x: -5, y: -5.5, rx: 5.5, ry: 4, a: -0.2, c: '#4d8734' },
    { x: 5, y: -5, rx: 5.2, ry: 3.8, a: 0.2, c: '#4d8734' },
    { x: 0, y: -8, rx: 6, ry: 4.5, a: 0, c: '#6ba342' },
  ];
  for (const lf of leaves) {
    ctx.fillStyle = flash ? '#ffffff' : lf.c;
    ctx.beginPath();
    ctx.ellipse(lf.x + sway, lf.y, lf.rx, lf.ry, lf.a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy red/blueberry clusters!
  if (!flash) {
    const berryColor = h > 0.55 && richBerries ? '#5898ff' : '#e8435a';
    const pts = richBerries
      ? [
          [-5, -5],
          [-2, -8],
          [3, -7],
          [6, -3.5],
          [0, -3],
        ]
      : [
          [-4, -5.5],
          [2, -7.5],
          [5, -3.5],
        ];
    for (const [bx, by] of pts) {
      ctx.fillStyle = berryColor;
      ctx.beginPath();
      ctx.arc(bx + sway, by, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(bx + sway - 0.8, by - 0.9, 0.9, 0.9);
    }
  }
}

function drawFern(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.4 + wx * 0.12) * 0.08;
  ctx.fillStyle = 'rgba(14, 22, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const fronds = [-1.1, -0.55, 0, 0.55, 1.1];
  for (let i = 0; i < fronds.length; i++) {
    ctx.save();
    ctx.rotate(fronds[i] + sway);
    ctx.fillStyle = flash ? '#ffffff' : i % 2 === 0 ? '#396e2c' : '#5ca140';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(-3.2, -5, 0, -12);
    ctx.quadraticCurveTo(3.2, -5, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawWildflowerCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.6 + wx * 0.1) * 1.1;
  const stems = [
    { x: -5, h: 9, c: h > 0.5 ? '#ffdf6b' : '#f79bc4' },
    { x: 0, h: 12, c: h > 0.35 ? '#ffffff' : '#96d8ff' },
    { x: 5, h: 8, c: h > 0.6 ? '#ffb36b' : '#ffdf6b' },
  ];
  for (const s of stems) {
    ctx.strokeStyle = flash ? '#ffffff' : '#4a7f31';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(s.x, 3);
    ctx.quadraticCurveTo(s.x + sway * 0.5, 3 - s.h * 0.5, s.x + sway, 3 - s.h);
    ctx.stroke();

    ctx.fillStyle = flash ? '#ffffff' : s.c;
    ctx.beginPath();
    ctx.arc(s.x + sway, 3 - s.h, 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#e89b2d';
      ctx.beginPath();
      ctx.arc(s.x + sway, 3 - s.h, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSunflowerCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.2 + wx * 0.08) * 1.4;
  const stalks = [
    { x: -6, h: 16, r: 4.4 },
    { x: 5.5, h: 14, r: 3.9 },
    { x: 0, h: 20, r: 5.2 },
  ];
  for (const s of stalks) {
    ctx.strokeStyle = flash ? '#ffffff' : '#4a7f2b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(s.x, 4);
    ctx.quadraticCurveTo(s.x + sway * 0.4, 4 - s.h * 0.5, s.x + sway, 4 - s.h);
    ctx.stroke();

    const fx = s.x + sway;
    const fy = 4 - s.h;
    ctx.fillStyle = flash ? '#ffffff' : '#ffd43b';
    ctx.beginPath();
    ctx.arc(fx, fy, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#f59f00';
      ctx.beginPath();
      ctx.arc(fx, fy, s.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3618';
      ctx.beginPath();
      ctx.arc(fx, fy, s.r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLavenderCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.6 + wx * 0.1) * 1.3;
  const stems = [-6, -2.5, 0.5, 3.8, 6.5];
  for (let i = 0; i < stems.length; i++) {
    const sx = stems[i];
    const sh = 11 + (i % 3) * 3;
    ctx.strokeStyle = flash ? '#ffffff' : '#4d7c46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, 4);
    ctx.quadraticCurveTo(sx + sway * 0.4, 4 - sh * 0.5, sx + sway, 4 - sh);
    ctx.stroke();

    ctx.fillStyle = flash ? '#ffffff' : i % 2 === 0 ? '#9c6ade' : '#be93f5';
    ctx.beginPath();
    ctx.ellipse(sx + sway, 4 - sh + 2, 2.0, 4.4, sway * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTropicalFlower(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.3 + wx * 0.09) * 1.1;
  // Broad glossy jungle leaves at base
  ctx.fillStyle = flash ? '#ffffff' : '#2c7538';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -4, 3.2, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Bright hibiscus / bird-of-paradise bloom
  const mainCol = flash ? '#ffffff' : h > 0.5 ? '#ff5468' : '#ff8c38';
  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5 + sway * 0.06;
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.ellipse(Math.cos(ang) * 4 + sway, -8 + Math.sin(ang) * 3.5, 3.4, 2.4, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!flash) {
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(sway, -8, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushroomCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean
): void {
  ctx.fillStyle = 'rgba(14, 22, 14, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 3.5, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const glowing = h > 0.55;
  const capCol = flash ? '#ffffff' : glowing ? '#73e2d8' : '#d14c45';
  const spotCol = glowing ? '#d4fffb' : '#fff4dc';

  if (glowing && !flash) {
    const pulse = 0.22 + Math.sin(elapsed * 3.1 + wx) * 0.1;
    ctx.fillStyle = `rgba(115, 226, 216, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -4, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const shrooms = [
    { x: -4.5, y: 1, s: 0.72 },
    { x: 4.5, y: 2, s: 0.62 },
    { x: 0, y: 2.5, s: 1.0 },
  ];
  for (const m of shrooms) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(m.s, m.s);
    // Stem
    ctx.fillStyle = flash ? '#ffffff' : '#ede0c8';
    ctx.fillRect(-2.2, -6, 4.4, 7);
    // Cap
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.arc(0, -6, 6.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = spotCol;
      ctx.beginPath();
      ctx.arc(-2.5, -8.5, 1.1, 0, Math.PI * 2);
      ctx.arc(2.2, -7.8, 1.0, 0, Math.PI * 2);
      ctx.arc(0.3, -10, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawReedCluster(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  _h: number,
  flash: boolean
): void {
  const sway = Math.sin(elapsed * 2.5 + wx * 0.1) * 1.5;
  const reeds = [-5, -1.5, 2, 5.5];
  for (let i = 0; i < reeds.length; i++) {
    const rx = reeds[i];
    const rh = 11 + (i % 2) * 5;
    ctx.strokeStyle = flash ? '#ffffff' : '#4a7a33';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rx, 3);
    ctx.quadraticCurveTo(rx + sway * 0.5, 3 - rh * 0.5, rx + sway, 3 - rh);
    ctx.stroke();
    if (i % 2 === 1 && !flash) {
      ctx.fillStyle = '#6c4223';
      ctx.beginPath();
      ctx.ellipse(rx + sway, 3 - rh + 2, 1.7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCactus(ctx: CanvasRenderingContext2D, h: number, flash: boolean): void {
  ctx.fillStyle = 'rgba(42, 32, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(1, 4, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const col = flash ? '#ffffff' : '#4e8a42';
  const hi = flash ? '#ffffff' : '#73b359';
  ctx.fillStyle = col;
  ctx.strokeStyle = '#1f3b1a';
  ctx.lineWidth = 1.2;

  // Main column
  ctx.beginPath();
  ctx.roundRect(-4, -22, 8, 25, 4);
  ctx.fill();
  ctx.stroke();

  // Left arm
  ctx.beginPath();
  ctx.roundRect(-10, -16, 6, 4.5, 2);
  ctx.roundRect(-10, -20, 4.5, 8, 2.2);
  ctx.fill();
  ctx.stroke();

  // Right arm
  ctx.beginPath();
  ctx.roundRect(4, -13, 6, 4.5, 2);
  ctx.roundRect(5.5, -18, 4.5, 9, 2.2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = hi;
    ctx.fillRect(-1.5, -20, 1.8, 20);
    if (h > 0.5) {
      ctx.fillStyle = '#ff7da8';
      ctx.beginPath();
      ctx.arc(0, -23, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMossLog(ctx: CanvasRenderingContext2D, _h: number, flash: boolean): void {
  ctx.fillStyle = 'rgba(14, 22, 14, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#634329';
  ctx.strokeStyle = '#24170c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-13, -3, 26, 7.5, 3.5);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Cut end rings
    ctx.fillStyle = '#b58d5e';
    ctx.beginPath();
    ctx.ellipse(12, 0.7, 2.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lush green moss patches on top
    ctx.fillStyle = '#5d943c';
    ctx.beginPath();
    ctx.ellipse(-5, -2.5, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(3, -2.2, 4.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRockBoulder(
  ctx: CanvasRenderingContext2D,
  h: number,
  flash: boolean,
  variant: 'stone' | 'copper' | 'iron' | 'gold' | 'obsidian',
  elapsed: number
): void {
  ctx.fillStyle = 'rgba(14, 20, 14, 0.35)';
  ctx.beginPath();
  ctx.ellipse(1.5, 4.5, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const palettes = {
    stone: { dark: '#545954', mid: '#797f77', hi: '#a3aba0', vein: '#5f873c' },
    copper: { dark: '#4f4c49', mid: '#716c66', hi: '#948e87', vein: '#de7e3e' },
    iron: { dark: '#434952', mid: '#636c78', hi: '#8b96a3', vein: '#c4d8e8' },
    gold: { dark: '#4d4843', mid: '#6f6961', hi: '#968f84', vein: '#ffd24c' },
    obsidian: { dark: '#1c1526', mid: '#322442', hi: '#523b6b', vein: '#ff6d38' },
  };
  const pal = palettes[variant];

  // Faceted 2.5D boulder polygon
  ctx.fillStyle = flash ? '#ffffff' : pal.mid;
  ctx.strokeStyle = '#1e201e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(-10, -6);
  ctx.lineTo(-2, -13);
  ctx.lineTo(8, -10);
  ctx.lineTo(12, -2);
  ctx.lineTo(10, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Shaded right facet
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(2, -12);
    ctx.lineTo(8, -10);
    ctx.lineTo(12, -2);
    ctx.lineTo(10, 4.5);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();

    // Sunlit top-left facet
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(-2, -12);
    ctx.lineTo(4, -8);
    ctx.lineTo(-2, -2);
    ctx.closePath();
    ctx.fill();

    // Metallic ore nuggets / moss tuft
    if (variant === 'stone') {
      if (h > 0.4) {
        ctx.fillStyle = pal.vein;
        ctx.beginPath();
        ctx.ellipse(-6, 3, 4.5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = pal.vein;
      const chunks = [
        [-5, -4, 3.2, 2.2],
        [3, -6, 3.5, 2.4],
        [1, 0, 3.0, 2.0],
        [-3, 1, 2.4, 1.8],
      ];
      for (const [ox, oy, ow, oh] of chunks) {
        ctx.beginPath();
        ctx.ellipse(ox, oy, ow, oh, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Animated sparkle glint on gold / obsidian / iron!
      if (variant === 'gold' || variant === 'obsidian' || variant === 'iron') {
        const gl = 0.45 + Math.sin(elapsed * 3.8 + h * 10) * 0.45;
        ctx.fillStyle = `rgba(255, 250, 210, ${gl})`;
        ctx.fillRect(2, -7.5, 2.2, 2.2);
      }
    }
  }
}

function drawCrystalSpire(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  wx: number,
  h: number,
  flash: boolean,
  isAmethyst: boolean
): void {
  const pulse = 0.55 + Math.sin(elapsed * 3.2 + wx * 0.08) * 0.35;
  const glowCol = isAmethyst ? `rgba(196, 126, 255, ${0.26 * pulse})` : `rgba(116, 232, 248, ${0.26 * pulse})`;
  ctx.fillStyle = glowCol;
  ctx.beginPath();
  ctx.ellipse(0, 1, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const dark = flash ? '#eeeeee' : isAmethyst ? '#6a3ca8' : '#2e8fa8';
  const main = flash ? '#ffffff' : isAmethyst ? '#a96cf5' : '#65d6ed';
  const hi = flash ? '#ffffff' : isAmethyst ? '#e3c4ff' : '#ccf8ff';

  const drawShard = (x: number, y: number, w: number, sh: number, tilt: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = main;
    ctx.strokeStyle = '#1b1d2e';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.lineTo(-w * 0.65, -sh * 0.72);
    ctx.lineTo(0, -sh);
    ctx.lineTo(w * 0.7, -sh * 0.68);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(0, -sh);
      ctx.lineTo(w * 0.7, -sh * 0.68);
      ctx.lineTo(w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.moveTo(-w * 0.55, -sh * 0.65);
      ctx.lineTo(0, -sh * 0.94);
      ctx.lineTo(0, -sh * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  drawShard(-6, 3, 3.8, 12 + h * 3, -0.28);
  drawShard(6.5, 3, 3.5, 11 + h * 2, 0.3);
  drawShard(0, 3.5, 5.2, 18 + h * 3, 0.03);
}

/**
 * Draws a rich 2.5D carved rocky Mine Entrance with heavy wooden support arch,
 * flickering hanging lantern, railway tracks, and an ore-filled minecart!
 */
export function drawMineEntrance(
  ctx: CanvasRenderingContext2D,
  mine: WorldMine,
  elapsed: number
): void {
  ctx.save();
  ctx.translate(mine.x, mine.y);

  const accent =
    mine.tier === 'oro'
      ? '#ffd24c'
      : mine.tier === 'cristal'
        ? '#b87cff'
        : mine.tier === 'obsidiana'
          ? '#ff6b35'
          : mine.tier === 'cobre'
            ? '#e38749'
            : '#8ad4f5';

  // Ground shadow
  ctx.fillStyle = 'rgba(14, 18, 14, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 42, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rocky cliff mound surrounding the mine portal
  ctx.fillStyle = '#5c5a55';
  ctx.strokeStyle = '#1f1c19';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-38, 10);
  ctx.lineTo(-34, -14);
  ctx.lineTo(-20, -30);
  ctx.lineTo(2, -35);
  ctx.lineTo(24, -28);
  ctx.lineTo(36, -11);
  ctx.lineTo(38, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sunlit stone ridge facets + mossy grass cap
  ctx.fillStyle = '#7c7972';
  ctx.beginPath();
  ctx.moveTo(-30, -10);
  ctx.lineTo(-18, -28);
  ctx.lineTo(2, -33);
  ctx.lineTo(8, -18);
  ctx.lineTo(-14, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = mine.tier === 'obsidiana' ? '#4a2b2b' : '#537c34';
  ctx.beginPath();
  ctx.ellipse(-6, -30, 16, 5.5, -0.1, 0, Math.PI * 2);
  ctx.ellipse(12, -26, 11, 4.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Dark deep subterranean cave tunnel mouth
  ctx.fillStyle = '#121015';
  ctx.beginPath();
  ctx.moveTo(-15, 10);
  ctx.lineTo(-15, -10);
  ctx.arc(0, -10, 15, Math.PI, 0);
  ctx.lineTo(15, 10);
  ctx.closePath();
  ctx.fill();

  // Heavy wooden mine support beams & crossbeam
  ctx.fillStyle = '#734d2c';
  ctx.strokeStyle = '#24160b';
  ctx.lineWidth = 1.3;
  ctx.fillRect(-18, -14, 5, 25);
  ctx.strokeRect(-18, -14, 5, 25);
  ctx.fillRect(13, -14, 5, 25);
  ctx.strokeRect(13, -14, 5, 25);
  ctx.fillStyle = '#8a5d36';
  ctx.fillRect(-21, -19, 42, 6);
  ctx.strokeRect(-21, -19, 42, 6);

  // Railway tracks emerging from the tunnel
  ctx.fillStyle = '#5e4128';
  for (let ty = 6; ty <= 22; ty += 5) {
    ctx.fillRect(-10, ty, 20, 2.2);
  }
  ctx.strokeStyle = '#9aa6b0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, 3);
  ctx.lineTo(-6, 25);
  ctx.moveTo(6, 3);
  ctx.lineTo(6, 25);
  ctx.stroke();

  // Glittering ore pile beside entrance
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-24, 9, 4, 0, Math.PI * 2);
  ctx.arc(-20, 11, 3.2, 0, Math.PI * 2);
  ctx.arc(24, 10, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Flickering warm hanging lantern on the arch
  const flick = 0.85 + Math.sin(elapsed * 9.5 + mine.x) * 0.15;
  ctx.fillStyle = `rgba(255, 198, 86, ${0.26 * flick})`;
  ctx.beginPath();
  ctx.arc(0, -8, 16 * flick, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd966';
  ctx.fillRect(-2, -13, 4, 5.5);

  // Crisp floating mine nameplate with generous breathing room
  ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(18, 15, 12, 0.86)';
  const tw = ctx.measureText(mine.name).width + 12;
  ctx.beginPath();
  ctx.roundRect(-tw * 0.5, -47, tw, 12.5, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 232, 180, 0.28)';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillText(mine.name, 0, -38);

  ctx.restore();
}

/**
 * Draws living animated water details across visible water tiles:
 * sunlit ripple glints, floating lily pads with lotus flowers, and swimming koi fish!
 */
export function drawAnimatedWaterLife(
  ctx: CanvasRenderingContext2D,
  minTx: number,
  maxTx: number,
  minTy: number,
  maxTy: number,
  elapsed: number,
  seed: number,
  isWaterTile: (gx: number, gy: number) => boolean
): void {
  // Sample deterministic water spots on a 3-tile stride for silky 60fps performance
  const step = 3;
  const startX = Math.floor(minTx / step) * step;
  const startY = Math.floor(minTy / step) * step;

  for (let gy = startY; gy <= maxTy; gy += step) {
    for (let gx = startX; gx <= maxTx; gx += step) {
      if (!isWaterTile(gx, gy)) continue;
      const h1 = hash2D(gx, gy, seed + 1901);
      const h2 = hash2D(gx + 11, gy - 7, seed + 2309);
      const wx = (gx + 0.5 + (h1 - 0.5) * 1.4) * TILE_SIZE;
      const wy = (gy + 0.5 + (h2 - 0.5) * 1.4) * TILE_SIZE;

      // Animated shimmering wave glint + crisp sunlit diamond sparkle
      const drift = Math.sin(elapsed * 1.9 + gx * 0.8 + gy * 0.5) * 3.5;
      const glintWave = Math.max(0, Math.sin(elapsed * 2.4 + h1 * 12));
      const glintAlpha = 0.16 + glintWave * 0.24;
      ctx.fillStyle = `rgba(222, 248, 244, ${glintAlpha})`;
      ctx.fillRect(wx - 6 + drift, wy, 11, 1.4);

      if (glintWave > 0.72 && h2 < 0.48) {
        // Twinkling diamond water sparkle
        const s = 1.6 + (glintWave - 0.72) * 5;
        ctx.fillStyle = `rgba(255, 254, 236, ${(glintWave - 0.65) * 1.8})`;
        ctx.beginPath();
        ctx.moveTo(wx + drift, wy - s);
        ctx.lineTo(wx + drift + s * 0.65, wy);
        ctx.lineTo(wx + drift, wy + s);
        ctx.lineTo(wx + drift - s * 0.65, wy);
        ctx.closePath();
        ctx.fill();
      } else if (h1 > 0.34 && h1 < 0.44) {
        // Soft expanding concentric lake ripple
        const rp = (elapsed * 0.45 + h2 * 4) % 1;
        ctx.strokeStyle = `rgba(220, 250, 246, ${(1 - rp) * 0.22})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 3 + rp * 11, 1.5 + rp * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Floating lily pads & lotus blossoms on calm lake tiles
      if (h1 > 0.72) {
        const bob = Math.sin(elapsed * 1.6 + h2 * 8) * 0.9;
        ctx.fillStyle = '#3d7d40';
        ctx.beginPath();
        ctx.arc(wx, wy + bob, 5.2, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(wx, wy + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5fa852';
        ctx.beginPath();
        ctx.arc(wx - 1, wy + bob - 0.8, 3.2, 0.4, Math.PI * 1.7);
        ctx.fill();

        if (h2 > 0.58) {
          // Pink lotus blossom
          ctx.fillStyle = '#ff9ec2';
          ctx.beginPath();
          ctx.arc(wx + 0.5, wy + bob - 1.2, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe588';
          ctx.beginPath();
          ctx.arc(wx + 0.5, wy + bob - 1.2, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (h1 < 0.16) {
        // Swimming Koi fish beneath the surface!
        const ang = elapsed * 0.75 + h2 * 6.28;
        const fx = wx + Math.cos(ang) * 11;
        const fy = wy + Math.sin(ang) * 7;
        const heading = Math.atan2(Math.cos(ang) * 7, -Math.sin(ang) * 11);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(heading);
        ctx.fillStyle = h2 > 0.5 ? 'rgba(245, 128, 62, 0.62)' : 'rgba(250, 240, 224, 0.58)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.8, 1.9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Swishing tail
        const wag = Math.sin(elapsed * 9 + h1 * 10) * 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-7.5, -2 + wag);
        ctx.lineTo(-7.5, 2 + wag);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

/**
 * Handcrafted 2.5D painterly renderer for all 9 discoverable World Landmarks:
 * 6 guarded dungeon landmarks (wizard tower, banana temple, bandit bastion,
 * mushroom ring, glacial ruin, obsidian citadel) + 3 peaceful discoveries
 * (abandoned cabin, ancient Michi statue, healing desert oasis).
 */
export function drawWorldLandmark(
  ctx: CanvasRenderingContext2D,
  lm: WorldLandmark,
  elapsed: number
): void {
  ctx.save();
  ctx.translate(lm.x, lm.y);

  // Soft ground clearing footprint shadow
  ctx.fillStyle = 'rgba(18, 20, 16, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (lm.kind) {
    case 'torre_mago': {
      // Stone courtyard plaza
      ctx.fillStyle = '#5c5868';
      ctx.strokeStyle = '#25222e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating arcane rune ring on the ground
      ctx.save();
      ctx.translate(0, 4);
      ctx.scale(1, 0.44);
      ctx.rotate(elapsed * 0.55);
      ctx.strokeStyle = 'rgba(180, 140, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Tall stone wizard tower cylinder
      const towerGrad = ctx.createLinearGradient(-18, 0, 18, 0);
      towerGrad.addColorStop(0, '#514c63');
      towerGrad.addColorStop(0.45, '#7a7591');
      towerGrad.addColorStop(1, '#3e3a4f');
      ctx.fillStyle = towerGrad;
      ctx.strokeStyle = '#1e1b29';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-17, 2);
      ctx.lineTo(-14, -52);
      ctx.lineTo(14, -52);
      ctx.lineTo(17, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Masonry lines & mossy vines
      ctx.strokeStyle = 'rgba(30, 27, 41, 0.45)';
      ctx.lineWidth = 1;
      for (let y = -10; y >= -44; y -= 11) {
        ctx.beginPath();
        ctx.moveTo(-15, y);
        ctx.lineTo(15, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#488c44';
      ctx.beginPath();
      ctx.ellipse(-13, -14, 4.5, 8, 0.25, 0, Math.PI * 2);
      ctx.ellipse(12, -26, 4, 6.5, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing arched door & arcane window
      const glow = 0.72 + Math.sin(elapsed * 3.2) * 0.28;
      ctx.fillStyle = '#241a35';
      ctx.beginPath();
      ctx.arc(0, -6, 6, Math.PI, 0);
      ctx.lineTo(6, 2);
      ctx.lineTo(-6, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(182, 134, 255, ${glow})`;
      ctx.beginPath();
      ctx.ellipse(0, -32, 4.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Conical cobalt-indigo wizard spire roof
      const roofGrad = ctx.createLinearGradient(-22, -52, 22, -52);
      roofGrad.addColorStop(0, '#293275');
      roofGrad.addColorStop(0.5, '#4c5dc2');
      roofGrad.addColorStop(1, '#1e2458');
      ctx.fillStyle = roofGrad;
      ctx.strokeStyle = '#151836';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-22, -50);
      ctx.lineTo(0, -88);
      ctx.lineTo(22, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Floating glowing crystal orb above roof tip
      const bob = Math.sin(elapsed * 2.8) * 3;
      ctx.fillStyle = `rgba(196, 152, 255, ${0.35 * glow})`;
      ctx.beginPath();
      ctx.arc(0, -95 + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7d0ff';
      ctx.beginPath();
      ctx.arc(0, -95 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'templo_banana': {
      // Stepped Mayan/Aztec golden sandstone jungle pyramid
      const tiers = [
        { w: 42, h: 15, y: 2, fill: '#b8944a' },
        { w: 32, h: 14, y: -12, fill: '#cba454' },
        { w: 22, h: 13, y: -25, fill: '#dfb862' },
        { w: 13, h: 12, y: -37, fill: '#ecc973' },
      ];
      ctx.strokeStyle = '#3d2d14';
      ctx.lineWidth = 1.7;
      for (const t of tiers) {
        ctx.fillStyle = t.fill;
        ctx.fillRect(-t.w, t.y - t.h, t.w * 2, t.h);
        ctx.strokeRect(-t.w, t.y - t.h, t.w * 2, t.h);
      }

      // Central temple staircase
      ctx.fillStyle = '#8f7035';
      ctx.fillRect(-9, -37, 18, 39);
      ctx.strokeStyle = '#4e3b19';
      ctx.lineWidth = 1;
      for (let sy = -33; sy <= 0; sy += 5) {
        ctx.beginPath();
        ctx.moveTo(-9, sy);
        ctx.lineTo(9, sy);
        ctx.stroke();
      }

      // Lush hanging jungle vines & moss clumps
      ctx.fillStyle = '#2d8a3c';
      ctx.beginPath();
      ctx.ellipse(-28, -14, 7, 4.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(27, -12, 8, 4.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(-18, -26, 6, 4, 0.1, 0, Math.PI * 2);
      ctx.ellipse(19, -27, 5.5, 3.8, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Golden Michi-Banana statue crown atop the temple!
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#5c3f0d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -54, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cat ears on the golden idol
      ctx.beginPath();
      ctx.moveTo(-7, -59);
      ctx.lineTo(-9, -67);
      ctx.lineTo(-2, -61);
      ctx.moveTo(7, -59);
      ctx.lineTo(9, -67);
      ctx.lineTo(2, -61);
      ctx.fill();
      ctx.stroke();
      // Emerald idol eyes
      ctx.fillStyle = '#38f28a';
      ctx.fillRect(-4, -55.5, 2.5, 2.5);
      ctx.fillRect(1.5, -55.5, 2.5, 2.5);

      // Twin flickering temple torches
      for (const tx of [-20, 20]) {
        const flick = Math.sin(elapsed * 12 + tx) * 1.5;
        ctx.fillStyle = '#5c4120';
        ctx.fillRect(tx - 2, -12, 4, 14);
        ctx.fillStyle = '#ff8a2b';
        ctx.beginPath();
        ctx.arc(tx, -15 + flick * 0.4, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff08a';
        ctx.beginPath();
        ctx.arc(tx, -15, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'bastion_bandidos': {
      // Spiked timber palisade walls
      ctx.strokeStyle = '#291a0f';
      ctx.lineWidth = 1.5;
      for (let x = -38; x <= 38; x += 8) {
        if (Math.abs(x) < 10) continue; // Gate opening
        const h = 26 + ((Math.abs(x) * 3) % 5);
        ctx.fillStyle = x % 16 === 0 ? '#7a4d2c' : '#653e22';
        ctx.beginPath();
        ctx.moveTo(x - 4, 4);
        ctx.lineTo(x - 4, 4 - h);
        ctx.lineTo(x, -2 - h);
        ctx.lineTo(x + 4, 4 - h);
        ctx.lineTo(x + 4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Iron-reinforced watchtower behind left flank
      ctx.fillStyle = '#57361e';
      ctx.fillRect(-30, -50, 22, 34);
      ctx.strokeRect(-30, -50, 22, 34);
      ctx.fillStyle = '#474c54';
      ctx.fillRect(-33, -55, 28, 7);
      ctx.strokeRect(-33, -55, 28, 7);

      // Rusted scrap cannon mounted on right parapet
      ctx.fillStyle = '#3c4047';
      ctx.save();
      ctx.translate(22, -22);
      ctx.rotate(-0.2);
      ctx.fillRect(-4, -4, 18, 8);
      ctx.strokeRect(-4, -4, 18, 8);
      ctx.restore();

      // Waving crimson bandit flag atop watchtower
      const wave = Math.sin(elapsed * 5.2) * 3;
      ctx.strokeStyle = '#3b2414';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-19, -55);
      ctx.lineTo(-19, -78);
      ctx.stroke();
      ctx.fillStyle = '#d93d3d';
      ctx.beginPath();
      ctx.moveTo(-19, -77);
      ctx.quadraticCurveTo(-8, -79 + wave, 2, -73 - wave * 0.5);
      ctx.lineTo(2, -64 - wave * 0.5);
      ctx.quadraticCurveTo(-8, -68 + wave, -19, -65);
      ctx.closePath();
      ctx.fill();
      // White skull/paw mark on banner
      ctx.fillStyle = '#f8efd4';
      ctx.beginPath();
      ctx.arc(-9, -71 + wave * 0.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'circulo_hongos': {
      // Bioluminescent moss ring
      const pulse = 0.65 + Math.sin(elapsed * 2.5) * 0.35;
      ctx.fillStyle = `rgba(60, 232, 198, ${0.18 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(0, 2, 40, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Megalithic mossy standing stones arranged in a mystic ring
      const stones = [
        { x: -34, y: -2, h: 24 },
        { x: -22, y: -14, h: 28 },
        { x: 22, y: -14, h: 28 },
        { x: 34, y: -2, h: 24 },
      ];
      for (const s of stones) {
        ctx.fillStyle = '#4e5b5c';
        ctx.strokeStyle = '#1e2628';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x - 6, s.y + 4);
        ctx.lineTo(s.x - 5, s.y - s.h);
        ctx.lineTo(s.x + 1, s.y - s.h - 4);
        ctx.lineTo(s.x + 6, s.y - s.h + 2);
        ctx.lineTo(s.x + 7, s.y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing teal rune etched into each stone
        ctx.fillStyle = `rgba(92, 255, 224, ${0.5 + 0.45 * pulse})`;
        ctx.fillRect(s.x - 1.5, s.y - s.h * 0.65, 3, 7);
      }

      // Colossal glowing sanctuary mushroom altar at center
      ctx.fillStyle = '#e5dcc8';
      ctx.strokeStyle = '#2d2438';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.quadraticCurveTo(-10, -18, -5, -34);
      ctx.lineTo(5, -34);
      ctx.quadraticCurveTo(10, -18, 8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Violet/teal bioluminescent cap
      const capGrad = ctx.createRadialGradient(-4, -44, 4, 0, -38, 26);
      capGrad.addColorStop(0, '#c082ff');
      capGrad.addColorStop(0.6, '#7a3ec9');
      capGrad.addColorStop(1, '#3f1e78');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(0, -35, 24, 15, 0, Math.PI, 0);
      ctx.quadraticCurveTo(0, -27, -24, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing cyan spots on the mushroom cap
      ctx.fillStyle = `rgba(116, 255, 232, ${0.65 + 0.35 * pulse})`;
      for (const [sx, sy, sr] of [
        [-12, -41, 3.2],
        [0, -46, 3.8],
        [11, -40, 3],
        [-4, -37, 2.2],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'ruina_glacial': {
      // Frosted snow-ice dais
      ctx.fillStyle = '#b9e7fa';
      ctx.strokeStyle = '#2f5870';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, 36, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Broken carved ice columns flanking the obelisk
      for (const [px, py, ph] of [
        [-25, -2, 26],
        [25, -2, 22],
        [-14, -12, 32],
        [14, -12, 30],
      ]) {
        ctx.fillStyle = '#8ad2f2';
        ctx.strokeStyle = '#264b63';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 5, py + 4);
        ctx.lineTo(px - 4.5, py - ph);
        ctx.lineTo(px + 2, py - ph - 3);
        ctx.lineTo(px + 5, py - ph + 3);
        ctx.lineTo(px + 5, py + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Central levitating crystal obelisk
      const shimmer = 0.65 + Math.sin(elapsed * 3.6) * 0.35;
      const hover = Math.sin(elapsed * 2.1) * 2.5;
      ctx.fillStyle = `rgba(126, 240, 255, ${0.28 * shimmer})`;
      ctx.beginPath();
      ctx.ellipse(0, -34 + hover, 16, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      const obGrad = ctx.createLinearGradient(-10, -68, 10, -10);
      obGrad.addColorStop(0, '#e8fbff');
      obGrad.addColorStop(0.5, '#68d5f7');
      obGrad.addColorStop(1, '#2f82b5');
      ctx.fillStyle = obGrad;
      ctx.strokeStyle = '#1d4966';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(0, -72 + hover);
      ctx.lineTo(11, -48 + hover);
      ctx.lineTo(8, -10 + hover);
      ctx.lineTo(0, -2 + hover);
      ctx.lineTo(-8, -10 + hover);
      ctx.lineTo(-11, -48 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'ciudadela_obsidiana': {
      // Scorched volcanic basalt floor with magma fissures
      const pulse = 0.6 + Math.sin(elapsed * 3.8) * 0.4;
      ctx.fillStyle = '#292228';
      ctx.strokeStyle = '#140f14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, 42, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing lava veins
      ctx.strokeStyle = `rgba(255, 114, 46, ${0.65 + 0.35 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 6);
      ctx.lineTo(-10, 1);
      ctx.lineTo(4, 7);
      ctx.lineTo(24, 2);
      ctx.stroke();

      // Imposing twin obsidian battlements & central forge gate
      ctx.fillStyle = '#332938';
      ctx.strokeStyle = '#120c14';
      ctx.lineWidth = 1.8;
      // Left spire
      ctx.beginPath();
      ctx.moveTo(-34, 2);
      ctx.lineTo(-30, -56);
      ctx.lineTo(-20, -70);
      ctx.lineTo(-12, -52);
      ctx.lineTo(-12, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right spire
      ctx.beginPath();
      ctx.moveTo(12, 2);
      ctx.lineTo(12, -52);
      ctx.lineTo(20, -70);
      ctx.lineTo(30, -56);
      ctx.lineTo(34, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Connecting arch bridge
      ctx.fillStyle = '#251d29';
      ctx.fillRect(-14, -42, 28, 20);
      ctx.strokeRect(-14, -42, 28, 20);

      // Fiery forge portal glow
      ctx.fillStyle = `rgba(255, 102, 36, ${0.7 + 0.3 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, -6, 9, Math.PI, 0);
      ctx.lineTo(9, 2);
      ctx.lineTo(-9, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe278';
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, Math.PI, 0);
      ctx.lineTo(4.5, 2);
      ctx.lineTo(-4.5, 2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'cabana_abandonada': {
      // Cozy weathered timber cabin
      ctx.fillStyle = '#7d5939';
      ctx.strokeStyle = '#2b1c10';
      ctx.lineWidth = 1.7;
      ctx.fillRect(-24, -24, 48, 26);
      ctx.strokeRect(-24, -24, 48, 26);

      // Horizontal log siding lines
      ctx.strokeStyle = 'rgba(43, 28, 16, 0.45)';
      ctx.lineWidth = 1;
      for (let ly = -18; ly <= -4; ly += 6) {
        ctx.beginPath();
        ctx.moveTo(-24, ly);
        ctx.lineTo(24, ly);
        ctx.stroke();
      }

      // Stone chimney on right side with faint cozy smoke wisp
      ctx.fillStyle = '#6c6864';
      ctx.strokeStyle = '#2a2725';
      ctx.lineWidth = 1.4;
      ctx.fillRect(12, -52, 8, 24);
      ctx.strokeRect(12, -52, 8, 24);
      const puff = (elapsed * 14) % 18;
      ctx.fillStyle = `rgba(225, 225, 220, ${0.42 * (1 - puff / 18)})`;
      ctx.beginPath();
      ctx.arc(16 + Math.sin(elapsed * 2) * 3, -56 - puff, 3.5 + puff * 0.16, 0, Math.PI * 2);
      ctx.fill();

      // Pitched mossy shingle roof
      ctx.fillStyle = '#594230';
      ctx.strokeStyle = '#24180f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-30, -22);
      ctx.lineTo(0, -46);
      ctx.lineTo(30, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Moss patches on roof
      ctx.fillStyle = '#4e8a42';
      ctx.beginPath();
      ctx.ellipse(-10, -32, 6, 3.2, -0.45, 0, Math.PI * 2);
      ctx.ellipse(9, -29, 5, 2.8, 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Door & warm window
      ctx.fillStyle = '#4b311c';
      ctx.fillRect(-6, -15, 12, 17);
      ctx.strokeRect(-6, -15, 12, 17);
      ctx.fillStyle = '#ffcf70';
      ctx.fillRect(-19, -17, 8, 7);
      ctx.strokeRect(-19, -17, 8, 7);
      break;
    }

    case 'estatua_michi': {
      // Serene emerald aura around the Ancient Michi Monument
      const pulse = 0.65 + Math.sin(elapsed * 2.4) * 0.35;
      ctx.fillStyle = `rgba(116, 247, 178, ${0.22 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(0, 3, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carved mossy stone pedestal
      ctx.fillStyle = '#7e8680';
      ctx.strokeStyle = '#2b302d';
      ctx.lineWidth = 1.7;
      ctx.fillRect(-20, -10, 40, 13);
      ctx.strokeRect(-20, -10, 40, 13);
      ctx.fillStyle = '#929b94';
      ctx.fillRect(-15, -18, 30, 9);
      ctx.strokeRect(-15, -18, 30, 9);

      // Seated stone Michi cat body
      ctx.fillStyle = '#9fa8a1';
      ctx.beginPath();
      ctx.ellipse(0, -31, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Curled stone tail
      ctx.beginPath();
      ctx.arc(10, -21, 7, -0.4, 1.8);
      ctx.stroke();
      // Cat head & pointy ears
      ctx.beginPath();
      ctx.arc(0, -49, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-9, -55);
      ctx.lineTo(-11, -66);
      ctx.lineTo(-3, -58);
      ctx.moveTo(9, -55);
      ctx.lineTo(11, -66);
      ctx.lineTo(3, -58);
      ctx.fill();
      ctx.stroke();

      // Peaceful closed-smile eyes & glowing emerald forehead gem
      ctx.strokeStyle = '#333b36';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-4, -49, 2.2, 0.1, Math.PI - 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, -49, 2.2, 0.1, Math.PI - 0.1);
      ctx.stroke();

      ctx.fillStyle = `rgba(116, 255, 186, ${0.75 + 0.25 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, -54, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Moss shoulder patch
      ctx.fillStyle = '#4e9950';
      ctx.beginPath();
      ctx.ellipse(-9, -34, 4.5, 3.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'oasis_curativo': {
      // Shimmering turquoise healing desert spring pool
      const shimmer = 0.65 + Math.sin(elapsed * 3) * 0.35;
      ctx.fillStyle = '#c8b482';
      ctx.beginPath();
      ctx.ellipse(0, 2, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      const poolGrad = ctx.createRadialGradient(-4, -2, 4, 0, 2, 34);
      poolGrad.addColorStop(0, '#82f7ec');
      poolGrad.addColorStop(0.55, '#34c4c8');
      poolGrad.addColorStop(1, '#1d8294');
      ctx.fillStyle = poolGrad;
      ctx.strokeStyle = '#1f5e6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Animated healing water ripples & floating sparkles
      ctx.strokeStyle = `rgba(220, 255, 252, ${0.55 * shimmer})`;
      ctx.lineWidth = 1.2;
      const r1 = 8 + ((elapsed * 9) % 18);
      ctx.beginPath();
      ctx.ellipse(0, 2, r1, r1 * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Smooth stones around rim
      ctx.fillStyle = '#9ca39e';
      for (const [rx, ry, rr] of [
        [-30, 8, 5],
        [-22, 15, 4.2],
        [28, 9, 5.2],
        [18, 16, 4],
        [-28, -9, 4.5],
        [27, -8, 4.5],
      ]) {
        ctx.beginPath();
        ctx.ellipse(rx, ry, rr, rr * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twin swaying oasis palms framing the healing spring
      for (const side of [-1, 1]) {
        const sway = Math.sin(elapsed * 2 + side) * 2.5;
        const bx = side * 32;
        const topX = bx + side * 6 + sway;
        const topY = -40;
        ctx.strokeStyle = '#785432';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, -2);
        ctx.quadraticCurveTo(bx + side * 8, -22, topX, topY);
        ctx.stroke();

        ctx.fillStyle = '#3da34d';
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2 + elapsed * 0.25;
          ctx.beginPath();
          ctx.ellipse(
            topX + Math.cos(ang) * 9,
            topY + Math.sin(ang) * 4.5,
            9,
            3.2,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      break;
    }
  }

  // Crisp subtle nameplate above landmark (matching mine entrance readability)
  const labelY =
    lm.kind === 'torre_mago'
      ? -108
      : lm.kind === 'oasis_curativo'
        ? -54
        : lm.kind === 'cabana_abandonada'
          ? -64
          : -82;
  ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(lm.name).width + 10;
  ctx.fillStyle = 'rgba(18, 16, 14, 0.78)';
  ctx.beginPath();
  ctx.roundRect(-tw * 0.5, labelY - 9.5, tw, 12.5, 3.5);
  ctx.fill();
  ctx.fillStyle = lm.accent;
  ctx.fillText(lm.name, 0, labelY);

  ctx.restore();
}

/**
 * Soft diagonal dappled sunbeams filtering through tall canopies during the day
 * (and bioluminescent misty shafts in the Enchanted Mushroom Forest!).
 */
export function drawForestSunbeams(
  ctx: CanvasRenderingContext2D,
  halfW: number,
  halfH: number,
  cameraX: number,
  cameraY: number,
  biome: BiomeId,
  elapsed: number,
  nightDarkness: number
): void {
  const isMushroom = biome === 'mushroom_forest';
  const hasCanopyBeams =
    isMushroom ||
    biome === 'forest' ||
    biome === 'redwood' ||
    biome === 'jungle' ||
    biome === 'cherry' ||
    biome === 'autumn' ||
    biome === 'sunflower';

  if (!hasCanopyBeams) return;
  const daylight = isMushroom ? 0.65 : Math.max(0, 1 - nightDarkness * 1.75);
  if (daylight <= 0.05) return;

  const tintRgb =
    biome === 'cherry'
      ? '255, 224, 236'
      : biome === 'autumn'
        ? '255, 214, 152'
        : biome === 'mushroom_forest'
          ? '128, 248, 226'
          : biome === 'jungle'
            ? '226, 255, 192'
            : '255, 244, 198';

  const baseAlpha =
    (biome === 'redwood' || biome === 'jungle' ? 0.115 : biome === 'mushroom_forest' ? 0.095 : 0.085) *
    daylight;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Anchor 5 diagonal shafts gently to world parallax so they glide naturally as you walk!
  const spanW = halfW * 2 + 240;
  const topY = cameraY - halfH - 40;
  const botY = cameraY + halfH + 60;

  for (let i = 0; i < 5; i++) {
    const worldAnchor = i * 190 - cameraX * 0.35 + Math.sin(elapsed * 0.35 + i * 1.3) * 16;
    const modX = ((worldAnchor % spanW) + spanW) % spanW;
    const sx = cameraX - halfW - 120 + modX;
    const beamW = 46 + (i % 3) * 20;
    const pulse = 0.72 + Math.sin(elapsed * 0.9 + i * 1.9) * 0.28;

    const grad = ctx.createLinearGradient(sx, topY, sx + 95, botY);
    grad.addColorStop(0, `rgba(${tintRgb}, 0)`);
    grad.addColorStop(0.28, `rgba(${tintRgb}, ${(baseAlpha * pulse).toFixed(3)})`);
    grad.addColorStop(0.75, `rgba(${tintRgb}, ${(baseAlpha * 0.45 * pulse).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${tintRgb}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx, topY);
    ctx.lineTo(sx + beamW, topY);
    ctx.lineTo(sx + beamW + 110, botY);
    ctx.lineTo(sx + 110, botY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}


