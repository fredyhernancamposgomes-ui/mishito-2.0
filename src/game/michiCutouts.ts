import { chromaKeyImageData } from './chromaKey';
import giroUrl from '../assets/images/michi_giro_real_1796678169555.jpg';
import refunfunioUrl from '../assets/images/michi_refunfunio_real_1796678171106.jpg';
import licenciadoUrl from '../assets/images/michi_licenciado_real_1796678171170.jpg';
import panaderoUrl from '../assets/images/michi_panadero_real_1796678172213.jpg';
import ehUrl from '../assets/images/michi_eh_real_1796678174989.jpg';
import chillidoUrl from '../assets/images/michi_chillido_real_1796678174343.jpg';
import floppaUrl from '../assets/images/michi_floppa_real_1796681642863.jpg';
import bingusUrl from '../assets/images/michi_bingus_real_1796681643904.jpg';
import ensaladitaUrl from '../assets/images/michi_ensaladita_real_1796681644457.jpg';
import popUrl from '../assets/images/michi_pop_real_1796681644998.jpg';
import bongoUrl from '../assets/images/michi_bongo_real_1796681646765.jpg';
import pusheenUrl from '../assets/images/michi_pusheen_real_1796681647844.jpg';
import estironUrl from '../assets/images/michi_estiron_real_1796682719866.jpg';
import nyamUrl from '../assets/images/michi_nyam_real_1796682721973.jpg';
import teclitasUrl from '../assets/images/michi_teclitas_real_1796682723373.jpg';
import delTechoUrl from '../assets/images/michi_deltecho_real_1796682722230.jpg';
import michiBananaUrl from '../assets/images/michi_banana_real_1796730386115.jpg';

export interface MichiCutoutAsset {
  canvas: HTMLCanvasElement;
  aspect: number; // width / height of trimmed cutout
}

export const PHOTO_MICHI_SOURCES: Record<string, string> = {
  giro: giroUrl,
  refunfunio: refunfunioUrl,
  licenciado_miau: licenciadoUrl,
  panadero: panaderoUrl,
  eh: ehUrl,
  chillido: chillidoUrl,
  floppa: floppaUrl,
  bingus: bingusUrl,
  ensaladita: ensaladitaUrl,
  pop: popUrl,
  bongo: bongoUrl,
  pusheencito: pusheenUrl,
  estiron: estironUrl,
  nyam: nyamUrl,
  teclitas: teclitasUrl,
  del_techo: delTechoUrl,
  michi_banana: michiBananaUrl,
};

export const PHOTO_MICHI_IDS: string[] = Object.keys(PHOTO_MICHI_SOURCES);

const cutoutCache = new Map<string, MichiCutoutAsset>();
const loadingSet = new Set<string>();
const readyListeners = new Set<() => void>();

export function isPhotoCutoutMichi(defId: string): boolean {
  return Object.prototype.hasOwnProperty.call(PHOTO_MICHI_SOURCES, defId);
}

export function onMichiCutoutsReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

function notifyListeners(): void {
  for (const fn of readyListeners) {
    try {
      fn();
    } catch {
      // Ignore individual subscriber errors
    }
  }
}

function buildCutoutFromImage(img: HTMLImageElement): MichiCutoutAsset | null {
  if (typeof document === 'undefined') return null;

  // Work at 320px square for ultra-fast load (<3ms per cat) & razor-sharp edges
  const workSize = 320;
  const work = document.createElement('canvas');
  work.width = workSize;
  work.height = workSize;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;

  wctx.drawImage(img, 0, 0, workSize, workSize);
  const imgData = wctx.getImageData(0, 0, workSize, workSize);
  const bounds = chromaKeyImageData(imgData.data, workSize, workSize);
  if (bounds.opaqueCount < 100) return null;
  wctx.putImageData(imgData, 0, 0);

  const pad = 4;
  const sx = Math.max(0, bounds.minX - pad);
  const sy = Math.max(0, bounds.minY - pad);
  const sw = Math.min(workSize - sx, bounds.maxX - bounds.minX + 1 + pad * 2);
  const sh = Math.min(workSize - sy, bounds.maxY - bounds.minY + 1 + pad * 2);

  // Produce trimmed cutout canvas (144px high: crisp 3x supersampling at zero runtime blur cost)
  const targetH = Math.min(144, sh);
  const targetW = Math.max(1, Math.round((sw / sh) * targetH));
  const margin = 4;
  const out = document.createElement('canvas');
  out.width = targetW + margin * 2;
  out.height = targetH + margin * 2;
  const octx = out.getContext('2d');
  if (!octx) return null;

  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  // Pre-bake subtle grounding photographic edge shadow ONCE at load time!
  octx.shadowColor = 'rgba(16, 14, 12, 0.55)';
  octx.shadowBlur = 3.5;
  octx.shadowOffsetY = 1.5;
  octx.drawImage(work, sx, sy, sw, sh, margin, margin, targetW, targetH);

  return {
    canvas: out,
    aspect: out.width / out.height,
  };
}

function ensureCutoutLoaded(defId: string): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  if (cutoutCache.has(defId) || loadingSet.has(defId)) return;
  const src = PHOTO_MICHI_SOURCES[defId];
  if (!src) return;

  loadingSet.add(defId);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const asset = buildCutoutFromImage(img);
      if (asset) {
        cutoutCache.set(defId, asset);
        notifyListeners();
      }
    } finally {
      loadingSet.delete(defId);
    }
  };
  img.onerror = () => {
    loadingSet.delete(defId);
  };
  img.src = src;
}

export function preloadAllMichiCutouts(): void {
  for (const id of PHOTO_MICHI_IDS) {
    ensureCutoutLoaded(id);
  }
}

export function getMichiCutout(defId: string): MichiCutoutAsset | null {
  if (!isPhotoCutoutMichi(defId)) return null;
  const cached = cutoutCache.get(defId);
  if (cached) return cached;
  ensureCutoutLoaded(defId);
  return null;
}

// Kick off background preload immediately in browser environments
if (typeof window !== 'undefined') {
  preloadAllMichiCutouts();
}
