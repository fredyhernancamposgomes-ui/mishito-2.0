import { BiomeId, TILE_SIZE, WorldGen } from './worldGen';

export type WildlifeSpecies = 'deer' | 'rabbit' | 'fox' | 'frog' | 'bird' | 'butterfly';

export interface WildlifeCritter {
  id: number;
  species: WildlifeSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // 1 right, -1 left
  animPhase: number;
  stateTimer: number;
  idle: boolean;
  startledTimer: number;
  tint: string;
  accent: string;
  scale: number;
  altitude: number; // >0 for flying birds & butterflies
}

const MAX_CRITTERS = 22;
const SPAWN_MIN_DIST = 190;
const SPAWN_MAX_DIST = 540;
const DESPAWN_DIST = 680;

export function isAirborneWildlife(species: WildlifeSpecies): boolean {
  return species === 'bird' || species === 'butterfly';
}

export function pickWildlifeForBiome(
  biome: BiomeId,
  nightDarkness: number,
  roll: number
): { species: WildlifeSpecies; tint: string; accent: string; scale: number } | null {
  const r = Math.max(0, Math.min(0.999, roll));

  switch (biome) {
    case 'meadow':
      if (r < 0.34) return { species: 'rabbit', tint: '#e8dcc8', accent: '#f7c5cc', scale: 0.95 };
      if (r < 0.66)
        return {
          species: 'butterfly',
          tint: nightDarkness > 0.35 ? '#d8ff7a' : '#ffd559',
          accent: '#fff3b8',
          scale: 0.95,
        };
      if (r < 0.88) return { species: 'bird', tint: '#5fa8e8', accent: '#f5e49c', scale: 0.95 };
      return { species: 'deer', tint: '#b57b45', accent: '#f4e6cf', scale: 1.0 };

    case 'sunflower':
      if (r < 0.45)
        return {
          species: 'butterfly',
          tint: nightDarkness > 0.35 ? '#d8ff7a' : '#ff9848',
          accent: '#ffe27a',
          scale: 1.0,
        };
      if (r < 0.78) return { species: 'rabbit', tint: '#d9be98', accent: '#f5c2c2', scale: 0.92 };
      return { species: 'bird', tint: '#f2c138', accent: '#543c22', scale: 0.9 };

    case 'forest':
      if (r < 0.42) return { species: 'deer', tint: '#a86e3b', accent: '#f2e4cc', scale: 1.05 };
      if (r < 0.68) return { species: 'fox', tint: '#d96629', accent: '#f7efe1', scale: 0.95 };
      if (r < 0.86) return { species: 'bird', tint: '#d94c4c', accent: '#f7d8b5', scale: 0.92 };
      return { species: 'rabbit', tint: '#c7b093', accent: '#f2c4c4', scale: 0.9 };

    case 'redwood':
      if (r < 0.48) return { species: 'deer', tint: '#9c6233', accent: '#f0dfc4', scale: 1.12 };
      if (r < 0.78) return { species: 'fox', tint: '#cf5a24', accent: '#faf2e6', scale: 1.0 };
      return { species: 'bird', tint: '#4b86b8', accent: '#d8ebf7', scale: 0.96 };

    case 'cherry':
      if (r < 0.45)
        return {
          species: 'butterfly',
          tint: nightDarkness > 0.35 ? '#c6ff9c' : '#ff9cc6',
          accent: '#ffe3f0',
          scale: 1.0,
        };
      if (r < 0.76) return { species: 'rabbit', tint: '#f7f1ec', accent: '#ffb5cf', scale: 0.95 };
      return { species: 'bird', tint: '#f28eb5', accent: '#fff4f8', scale: 0.9 };

    case 'autumn':
      if (r < 0.48) return { species: 'fox', tint: '#e06324', accent: '#fff2e0', scale: 1.0 };
      if (r < 0.8) return { species: 'deer', tint: '#9e6637', accent: '#efe0c7', scale: 1.05 };
      return { species: 'bird', tint: '#e68c3a', accent: '#4a2b14', scale: 0.92 };

    case 'jungle':
      if (r < 0.42) return { species: 'bird', tint: '#2ec46b', accent: '#ffd53d', scale: 1.05 };
      if (r < 0.76) return { species: 'frog', tint: '#38d968', accent: '#b4ff69', scale: 0.95 };
      return { species: 'butterfly', tint: '#4be3ff', accent: '#baf7ff', scale: 1.05 };

    case 'swamp':
      if (r < 0.65) return { species: 'frog', tint: '#4ea84f', accent: '#c9f27c', scale: 1.0 };
      return { species: 'butterfly', tint: '#9eff7a', accent: '#dcffb8', scale: 0.92 };

    case 'mushroom_forest':
      if (r < 0.55) return { species: 'butterfly', tint: '#6cf5e2', accent: '#d98cff', scale: 1.05 };
      return { species: 'frog', tint: '#79d9c2', accent: '#d29eff', scale: 0.96 };

    case 'snow':
      if (r < 0.55) return { species: 'fox', tint: '#eff7fc', accent: '#a8d3eb', scale: 0.96 };
      if (r < 0.85) return { species: 'rabbit', tint: '#f5fbff', accent: '#cfe4f2', scale: 0.9 };
      return { species: 'deer', tint: '#b8a99a', accent: '#f2f7fa', scale: 1.05 };

    case 'highland':
      if (r < 0.55) return { species: 'bird', tint: '#8fa8bd', accent: '#e6eef5', scale: 1.0 };
      return { species: 'deer', tint: '#9c7858', accent: '#eee3d1', scale: 1.0 };

    case 'crystal':
      return { species: 'butterfly', tint: '#8cf2ff', accent: '#e0b8ff', scale: 1.05 };

    case 'desert':
      if (r < 0.55) return { species: 'bird', tint: '#d9a45b', accent: '#f7e5c1', scale: 0.92 };
      return { species: 'fox', tint: '#d9ad73', accent: '#f5e6cc', scale: 0.84 };

    default:
      return null;
  }
}

