import React, { useState } from 'react';
import { Dices, Play, RotateCcw } from 'lucide-react';
import { randomSeedText } from '../game/worldGen';

interface TitleScreenProps {
  hasSave: boolean;
  onPlayNew: (seedText?: string) => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ hasSave, onPlayNew, onContinue }) => {
  const [seedInput, setSeedInput] = useState('');

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between py-12 px-6 pointer-events-none">
      {/* Top wordmark floating cleanly over the live HD-2D diorama */}
      <div
        className="mt-2 flex flex-col items-center rounded-2xl px-8 py-4 text-center"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(16, 20, 16, 0.56) 0%, rgba(16, 20, 16, 0) 76%)',
        }}
      >
        <span className="font-serif text-[11px] uppercase tracking-[0.34em] text-[#f3e3b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
          Mundo Infinito por Semillas · Colonia Autónoma
        </span>
        <h1
          className="mt-1 font-serif text-5xl sm:text-7xl font-extrabold tracking-[0.06em] text-[#fdf4dc]"
          style={{
            textShadow:
              '0 3px 0 #3f2b16, 0 6px 18px rgba(10,14,10,0.92), 0 0 28px rgba(255,205,112,0.32)',
          }}
        >
          MICHI MUNDO
        </h1>
        <p className="mt-2 max-w-md text-sm sm:text-base font-semibold text-[#f8f0dc] drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)]">
          Comandá tu manada de 16 michis meme: recolectan, construyen y exploran un mundo infinito en vivo.
        </p>
      </div>

      {/* Bottom primary action anchored cleanly so the center diorama remains unobstructed */}
      <div className="mb-4 flex flex-col items-center gap-3 pointer-events-auto">
        {/* Compact Minecraft-style seed input for infinite world generation */}
        <div className="flex items-center gap-1.5 rounded-lg border border-[#d4ae66]/65 bg-[#1b1611]/88 px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#e8cf94]">Semilla</span>
          <input
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            maxLength={24}
            placeholder="Ej: BANANA-777 (opcional)"
            aria-label="Semilla del mundo"
            className="w-44 bg-transparent px-1.5 text-xs font-semibold text-[#fff4dc] placeholder:text-[#a89a7e] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSeedInput(randomSeedText())}
            title="Generar semilla aleatoria"
            aria-label="Generar semilla aleatoria"
            className="flex h-6 w-6 items-center justify-center rounded border border-[#5a4a33] bg-[#2c2319] text-[#ffd166] transition hover:bg-[#3d3123] cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="flex items-center gap-2 rounded-lg border-2 border-[#e6bd6b] bg-[#2a2118]/92 px-7 py-3 text-base font-bold text-[#fff4d4] shadow-[0_6px_22px_rgba(0,0,0,0.65)] transition hover:bg-[#3a2d20] hover:border-[#ffe099] active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current text-[#ffd166]" />
              Continuar Reino
            </button>
          )}
          <button
            type="button"
            onClick={() => onPlayNew(seedInput)}
            className="flex items-center gap-2 rounded-lg border-2 border-[#f1ca74] bg-gradient-to-b from-[#d99b38] to-[#a96920] px-8 py-3 text-base font-extrabold tracking-wide text-[#1d140a] shadow-[0_6px_24px_rgba(0,0,0,0.7)] transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            {hasSave ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
            {hasSave ? 'Nuevo Reino' : 'Jugar'}
          </button>
        </div>

        <p className="text-xs font-medium tracking-wide text-[#e8dfca]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
          WASD mover · Clic atacar · Q habilidad · 1-4 órdenes · E interactuar / acariciar
        </p>
      </div>
    </div>
  );
};
