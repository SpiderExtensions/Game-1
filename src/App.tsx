import { useEffect, useRef, useState } from 'react';
import { ActiveModal, GameHUD } from './components/GameHUD';
import { Modals } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/GameEngine';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new GameEngine(
      mount,
      (snapshot) => {
        setHud(snapshot);
      },
      autostart,
    );

    engineRef.current = engine;
    setHasSave(engine.hasExistingSave());
    setHud(engine.getHudSnapshot());

    const onModalShortcuts = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (engine.getHudSnapshot().phase !== 'playing') return;
      if (e.code === 'KeyU') {
        setActiveModal((m) => (m === 'upgrades' ? 'none' : 'upgrades'));
      } else if (e.code === 'KeyJ') {
        setActiveModal((m) => (m === 'quests' ? 'none' : 'quests'));
      } else if (e.code === 'KeyG' || e.code === 'Tab') {
        e.preventDefault();
        setActiveModal((m) => (m === 'map' ? 'none' : 'map'));
      }
    };

    window.addEventListener('keydown', onModalShortcuts);
    return () => {
      window.removeEventListener('keydown', onModalShortcuts);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const phase = hud?.phase ?? 'title';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#17231e]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          onStart={(fresh) => {
            setActiveModal('none');
            engineRef.current?.startGame(fresh);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && phase === 'playing' && (
        <GameHUD
          hud={hud}
          activeModal={activeModal}
          onOpenModal={(m) => setActiveModal(m)}
          onSelectTool={(t) => engineRef.current?.setTool(t)}
          onSelectSpecies={(s) => engineRef.current?.selectSpecies(s)}
          onAction={() => engineRef.current?.triggerAction()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => {
            setActiveModal('none');
            engineRef.current?.setPhase('paused');
          }}
          onRotateCamera={(dir) => engineRef.current?.rotateCamera(dir)}
          onJoystick={(dx, dz) => engineRef.current?.setJoystick(dx, dz)}
        />
      )}

      {/* Modals: Pause, Victory, Upgrades, Quests/Almanac, Island Map */}
      {hud && (
        <Modals
          hud={hud}
          activeModal={activeModal}
          onCloseModal={() => setActiveModal('none')}
          onBuyUpgrade={(id) => engineRef.current?.buyUpgrade(id)}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onFastTravel={(island) => engineRef.current?.fastTravel(island)}
          onResume={() => engineRef.current?.setPhase('playing')}
          onSaveNow={() => engineRef.current?.saveProgressNow()}
          onRestart={() => {
            setActiveModal('none');
            engineRef.current?.startGame(true);
            setHasSave(false);
          }}
          onReturnTitle={() => {
            setActiveModal('none');
            setHasSave(engineRef.current?.hasExistingSave() ?? false);
            engineRef.current?.setPhase('title');
          }}
        />
      )}
    </main>
  );
}
