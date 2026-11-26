import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Compass, Hammer, Pause, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { ISLANDS, PLANT_SPECIES } from '../game/logic';
import { HudSnapshot, PlantSpeciesId, ToolMode } from '../game/types';
import {
  CanIcon,
  DewIcon,
  MoonWeatherIcon,
  RainWeatherIcon,
  SeedIcon,
  ShardIcon,
  ShearsIcon,
  SprinklerIcon,
  SunWeatherIcon,
} from './GameIcons';

export type ActiveModal = 'none' | 'upgrades' | 'quests' | 'map';

interface GameHUDProps {
  hud: HudSnapshot;
  activeModal: ActiveModal;
  onOpenModal: (m: ActiveModal) => void;
  onSelectTool: (tool: ToolMode) => void;
  onSelectSpecies: (id: PlantSpeciesId) => void;
  onAction: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRotateCamera: (dir: 1 | -1) => void;
  onJoystick: (dx: number, dz: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  activeModal,
  onOpenModal,
  onSelectTool,
  onSelectSpecies,
  onAction,
  onToggleMute,
  onPause,
  onRotateCamera,
  onJoystick,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [ghostEnergy, setGhostEnergy] = useState(hud.energy);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyActiveRef = useRef(false);

  useEffect(() => {
    const id = window.setTimeout(() => setGhostEnergy(hud.energy), 220);
    return () => clearTimeout(id);
  }, [hud.energy]);

  const energyPct = Math.max(0, Math.min(100, Math.round((hud.energy / hud.maxEnergy) * 100)));
  const ghostPct = Math.max(energyPct, Math.min(100, Math.round((ghostEnergy / hud.maxEnergy) * 100)));

  const weatherLabel =
    hud.weather === 'rain'
      ? 'Gentle Rain'
      : hud.isNight
      ? 'Starlight Night'
      : 'Sunlit Day';

  const handleJoyPointer = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    const dx = Math.max(-1, Math.min(1, (clientX - cx) / maxR));
    const dz = Math.max(-1, Math.min(1, (clientY - cy) / maxR));
    onJoystick(dx, dz);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 w-full">
        {/* Top-Left: Resources, Energy & Combo */}
        <div className="flex flex-col gap-1.5 pointer-events-auto min-w-0">
          <div className="hud-panel rounded-xl px-2.5 sm:px-3.5 py-2 flex items-center gap-2.5 sm:gap-4">
            <div className="flex items-center gap-1 sm:gap-1.5" title="Dewdrops">
              <DewIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div>
                <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#b7c6bc]">Dew</div>
                <div className="font-mono-num text-sm sm:text-base font-semibold leading-none text-[#f7f2e4]">
                  {Math.round(hud.dew)}
                </div>
              </div>
            </div>

            <div className="h-5 sm:h-6 w-px bg-[#d4e0c6]/15" />

            <div className="flex items-center gap-1 sm:gap-1.5" title="Light Shards">
              <ShardIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div>
                <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#b7c6bc]">Shards</div>
                <div className="font-mono-num text-sm sm:text-base font-semibold leading-none text-[#ffe28a]">
                  {Math.round(hud.lightShards)}
                </div>
              </div>
            </div>

            <div className="h-5 sm:h-6 w-px bg-[#d4e0c6]/15" />

            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#b7c6bc]">Bloom</div>
              <div className="font-mono-num text-sm sm:text-base font-semibold leading-none text-[#8be69a]">
                {hud.restorationPercent}%
              </div>
            </div>
          </div>

          {/* Energy Meter */}
          <div className="hud-panel rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 w-44 sm:w-64">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1">
              <span className="uppercase tracking-wider text-[#b7c6bc]">Energy</span>
              <span className="font-mono-num text-[#f5f1e6]">
                {hud.energy} / {hud.maxEnergy}
              </span>
            </div>
            <div className="relative h-2 w-full rounded-full bg-[#121a15] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#e8cf7a]/45 transition-all duration-300"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-[#7be08b] transition-all duration-100"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          {/* Active Combo Badge */}
          {hud.comboCount >= 2 && (
            <div className="hud-panel rounded-xl px-3 py-1.5 self-start flex items-center gap-2 border-[#ffd966]/40">
              <span className="font-display text-base sm:text-lg font-bold text-[#ffd966] font-mono-num leading-none">
                x{hud.comboMultiplier.toFixed(2).replace(/\.00$/, '')}
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-[#f5f1e6] whitespace-nowrap">
                Combo ({hud.comboCount})
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Atmosphere, Island & Utility Buttons */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto shrink-0">
          <div className="flex flex-wrap justify-end items-center gap-1 sm:gap-1.5 max-w-[168px] sm:max-w-none">
            {/* Island & Weather Readout */}
            <div className="hidden sm:flex hud-panel rounded-xl px-3.5 py-2 items-center gap-2.5 mr-1">
              {hud.weather === 'rain' ? (
                <RainWeatherIcon className="w-5 h-5 shrink-0" />
              ) : hud.isNight ? (
                <MoonWeatherIcon className="w-5 h-5 shrink-0" />
              ) : (
                <SunWeatherIcon className="w-5 h-5 shrink-0" />
              )}
              <div className="text-right">
                <div className="text-xs font-semibold text-[#f5f1e6] leading-tight whitespace-nowrap">
                  {ISLANDS[hud.currentIsland].name}
                </div>
                <div className="text-[11px] text-[#b7c6bc] leading-tight whitespace-nowrap">
                  {weatherLabel}
                </div>
              </div>
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Upgrades Workshop"
              title="Upgrades Workshop (U)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenModal(activeModal === 'upgrades' ? 'none' : 'upgrades');
              }}
              className={`hud-panel w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'upgrades' ? 'bg-[#5ec272] text-[#112016]' : 'hover:bg-[#2a3b32] text-[#f5f1e6]'
              }`}
            >
              <Hammer className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Quests and Seed Almanac"
              title="Quests & Almanac (J)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenModal(activeModal === 'quests' ? 'none' : 'quests');
              }}
              className={`hud-panel w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'quests' ? 'bg-[#5ec272] text-[#112016]' : 'hover:bg-[#2a3b32] text-[#f5f1e6]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Island Map"
              title="Island Map (G)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenModal(activeModal === 'map' ? 'none' : 'map');
              }}
              className={`hud-panel w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'map' ? 'bg-[#5ec272] text-[#112016]' : 'hover:bg-[#2a3b32] text-[#f5f1e6]'
              }`}
            >
              <Compass className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
              title="Mute / Unmute (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="hud-panel w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer hover:bg-[#2a3b32] text-[#f5f1e6]"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game"
              title="Pause (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="hud-panel w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer hover:bg-[#2a3b32] text-[#f5f1e6]"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Camera Rotate Mini Buttons */}
          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Rotate Camera Left"
              title="Rotate Left (Q)"
              onClick={(e) => {
                e.currentTarget.blur();
                onRotateCamera(1);
              }}
              className="hud-panel px-2.5 py-1.5 rounded-lg text-xs text-[#d6e0d4] hover:bg-[#2a3b32] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Q</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Rotate Camera Right"
              title="Rotate Right (E)"
              onClick={(e) => {
                e.currentTarget.blur();
                onRotateCamera(-1);
              }}
              className="hud-panel px-2.5 py-1.5 rounded-lg text-xs text-[#d6e0d4] hover:bg-[#2a3b32] flex items-center gap-1 cursor-pointer"
            >
              <span>E</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification Banner (top center, transient, non-blocking) */}
      {hud.toastMessage && (
        <div className="fixed top-36 sm:top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="hud-parchment rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap max-w-[90vw] truncate">
            {hud.toastMessage}
          </div>
        </div>
      )}

      {/* Bottom Area: Tutorial/Context + Collapsible Satchel Dock + Mobile Controls */}
      <div className="flex flex-col gap-2.5 items-center w-full">
        {/* Contextual Prompt / Active Tutorial */}
        {(hud.contextPrompt || hud.tutorialStep) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {hud.contextPrompt ? (
              <div className="hud-panel rounded-xl px-4 py-2 flex items-center gap-3">
                <span className="text-xs md:text-sm font-medium text-[#f5f1e6]">
                  {hud.contextPrompt}
                </span>
                {hud.contextActionLabel && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onAction();
                    }}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#ffd966] hover:bg-[#ffe58f] text-[#1a241b] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {hud.contextActionLabel} [Space]
                  </button>
                )}
              </div>
            ) : hud.tutorialStep ? (
              <div className="hud-panel rounded-xl px-4 py-2 max-w-md text-center">
                <div className="text-[11px] uppercase tracking-wider text-[#9ee3a9] font-semibold">
                  {hud.tutorialStep.title}
                </div>
                <div className="text-xs text-[#e5e2d5]">{hud.tutorialStep.instruction}</div>
              </div>
            ) : null}
          </div>
        )}

        {/* Mobile Touch Controls (Thumbpad + Action) */}
        <div className="flex md:hidden w-full items-end justify-between px-1 pb-1 pointer-events-auto">
          <div
            ref={joyRef}
            aria-label="Movement Pad"
            onPointerDown={(e) => {
              joyActiveRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              handleJoyPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyActiveRef.current) handleJoyPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              joyActiveRef.current = false;
              onJoystick(0, 0);
            }}
            onPointerCancel={() => {
              joyActiveRef.current = false;
              onJoystick(0, 0);
            }}
            className="w-24 h-24 rounded-full hud-panel flex items-center justify-center relative touch-none"
          >
            <div className="w-9 h-9 rounded-full bg-[#e6dec8]/30 border border-[#e6dec8]/50" />
          </div>

          <button
            type="button"
            aria-label="Garden Action"
            onClick={onAction}
            className="w-16 h-16 rounded-full bg-[#63c276] active:scale-95 text-[#112016] font-semibold text-sm shadow-lg border-2 border-[#e6dec8]/40 cursor-pointer"
          >
            Act
          </button>
        </div>

        {/* Collapsible Gardener's Satchel Bottom Dock */}
        <div className="flex flex-col items-center pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={dockCollapsed ? 'Show Satchel' : 'Hide Satchel'}
            onClick={(e) => {
              e.currentTarget.blur();
              setDockCollapsed((v) => !v);
            }}
            className="hud-panel px-3 py-0.5 rounded-t-lg text-[11px] text-[#cad6cb] hover:text-white flex items-center gap-1 cursor-pointer border-b-0"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Satchel' : 'Hide'}</span>
          </button>

          {!dockCollapsed && (
            <div className="hud-panel rounded-2xl px-2 sm:px-3 py-1.5 sm:py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-[95vw]">
              {/* 4 Core Tools */}
              <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectTool('tend');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hud.activeTool === 'tend'
                      ? 'bg-[#63c276] text-[#102016]'
                      : 'bg-[#212f27] hover:bg-[#2c3d33] text-[#e5e2d5]'
                  }`}
                >
                  <CanIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>1 Water</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectTool('plant');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hud.activeTool === 'plant'
                      ? 'bg-[#63c276] text-[#102016]'
                      : 'bg-[#212f27] hover:bg-[#2c3d33] text-[#e5e2d5]'
                  }`}
                >
                  <SeedIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>2 Plant</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectTool('clear');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hud.activeTool === 'clear'
                      ? 'bg-[#63c276] text-[#102016]'
                      : 'bg-[#212f27] hover:bg-[#2c3d33] text-[#e5e2d5]'
                  }`}
                >
                  <ShearsIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>3 Snip</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectTool('sprinkler');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hud.activeTool === 'sprinkler'
                      ? 'bg-[#63c276] text-[#102016]'
                      : 'bg-[#212f27] hover:bg-[#2c3d33] text-[#e5e2d5]'
                  }`}
                >
                  <SprinklerIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>
                    4 Sprinkler ({hud.sprinklersPlaced}/{hud.maxSprinklers})
                  </span>
                </button>
              </div>

              <div className="hidden sm:block h-6 w-px bg-[#d4e0c6]/15" />

              {/* Unlocked Seeds Selector */}
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {hud.unlockedSpecies.map((spId) => {
                  const spec = PLANT_SPECIES[spId];
                  const count = hud.seedCounts[spId] ?? 0;
                  const active = hud.selectedSpecies === spId;
                  return (
                    <button
                      key={spId}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectSpecies(spId);
                      }}
                      title={`${spec.name} · ${spec.subtitle}`}
                      className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#f4ebd3] text-[#1b2920]'
                          : 'bg-[#212f27] hover:bg-[#2c3d33] text-[#e5e2d5]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30"
                        style={{ backgroundColor: spec.petalColor }}
                      />
                      <span>{spec.name}</span>
                      <span className="font-mono-num opacity-80">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