export class WildlifeManager {
  public critters: WildlifeCritter[] = [];
  private nextId = 1;
  private spawnTimer = 0.25;

  public reset(): void {
    this.critters = [];
    this.spawnTimer = 0.2;
  }

  public update(
    dt: number,
    heroX: number,
    heroY: number,
    threatX: number,
    threatY: number,
    worldGen: WorldGen,
    nightDarkness: number
  ): void {
    const safeDt = Math.min(dt, 0.08);

    // 1. Spawn ambient critters around the active viewport perimeter
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0 && this.critters.length < MAX_CRITTERS) {
      this.spawnTimer = this.critters.length < 10 ? 0.14 : 0.45;
      this.trySpawnNear(heroX, heroY, worldGen, nightDarkness);
    }

    // 2. Update movement, startled scurrying, and despawning
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      if (Math.hypot(c.x - heroX, c.y - heroY) > DESPAWN_DIST) {
        this.critters.splice(i, 1);
        continue;
      }

      const airborne = isAirborneWildlife(c.species);
      c.stateTimer -= safeDt;
      if (c.startledTimer > 0) c.startledTimer = Math.max(0, c.startledTimer - safeDt);

      // Gentle flee response when hero or Michi tank approaches close
      const distHero = Math.hypot(c.x - heroX, c.y - heroY);
      const distThreat = Math.hypot(c.x - threatX, c.y - threatY);
      const minD = Math.min(distHero, distThreat);
      const scareRadius = c.species === 'butterfly' ? 42 : c.species === 'frog' ? 68 : 92;

