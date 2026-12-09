import React, { useEffect, useRef, useState } from 'react';
import { drawMichiSprite } from '../game/michiSprites';
import { isPhotoCutoutMichi, onMichiCutoutsReady } from '../game/michiCutouts';

interface MichiAvatarProps {
  defId: string;
  size?: number;
  animated?: boolean;
  className?: string;
}

function getPortraitFraming(defId: string, size: number): { x: number; y: number; scale: number } {
  if (isPhotoCutoutMichi(defId)) {
    // Anchor paws near bottom of square portrait frame so ears & meme props sit centered
    return {
      x: size * 0.5,
      y: size * 0.87,
      scale: (size * 0.82) / 36,
    };
  }
  const baseScale = size / 34;
  switch (defId) {
    case 'estiron':
      return { x: size * 0.5, y: size * 0.88, scale: baseScale * 0.72 };
    case 'floppa':
      return { x: size * 0.5, y: size * 0.84, scale: baseScale * 0.82 };
    case 'nyam':
      return { x: size * 0.6, y: size * 0.72, scale: baseScale * 0.86 };
    case 'del_techo':
      return { x: size * 0.5, y: size * 0.9, scale: baseScale * 0.94 };
    case 'bongo':
    case 'ensaladita':
    case 'teclitas':
      return { x: size * 0.5, y: size * 0.84, scale: baseScale * 0.92 };
    case 'bingus':
      return { x: size * 0.5, y: size * 0.84, scale: baseScale * 0.88 };
    default:
      return { x: size * 0.5, y: size * 0.83, scale: baseScale * 0.96 };
  }
}

export const MichiAvatar: React.FC<MichiAvatarProps> = React.memo(
  ({ defId, size = 40, animated = false, className = '' }) => {
    const ref = useRef<HTMLCanvasElement | null>(null);
    const [cutoutTick, setCutoutTick] = useState(0);

    useEffect(() => {
      if (!isPhotoCutoutMichi(defId)) return;
      return onMichiCutoutsReady(() => setCutoutTick((n) => n + 1));
    }, [defId]);

    useEffect(() => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);

      const framing = getPortraitFraming(defId, size);
      const isPhoto = isPhotoCutoutMichi(defId);

      const renderFrame = (phase: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);
        drawMichiSprite(ctx, {
          defId,
          x: framing.x,
          y: framing.y,
          animPhase: phase,
          facingX: 1,
          isMoving: animated && isPhoto,
          isQuirking: animated && isPhoto,
          isAbilityActive: animated || defId === 'pop' || defId === 'teclitas',
          scale: framing.scale,
          hideShadow: true,
          portraitMode: true,
        });
      };

      // Static showcase pose (phase = 0.65 shows expressive meme details cleanly)
      renderFrame(0.65);

      if (!animated) return;

      let raf = 0;
      let start = 0;
      const loop = (ts: number) => {
        if (!start) start = ts;
        const t = (ts - start) / 1000;
        renderFrame(t * 2.4);
        raf = window.requestAnimationFrame(loop);
      };
      raf = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(raf);
    }, [defId, size, animated, cutoutTick]);

    return (
      <canvas
        ref={ref}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={className}
        aria-hidden="true"
      />
    );
  }
);
