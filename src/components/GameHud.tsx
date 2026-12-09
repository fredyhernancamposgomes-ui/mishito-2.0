import React from 'react';
import {
  Backpack,
  Crown,
  Drumstick,
  Heart,
  Megaphone,
  Moon,
  Pause,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getItemDef } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { isHotbarConsumable } from '../game/gameRules';
import { WorldGen } from '../game/worldGen';
import { getItemTierStyle, ItemIcon } from './GameArtIcons';
import { Minimap } from './Minimap';

interface GameHudProps {
  hud: HudSnapshot;
  worldGen: WorldGen | null;
  onTriggerAbility: () => void;
  onTriggerInteract: () => void;
  onSoundHorn: () => void;
  onSelectHotbar: (itemId: string) => void;
  onOpenModal: (modal: 'inventory' | 'pause' | 'map' | 'king') => void;
  onToggleMute: () => void;
}

const ARMOR_TIER_SHIELDS: Record<string, number> = {
  ninguna: 0,
  cuero: 3,
  hierro: 6,
  oro: 8,
  cristal: 10,
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  worldGen,
  onTriggerAbility,
  onTriggerInteract,
  onSoundHorn,
  onSelectHotbar,
  onOpenModal,
  onToggleMute,
}) => {
  // Classic 10-heart Minecraft survival health bar (supports full + half hearts!)
  const totalHearts = 10;
  const hpRatio = Math.max(0, Math.min(1, hud.health / Math.max(1, hud.maxHealth)));
  const halfHearts = Math.ceil(hpRatio * totalHearts * 2);
  const lowHp = hpRatio <= 0.25;

  // Classic Minecraft armor row directly above hearts (when wearing armor)
  const armorShields = ARMOR_TIER_SHIELDS[hud.buffs.armorTier] ?? 0;

  // Right-side 10-icon survival morale/sustenance bar (classic Minecraft hunger slot!)
  const moraleSlots = Math.round((Math.max(0, Math.min(100, hud.morale)) / 100) * 10);

  // Era/XP progress bar directly beneath hearts & morale (iconic Minecraft green/gold bar!)
  const eraProgress = Math.min(100, Math.max(8, (hud.era / 4) * 100));

  const isPilotingTank = Boolean(hud.activeTankKind);
  const activeAbilityCd = isPilotingTank ? hud.activeTankRamCd : hud.heroAbilityCd;
  const activeAbilityMaxCd = isPilotingTank ? 5 : hud.heroAbilityMaxCd;
  const abilityReady = activeAbilityCd <= 0.05;
  const cdPercent =
    activeAbilityMaxCd > 0
      ? Math.min(100, Math.max(0, (activeAbilityCd / activeAbilityMaxCd) * 100))
      : 0;
  const tankHpRatio =
    hud.activeTankMaxHp > 0
      ? Math.max(0, Math.min(1, hud.activeTankHp / hud.activeTankMaxHp))
      : 0;

  const foodTotal =
    (hud.inventory.pan ?? 0) +
    (hud.inventory.trigo ?? 0) +
    (hud.inventory.bayas ?? 0) +
    (hud.inventory.miel ?? 0) +
    (hud.inventory.pescado ?? 0) +
    (hud.inventory.queso ?? 0) +
    (hud.inventory.jugo_bayas ?? 0) +
    (hud.inventory.sopa_hongos ?? 0) +
    (hud.inventory.pastel_miel ?? 0);

  // Build exact 9-slot Minecraft hotbar array (always 9 visible recessed slots!)
  const hotbarSlots: Array<string | null> = Array.from({ length: 9 }, (_, i) => hud.hotbar[i] ?? null);
  if (hud.selectedItem && !hotbarSlots.includes(hud.selectedItem)) {
    const emptyIdx = hotbarSlots.findIndex((s) => s === null);
    hotbarSlots[emptyIdx >= 0 ? emptyIdx : 8] = hud.selectedItem;
  }

  const selectedDef = hud.selectedItem ? getItemDef(hud.selectedItem) : null;
  const selectedIsConsumable = Boolean(hud.selectedItem && isHotbarConsumable(hud.selectedItem));
  const selectedLabel = hud.selectedItem
    ? selectedIsConsumable
      ? `${selectedDef?.name ?? hud.selectedItem} · Clic der. para usar`
      : selectedDef?.name ?? hud.selectedItem
    : 'Mano Libre';

  // Shared classic Minecraft beveled stone-slot border styling
  const mcSlotBevel =
    'shadow-[inset_2px_2px_0_rgba(12,10,8,0.88),inset_-2px_-2px_0_rgba(122,112,98,0.38)]';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* TOP-LEFT: Ultra-clean King identity & 4 basic resources (hearts moved above hotbar like Minecraft!) */}
      <div className="absolute top-3 left-3.5 flex flex-col gap-1 max-w-[56vw]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#fbf1d6] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap">
          <Crown className="h-3.5 w-3.5 text-[#ffd166]" />
          <span>Rey {hud.heroName}</span>
          <span aria-hidden="true" className="text-[#b9a786]">·</span>
          <span className="text-[#f3dfb2]">Era {hud.eraRoman}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold text-[#f6ebd0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] tabular-nums">
          <span title="Madera" className="flex items-center gap-1">
            <ItemIcon itemId="madera" size={15} />
            {hud.inventory.madera ?? 0}
          </span>
          <span title="Piedra" className="flex items-center gap-1">
            <ItemIcon itemId="piedra" size={15} />
            {hud.inventory.piedra ?? 0}
          </span>
          <span title="Comida" className="flex items-center gap-1">
            <ItemIcon itemId="pan" size={15} />
            {foodTotal}
          </span>
          <span title="Lingotes de Hierro" className="flex items-center gap-1">
            <ItemIcon itemId="lingote" size={15} />
            {hud.inventory.lingote ?? 0}
          </span>
        </div>
      </div>

      {/* TOP-RIGHT: Zone Name, Clock, Mute/Pause & Minimap */}
      <div className="absolute top-3 right-3.5 flex flex-col items-end gap-1">
        <div
          className="max-w-[200px] truncate font-serif text-sm sm:text-base font-bold uppercase tracking-[0.1em] text-[#f7ecd0] text-right"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.92), 0 1px 0 #1f1912' }}
        >
          {hud.biomeName}
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#eee3c7] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] tabular-nums">
            {hud.isNight ? (
              <Moon className="h-3 w-3 text-[#9fd4ff]" />
            ) : (
              <Sun className="h-3 w-3 text-[#ffd166]" />
            )}
            Día {hud.day} · {hud.clock}
          </span>

          {hud.waveActive && (
            <span className="border-2 border-[#ff8066]/80 bg-[#4a1814]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#ffd2c7] tabular-nums">
              Oleada {hud.waveNumber} · {hud.enemiesAlive}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className={`flex h-7 w-7 items-center justify-center border-2 border-[#5b5348] bg-[#2a2520]/90 text-[#efe4cb] hover:border-[#f0e5cc] cursor-pointer ${mcSlotBevel}`}
          >
            {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('pause')}
            aria-label="Pausar juego"
            className={`flex h-7 w-7 items-center justify-center border-2 border-[#5b5348] bg-[#2a2520]/90 text-[#efe4cb] hover:border-[#f0e5cc] cursor-pointer ${mcSlotBevel}`}
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
        </div>

        {worldGen && (
          <div className="pointer-events-auto">
            <Minimap
              worldGen={worldGen}
              heroX={hud.heroX}
              heroY={hud.heroY}
              heroFacingX={hud.heroFacingX}
              heroFacingY={hud.heroFacingY}
              michis={hud.michiPositions}
              structures={hud.structurePositions}
              clearedLandmarks={hud.clearedLandmarks}
              onOpenWorldMap={() => onOpenModal('map')}
            />
          </div>
        )}
      </div>

      {/* BOTTOM-CENTER: Classic Minecraft Survival HUD Cluster */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto max-w-[98vw]">
        {/* Contextual Prompt & Toast */}
        {(hud.contextHint || hud.toast) && (
          <div className="flex flex-col items-center gap-1 mb-0.5">
            {hud.toast && (
              <div className="border-2 border-[#c9a968]/75 bg-[#1b1713]/92 px-3 py-1 text-xs font-semibold text-[#fdf2d6] shadow-lg">
                {hud.toast}
              </div>
            )}
            {hud.contextHint && (
              <button
                type="button"
                onClick={onTriggerInteract}
                className="border-2 border-[#9be6ff]/75 bg-[#121c21]/92 px-3 py-1 text-xs font-bold text-[#e5f8ff] shadow-lg hover:bg-[#1a2b33] cursor-pointer"
              >
                {hud.contextHint}
              </button>
            )}
          </div>
        )}

        {/* Build Mode Banner */}
        {hud.buildMode && (
          <div className="border-2 border-[#ffd166]/80 bg-[#251d12]/92 px-3 py-1 text-xs font-semibold text-[#ffe8a3] shadow-lg">
            Clic en el suelo para construir · Clic derecho o Esc para cancelar
          </div>
        )}

        {/* Floating Minecraft Item Nameplate */}
        <div
          className="text-[11px] font-bold tracking-wide text-[#fff7e2] leading-none"
          style={{ textShadow: '1px 1px 0 #14110e, 0 2px 6px rgba(0,0,0,0.95)' }}
        >
          {selectedLabel}
        </div>

        {/* Minecraft Survival Bars Row (aligned directly over the 9-slot hotbar!) */}
        <div className="flex flex-col gap-1 w-[368px] sm:w-[404px] max-w-[92vw]">
          {/* Armor shields row (only shown when wearing armor, just like Minecraft!) */}
          {armorShields > 0 && (
            <div className="flex items-center gap-[2px]" aria-label={`Armadura nivel ${hud.buffs.armorTier}`}>
              {Array.from({ length: 10 }).map((_, i) => (
                <Shield
                  key={i}
                  className={`h-3 w-3 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] ${
                    i < armorShields
                      ? 'fill-[#c7d3e3] text-[#222830]'
                      : 'fill-[#1e1b18]/65 text-[#141210]'
                  }`}
                  strokeWidth={2.2}
                />
              ))}
            </div>
          )}

          {/* Left: 10 Classic Hearts | Right: Tank Armor Bar OR 10 Morale/Sustenance Icons */}
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-[1.5px] ${lowHp ? 'animate-pulse' : ''}`}
              aria-label={`Salud ${hud.health} de ${hud.maxHealth}`}
            >
              {Array.from({ length: totalHearts }).map((_, i) => {
                const slotVal = halfHearts - i * 2;
                const full = slotVal >= 2;
                const half = slotVal === 1;
                return (
                  <Heart
                    key={i}
                    className={`h-3.5 w-3.5 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.95)] ${
                      full
                        ? 'fill-[#e63946] text-[#260b0e]'
                        : half
                          ? 'fill-[#ff858d] text-[#260b0e]'
                          : 'fill-[#231d1b]/75 text-[#141110]'
                    }`}
                    strokeWidth={2.2}
                  />
                );
              })}
            </div>

            {isPilotingTank ? (
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#ffe6a3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                <Shield className="h-3.5 w-3.5 text-[#f4c95d] shrink-0" />
                <div className="h-2.5 w-24 overflow-hidden border border-[#241c12] bg-[#1a1612]/90">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.round(tankHpRatio * 100)}%`,
                      backgroundColor: tankHpRatio > 0.35 ? '#f2c14e' : '#e85d5d',
                    }}
                  />
                </div>
                <span>{Math.ceil(hud.activeTankHp)}</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-[1.5px]"
                title={`Moral y sustento del Reino: ${hud.morale}%`}
                aria-label={`Moral ${hud.morale}%`}
              >
                {Array.from({ length: 10 }).map((_, i) => {
                  const filled = 9 - i < moraleSlots;
                  return (
                    <Drumstick
                      key={i}
                      className={`h-3.5 w-3.5 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.95)] ${
                        filled
                          ? 'fill-[#d98a3c] text-[#291709]'
                          : 'fill-[#231d1b]/75 text-[#141110]'
                      }`}
                      strokeWidth={2.1}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Classic Minecraft XP / Era Progress Strip */}
          <div className="relative flex items-center">
            <div className="h-[6px] w-full overflow-hidden border border-[#141210] bg-[#1c1a17]/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]">
              <div
                className="h-full bg-gradient-to-r from-[#5ec73a] via-[#80e84d] to-[#b5ff6b] transition-all duration-300"
                style={{ width: `${eraProgress}%` }}
              />
            </div>
            <span
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[6px] text-[10px] font-extrabold text-[#9cf75c] tabular-nums"
              style={{ textShadow: '1px 1px 0 #0d140a, -1px -1px 0 #0d140a, 1px -1px 0 #0d140a, -1px 1px 0 #0d140a' }}
            >
              {hud.era}
            </span>
          </div>
        </div>

        {/* Main Bottom Row: [Q][R] + [9-Slot Minecraft Hotbar] + [I][K] */}
        <div className="flex items-center gap-1.5">
          {/* Left Michi Actions (Q Poder, R Reunir) in matching beveled stone slots */}
          <div className="flex items-center gap-1 border-2 border-[#4d463d] bg-[#26221e]/94 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
            <button
              type="button"
              onClick={onTriggerAbility}
              title={
                isPilotingTank
                  ? 'Embestida Blindada (Q)'
                  : `${hud.heroAbilityName}: ${hud.heroAbilityDesc} (Q)`
              }
              aria-label={isPilotingTank ? 'Usar Embestida Blindada' : `Usar habilidad ${hud.heroAbilityName}`}
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center overflow-hidden border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.heroAbilityActive && !isPilotingTank
                  ? 'border-[#f8f3e3] bg-[#4a391e]'
                  : abilityReady
                    ? 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
                    : 'border-[#2e2923] bg-[#1e1b18]'
              }`}
            >
              {!abilityReady && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/65"
                  style={{ height: `${cdPercent}%` }}
                />
              )}
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">Q</span>
              {isPilotingTank ? (
                <Shield className="h-4 w-4 text-[#ffd166] relative z-10" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#ffd166] relative z-10" />
              )}
              <span className="text-[7.5px] font-bold text-[#f3e8ce] relative z-10 leading-none mt-0.5">
                {abilityReady ? (isPilotingTank ? 'Embiste' : 'Poder') : `${activeAbilityCd.toFixed(0)}s`}
              </span>
            </button>

            <button
              type="button"
              onClick={onSoundHorn}
              title={hud.hornRallied ? 'Soltar michis a sus oficios (R)' : 'Reunir michis junto al Rey (R)'}
              aria-label="Reunir o soltar michis"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.hornRallied
                  ? 'border-[#f8f3e3] bg-[#4f3a18]'
                  : 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">R</span>
              <Megaphone className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#f3e8ce] leading-none mt-0.5">
                {hud.hornRallied ? 'Soltar' : 'Reunir'}
              </span>
            </button>
          </div>

          {/* Iconic 9-Slot Minecraft Beveled Hotbar (Keys 1–9) */}
          <div
            className="flex items-center border-2 border-[#5b5349] bg-[#2a2520]/95 p-[3px] shadow-[0_8px_24px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.12)]"
            role="toolbar"
            aria-label="Barra rápida estilo Minecraft"
          >
            {hotbarSlots.map((slotItem, idx) => {
              const isEmpty = slotItem === null;
              const itemId = slotItem ?? '';
              const selected = !isEmpty && hud.selectedItem === itemId;
              const item = itemId ? getItemDef(itemId) : null;
              const qty = itemId ? hud.inventory[itemId] ?? 0 : 0;
              const showCount = Boolean(itemId && (isHotbarConsumable(itemId) || qty > 1));
              const tier = itemId ? getItemTierStyle(itemId) : null;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectHotbar(isEmpty ? '' : itemId)}
                  title={
                    isEmpty
                      ? `Ranura ${idx + 1} vacía`
                      : `${item?.name ?? 'Mano Libre'} (${idx + 1})${
                          isHotbarConsumable(itemId) ? ' · Clic otra vez o clic der. para usar' : ''
                        }`
                  }
                  className={`relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center transition-transform cursor-pointer shrink-0 ${
                    selected
                      ? 'z-10 scale-[1.07] border-[3px] border-[#f8f3e3] bg-[#4a4136] shadow-[0_0_0_1px_#12100e,inset_0_0_10px_rgba(255,236,178,0.26)]'
                      : `border border-[#3d3730] bg-[#211d19] hover:bg-[#2c2721] ${mcSlotBevel}`
                  }`}
                >
                  {/* Subtle slot index 1–9 */}
                  <span
                    className={`absolute top-[2px] left-[3px] text-[8px] font-mono font-bold leading-none ${
                      selected ? 'text-[#fff3cc]' : 'text-[#8c806f]'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {/* Subtle tier dot for crafted tools/weapons */}
                  {tier && itemId && !isHotbarConsumable(itemId) && (
                    <span
                      className="absolute top-[3px] right-[3px] h-1.5 w-1.5 opacity-85"
                      style={{ backgroundColor: tier.corner }}
                    />
                  )}

                  {/* Item artwork */}
                  {!isEmpty && <ItemIcon itemId={itemId} size={26} />}

                  {/* Classic Minecraft stack counter bottom-right */}
                  {showCount && (
                    <span
                      className="absolute right-[3px] bottom-[1px] text-[10px] font-extrabold text-[#ffffff] leading-none tabular-nums"
                      style={{ textShadow: '1px 1px 0 #12100e, -1px 0 0 #12100e' }}
                    >
                      {qty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Menus (I Mochila/Crafteo, K Reino) in matching beveled stone slots */}
          <div className="flex items-center gap-1 border-2 border-[#4d463d] bg-[#26221e]/94 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
            <button
              type="button"
              onClick={() => onOpenModal('inventory')}
              title="Mochila, Crafteo y Estructuras (I / B / C)"
              aria-label="Abrir Mochila, Crafteo y Estructuras"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.buildMode
                  ? 'border-[#f8f3e3] bg-[#4a391e]'
                  : 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">I</span>
              <Backpack className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#f3e8ce] leading-none mt-0.5">Mochila</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('king')}
              title="Reino: Oficios, Ejército Banana, Eras y Santuario (K)"
              aria-label="Abrir Reino"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 border-[#8c6e35] bg-[#3d2e17] hover:border-[#ffe599] transition cursor-pointer shrink-0 ${mcSlotBevel}`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#ffe6a3]">K</span>
              <Crown className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#fff3d1] leading-none mt-0.5">Reino</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
