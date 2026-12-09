import { getMichiCutout, MichiCutoutAsset } from './michiCutouts';

export interface MichiSpriteOpts {
  defId: string;
  x: number;
  y: number;
  animPhase: number;
  facingX: number;
  isMoving?: boolean;
  isAbilityActive?: boolean;
  isQuirking?: boolean;
  isGiant?: boolean;
  isFloppaMode?: boolean;
  breadLost?: boolean;
  isSleeping?: boolean;
  hitFlash?: boolean;
  scale?: number;
  hideShadow?: boolean;
  portraitMode?: boolean;
}

const INK = '#1a1410';

function drawPhotoCutoutMichi(
  ctx: CanvasRenderingContext2D,
  cutout: MichiCutoutAsset,
  opts: MichiSpriteOpts,
  sizeScale: number
): void {
  const t = opts.animPhase;
  const dir = opts.facingX < -0.15 ? -1 : 1;
  const moving = Boolean(opts.isMoving);
  const ability = Boolean(opts.isAbilityActive);
  const quirking = Boolean(opts.isQuirking);
  const sleeping = Boolean(opts.isSleeping);
  const portrait = Boolean(opts.portraitMode);

  // Per-character base height in world units (drawn anchored at paws y = +4)
  const baseH =
    opts.defId === 'floppa' || opts.defId === 'estiron'
      ? 39.5
      : opts.defId === 'chillido' || opts.defId === 'pusheencito' || opts.defId === 'del_techo'
        ? 33
        : opts.defId === 'giro'
          ? 34
          : opts.defId === 'panadero' || opts.defId === 'bongo' || opts.defId === 'teclitas' || opts.defId === 'nyam'
            ? 36
            : 35.5;
  const drawH = baseH;
  const drawW = drawH * cutout.aspect;

  // Paper-cutout personality physics: bouncy walk wobble, squash/stretch, character quirks
  let hop = moving ? Math.abs(Math.sin(t * 1.15)) * 4.2 : Math.abs(Math.sin(t * 0.55)) * 0.7;
  let tilt = moving ? Math.sin(t * 1.15) * 0.14 : Math.sin(t * 0.65) * 0.035;
  let scaleX = dir;
  let scaleY = 1;
  let jitterX = 0;
  let jitterY = 0;

  // Subtle living breath squash-and-stretch
  if (!moving && !sleeping) {
    const breath = Math.sin(t * 0.9);
    scaleY *= 1 + breath * 0.025;
    scaleX *= 1 - breath * 0.018;
  } else if (moving) {
    const step = Math.sin(t * 2.3);
    scaleY *= 1 + step * 0.055;
    scaleX *= 1 - step * 0.045;
  }

  if (sleeping) {
    scaleY *= 0.84;
    scaleX *= 1.12;
    hop = 0;
    tilt = 0.08 * dir;
  }

  // Bespoke per-meme signature movement!
  if (opts.defId === 'giro' && (ability || quirking)) {
    // Viral Oiiaiooo 3D horizontal turntable spin!
    const spin = Math.cos(t * (ability ? 6.8 : 4.6));
    scaleX = Math.abs(spin) < 0.12 ? (spin >= 0 ? 0.12 : -0.12) : spin;
    hop += ability ? 3.5 : 1.5;
    tilt = 0;
  } else if (opts.defId === 'eh') {
    // Curious head-tilt sway ("¿eh? / Esperame...")
    tilt += Math.sin(t * (quirking ? 1.8 : 0.85)) * (quirking ? 0.22 : 0.11);
  } else if (opts.defId === 'chillido' && (ability || moving || quirking)) {
    // Chaotic gremlin micro-vibrate!
    const amp = ability ? 1.8 : 0.75;
    jitterX = Math.sin(t * 19.3) * amp;
    jitterY = Math.cos(t * 23.1) * amp * 0.7;
    if (ability) hop += 3.0;
  } else if (opts.defId === 'refunfunio' && (ability || quirking)) {
    // Stubborn grumpy stomp shake
    jitterX = Math.sin(t * 14) * 0.9;
  } else if (opts.defId === 'panadero' && opts.breadLost) {
    // Furious bread-lost berserk tremor!
    jitterX = Math.sin(t * 22) * 1.4;
    scaleY *= 1.06;
  } else if (opts.defId === 'bingus' && !sleeping) {
    // Mystical Bingus levitates serenely above the earth!
    hop = 3.2 + Math.sin(t * 1.4) * 2.1;
    tilt = Math.sin(t * 0.7) * 0.05;
  } else if (opts.defId === 'bongo' && !sleeping) {
    // Rhythmic left-right bongo drumming rock!
    tilt = Math.sin(t * (ability ? 6.5 : 3.6)) * (ability ? 0.14 : 0.08);
    scaleY *= 1 + Math.abs(Math.sin(t * 3.6)) * 0.04;
  } else if (opts.defId === 'pop' && (ability || quirking || portrait)) {
    // Snappy comic POP bounce!
    const popPulse = Math.max(0, Math.sin(t * 4.5));
    scaleY *= 1 + popPulse * 0.1;
    scaleX *= 1 - popPulse * 0.06;
  } else if (opts.defId === 'pusheencito' && !sleeping) {
    // Cozy squishy chonky loaf jiggle
    const squish = Math.sin(t * 1.8);
    scaleX *= 1 + squish * 0.045;
    scaleY *= 1 - squish * 0.04;
  } else if (opts.defId === 'ensaladita' && (ability || quirking)) {
    // Indignant offended dinner-table tremble!
    jitterX = Math.sin(t * 16) * 0.85;
  } else if (opts.defId === 'floppa' && (opts.isFloppaMode || ability)) {
    // Heavy Legendary Floppa Slam!
    hop += ability ? 4.8 : 0;
    jitterX = opts.isFloppaMode ? Math.sin(t * 15) * 0.7 : 0;
  } else if (opts.defId === 'estiron' && !sleeping) {
    // Viral Banana Cat dramatic stretch & crying wobble!
    if (ability) {
      scaleY *= 1.38;
      scaleX *= 0.85;
      jitterX = Math.sin(t * 16) * 0.8;
    } else if (quirking || portrait) {
      const cry = Math.sin(t * 7.5);
      scaleY *= 1.05 + Math.abs(cry) * 0.06;
      jitterX = cry * 0.65;
    }
  } else if (opts.defId === 'nyam' && !sleeping) {
    // Cosmic Golden Star Cat floats joyfully above the ground!
    hop = 2.8 + Math.sin(t * 2.2) * 1.9;
    tilt = Math.sin(t * 1.4) * 0.08;
  } else if (opts.defId === 'teclitas' && !sleeping) {
    // Keyboard Cat rhythmic synth head-bob & rock!
    tilt = Math.sin(t * (ability ? 5.8 : 3.2)) * (ability ? 0.13 : 0.075);
    scaleY *= 1 + Math.abs(Math.sin(t * 3.2)) * 0.035;
  } else if (opts.defId === 'del_techo' && !sleeping) {
    // Goofy TikTok Blep Cat sneaky crouch-and-peek bob!
    const peek = Math.sin(t * 2.4);
    scaleY *= 1 - Math.abs(peek) * 0.045;
    tilt += peek * 0.065;
  } else if (opts.defId === 'michi_banana' && !sleeping) {
    // Happy marching Banana Soldier bounce & heroic charge!
    if (ability) {
      hop += 4.2 + Math.abs(Math.sin(t * 9.5)) * 2.5;
      tilt = Math.sin(t * 11) * 0.22;
      scaleY *= 1.09;
    } else if (moving || quirking) {
      hop += Math.abs(Math.sin(t * 5.2)) * 2.2;
      tilt += Math.sin(t * 5.2) * 0.1;
    }
  }

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Realistic soft contact shadow that shrinks when hopping
  if (!opts.hideShadow) {
    const shadowScale = Math.max(0.72, 1 - hop * 0.045);
    ctx.fillStyle = 'rgba(14, 20, 12, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 13.5 * sizeScale * shadowScale, 5.2 * sizeScale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(sizeScale, sizeScale);

  // Back-layer personality aura (Oiiaiooo vortex, Bingus psychic halo, Floppa legendary aura, Bread-lost rage)
  if (opts.defId === 'giro' && (ability || quirking)) {
    ctx.save();
    ctx.strokeStyle = ability ? 'rgba(255, 224, 102, 0.82)' : 'rgba(130, 232, 255, 0.55)';
    ctx.lineWidth = 1.6;
    const rx = 18 + Math.sin(t * 5) * 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.38, rx, 6.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(126, 232, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.62, rx * 0.84, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (opts.defId === 'bingus' && !sleeping) {
    ctx.save();
    const pulse = 0.65 + Math.sin(t * 2.2) * 0.3;
    ctx.strokeStyle = `rgba(255, 168, 210, ${0.65 * pulse})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 1, 14 + Math.sin(t * 2) * 1.5, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (opts.defId === 'floppa' && (opts.isFloppaMode || ability)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 196, 72, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.45, 20, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (opts.defId === 'panadero' && opts.breadLost) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 72, 48, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.48, 18, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (opts.defId === 'nyam' && !sleeping) {
    // Trailing rainbow ribbon behind flying Star Cat!
    const bands = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5'];
    ctx.save();
    const trailDir = -dir;
    for (let b = 0; b < bands.length; b++) {
      ctx.strokeStyle = bands[b];
      ctx.globalAlpha = ability ? 0.85 : 0.62;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      const by = -drawH * 0.56 + b * 2.4 - hop;
      const wave = Math.sin(t * 4.5 + b * 0.7) * 2.1;
      ctx.beginPath();
      ctx.moveTo(trailDir * 6, by);
      ctx.quadraticCurveTo(trailDir * 14, by + wave, trailDir * 22, by - wave * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Transform around paws pivot (0, +4) for crisp Paper-Mario cutout tilt & bounce
  ctx.save();
  ctx.translate(jitterX, 4 - hop + jitterY);
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.drawImage(cutout.canvas, -drawW * 0.5, -drawH, drawW, drawH);

  // Fast hit flash highlight (no expensive per-frame shadowBlur or compositing stall)
  if (opts.hitFlash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.52, drawW * 0.36, drawH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Front-layer bespoke meme personality props & animated overlays!
  if (opts.defId === 'eh') {
    // Iconic TikTok "Esperame / Cargando..." spinning loader near forehead/glasses!
    const showLoader = !sleeping && (ability || quirking || !moving || portrait);
    if (showLoader) {
      ctx.save();
      ctx.translate(0, -drawH * 0.82 - hop);
      const spokes = 8;
      const activeIdx = Math.floor(t * 3.8) % spokes;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const dist = (i - activeIdx + spokes) % spokes;
        const alpha = dist === 0 ? 0.96 : Math.max(0.22, 0.85 - dist * 0.11);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 2.2, Math.sin(a) * 2.2);
        ctx.lineTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (opts.defId === 'licenciado_miau' && !sleeping) {
    // Rising hot coffee steam curls right above his white ceramic coffee mug!
    ctx.save();
    ctx.translate(0, -drawH * 0.34 - hop);
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    for (let s = -1; s <= 1; s += 2) {
      const phase = t * 1.4 + s * 1.1;
      const rise = (phase % 2.2) * 3.8;
      const alpha = Math.max(0, 1 - (phase % 2.2) / 2.2) * 0.78;
      ctx.strokeStyle = `rgba(255, 250, 236, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(s * 2.4, -rise);
      ctx.quadraticCurveTo(s * 4.2, -rise - 2.6, s * 1.8, -rise - 5.2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (opts.defId === 'refunfunio' && !sleeping) {
    // Grumpy anime/meme pulsing angry vein mark (💢) above right ear!
    const pulse = 0.85 + Math.sin(t * 4.5) * 0.18;
    ctx.save();
    ctx.translate(drawW * 0.34, -drawH * 0.84 - hop);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ff4b4b';
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    for (let q = 0; q < 4; q++) {
      ctx.save();
      ctx.rotate((q * Math.PI) / 2 + Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(1.2, -2.8);
      ctx.quadraticCurveTo(1.2, -1.0, 2.8, -1.0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (opts.defId === 'chillido' && !sleeping && (ability || quirking || moving || portrait)) {
    // Chaotic sonic scream arcs shooting out of his wide-open mouth!
    ctx.save();
    ctx.translate(0, -drawH * 0.76 - hop);
    const wave = (t * 2.6) % 1;
    for (const side of [-1, 1]) {
      ctx.strokeStyle = `rgba(255, 118, 134, ${(1 - wave) * 0.9})`;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(side * (7 + wave * 6), 0, 4 + wave * 4, side > 0 ? -0.65 : Math.PI - 0.65, side > 0 ? 0.65 : Math.PI + 0.65);
      ctx.stroke();
    }
    ctx.restore();
  } else if (opts.defId === 'panadero' && !sleeping) {
    // Cozy warm bakery sparkle glints around his golden toasted bread halo
    ctx.save();
    const sparkle = 0.5 + Math.sin(t * 2.6) * 0.5;
    ctx.fillStyle = `rgba(255, 228, 138, ${0.45 + sparkle * 0.45})`;
    const sx = Math.cos(t * 0.9) * (drawW * 0.38);
    const sy = -drawH * 0.86 - hop + Math.sin(t * 1.4) * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 2.6);
    ctx.lineTo(sx + 0.9, sy - 0.9);
    ctx.lineTo(sx + 2.6, sy);
    ctx.lineTo(sx + 0.9, sy + 0.9);
    ctx.lineTo(sx, sy + 2.6);
    ctx.lineTo(sx - 0.9, sy + 0.9);
    ctx.lineTo(sx - 2.6, sy);
    ctx.lineTo(sx - 0.9, sy - 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (opts.defId === 'bongo' && !sleeping) {
    // Floating musical notes rising from the wooden bongos!
    ctx.save();
    const drift = (t * 2.2) % 1;
    ctx.fillStyle = `rgba(255, 224, 120, ${(1 - drift) * 0.95})`;
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', -drawW * 0.32, -drawH * 0.58 - drift * 10 - hop);
    const drift2 = (t * 2.2 + 0.5) % 1;
    ctx.fillStyle = `rgba(146, 232, 255, ${(1 - drift2) * 0.95})`;
    ctx.fillText('♫', drawW * 0.34, -drawH * 0.65 - drift2 * 10 - hop);
    ctx.restore();
  } else if (opts.defId === 'pop' && !sleeping && (ability || quirking || portrait)) {
    // Comic POP! burst lines around the wide-open O mouth!
    ctx.save();
    ctx.translate(0, -drawH * 0.65 - hop);
    ctx.strokeStyle = 'rgba(158, 234, 255, 0.88)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.6;
      const r1 = 9 + (t * 4) % 3;
      const r2 = r1 + 3.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (opts.defId === 'pusheencito' && !sleeping) {
    // Wholesome floating healing heart above chonky cookie cat
    ctx.save();
    const drift = (t * 1.4) % 1;
    ctx.fillStyle = `rgba(255, 148, 188, ${(1 - drift) * 0.92})`;
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', drawW * 0.32, -drawH * 0.72 - drift * 8 - hop);
    ctx.restore();
  } else if (opts.defId === 'floppa' && !sleeping) {
    // Legendary golden sparkle glint near Big Floppa's iconic tufted ear
    ctx.save();
    const gl = 0.45 + Math.sin(t * 3.1) * 0.45;
    ctx.fillStyle = `rgba(255, 214, 102, ${gl})`;
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', drawW * 0.36, -drawH * 0.88 - hop);
    ctx.restore();
  } else if (opts.defId === 'ensaladita' && !sleeping && (ability || quirking || portrait)) {
    // Indignant offended dinner-table "!" mark
    ctx.save();
    ctx.fillStyle = '#ffdf7a';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?!', drawW * 0.36, -drawH * 0.84 - hop);
    ctx.restore();
  } else if (opts.defId === 'estiron' && !sleeping) {
    // Iconic Banana Cat cute dramatic crying teardrop splashes!
    ctx.save();
    const drop = (t * 2.1) % 1;
    ctx.fillStyle = `rgba(116, 214, 255, ${(1 - drop) * 0.92})`;
    for (const side of [-1, 1]) {
      const tx = side * (drawW * 0.32 + drop * 4.5);
      const ty = -drawH * 0.64 - hop + drop * 7.5 - Math.sin(drop * Math.PI) * 3.5;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 1.5, 2.2, side * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (opts.defId === 'nyam' && !sleeping) {
    // Twinkling golden star glint beside Star Cat!
    ctx.save();
    const gl = 0.5 + Math.sin(t * 3.8) * 0.45;
    ctx.fillStyle = `rgba(255, 232, 118, ${gl})`;
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', drawW * 0.38, -drawH * 0.82 - hop + Math.sin(t * 2.5) * 2);
    ctx.restore();
  } else if (opts.defId === 'teclitas' && !sleeping) {
    // Floating synth music notes rising from Keyboard Cat's Casio!
    ctx.save();
    const d1 = (t * 1.9) % 1;
    const d2 = (t * 1.9 + 0.5) % 1;
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(126, 224, 255, ${(1 - d1) * 0.95})`;
    ctx.fillText('♪', -drawW * 0.34, -drawH * 0.52 - d1 * 10 - hop);
    ctx.fillStyle = `rgba(255, 218, 118, ${(1 - d2) * 0.95})`;
    ctx.fillText('♫', drawW * 0.34, -drawH * 0.58 - d2 * 10 - hop);
    ctx.restore();
  } else if (opts.defId === 'del_techo' && !sleeping && (ability || quirking || portrait)) {
    // Curious peeking glint above the goofy Blep cat!
    ctx.save();
    const pulse = 0.55 + Math.sin(t * 3.4) * 0.4;
    ctx.fillStyle = `rgba(182, 240, 255, ${pulse})`;
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', -drawW * 0.34, -drawH * 0.85 - hop);
    ctx.restore();
  }

  // Sleeping "Zzz" indicator ("A mimir")
  if (sleeping) {
    ctx.save();
    ctx.fillStyle = '#e7f4ff';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    const drift = (t * 2) % 6;
    ctx.fillText('zZz', 8, -drawH * 0.78 - drift);
    ctx.restore();
  }

  ctx.restore();
}

export function drawMichiSprite(ctx: CanvasRenderingContext2D, opts: MichiSpriteOpts): void {
  const sizeScale =
    (opts.scale ?? 1) * (opts.isGiant ? 1.55 : 1) * (opts.isFloppaMode ? 1.55 : 1);

  // Use crisp photorealistic 2D cutout when available for our realistic meme pack!
  const photoCutout = getMichiCutout(opts.defId);
  if (photoCutout) {
    drawPhotoCutoutMichi(ctx, photoCutout, opts, sizeScale);
    return;
  }

  const dir = opts.facingX < -0.15 ? -1 : 1;
  const bounce = opts.isMoving
    ? Math.abs(Math.sin(opts.animPhase * 1.1)) * 3.0
    : Math.sin(opts.animPhase * 0.6) * 0.7;

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Ground contact shadow
  if (!opts.hideShadow) {
    ctx.fillStyle = 'rgba(18, 22, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 11.5 * sizeScale, 4.6 * sizeScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(sizeScale, sizeScale);

  // Subtle vertical bob (except Ceiling Cat who peeks from above!)
  if (opts.defId !== 'del_techo') {
    ctx.translate(0, -bounce);
  }

  // Hit flash tint helper
  const flash = Boolean(opts.hitFlash);

  switch (opts.defId) {
    case 'refunfunio':
      drawRefunfunio(ctx, dir, opts.animPhase, flash, opts.isSleeping);
      break;
    case 'teclitas':
      drawTeclitas(ctx, dir, opts.animPhase, flash, Boolean(opts.isAbilityActive));
      break;
    case 'nyam':
      drawNyam(ctx, dir, opts.animPhase, flash);
      break;
    case 'estiron':
      drawEstiron(ctx, dir, opts.animPhase, flash, Boolean(opts.isAbilityActive), opts.isSleeping);
      break;
    case 'del_techo':
      drawDelTecho(ctx, dir, opts.animPhase, flash);
      break;
    case 'licenciado_miau':
      drawLicenciadoMiau(ctx, dir, opts.animPhase, flash);
      break;
    case 'pusheencito':
      drawPusheencito(ctx, dir, opts.animPhase, flash, opts.isSleeping);
      break;
    case 'ensaladita':
      drawEnsaladita(ctx, dir, opts.animPhase, flash);
      break;
    case 'panadero':
      drawPanadero(ctx, dir, opts.animPhase, flash, Boolean(opts.breadLost));
      break;
    case 'pop':
      drawPop(ctx, dir, opts.animPhase, flash, Boolean(opts.isAbilityActive));
      break;
    case 'bongo':
      drawBongo(ctx, dir, opts.animPhase, flash);
      break;
    case 'giro':
      drawGiro(ctx, dir, opts.animPhase, flash, Boolean(opts.isAbilityActive || opts.isMoving));
      break;
    case 'eh':
      drawEh(ctx, dir, opts.animPhase, flash);
      break;
    case 'chillido':
      drawChillido(ctx, dir, opts.animPhase, flash, Boolean(opts.isAbilityActive));
      break;
    case 'bingus':
      drawBingus(ctx, dir, opts.animPhase, flash);
      break;
    case 'floppa':
      drawFloppa(ctx, dir, opts.animPhase, flash, Boolean(opts.isFloppaMode));
      break;
    default:
      drawGiro(ctx, dir, opts.animPhase, flash, false);
      break;
  }

  ctx.restore();
}

/* ============================================================================
 * 1. DON REFUNFUÑO — Grumpy Cat (broad Siamese face, dark eye mask, ice-blue
 *    downturned eyes, heavy V-brow ridges, huge inverted-U scowl!)
 * ========================================================================== */
function drawRefunfunio(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  sleeping?: boolean
): void {
  const cream = flash ? '#ffffff' : '#ede1ce';
  const seal = flash ? '#ffffff' : '#6d503c';
  const darkSeal = flash ? '#ffffff' : '#4a3425';

  // Stubby grumpy loaf body
  fillStrokeEllipse(ctx, 0, -4.5, 9.5, 6.8, cream, 1.6);
  // Dark seal-point paws crossed in front
  fillStrokeEllipse(ctx, -4.2, 0.5, 3.3, 2.2, seal, 1.3);
  fillStrokeEllipse(ctx, 4.2, 0.5, 3.3, 2.2, seal, 1.3);

  // Broad flat-topped grumpy head
  const hy = -13;
  drawTriangleEar(ctx, -7.5, hy - 3, -9.2, hy - 10.5, -2.2, hy - 6, darkSeal, '#c4948a');
  drawTriangleEar(ctx, 7.5, hy - 3, 9.2, hy - 10.5, 2.2, hy - 6, darkSeal, '#c4948a');

  // Wide chubby cheeks
  ctx.fillStyle = cream;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-9, hy - 2);
  ctx.quadraticCurveTo(-9.8, hy + 5.5, 0, hy + 6.4);
  ctx.quadraticCurveTo(9.8, hy + 5.5, 9, hy - 2);
  ctx.quadraticCurveTo(8, hy - 7.5, 0, hy - 7.2);
  ctx.quadraticCurveTo(-8, hy - 7.5, -9, hy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic Siamese brown eye patches
  ctx.fillStyle = seal;
  ctx.beginPath();
  ctx.ellipse(-4.3, hy - 1.2, 3.6, 2.8, 0.15, 0, Math.PI * 2);
  ctx.ellipse(4.3, hy - 1.2, 3.6, 2.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  const ex = dir * 0.5;
  if (sleeping) {
    drawSleepEyes(ctx, ex, hy - 1);
  } else {
    // Ice-blue grumpy eyes (signature Grumpy Cat trait!)
    ctx.fillStyle = '#9be0ff';
    ctx.beginPath();
    ctx.arc(ex - 4, hy - 1, 2.1, 0, Math.PI * 2);
    ctx.arc(ex + 4, hy - 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18242e';
    ctx.beginPath();
    ctx.arc(ex - 4, hy - 0.8, 1.15, 0, Math.PI * 2);
    ctx.arc(ex + 4, hy - 0.8, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy angry V-eyebrows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(ex - 7.2, hy - 4.2);
  ctx.lineTo(ex - 1.4, hy - 2.0);
  ctx.moveTo(ex + 7.2, hy - 4.2);
  ctx.lineTo(ex + 1.4, hy - 2.0);
  ctx.stroke();

  // Dark muzzle + HUGE downturned frown
  ctx.fillStyle = '#d4b89c';
  ctx.beginPath();
  ctx.ellipse(ex, hy + 2.4, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#473024';
  ctx.beginPath();
  ctx.arc(ex, hy + 1.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ex - 4.2, hy + 4.8 + Math.sin(t * 2) * 0.2);
  ctx.quadraticCurveTo(ex, hy + 1.1, ex + 4.2, hy + 4.8);
  ctx.stroke();
}

/* ============================================================================
 * 2. TECLITAS — Keyboard Cat (orange tabby in iconic sky-blue collared shirt
 *    pounding a classic synth keyboard + bouncing music notes!)
 * ========================================================================== */
function drawTeclitas(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  active: boolean
): void {
  const orange = flash ? '#ffffff' : '#e5943c';
  const stripe = flash ? '#ffffff' : '#b8621c';
  const shirt = flash ? '#ffffff' : '#57a8e0';

  // Torso wearing sky-blue Keyboard Cat shirt!
  ctx.fillStyle = shirt;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -7.5, -10.5, 15, 11.5, 3);
  ctx.fill();
  ctx.stroke();
  // Shirt collar
  ctx.fillStyle = '#8ccdf7';
  ctx.beginPath();
  ctx.moveTo(-4, -10.5);
  ctx.lineTo(0, -7.5);
  ctx.lineTo(4, -10.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  const hy = -16;
  const headBob = Math.sin(t * (active ? 10 : 5)) * 1.2;
  ctx.save();
  ctx.translate(0, headBob);
  drawTriangleEar(ctx, -6, hy - 3, -7.5, hy - 9.5, -1.5, hy - 5.5, orange, '#f2b1a8');
  drawTriangleEar(ctx, 6, hy - 3, 7.5, hy - 9.5, 1.5, hy - 5.5, orange, '#f2b1a8');
  fillStrokeEllipse(ctx, 0, hy, 7.6, 6.4, orange, 1.6);

  // Orange tabby forehead stripes
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, hy - 6);
  ctx.lineTo(0, hy - 3);
  ctx.moveTo(-2.5, hy - 5.4);
  ctx.lineTo(-2, hy - 3.2);
  ctx.moveTo(2.5, hy - 5.4);
  ctx.lineTo(2, hy - 3.2);
  ctx.stroke();

  // Focused jamming eyes + cute white muzzle
  ctx.fillStyle = '#fff5e6';
  ctx.beginPath();
  ctx.ellipse(dir * 0.5, hy + 2.2, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawSparkleEyes(ctx, dir * 0.5, hy - 0.8, 1.55);
  drawPinkNose(ctx, dir * 0.5, hy + 1.4);
  ctx.restore();

  // Classic synth keyboard in front
  ctx.fillStyle = '#24272d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  roundRect(ctx, -11.5, -5.5, 23, 7, 1.5);
  ctx.fill();
  ctx.stroke();
  // Red power LED & speaker grill
  ctx.fillStyle = '#ff5252';
  ctx.fillRect(-9.5, -4.4, 1.8, 1.4);
  ctx.fillStyle = '#4a505c';
  ctx.fillRect(5.5, -4.4, 4.5, 1.4);
  // White & black piano keys
  ctx.fillStyle = '#fbfaf4';
  for (let kx = -9.5; kx <= 8; kx += 2.3) {
    ctx.fillRect(kx, -2.4, 1.8, 3.2);
  }
  ctx.fillStyle = '#141518';
  for (let kx = -8.2; kx <= 7; kx += 4.6) {
    ctx.fillRect(kx, -2.4, 1.2, 1.9);
  }

  // Alternating pounding paws on keys!
  const pLeft = Math.sin(t * (active ? 16 : 8)) > 0 ? -4.5 : -2.2;
  const pRight = Math.sin(t * (active ? 16 : 8)) > 0 ? -2.2 : -4.5;
  fillStrokeEllipse(ctx, -5, pLeft, 2.6, 2.0, orange, 1.2);
  fillStrokeEllipse(ctx, 5, pRight, 2.6, 2.0, orange, 1.2);

  // Floating musical notes
  const noteY = -23 - (Math.sin(t * 4) * 2.5);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('♪', -10, noteY);
  ctx.fillText('♫', 10, noteY - 2);
}

/* ============================================================================
 * 3. ÑAM — Nyan Cat (pixel-crisp pink frosted Pop-Tart body with sprinkles,
 *    gray chubby head with pink cheeks, 6-stripe wavy rainbow trail!)
 * ========================================================================== */
function drawNyam(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean
): void {
  ctx.save();
  ctx.translate(0, -4 - Math.sin(t * 2.4) * 2.4);
  ctx.scale(dir, 1);

  // 6-stripe wavy rainbow trail!
  const rainbow = ['#ff2a2a', '#ff9900', '#ffee00', '#33dd33', '#0099ff', '#8844ff'];
  for (let seg = 0; seg < 2; seg++) {
    const wave = seg % 2 === 0 ? Math.sin(t * 6) * 1.4 : -Math.sin(t * 6) * 1.4;
    const rx = -16 - seg * 7.5;
    for (let i = 0; i < rainbow.length; i++) {
      ctx.fillStyle = rainbow[i];
      ctx.fillRect(rx, -14.5 + i * 2.1 + wave, 8, 2.2);
    }
  }

  // Paddling dark gray paws & tail
  ctx.fillStyle = flash ? '#ffffff' : '#7b828e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  const kick = Math.sin(t * 9) * 1.5;
  fillStrokeEllipse(ctx, -11, -7 + kick * 0.5, 3, 1.6, flash ? '#ffffff' : '#7b828e', 1.2);
  fillStrokeEllipse(ctx, -7, -0.5 + kick, 2.3, 2, flash ? '#ffffff' : '#7b828e', 1.2);
  fillStrokeEllipse(ctx, -2, -0.5 - kick, 2.3, 2, flash ? '#ffffff' : '#7b828e', 1.2);
  fillStrokeEllipse(ctx, 4, -0.5 + kick, 2.3, 2, flash ? '#ffffff' : '#7b828e', 1.2);

  // Toasted Pop-Tart pastry body
  ctx.fillStyle = flash ? '#ffffff' : '#ebca8a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  roundRect(ctx, -10.5, -15, 19, 14, 3);
  ctx.fill();
  ctx.stroke();

  // Strawberry pink frosting + hot-pink sprinkles
  ctx.fillStyle = flash ? '#ffffff' : '#ff9ad5';
  roundRect(ctx, -8.5, -13, 15, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ff3399';
  ctx.fillRect(-6, -11, 2, 2);
  ctx.fillRect(-1, -11.5, 2, 2);
  ctx.fillRect(-4, -7, 2, 2);
  ctx.fillRect(2, -9, 2, 2);
  ctx.fillRect(0, -5.5, 2, 2);

  // Cute chubby gray Nyan cat head on right side
  const hx = 7.5;
  const hy = -8;
  drawTriangleEar(ctx, hx - 4.5, hy - 3, hx - 5.2, hy - 8.5, hx - 0.8, hy - 5, '#868d99', '#868d99');
  drawTriangleEar(ctx, hx + 4.5, hy - 3, hx + 5.2, hy - 8.5, hx + 0.8, hy - 5, '#868d99', '#868d99');
  fillStrokeEllipse(ctx, hx, hy, 6.4, 5.4, flash ? '#ffffff' : '#868d99', 1.5);

  // Signature pink cheeks!
  ctx.fillStyle = '#ff85b3';
  ctx.fillRect(hx - 4.5, hy + 0.5, 2.2, 2);
  ctx.fillRect(hx + 2.8, hy + 0.5, 2.2, 2);
  drawSparkleEyes(ctx, hx + 0.4, hy - 1.2, 1.35);

  // Cute tiny :3 smile
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(hx - 2, hy + 1.5);
  ctx.lineTo(hx + 2.6, hy + 1.5);
  ctx.stroke();

  ctx.restore();
}

/* ============================================================================
 * 4. ESTIRÓN — Longcat (absurdly towering pure-white noodle cat stretched
 *    vertically with dangling paws!)
 * ========================================================================== */
function drawEstiron(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  active: boolean,
  sleeping?: boolean
): void {
  const white = flash ? '#ffffff' : '#f9f8f3';
  const stretch = active ? 24 : 15;
  const sway = Math.sin(t * 2.5) * 1.4;

  // Lower hind legs dangling
  fillStrokeEllipse(ctx, -3.5, 1, 2.4, 3.2, white, 1.4);
  fillStrokeEllipse(ctx, 3.5, 1, 2.4, 3.2, white, 1.4);

  // Comically long vertical torso tube!
  ctx.fillStyle = white;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(-6.5 + sway * 0.5, -stretch * 0.5, -5.8 + sway, -stretch - 9);
  ctx.lineTo(5.8 + sway, -stretch - 9);
  ctx.quadraticCurveTo(6.5 + sway * 0.5, -stretch * 0.5, 6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft belly shading line
  ctx.strokeStyle = '#e0ddd2';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(sway, -stretch - 5);
  ctx.stroke();

  // Upper front paws held out from shoulders!
  const hy = -stretch - 13;
  fillStrokeEllipse(ctx, -7 + sway, hy + 6, 2.3, 3.4, white, 1.3);
  fillStrokeEllipse(ctx, 7 + sway, hy + 6, 2.3, 3.4, white, 1.3);

  // Serene Longcat head way up top!
  drawTriangleEar(ctx, -5 + sway, hy - 2.5, -6.5 + sway, hy - 8.5, -1.5 + sway, hy - 5, white, '#f4bcc2');
  drawTriangleEar(ctx, 5 + sway, hy - 2.5, 6.5 + sway, hy - 8.5, 1.5 + sway, hy - 5, white, '#f4bcc2');
  fillStrokeEllipse(ctx, sway, hy, 6.6, 5.5, white, 1.6);

  if (sleeping) {
    drawSleepEyes(ctx, sway, hy - 0.8);
  } else {
    drawSparkleEyes(ctx, sway + dir * 0.5, hy - 0.8, 1.4);
  }
  drawPinkNose(ctx, sway + dir * 0.5, hy + 1.4);
}

/* ============================================================================
 * 5. DEL TECHO — Ceiling Cat (literally peeking down out of a floating broken
 *    plaster ceiling tile with wooden rafters & paws gripping the edge!)
 * ========================================================================== */
function drawDelTecho(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean
): void {
  const peek = Math.sin(t * 2.2) * 1.4;
  ctx.save();
  ctx.translate(0, -10 + peek);

  // Floating white plaster ceiling chunk
  ctx.fillStyle = '#e8e4d8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -6, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dark broken ceiling hole
  ctx.fillStyle = '#1b1a20';
  ctx.beginPath();
  ctx.ellipse(0, -5.2, 10.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gray-and-white tabby head peeking straight out of the hole!
  const gray = flash ? '#ffffff' : '#8c919b';
  drawTriangleEar(ctx, -5.5, -7, -7, -13, -1.5, -9, gray, '#e8a8ad');
  drawTriangleEar(ctx, 5.5, -7, 7, -13, 1.5, -9, gray, '#e8a8ad');
  fillStrokeEllipse(ctx, 0, -3.5, 7.2, 6.2, gray, 1.6);

  // White muzzle & chin
  ctx.fillStyle = '#f5f4f0';
  ctx.beginPath();
  ctx.ellipse(0, -1, 4.8, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Huge intense green-gold Ceiling Cat watching eyes!
  ctx.fillStyle = '#c8f06c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(-2.8 + dir * 0.4, -4.5, 2.3, 0, Math.PI * 2);
  ctx.arc(2.8 + dir * 0.4, -4.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#121316';
  ctx.beginPath();
  ctx.arc(-2.6 + dir * 0.6, -4.3, 1.25, 0, Math.PI * 2);
  ctx.arc(3.0 + dir * 0.6, -4.3, 1.25, 0, Math.PI * 2);
  ctx.fill();
  drawPinkNose(ctx, 0, -1.8);

  // Two cute white paws gripping the rim of the ceiling hole
  fillStrokeEllipse(ctx, -6.5, -1, 2.6, 2, '#f5f4f0', 1.3);
  fillStrokeEllipse(ctx, 6.5, -1, 2.6, 2, '#f5f4f0', 1.3);

  ctx.restore();
}

/* ============================================================================
 * 6. LICENCIADO MIAU — Business Cat (handsome serious tabby in charcoal suit,
 *    crisp white dress shirt, bright red tie, holding leather briefcase!)
 * ========================================================================== */
function drawLicenciadoMiau(
  ctx: CanvasRenderingContext2D,
  dir: number,
  _t: number,
  flash: boolean
): void {
  const fur = flash ? '#ffffff' : '#b88b55';

  // Charcoal tailored suit torso
  ctx.fillStyle = flash ? '#ffffff' : '#2f3542';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  roundRect(ctx, -8, -11, 16, 13, 3.5);
  ctx.fill();
  ctx.stroke();

  // White shirt V-neck
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.lineTo(0, -4);
  ctx.lineTo(4, -11);
  ctx.closePath();
  ctx.fill();

  // Sharp bright red business tie
  ctx.fillStyle = '#d62828';
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(-2, -4.5);
  ctx.lineTo(0, -1);
  ctx.lineTo(2, -4.5);
  ctx.closePath();
  ctx.fill();

  // Leather briefcase held at side
  ctx.fillStyle = '#6b4226';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.fillRect(dir * 7.5 - 3, -4, 6.5, 5.2);
  ctx.strokeRect(dir * 7.5 - 3, -4, 6.5, 5.2);
  ctx.fillStyle = '#f2c85b';
  ctx.fillRect(dir * 7.5 - 0.8, -2.5, 2, 1.5);

  // Serious executive tabby head
  const hy = -16;
  drawTriangleEar(ctx, -6, hy - 3, -7.5, hy - 9.5, -1.5, hy - 5.5, fur, '#e6b2a6');
  drawTriangleEar(ctx, 6, hy - 3, 7.5, hy - 9.5, 1.5, hy - 5.5, fur, '#e6b2a6');
  fillStrokeEllipse(ctx, 0, hy, 7.6, 6.4, fur, 1.6);

  // White nose bridge & serious deadpan expression
  ctx.fillStyle = '#f7f2e8';
  ctx.beginPath();
  ctx.ellipse(0, hy + 2.3, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#202424';
  ctx.beginPath();
  ctx.arc(-2.8, hy - 0.8, 1.45, 0, Math.PI * 2);
  ctx.arc(2.8, hy - 0.8, 1.45, 0, Math.PI * 2);
  ctx.fill();
  // Serious flat upper eyelids
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-4.6, hy - 2.1);
  ctx.lineTo(-1.1, hy - 2.1);
  ctx.moveTo(1.1, hy - 2.1);
  ctx.lineTo(4.6, hy - 2.1);
  ctx.stroke();
  drawPinkNose(ctx, 0, hy + 1.3);
}

/* ============================================================================
 * 7. PUSHEENCITO — Pusheen (ultra-plump pear-shaped warm gray tabby loaf,
 *    3 iconic forehead stripes, tiny dot eyes, :3 mouth, chocolate-chip cookie!)
 * ========================================================================== */
function drawPusheencito(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  sleeping?: boolean
): void {
  const gray = flash ? '#ffffff' : '#b7afa6';
  const stripe = '#6a635c';

  // Striped stubby tail wagging
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-dir * 9.5, -4);
  ctx.quadraticCurveTo(-dir * 14, -7 + Math.sin(t * 3) * 2, -dir * 12, -11);
  ctx.stroke();
  ctx.strokeStyle = gray;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Iconic wide squishy Pusheen pear-loaf silhouette (head & body fused!)
  ctx.fillStyle = gray;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-11.5, -2);
  ctx.quadraticCurveTo(-12.5, -13, -7, -17);
  ctx.lineTo(-6.5, -21.5); // left ear
  ctx.lineTo(-2.5, -18.2);
  ctx.quadraticCurveTo(0, -19, 2.5, -18.2);
  ctx.lineTo(6.5, -21.5); // right ear
  ctx.lineTo(7, -17);
  ctx.quadraticCurveTo(12.5, -13, 11.5, -2);
  ctx.quadraticCurveTo(10.5, 3, 0, 3);
  ctx.quadraticCurveTo(-10.5, 3, -11.5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 Iconic dark Pusheen forehead stripes!
  ctx.fillStyle = stripe;
  ctx.fillRect(-3.4, -18.2, 1.6, 3.6);
  ctx.fillRect(-0.8, -18.5, 1.6, 4.2);
  ctx.fillRect(1.8, -18.2, 1.6, 3.6);

  // Cute tiny whiskers
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-9, -11);
  ctx.lineTo(-12.5, -11.5);
  ctx.moveTo(-9, -9);
  ctx.lineTo(-12.5, -8.8);
  ctx.moveTo(9, -11);
  ctx.lineTo(12.5, -11.5);
  ctx.moveTo(9, -9);
  ctx.lineTo(12.5, -8.8);
  ctx.stroke();

  // Tiny adorable Pusheen dot eyes & `:3` mouth!
  if (sleeping) {
    drawSleepEyes(ctx, 0, -11);
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-4.2, -11.2, 1.35, 0, Math.PI * 2);
    ctx.arc(4.2, -11.2, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-1.4, -10.2, 1.4, 0, Math.PI);
  ctx.arc(1.4, -10.2, 1.4, 0, Math.PI);
  ctx.stroke();

  // Big chocolate chip cookie held right in front of belly!
  ctx.fillStyle = '#d99e57';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(dir * 2, -3.5, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a2c16';
  ctx.fillRect(dir * 2 - 2, -5, 1.4, 1.4);
  ctx.fillRect(dir * 2 + 1, -4.5, 1.4, 1.4);
  ctx.fillRect(dir * 2 - 0.5, -2, 1.4, 1.4);
}

/* ============================================================================
 * 8. ENSALADITA — Smudge / Woman Yelling at Cat (pure white fluffy cat sitting
 *    at restaurant table with green salad plate + ICONIC scrunched disgusted face!)
 * ========================================================================== */
function drawEnsaladita(
  ctx: CanvasRenderingContext2D,
  _dir: number,
  _t: number,
  flash: boolean
): void {
  const white = flash ? '#ffffff' : '#faf9f5';

  // Upright fluffy white cat shoulders behind table
  fillStrokeEllipse(ctx, 0, -7, 8.5, 7, white, 1.6);

  // Fluffy white Smudge head
  const hy = -15;
  drawTriangleEar(ctx, -6, hy - 3, -7.8, hy - 9.8, -1.5, hy - 5.5, white, '#f2bcc0');
  drawTriangleEar(ctx, 6, hy - 3, 7.8, hy - 9.8, 1.5, hy - 5.5, white, '#f2bcc0');
  fillStrokeEllipse(ctx, 0, hy, 7.8, 6.4, white, 1.6);

  // ICONIC SMUDGE EXPRESSION: scrunched squint eyes, wrinkled nose, tiny disgusted grimace!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Squinted indignant eyes `> <`
  ctx.moveTo(-5.2, hy - 1.8);
  ctx.lineTo(-2.2, hy - 0.5);
  ctx.lineTo(-5.2, hy + 0.5);
  ctx.moveTo(5.2, hy - 1.8);
  ctx.lineTo(2.2, hy - 0.5);
  ctx.lineTo(5.2, hy + 0.5);
  ctx.stroke();

  // Scrunched pink nose + open disgusted mouth
  drawPinkNose(ctx, 0, hy + 0.8);
  ctx.fillStyle = '#8b2635';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, hy + 3.2, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Restaurant table cloth + salad plate right in front!
  ctx.fillStyle = '#ebe8df';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  roundRect(ctx, -11.5, -4.5, 23, 6.5, 2);
  ctx.fill();
  ctx.stroke();

  // Plate with leafy green salad + cherry tomato!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -3.5, 7.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5bb83c';
  ctx.beginPath();
  ctx.arc(-2.5, -4.5, 2.5, 0, Math.PI * 2);
  ctx.arc(2.2, -4.5, 2.5, 0, Math.PI * 2);
  ctx.arc(0, -5.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(1.5, -5.2, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/* ============================================================================
 * 9. PANADERO — Bread Cat (golden tabby face poking straight through a thick
 *    puffy toasted slice of sandwich bread!)
 * ========================================================================== */
function drawPanadero(
  ctx: CanvasRenderingContext2D,
  dir: number,
  _t: number,
  flash: boolean,
  breadLost: boolean
): void {
  const fur = flash ? '#ffffff' : '#d69f58';

  // Cozy cat body
  fillStrokeEllipse(ctx, 0, -4.5, 8.2, 6.5, fur, 1.6);
  fillStrokeEllipse(ctx, -3.5, 1.2, 2.3, 1.8, fur, 1.3);
  fillStrokeEllipse(ctx, 3.5, 1.2, 2.3, 1.8, fur, 1.3);

  const hy = -14;

  // Signature thick puffy slice of toasted sandwich bread framing the face!
  if (!breadLost) {
    ctx.fillStyle = '#a86425'; // Golden toasted crust
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10.5, hy + 8.5);
    ctx.lineTo(-10.5, hy - 3);
    ctx.quadraticCurveTo(-12.5, hy - 11.5, 0, hy - 11.5);
    ctx.quadraticCurveTo(12.5, hy - 11.5, 10.5, hy - 3);
    ctx.lineTo(10.5, hy + 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft pale bread crumb inside
    ctx.fillStyle = '#f5dfb2';
    ctx.beginPath();
    ctx.moveTo(-8.5, hy + 6.8);
    ctx.lineTo(-8.5, hy - 2.5);
    ctx.quadraticCurveTo(-10, hy - 9.2, 0, hy - 9.2);
    ctx.quadraticCurveTo(10, hy - 9.2, 8.5, hy - 2.5);
    ctx.lineTo(8.5, hy + 6.8);
    ctx.closePath();
    ctx.fill();
  } else {
    // Angry ears exposed when bread falls off!
    drawTriangleEar(ctx, -6, hy - 3, -7.5, hy - 9.5, -1.5, hy - 5.5, fur, '#f2b1a8');
    drawTriangleEar(ctx, 6, hy - 3, 7.5, hy - 9.5, 1.5, hy - 5.5, fur, '#f2b1a8');
  }

  // Cat face peeking snugly out of the bread hole!
  fillStrokeEllipse(ctx, 0, hy, 6.5, 5.6, fur, 1.4);
  drawSparkleEyes(ctx, dir * 0.5, hy - 0.8, 1.45);
  drawPinkNose(ctx, dir * 0.5, hy + 1.5);
  if (breadLost) {
    // Furious eyebrows when bread is lost!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4.8, hy - 3.4);
    ctx.lineTo(-1.2, hy - 1.8);
    ctx.moveTo(4.8, hy - 3.4);
    ctx.lineTo(1.2, hy - 1.8);
    ctx.stroke();
  }
}

/* ============================================================================
 * 10. POP — Pop Cat (crisp white cat that snaps between closed smug mouth and
 *     GIGANTIC PERFECTLY ROUND WIDE-OPEN 'O' MOUTH!)
 * ========================================================================== */
function drawPop(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  active: boolean
): void {
  const white = flash ? '#ffffff' : '#f7f5ef';
  const popOpen = active || Math.sin(t * 4.2) > 0.15;

  fillStrokeEllipse(ctx, 0, -4.5, 8.0, 6.4, white, 1.6);
  fillStrokeEllipse(ctx, -3.5, 1.2, 2.3, 1.8, white, 1.3);
  fillStrokeEllipse(ctx, 3.5, 1.2, 2.3, 1.8, white, 1.3);

  const hy = -14;
  drawTriangleEar(ctx, -6, hy - 3, -7.5, hy - 9.5, -1.5, hy - 5.5, white, '#f2bcc2');
  drawTriangleEar(ctx, 6, hy - 3, 7.5, hy - 9.5, 1.5, hy - 5.5, white, '#f2bcc2');
  fillStrokeEllipse(ctx, 0, hy, 7.8, 6.8, white, 1.6);

  // Subtle gray-tan Pop Cat forehead shading
  ctx.fillStyle = '#d4cabd';
  ctx.beginPath();
  ctx.ellipse(0, hy - 4.8, 4.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSparkleEyes(ctx, dir * 0.5, hy - 2.0, 1.65);

  if (popOpen) {
    // LEGENDARY GIANT O-MOUTH!!
    ctx.fillStyle = '#7e1a2c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(dir * 0.5, hy + 2.5, 3.6, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little pink tongue at bottom of O
    ctx.fillStyle = '#f28499';
    ctx.beginPath();
    ctx.ellipse(dir * 0.5, hy + 4.8, 2.1, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Comic POP! lines
    ctx.strokeStyle = '#ffe082';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, hy);
    ctx.lineTo(-13, hy - 1.5);
    ctx.moveTo(10, hy);
    ctx.lineTo(13, hy - 1.5);
    ctx.stroke();
  } else {
    drawPinkNose(ctx, dir * 0.5, hy + 0.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2.8, hy + 2.8);
    ctx.lineTo(2.8, hy + 2.8);
    ctx.stroke();
  }
}

/* ============================================================================
 * 11. BONGÓ — Bongo Cat (pure doodle-white chubby cat behind white table edge
 *     slapping two wooden bongo drums left-right-left-right!)
 * ========================================================================== */
function drawBongo(
  ctx: CanvasRenderingContext2D,
  _dir: number,
  t: number,
  flash: boolean
): void {
  const white = flash ? '#ffffff' : '#ffffff';
  const leftHit = Math.sin(t * 13) > 0;

  // Classic Bongo Cat chubby white head/upper torso
  ctx.fillStyle = white;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.quadraticCurveTo(-9.5, -14, -6.5, -18);
  ctx.lineTo(-6, -22.5);
  ctx.lineTo(-2, -19.2);
  ctx.quadraticCurveTo(0, -19.8, 2, -19.2);
  ctx.lineTo(6, -22.5);
  ctx.lineTo(6.5, -18);
  ctx.quadraticCurveTo(9.5, -14, 9, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Doodle eyes + classic `:3` happy mouth
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-3.6, -13.5, 1.35, 0, Math.PI * 2);
  ctx.arc(3.6, -13.5, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-1.2, -11.5, 1.3, 0, Math.PI);
  ctx.arc(1.2, -11.5, 1.3, 0, Math.PI);
  ctx.stroke();

  // Slanted white table edge
  ctx.fillStyle = '#f2efe9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13, -3.5);
  ctx.lineTo(13, -6);
  ctx.lineTo(13, 1);
  ctx.lineTo(-13, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Twin wooden bongos!
  drawBongoDrum(ctx, -4.5, -3.5, 4.2);
  drawBongoDrum(ctx, 4.8, -4.5, 3.6);

  // Rapid alternating slapping white paws!
  fillStrokeEllipse(ctx, -5.5, leftHit ? -5.8 : -10.5, 3.0, 2.2, white, 1.5);
  fillStrokeEllipse(ctx, 5.5, leftHit ? -11.5 : -6.6, 3.0, 2.2, white, 1.5);

  // Cartoon tap impact lines
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.4;
  const ix = leftHit ? -5.5 : 5.5;
  const iy = leftHit ? -3 : -4;
  ctx.beginPath();
  ctx.moveTo(ix - 4, iy - 4);
  ctx.lineTo(ix - 6, iy - 6);
  ctx.moveTo(ix + 4, iy - 4);
  ctx.lineTo(ix + 6, iy - 6);
  ctx.stroke();
}

function drawBongoDrum(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = '#c87c38';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(x, y + 1.5, r, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f6e7c5';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.9, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/* ============================================================================
 * 12. GIRÓ — Oiiaiooo Spinning Cat (TikTok icon! Chunky spotted tabby with
 *     big wide saucer eyes doing the viral 3D horizontal scaleX spin illusion!)
 * ========================================================================== */
function drawGiro(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  spinning: boolean
): void {
  const spinSpeed = spinning ? 16 : 0;

  // Golden/cyan viral Oiiaiooo tornado rings around cat when spinning!
  if (spinning) {
    ctx.strokeStyle = 'rgba(255, 224, 118, 0.78)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, -8, 14, 6, 0, t * 4, t * 4 + 2.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(116, 232, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, -12, 12, 5, 0, -t * 5, -t * 5 + 2.2);
    ctx.stroke();
  }

  ctx.save();
  // THE VIRAL TIKTOK 3D-SPIN ILLUSION (rapid horizontal squash & flip!)
  if (spinning) {
    const sx = Math.cos(t * spinSpeed);
    ctx.scale(Math.abs(sx) < 0.2 ? 0.2 * Math.sign(sx || 1) : sx, 1);
  } else {
    ctx.scale(dir, 1);
  }

  const cream = flash ? '#ffffff' : '#f2ece1';
  const patch = flash ? '#ffffff' : '#6c5848';

  // Squat standing Oiiaiooo cat loaf body with brown/black cow-tabby patches
  fillStrokeEllipse(ctx, 0, -5.5, 9.2, 6.8, cream, 1.6);
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.ellipse(-3.5, -6, 4.2, 3.6, 0.2, 0, Math.PI * 2);
  ctx.ellipse(4.5, -4, 3.2, 2.8, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Four stiff little standing legs (exact Oiiaiooo meme stance!)
  ctx.fillStyle = cream;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-6.5, -1, 2.6, 5);
  ctx.strokeRect(-6.5, -1, 2.6, 5);
  ctx.fillRect(-1.5, -1, 2.6, 5);
  ctx.strokeRect(-1.5, -1, 2.6, 5);
  ctx.fillRect(3.5, -1, 2.6, 5);
  ctx.strokeRect(3.5, -1, 2.6, 5);

  // Round wide-eyed head
  const hy = -14;
  drawTriangleEar(ctx, -5.5, hy - 3, -7, hy - 9, -1.5, hy - 5.2, patch, '#eab0b4');
  drawTriangleEar(ctx, 5.5, hy - 3, 7, hy - 9, 1.5, hy - 5.2, patch, '#eab0b4');
  fillStrokeEllipse(ctx, 0, hy, 7.2, 6.0, cream, 1.6);

  // Signature dark cap on top of head
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.arc(0, hy - 2.2, 5.8, Math.PI * 1.12, Math.PI * 1.88);
  ctx.fill();

  // Big staring saucer eyes!
  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(-2.6, hy - 0.5, 2.2, 0, Math.PI * 2);
  ctx.arc(2.6, hy - 0.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#151316';
  ctx.beginPath();
  ctx.arc(-2.5, hy - 0.5, 1.35, 0, Math.PI * 2);
  ctx.arc(2.5, hy - 0.5, 1.35, 0, Math.PI * 2);
  ctx.fill();
  drawPinkNose(ctx, 0, hy + 1.8);

  ctx.restore();
}

/* ============================================================================
 * 13. ¿EH? — Huh Cat (TikTok legend! Chonky round tuxedo/orange-white cat
 *     tilting head forward with MASSIVE glistening eyes & confused 'huh?' mouth!)
 * ========================================================================== */
function drawEh(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean
): void {
  const dark = flash ? '#ffffff' : '#32343e';
  const white = flash ? '#ffffff' : '#f7f5f0';

  // Chunky round body
  fillStrokeEllipse(ctx, 0, -4.5, 9.2, 6.8, dark, 1.6);
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(0, -3.5, 5.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head tilted curiously!
  const hy = -14;
  ctx.save();
  ctx.translate(0, hy);
  ctx.rotate(Math.sin(t * 2.1) * 0.14 + 0.1 * dir);

  drawTriangleEar(ctx, -6, -3, -7.8, -9.2, -1.5, -5.2, dark, '#d99fa6');
  drawTriangleEar(ctx, 6, -3, 7.8, -9.2, 1.5, -5.2, dark, '#d99fa6');
  fillStrokeEllipse(ctx, 0, 0, 8.2, 6.8, dark, 1.6);

  // Iconic puffy white muzzle
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(0, 2.6, 5.2, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // MASSIVE glistening "Huh?" eyes!
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(-3.2, -1.0, 2.8, 0, Math.PI * 2);
  ctx.arc(3.2, -1.0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111216';
  ctx.beginPath();
  ctx.arc(-3.0, -0.9, 1.9, 0, Math.PI * 2);
  ctx.arc(3.0, -0.9, 1.9, 0, Math.PI * 2);
  ctx.fill();
  // Big glossy eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-3.8, -1.7, 0.85, 0, Math.PI * 2);
  ctx.arc(2.2, -1.7, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Tiny perplexed open "huh?" mouth
  drawPinkNose(ctx, 0, 1.4);
  ctx.fillStyle = '#7e2a38';
  ctx.beginPath();
  ctx.ellipse(0, 3.6, 1.7, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ============================================================================
 * 14. CHILLIDO — Thurston Waffles / Screaming Cat (fluffy snow-white cat
 *     throwing head dramatically back with huge unhinged screaming mouth!)
 * ========================================================================== */
function drawChillido(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  active: boolean
): void {
  const white = flash ? '#ffffff' : '#ffffff';

  // Fluffy white shrimpy body
  fillStrokeEllipse(ctx, 0, -4.5, 8.6, 6.6, white, 1.6);

  // Head thrown DRAMATICALLY back in scream!
  const hy = -14.5;
  ctx.save();
  ctx.translate(0, hy);
  ctx.rotate(-dir * 0.24 + Math.sin(t * 18) * (active ? 0.08 : 0.03));

  drawTriangleEar(ctx, -6, -3, -8, -9.5, -1.5, -5.5, white, '#f4bcc2');
  drawTriangleEar(ctx, 6, -3, 8, -9.5, 1.5, -5.5, white, '#f4bcc2');
  fillStrokeEllipse(ctx, 0, 0, 8.0, 6.6, white, 1.6);

  // Squeezed dramatic melodrama eyes (`> <`)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, -2.5);
  ctx.lineTo(-2, -1.5);
  ctx.lineTo(-5, -0.4);
  ctx.moveTo(5, -2.5);
  ctx.lineTo(2, -1.5);
  ctx.lineTo(5, -0.4);
  ctx.stroke();

  // GIGANTIC VERTICAL SCREAMING MOUTH + tiny fangs!
  ctx.fillStyle = '#8b1c30';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 2.6, 3.8, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Little upper cat fangs
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2.4, -0.5, 1.1, 1.6);
  ctx.fillRect(1.3, -0.5, 1.1, 1.6);
  // Tongue
  ctx.fillStyle = '#f28499';
  ctx.beginPath();
  ctx.ellipse(0, 4.6, 2.2, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sonic scream shock arcs!
  ctx.strokeStyle = 'rgba(255, 160, 190, 0.78)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -2, 11 + Math.sin(t * 10) * 1.5, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();

  ctx.restore();
}

/* ============================================================================
 * 15. BINGUS — Hairless dusty-peach Sphynx cat with ENORMOUS pink bat-ears,
 *     forehead & neck wrinkles, and huge serene dark almond eyes!
 * ========================================================================== */
function drawBingus(
  ctx: CanvasRenderingContext2D,
  dir: number,
  _t: number,
  flash: boolean
): void {
  const skin = flash ? '#ffffff' : '#e8beab';
  const wrinkle = '#ba8b77';

  // Slender hairless Sphynx torso + wrinkly neck
  fillStrokeEllipse(ctx, 0, -4.5, 7.2, 6.4, skin, 1.5);
  fillStrokeEllipse(ctx, -3, 1.2, 2.0, 1.7, skin, 1.2);
  fillStrokeEllipse(ctx, 3, 1.2, 2.0, 1.7, skin, 1.2);

  // Wrinkly neck lines
  ctx.strokeStyle = wrinkle;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3.5, -8.5);
  ctx.lineTo(3.5, -8.5);
  ctx.moveTo(-3, -6.8);
  ctx.lineTo(3, -6.8);
  ctx.stroke();

  const hy = -14.5;

  // ENORMOUS iconic Bingus wide triangular Sphynx bat-ears!
  drawTriangleEar(ctx, -5.5, hy - 2, -12.5, hy - 11.5, -1, hy - 6, skin, '#d9958e');
  drawTriangleEar(ctx, 5.5, hy - 2, 12.5, hy - 11.5, 1, hy - 6, skin, '#d9958e');

  // Delicate triangular Sphynx face
  ctx.fillStyle = skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6.8, hy - 2);
  ctx.quadraticCurveTo(-6, hy + 5.5, 0, hy + 6.2);
  ctx.quadraticCurveTo(6, hy + 5.5, 6.8, hy - 2);
  ctx.quadraticCurveTo(6, hy - 6.8, 0, hy - 6.5);
  ctx.quadraticCurveTo(-6, hy - 6.8, -6.8, hy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic Bingus forehead wrinkles!
  ctx.strokeStyle = wrinkle;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-3.2, hy - 4.4);
  ctx.lineTo(3.2, hy - 4.4);
  ctx.moveTo(-2.6, hy - 3.0);
  ctx.lineTo(2.6, hy - 3.0);
  ctx.stroke();

  // Huge dark serene almond eyes
  ctx.fillStyle = '#181415';
  ctx.beginPath();
  ctx.ellipse(-2.9 + dir * 0.4, hy - 0.6, 2.2, 1.8, -0.15, 0, Math.PI * 2);
  ctx.ellipse(2.9 + dir * 0.4, hy - 0.6, 2.2, 1.8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-3.6 + dir * 0.4, hy - 1.4, 0.9, 0.9);
  ctx.fillRect(2.2 + dir * 0.4, hy - 1.4, 0.9, 0.9);

  drawPinkNose(ctx, dir * 0.4, hy + 2.2);
}

/* ============================================================================
 * 16. FLOPPA — Big Floppa / Caracal (broad muscular tawny caracal, DRAMATIC
 *     long black drooping ear tufts, dark tear-stripe markings, unimpressed eyes!)
 * ========================================================================== */
function drawFloppa(
  ctx: CanvasRenderingContext2D,
  dir: number,
  t: number,
  flash: boolean,
  floppaMode: boolean
): void {
  const tawny = flash ? '#ffffff' : '#c39767';
  const belly = flash ? '#ffffff' : '#e6cfb2';

  // Broad muscular caracal body (sits proudly in a tiny cardboard box when chill!)
  fillStrokeEllipse(ctx, 0, -5.5, 10.5, 7.6, tawny, 1.7);
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, -3.8, 6.2, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chunky paws
  fillStrokeEllipse(ctx, -4.8, 1.2, 3.0, 2.2, tawny, 1.4);
  fillStrokeEllipse(ctx, 4.8, 1.2, 3.0, 2.2, tawny, 1.4);

  const hy = -15.5;

  // TALL black-backed caracal ears + ICONIC LONG DROOPING BLACK EAR TUFTS!
  drawTriangleEar(ctx, -6.5, hy - 3, -9.5, hy - 13.5, -1.5, hy - 6, '#231e1b', '#e5cbb5');
  drawTriangleEar(ctx, 6.5, hy - 3, 9.5, hy - 13.5, 1.5, hy - 6, '#231e1b', '#e5cbb5');

  const tuftSwing = Math.sin(t * 3.5) * 1.2;
  ctx.strokeStyle = '#120f0e';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Left dramatic caracal tuft
  ctx.moveTo(-9.5, hy - 13.5);
  ctx.quadraticCurveTo(-13, hy - 18.5, -14.5 + tuftSwing, hy - 15.5);
  // Right dramatic caracal tuft
  ctx.moveTo(9.5, hy - 13.5);
  ctx.quadraticCurveTo(13, hy - 18.5, 14.5 - tuftSwing, hy - 15.5);
  ctx.stroke();

  // Broad square regal caracal head
  ctx.fillStyle = tawny;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  roundRect(ctx, -8.8, hy - 6.8, 17.6, 13.2, 5.2);
  ctx.fill();
  ctx.stroke();

  // Iconic dark caracal tear-stripe markings down cheeks & white chin
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, hy + 3.2, 5.0, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#33241a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-3.4, hy - 1.5);
  ctx.lineTo(-4.8, hy + 2.8);
  ctx.moveTo(3.4, hy - 1.5);
  ctx.lineTo(4.8, hy + 2.8);
  ctx.stroke();

  // Unbothered golden half-lidded Floppa eyes!
  ctx.fillStyle = floppaMode ? '#ff6b35' : '#e3be4b';
  ctx.beginPath();
  ctx.arc(-3.5 + dir * 0.4, hy - 1.0, 1.8, 0, Math.PI * 2);
  ctx.arc(3.5 + dir * 0.4, hy - 1.0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181412';
  ctx.beginPath();
  ctx.arc(-3.5 + dir * 0.4, hy - 0.8, 0.95, 0, Math.PI * 2);
  ctx.arc(3.5 + dir * 0.4, hy - 0.8, 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Heavy unimpressed eyelids
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-5.8, hy - 2.3);
  ctx.lineTo(-1.3, hy - 2.0);
  ctx.moveTo(5.8, hy - 2.3);
  ctx.lineTo(1.3, hy - 2.0);
  ctx.stroke();

  // Broad dark caracal nose
  ctx.fillStyle = '#4a2b20';
  ctx.beginPath();
  ctx.moveTo(-2, hy + 1.2);
  ctx.lineTo(2, hy + 1.2);
  ctx.lineTo(0, hy + 2.8);
  ctx.closePath();
  ctx.fill();
}

/* ============================================================================
 * Shared Drawing Primitives
 * ========================================================================== */
function fillStrokeEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  lineWidth: number
): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawTriangleEar(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  outerColor: string,
  innerColor: string
): void {
  ctx.fillStyle = outerColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner ear triangle
  ctx.fillStyle = innerColor;
  ctx.beginPath();
  ctx.moveTo(x1 * 0.72 + x3 * 0.28, y1 * 0.8 + y2 * 0.2);
  ctx.lineTo(x2 * 0.76 + ((x1 + x3) * 0.5) * 0.24, y2 * 0.78 + ((y1 + y3) * 0.5) * 0.22);
  ctx.lineTo(x3 * 0.76 + x1 * 0.24, y3 * 0.8 + y2 * 0.2);
  ctx.closePath();
  ctx.fill();
}

function drawSparkleEyes(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.fillStyle = '#181412';
  ctx.beginPath();
  ctx.arc(cx - 2.9, cy, r, 0, Math.PI * 2);
  ctx.arc(cx + 2.9, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 3.5, cy - r * 0.6, 0.95, 0.95);
  ctx.fillRect(cx + 2.3, cy - r * 0.6, 0.95, 0.95);
}

function drawSleepEyes(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 4.5, cy);
  ctx.lineTo(cx - 1.5, cy);
  ctx.moveTo(cx + 1.5, cy);
  ctx.lineTo(cx + 4.5, cy);
  ctx.stroke();
}

function drawPinkNose(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.fillStyle = '#e58e96';
  ctx.beginPath();
  ctx.arc(cx, cy, 1.15, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