      if (minD < scareRadius && minD > 0.1) {
        const fx = minD === distHero ? c.x - heroX : c.x - threatX;
        const fy = minD === distHero ? c.y - heroY : c.y - threatY;
        const len = Math.max(1, Math.hypot(fx, fy));
        const fleeSpeed =
          c.species === 'deer'
            ? 88
            : c.species === 'fox'
              ? 82
              : c.species === 'rabbit'
                ? 76
                : c.species === 'bird'
                  ? 105
                  : c.species === 'frog'
                    ? 66
                    : 48;
        c.vx = (fx / len) * fleeSpeed;
        c.vy = (fy / len) * fleeSpeed;
        c.idle = false;
        c.startledTimer = 1.1;
        c.stateTimer = 0.75;
      } else if (c.stateTimer <= 0) {
        if (airborne) {
          // Graceful curving flight / flutter
          const ang = Math.random() * Math.PI * 2;
          const spd = c.species === 'bird' ? 42 + Math.random() * 24 : 18 + Math.random() * 14;
          c.vx = Math.cos(ang) * spd;
          c.vy = Math.sin(ang) * spd;
          c.idle = false;
          c.stateTimer = 1.6 + Math.random() * 2.2;
        } else if (!c.idle && Math.random() < 0.52) {
          // Cozy grazing / resting pause
          c.vx = 0;
          c.vy = 0;
          c.idle = true;
          c.stateTimer = 1.4 + Math.random() * 2.6;
        } else {
          // Gentle wander
          const ang = Math.random() * Math.PI * 2;
          const spd =
            c.species === 'deer'
              ? 26
              : c.species === 'fox'
                ? 32
                : c.species === 'rabbit'
                  ? 28
                  : 24;
          c.vx = Math.cos(ang) * spd;
          c.vy = Math.sin(ang) * spd;
          c.idle = false;
          c.stateTimer = 1.1 + Math.random() * 1.9;
        }
      }

      // Apply movement while keeping ground wildlife dry (no walking into deep lakes)
      const nx = c.x + c.vx * safeDt;
      const ny = c.y + c.vy * safeDt;
      if (airborne || !worldGen.isDeepWaterAt(nx / TILE_SIZE, ny / TILE_SIZE)) {
        c.x = nx;
        c.y = ny;
      } else {
        // Turn gently away from water
        c.vx = -c.vx * 0.7;
        c.vy = -c.vy * 0.7;
        c.stateTimer = 0.6;
      }

      if (Math.abs(c.vx) > 2) {
        c.facing = c.vx >= 0 ? 1 : -1;
      }

      const speed = Math.hypot(c.vx, c.vy);
      if (airborne) {
        c.animPhase += safeDt * (c.species === 'butterfly' ? 14 : 11);
      } else if (speed > 4) {
        c.animPhase += safeDt * (c.species === 'rabbit' || c.species === 'frog' ? 11 : 8.5);
      } else {
        c.animPhase += safeDt * 1.8;
      }
    }
  }

  private trySpawnNear(
    heroX: number,
    heroY: number,
    worldGen: WorldGen,
    nightDarkness: number
  ): void {
    const ang = Math.random() * Math.PI * 2;
    const dist = SPAWN_MIN_DIST + Math.random() * (SPAWN_MAX_DIST - SPAWN_MIN_DIST);
    const sx = heroX + Math.cos(ang) * dist;
    const sy = heroY + Math.sin(ang) * dist;
    const gx = sx / TILE_SIZE;
    const gy = sy / TILE_SIZE;

    const sample = worldGen.sample(gx, gy);
    if (sample.water) return;

    const pick = pickWildlifeForBiome(sample.biome, nightDarkness, Math.random());
    if (!pick) return;

    const airborne = isAirborneWildlife(pick.species);
    const moveAng = Math.random() * Math.PI * 2;
    const initSpd = airborne ? (pick.species === 'bird' ? 44 : 18) : 0;

    this.critters.push({
      id: this.nextId++,
      species: pick.species,
      x: sx,
      y: sy,
      vx: Math.cos(moveAng) * initSpd,
      vy: Math.sin(moveAng) * initSpd,
      facing: Math.random() < 0.5 ? 1 : -1,
      animPhase: Math.random() * Math.PI * 2,
      stateTimer: 0.8 + Math.random() * 2.0,
      idle: !airborne,
      startledTimer: 0,
      tint: pick.tint,
      accent: pick.accent,
      scale: pick.scale,
      altitude: pick.species === 'bird' ? 30 + Math.random() * 14 : pick.species === 'butterfly' ? 12 + Math.random() * 8 : 0,
    });
  }
}

