import React, { useEffect, useRef, useState } from 'react';
import { GameEngine, HudSnapshot } from './game/gameEngine';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { InventoryModal } from './components/InventoryModal';
import { KingPanelModal } from './components/KingPanelModal';
import { SanctuaryModal } from './components/SanctuaryModal';
import { StorageModal } from './components/StorageModal';
import { TankHangarModal } from './components/TankHangarModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';

type ActiveModal = 'sanctuary' | 'build' | 'craft' | 'inventory' | 'pause' | 'map' | 'king' | 'era' | 'storage' | 'hangar' | null;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      (snap) => setHud(snap),
      (nextModal) => setModal(nextModal)
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startGame(false);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setModalOpen(modal !== null);
    if (modal !== 'storage') {
      engine.closeStorage();
    }
  }, [modal]);

  const closeModal = () => {
    setModal(null);
    const engine = engineRef.current;
    engine?.closeStorage();
    if (engine && engine.mode === 'paused') {
      engine.setMode('playing');
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1a241d]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block h-full w-full"
      />

      {/* Lightweight HD-2D Tilt-Shift Edge Softening + Warm Diorama Vignette (pure CSS, zero perf penalty) */}
      <div
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(16,18,14,0.48) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[6] h-14"
        style={{
          background:
            'linear-gradient(to bottom, rgba(32,38,28,0.34) 0%, rgba(32,38,28,0) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[6] h-16"
        style={{
          background:
            'linear-gradient(to top, rgba(28,24,18,0.42) 0%, rgba(28,24,18,0) 100%)',
        }}
      />

      {hud && hud.mode === 'title' && (
        <TitleScreen
          hasSave={hud.hasSave}
          onPlayNew={(seedText) => engineRef.current?.startGame(false, seedText)}
          onContinue={() => engineRef.current?.startGame(true)}
        />
      )}

      {hud && hud.mode !== 'title' && (
        <GameHud
          hud={hud}
          worldGen={engineRef.current?.worldGen ?? null}
          onTriggerAbility={() => engineRef.current?.triggerHeroAbility()}
          onTriggerInteract={() => engineRef.current?.triggerContextInteract()}
          onSoundHorn={() => engineRef.current?.soundKingHorn()}
          onSelectHotbar={(itemId) => engineRef.current?.selectHotbarItem(itemId)}
          onOpenModal={(m) => {
            if (m === 'pause') engineRef.current?.setMode('paused');
            setModal(m);
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud && (modal === 'king' || modal === 'era') && (
        <KingPanelModal
          hud={hud}
          initialTab={modal === 'era' ? 'eras' : 'oficios'}
          onClose={closeModal}
          onAssignJob={(id, job) => engineRef.current?.assignMichiJob(id, job)}
          onSwitchHero={(id) => engineRef.current?.switchHeroTo(id)}
          onHostFeast={() => engineRef.current?.hostKingdomFeast()}
          onSoundHorn={() => engineRef.current?.soundKingHorn()}
          onRecruitBanana={(count) => engineRef.current?.recruitBanana(count)}
          onCommandBananaArmy={(order) => engineRef.current?.commandBananaArmy(order)}
          onAdvanceEra={() => engineRef.current?.advanceKingdomEra()}
          onOpenBuild={() => setModal('build')}
          onOpenCraft={() => setModal('craft')}
          onOpenSanctuary={() => setModal('sanctuary')}
        />
      )}

      {hud && modal === 'sanctuary' && (
        <SanctuaryModal
          hud={hud}
          onClose={closeModal}
          onSummon={(defId) => engineRef.current?.summonMichi(defId)}
          onSwitchHero={(id) => engineRef.current?.switchHeroTo(id)}
          onAssignJob={(id, job) => engineRef.current?.assignMichiJob(id, job)}
          onTargetSingle={(id) =>
            engineRef.current?.selectCommandTarget({ scope: 'single', instanceId: id })
          }
        />
      )}

      {hud && modal === 'map' && engineRef.current && (
        <WorldMapModal
          worldGen={engineRef.current.worldGen}
          seedText={hud.seedText}
          heroX={hud.heroX}
          heroY={hud.heroY}
          exploredKeys={hud.exploredKeys}
          discoveredLandmarks={hud.discoveredLandmarks}
          clearedLandmarks={hud.clearedLandmarks}
          structures={hud.structurePositions}
          onClose={closeModal}
        />
      )}

      {hud && modal === 'storage' && hud.openStorage && (
        <StorageModal
          storage={hud.openStorage}
          backpack={hud.inventory}
          onClose={closeModal}
          onTake={(id, itemId, amt) => engineRef.current?.takeFromStorage(id, itemId, amt)}
          onTakeAll={(id) => engineRef.current?.takeAllFromStorage(id)}
          onPut={(id, itemId, amt) => engineRef.current?.putIntoStorage(id, itemId, amt)}
        />
      )}

      {hud && modal === 'hangar' && (
        <TankHangarModal
          hud={hud}
          onClose={closeModal}
          onAssemble={(kind) => engineRef.current?.assembleTank(kind)}
          onOpenCraft={() => setModal('craft')}
        />
      )}

      {hud && (modal === 'inventory' || modal === 'craft' || modal === 'build') && (
        <InventoryModal
          hud={hud}
          initialTab={
            modal === 'craft' ? 'crafteo' : modal === 'build' ? 'estructuras' : 'mochila'
          }
          onClose={closeModal}
          onSelectHotbar={(itemId) => engineRef.current?.selectHotbarItem(itemId)}
          onEatFood={(itemId) => engineRef.current?.eatFood(itemId)}
          onCraft={(id) => engineRef.current?.craft(id)}
          onCraftBulk={(id, times) => engineRef.current?.craftBulk(id, times)}
          onSelectBlueprint={(kind) => engineRef.current?.toggleBuildMode(kind)}
        />
      )}

      {hud && (modal === 'pause' || hud.mode === 'defeat') && (
        <GameModals
          modal={hud.mode === 'defeat' ? 'defeat' : 'pause'}
          hud={hud}
          onClose={closeModal}
          onSelectBlueprint={(kind) => engineRef.current?.toggleBuildMode(kind)}
          onCraft={(id) => engineRef.current?.craft(id)}
          onSave={() => engineRef.current?.saveKingdom()}
          onRestart={() => {
            setModal(null);
            engineRef.current?.initNewKingdom(true);
          }}
        />
      )}
    </main>
  );
}

export default App;
