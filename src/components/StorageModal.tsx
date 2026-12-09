import React from 'react';
import { Archive, ArrowDownToLine, PackageOpen, X } from 'lucide-react';
import { getItemDef } from '../game/gameData';
import { HudStorageView } from '../game/gameEngine';
import { ItemIcon } from './GameArtIcons';

interface StorageModalProps {
  storage: HudStorageView;
  backpack: Record<string, number>;
  onClose: () => void;
  onTake: (structureId: string, itemId: string, amount: number) => void;
  onTakeAll: (structureId: string) => void;
  onPut: (structureId: string, itemId: string, amount: number) => void;
}

const CHEST_SLOT_COUNT = 18;
const BACKPACK_SLOT_COUNT = 18;

export const StorageModal: React.FC<StorageModalProps> = ({
  storage,
  backpack,
  onClose,
  onTake,
  onTakeAll,
  onPut,
}) => {
  const chestEntries = Object.entries(storage.items).filter(([, qty]) => qty > 0);
  const backpackEntries = Object.entries(backpack).filter(([, qty]) => qty > 0);
  const pct = Math.min(100, Math.round((storage.used / Math.max(1, storage.capacity)) * 100));

  const chestSlots = Array.from({ length: Math.max(CHEST_SLOT_COUNT, chestEntries.length) }, (_, idx) => {
    const entry = chestEntries[idx];
    return entry ? { itemId: entry[0], qty: entry[1] } : null;
  });

  const backpackSlots = Array.from(
    { length: Math.max(BACKPACK_SLOT_COUNT, backpackEntries.length) },
    (_, idx) => {
      const entry = backpackEntries[idx];
      return entry ? { itemId: entry[0], qty: entry[1] } : null;
    }
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#a87c45] bg-[#231a12]/98 text-[#f7eedc] shadow-[0_24px_60px_rgba(0,0,0,0.68)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#5e4326] bg-gradient-to-r from-[#3a2818] via-[#2e2014] to-[#261b11] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d6a354]/60 bg-[#4b331b] text-[#ffd166]">
              <PackageOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#fff2d6]">
                {storage.name}
              </h2>
              <div className="mt-0.5 flex items-center gap-2.5 text-xs text-[#cbb896]">
                <span>
                  {storage.used}/{storage.capacity} ítems ({pct}%)
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#150f0a]">
                  <div
                    className="h-full bg-gradient-to-r from-[#e0a94a] to-[#ffd166] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onTakeAll(storage.id)}
              disabled={chestEntries.length === 0}
              className="flex items-center gap-1.5 rounded-lg border border-[#d6a354]/60 bg-[#4e361b] px-3 py-1.5 text-xs font-bold text-[#ffe599] transition hover:bg-[#614321] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Recoger todo
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar cofre"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#5e4326] bg-[#2a1e14] text-[#cbb896] transition hover:border-[#a87c45] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
          {/* Chest Grid */}
          <section>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[#e4c287]">
                Interior del Cofre
              </span>
              <span className="text-[#a89578]">
                Clic: sacar 1 · Shift+Clic: sacar pila
              </span>
            </div>

            {chestEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#5a4228] bg-[#1a130d] px-4 py-6 text-center text-xs text-[#9e8a6c]">
                Este cofre está vacío. Tus michis depositarán aquí la madera, piedra y cosechas que recolecten, o puedes guardar ítems desde tu mochila abajo.
              </div>
            ) : (
              <div className="grid grid-cols-6 gap-2">
                {chestSlots.map((slot, idx) => {
                  if (!slot) {
                    return (
                      <div
                        key={`empty-chest-${idx}`}
                        className="h-[74px] rounded-lg border border-[#3d2d1d]/80 bg-[#17110b]/85 shadow-inner"
                      />
                    );
                  }
                  const def = getItemDef(slot.itemId);
                  const label = def?.short ?? def?.name ?? slot.itemId;
                  return (
                    <button
                      key={`chest-${slot.itemId}`}
                      type="button"
                      title={`${def?.name ?? slot.itemId} (x${slot.qty}) — Clic para sacar 1, Shift+Clic para sacar todos`}
                      onClick={(e) => onTake(storage.id, slot.itemId, e.shiftKey ? slot.qty : 1)}
                      className="group relative flex h-[74px] flex-col items-center justify-center gap-1 rounded-lg border border-[#6e502d] bg-[#2a1f15] p-1.5 transition hover:border-[#ffd166] hover:bg-[#38291b]"
                    >
                      <ItemIcon itemId={slot.itemId} size={36} />
                      <span className="w-full truncate text-center text-[10px] font-semibold leading-tight text-[#eadac0]">
                        {label}
                      </span>
                      <span className="absolute right-1 top-1 rounded bg-[#140e09]/90 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#ffd166]">
                        {slot.qty}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Divider */}
          <div className="border-t border-[#4b3620]" />

          {/* King's Backpack Grid */}
          <section>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#b7c79b]">
                <Archive className="h-3.5 w-3.5" />
                Mochila del Rey
              </span>
              <span className="text-[#a89578]">
                Clic: guardar 1 · Shift+Clic: guardar pila
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {backpackSlots.map((slot, idx) => {
                if (!slot) {
                  return (
                    <div
                      key={`empty-bag-${idx}`}
                      className="h-[74px] rounded-lg border border-[#34271a]/75 bg-[#15100b]/75 shadow-inner"
                    />
                  );
                }
                const def = getItemDef(slot.itemId);
                const label = def?.short ?? def?.name ?? slot.itemId;
                return (
                  <button
                    key={`bag-${slot.itemId}`}
                    type="button"
                    title={`${def?.name ?? slot.itemId} (x${slot.qty}) — Clic para guardar 1, Shift+Clic para guardar todos`}
                    onClick={(e) => onPut(storage.id, slot.itemId, e.shiftKey ? slot.qty : 1)}
                    className="group relative flex h-[74px] flex-col items-center justify-center gap-1 rounded-lg border border-[#4c4230] bg-[#1f1a14] p-1.5 transition hover:border-[#9bd95a] hover:bg-[#2a241b]"
                  >
                    <ItemIcon itemId={slot.itemId} size={36} />
                    <span className="w-full truncate text-center text-[10px] font-semibold leading-tight text-[#dfd7c6]">
                      {label}
                    </span>
                    <span className="absolute right-1 top-1 rounded bg-[#12100c]/90 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#b5f279]">
                      {slot.qty}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