/**
 * Handcrafted cozy 2.5D renderer for peaceful ambient wildlife critters.
 */
export function drawWildlifeCritter(
  ctx: CanvasRenderingContext2D,
  c: WildlifeCritter,
  elapsed: number,
  nightDarkness: number
): void {
  ctx.save();
  ctx.translate(c.x, c.y);

  const moving = Math.hypot(c.vx, c.vy) > 4;

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 22, 16, 0.28)';
  ctx.beginPath();
  if (c.species === 'bird') {
    ctx.ellipse(0, 3, 5.5, 2.4, 0, 0, Math.PI * 2);
  } else if (c.species === 'butterfly') {
    ctx.ellipse(0, 2, 2.8, 1.3, 0, 0, Math.PI * 2);
  } else if (c.species === 'deer') {
    ctx.ellipse(0, 3.5, 9.5 * c.scale, 3.8 * c.scale, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 2.5, 6.2 * c.scale, 2.6 * c.scale, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  const bob =
    c.species === 'bird'
      ? c.altitude + Math.sin(elapsed * 2.5 + c.id) * 4
      : c.species === 'butterfly'
        ? c.altitude + Math.sin(elapsed * 4.2 + c.id) * 3.5
        : moving && (c.species === 'rabbit' || c.species === 'frog')
          ? Math.abs(Math.sin(c.animPhase)) * 5.2
          : moving
            ? Math.abs(Math.sin(c.animPhase)) * 2.2
            : 0;

  ctx.translate(0, -bob);
  ctx.scale(c.facing * c.scale, c.scale);

  switch (c.species) {
    case 'deer': {
      const stride = moving ? Math.sin(c.animPhase) * 2.8 : 0;
      const graze = !moving ? Math.max(0, Math.sin(elapsed * 1.1 + c.id)) * 3.2 : 0;

      // Slender legs
      ctx.strokeStyle = '#6e4726';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, -2);
      ctx.lineTo(-5 - stride, 3.5);
      ctx.moveTo(-2.5, -2);
      ctx.lineTo(-2.5 + stride, 3.5);
      ctx.moveTo(3.5, -2);
      ctx.lineTo(3.5 - stride, 3.5);
      ctx.moveTo(5.8, -2);
      ctx.lineTo(5.8 + stride, 3.5);
      ctx.stroke();

      // Fluffy white deer tail
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(-8.5, -6.5, 2.4, 1.8, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Graceful deer body
      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -5.8, 8.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft fawn spots on back
      ctx.fillStyle = 'rgba(255, 244, 224, 0.55)';
      ctx.beginPath();
      ctx.arc(-2.5, -7.2, 1.1, 0, Math.PI * 2);
      ctx.arc(0.8, -7.6, 1.0, 0, Math.PI * 2);
      ctx.arc(-0.5, -5.8, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Neck + head + delicate antlers
      const hx = 7.4;
      const hy = -12.6 + graze;
      ctx.strokeStyle = c.tint;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4.8, -7.2);
      ctx.lineTo(hx, hy + 1.5);
      ctx.stroke();

      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(hx + 1.4, hy, 3.8, 2.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Antlers
      ctx.strokeStyle = '#d4b88c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx - 0.5, hy - 2.2);
      ctx.lineTo(hx - 2.5, hy - 6.8);
      ctx.moveTo(hx - 1.5, hy - 4.8);
      ctx.lineTo(hx + 0.8, hy - 6.6);
      ctx.moveTo(hx + 0.6, hy - 2.2);
      ctx.lineTo(hx + 1.8, hy - 6.4);
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(hx + 2, hy - 0.9, 1.3, 1.3);
      break;
    }

    case 'fox': {
      const stride = moving ? Math.sin(c.animPhase) * 2.2 : 0;
      const tailWag = Math.sin(elapsed * 4 + c.id) * 1.4;

      // Bushy fox tail with white tip
      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#2b1a10';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-7.5, -4.5 + tailWag * 0.4, 4.6, 2.4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(-10.6, -5.6 + tailWag * 0.4, 2.1, 1.5, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Dark fox paws
      ctx.strokeStyle = '#332219';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, -1);
      ctx.lineTo(-3 - stride, 2.8);
      ctx.moveTo(3.2, -1);
      ctx.lineTo(3.2 + stride, 2.8);
      ctx.stroke();

      // Sleek body & head
      ctx.fillStyle = c.tint;
      ctx.beginPath();
      ctx.ellipse(0, -3.8, 5.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(5.5, -6.2, 3.4, 2.7, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pointy fox ears
      ctx.beginPath();
      ctx.moveTo(3.6, -8.2);
      ctx.lineTo(3.2, -11.5);
      ctx.lineTo(5.6, -8.8);
      ctx.moveTo(5.8, -8.2);
      ctx.lineTo(7.2, -11.3);
      ctx.lineTo(7.6, -8.1);
      ctx.fill();
      ctx.stroke();

      // White cheek & dark nose/eye
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(6.5, -5.2, 1.8, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(6.2, -7.1, 1.2, 1.2);
      ctx.fillRect(8.4, -6.1, 1.2, 1.1);
      break;
    }

    case 'rabbit': {
      // Fluffy cotton tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.6, -2.5, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Plump bunny body & head
      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#2d231b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-0.4, -3.2, 4.4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(3.5, -5.4, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tall bunny ears with soft pink inner tint
      ctx.beginPath();
      ctx.ellipse(2.2, -9.6, 1.1, 3.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(3.9, -9.8, 1.1, 3.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(3.9, -9.8, 0.5, 2.0, 0.12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f1712';
      ctx.fillRect(4.5, -6.1, 1.2, 1.2);
      break;
    }

    case 'frog': {
      // Plump emerald riverbank frog
      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#1b381e';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -2.6, 4.2, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lighter belly stripe
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(1.2, -1.6, 2.4, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute perched frog eyes on top
      ctx.fillStyle = c.tint;
      ctx.beginPath();
      ctx.arc(1.8, -5.3, 1.5, 0, Math.PI * 2);
      ctx.arc(3.5, -5.1, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#141a14';
      ctx.fillRect(2.1, -5.7, 1.1, 1.1);
      ctx.fillRect(3.6, -5.5, 1.0, 1.0);
      break;
    }

    case 'bird': {
      const flap = Math.sin(c.animPhase) * 4.5;
      // Soaring colorful songbird / jungle parrot
      ctx.fillStyle = c.tint;
      ctx.strokeStyle = '#1f1a18';
      ctx.lineWidth = 1;
      // Tail feathers
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-8.5, -1.5);
      ctx.lineTo(-7.5, 1.5);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Animated wings
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(-1, -0.5);
      ctx.quadraticCurveTo(0, -5.5 + flap, 3, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little beak
      ctx.fillStyle = '#f7be38';
      ctx.beginPath();
      ctx.moveTo(4.2, -0.8);
      ctx.lineTo(7, 0);
      ctx.lineTo(4.2, 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'butterfly': {
      const flutter = 0.35 + Math.abs(Math.sin(c.animPhase)) * 0.65;
      const glowing = nightDarkness > 0.32 || c.tint === '#6cf5e2' || c.tint === '#8cf2ff';

      if (glowing) {
        ctx.fillStyle = 'rgba(190, 255, 140, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twin delicate wings fluttering smoothly
      ctx.fillStyle = c.tint;
      ctx.beginPath();
      ctx.ellipse(-2.1 * flutter, -1.3, 2.8 * flutter, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2.1 * flutter, -1.3, 2.8 * flutter, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(-1.4 * flutter, 1.1, 1.8 * flutter, 1.4, 0.3, 0, Math.PI * 2);
      ctx.ellipse(1.4 * flutter, 1.1, 1.8 * flutter, 1.4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
