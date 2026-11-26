import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  ISLANDS,
  PLANT_SPECIES,
  QUESTS,
  SPECIES_ORDER,
  UPGRADES,
  canAffordUpgrade,
  getUpgradeCost,
} from '../game/logic';
import { HudSnapshot, IslandId, UpgradeId } from '../game/types';
import { DewIcon, ShardIcon } from './GameIcons';
import { ActiveModal } from './GameHUD';

interface ModalsProps {
  hud: HudSnapshot;
  activeModal: ActiveModal;
  onCloseModal: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onClaimQuest: (id: string) => void;
  onFastTravel: (island: IslandId) => void;
  onResume: () => void;
  onSaveNow: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  hud,
  activeModal,
  onCloseModal,
  onBuyUpgrade,
  onClaimQuest,
  onFastTravel,
  onResume,
  onSaveNow,
  onRestart,
  onReturnTitle,
}) => {
  const [questTab, setQuestTab] = useState<'quests' | 'almanac'>('quests');

  // Pause Modal
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/50">
        <div role="dialog" aria-modal="true" aria-label="Game Paused" className="hud-parchment rounded-2xl p-6 md:p-8 w-full max-w-sm">
          <h2 className="font-display text-2xl font-bold mb-1">Garden Paused</h2>
          <p className="text-sm text-[#4a574d] mb-6">
            {ISLANDS[hud.currentIsland].name} · {hud.restorationPercent}% Light Bloom
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 px-4 rounded-xl bg-[#3c8f53] hover:bg-[#337d47] text-white font-semibold cursor-pointer"
            >
              Resume Gardening
            </button>
            <button
              type="button"
              onClick={onSaveNow}
              className="w-full py-2.5 px-4 rounded-xl bg-[#e6dec8] hover:bg-[#dad0b6] text-[#1f2d24] font-medium cursor-pointer"
            >
              Save Progress
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-4 rounded-xl bg-[#e6dec8] hover:bg-[#dad0b6] text-[#1f2d24] font-medium cursor-pointer"
            >
              Start Fresh Garden
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 px-4 rounded-xl border border-[#72664e]/30 hover:bg-[#e6dec8]/50 text-[#3e4b41] font-medium cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Victory / 100% Restoration Modal
  if (hud.phase === 'gameover') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
        <div role="dialog" aria-modal="true" aria-label="Archipelago Restored" className="hud-parchment rounded-2xl p-6 md:p-8 w-full max-w-md text-center">
          <h2 className="font-display text-3xl font-bold mb-2 text-[#1e3525]">
            Light Bloom Complete
          </h2>
          <p className="text-sm text-[#4a574d] mb-6">
            Every floating island shines once more. The spirits, blossoms, and sky bridges have awakened under your care.
          </p>

          <div className="grid grid-cols-3 gap-2.5 mb-6">
            <div className="rounded-xl bg-[#e9e1cb] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[#58665a]">Blooms</div>
              <div className="font-mono-num text-xl font-bold">{hud.stats.plantsBloomed}</div>
            </div>
            <div className="rounded-xl bg-[#e9e1cb] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[#58665a]">Secrets</div>
              <div className="font-mono-num text-xl font-bold">{hud.stats.secretsFound}</div>
            </div>
            <div className="rounded-xl bg-[#e9e1cb] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[#58665a]">Max Combo</div>
              <div className="font-mono-num text-xl font-bold">x{hud.stats.maxCombo}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onResume}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#3c8f53] hover:bg-[#337d47] text-white font-semibold cursor-pointer"
            >
              Keep Exploring
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#e6dec8] hover:bg-[#dad0b6] text-[#1f2d24] font-semibold cursor-pointer"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase !== 'playing' || activeModal === 'none') return null;

  // Upgrades Workshop
  if (activeModal === 'upgrades') {
    const upgradeIds = Object.keys(UPGRADES) as UpgradeId[];
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/50">
        <div role="dialog" aria-modal="true" aria-label="Upgrades Workshop" className="hud-parchment rounded-2xl p-5 md:p-6 w-full max-w-2xl max-h-[85vh] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl font-bold">Gardener&apos;s Workshop</h2>
              <p className="text-xs text-[#4f5d52]">
                Upgrade tools and magical charms using Light Shards and Dewdrops.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close Workshop"
              onClick={onCloseModal}
              className="w-9 h-9 rounded-lg bg-[#e6dec8] hover:bg-[#d8ceb5] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {upgradeIds.map((id) => {
              const def = UPGRADES[id];
              const lvl = hud.upgrades[id];
              const maxed = lvl >= def.maxLevel;
              const cost = getUpgradeCost(def, lvl);
              const affordable = canAffordUpgrade(def, lvl, hud.lightShards, hud.dew);

              return (
                <div
                  key={id}
                  className="rounded-xl p-4 bg-[#efe8d5] border border-[#72664e]/20 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-base text-[#1b2920]">{def.name}</h3>
                      <span className="font-mono-num text-xs font-semibold text-[#47664e]">
                        Tier {lvl}/{def.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#4b584e] leading-relaxed">{def.description}</p>
                  </div>

                  {maxed ? (
                    <div className="text-xs font-semibold text-[#3c8f53] py-1.5">
                      Mastered
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-3 text-xs font-mono-num font-semibold">
                        <span className="flex items-center gap-1">
                          <ShardIcon className="w-4 h-4" />
                          {cost.shards}
                        </span>
                        <span className="flex items-center gap-1">
                          <DewIcon className="w-4 h-4" />
                          {cost.dew}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuyUpgrade(id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          affordable
                            ? 'bg-[#3c8f53] hover:bg-[#337d47] text-white'
                            : 'bg-[#d8d0ba] text-[#7a8278] cursor-not-allowed'
                        }`}
                      >
                        Upgrade
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Quests & Seed Almanac
  if (activeModal === 'quests') {
    const getQuestMetric = (metric: (typeof QUESTS)[number]['metric']): number => {
      switch (metric) {
        case 'bloomed':
          return hud.stats.plantsBloomed;
        case 'weeds':
          return hud.stats.weedsCleared;
        case 'harvests':
          return hud.stats.harvestsCount;
        case 'secrets':
          return hud.stats.secretsFound;
        case 'sprinklers':
          return hud.sprinklersPlaced;
        case 'islands':
          return hud.unlockedIslands.length;
      }
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/50">
        <div role="dialog" aria-modal="true" aria-label="Quests and Seed Almanac" className="hud-parchment rounded-2xl p-5 md:p-6 w-full max-w-2xl max-h-[85vh] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuestTab('quests')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                  questTab === 'quests' ? 'bg-[#3c8f53] text-white' : 'bg-[#e6dec8] text-[#2c3a2f]'
                }`}
              >
                Daily Challenges
              </button>
              <button
                type="button"
                onClick={() => setQuestTab('almanac')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                  questTab === 'almanac' ? 'bg-[#3c8f53] text-white' : 'bg-[#e6dec8] text-[#2c3a2f]'
                }`}
              >
                Seed Almanac
              </button>
            </div>
            <button
              type="button"
              aria-label="Close Almanac"
              onClick={onCloseModal}
              className="w-9 h-9 rounded-lg bg-[#e6dec8] hover:bg-[#d8ceb5] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {questTab === 'quests' ? (
            <div className="flex flex-col gap-2.5 overflow-y-auto pr-1">
              {QUESTS.map((q) => {
                const current = Math.min(q.target, getQuestMetric(q.metric));
                const claimed = hud.claimedQuests.includes(q.id);
                const ready = current >= q.target && !claimed;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl p-4 bg-[#efe8d5] border border-[#72664e]/20 flex items-center justify-between gap-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-sm text-[#1b2920]">{q.title}</h3>
                        <span className="font-mono-num text-xs font-semibold text-[#47664e]">
                          {current}/{q.target}
                        </span>
                      </div>
                      <p className="text-xs text-[#4b584e] mb-2">{q.description}</p>
                      <div className="h-1.5 w-full rounded-full bg-[#dad1b9] overflow-hidden">
                        <div
                          className="h-full bg-[#4ba963]"
                          style={{ width: `${Math.round((current / q.target) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0">
                      {claimed ? (
                        <span className="text-xs font-semibold text-[#4ba963]">Claimed</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimQuest(q.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                            ready
                              ? 'bg-[#ffd966] hover:bg-[#ffe388] text-[#1a241b]'
                              : 'bg-[#ddd5bf] text-[#7a8278] cursor-not-allowed'
                          }`}
                        >
                          Claim +{q.rewardShards}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
              {SPECIES_ORDER.map((id) => {
                const spec = PLANT_SPECIES[id];
                const unlocked = hud.unlockedSpecies.includes(id);
                return (
                  <div
                    key={id}
                    className="rounded-xl p-4 bg-[#efe8d5] border border-[#72664e]/20"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/25"
                          style={{ backgroundColor: unlocked ? spec.petalColor : '#8e8a80' }}
                        />
                        <h3 className="font-semibold text-sm text-[#1b2920]">
                          {unlocked ? spec.name : 'Undiscovered Seed'}
                        </h3>
                      </div>
                      <span className="text-[11px] uppercase tracking-wider text-[#556358]">
                        {spec.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-[#4b584e] leading-relaxed">
                      {unlocked
                        ? `${spec.description} Yields ${spec.dewYield} Dew & ${spec.shardYield} Shards.`
                        : 'Explore hollow elder trees, ruin chests, or underground caverns to uncover this rare seed.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Island Map & Fast Travel
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/50">
      <div role="dialog" aria-modal="true" aria-label="Archipelago Map" className="hud-parchment rounded-2xl p-5 md:p-6 w-full max-w-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold">Floating Archipelago Map</h2>
            <p className="text-xs text-[#4f5d52]">
              Total World Restoration: {hud.restorationPercent}% · Travel instantly to unlocked islands.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Map"
            onClick={onCloseModal}
            className="w-9 h-9 rounded-lg bg-[#e6dec8] hover:bg-[#d8ceb5] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['sanctuary', 'meadow', 'ruins'] as IslandId[]).map((id) => {
            const def = ISLANDS[id];
            const unlocked = hud.unlockedIslands.includes(id);
            const pct = hud.islandPercents[id];
            const isHere = hud.currentIsland === id;

            return (
              <div
                key={id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  unlocked ? 'bg-[#efe8d5] border-[#72664e]/25' : 'bg-[#e3dac4] border-[#72664e]/15 opacity-80'
                }`}
              >
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#5a685c] mb-0.5">
                    {isHere ? 'Current Island' : unlocked ? 'Restored Bridge' : `Bridge: ${def.unlockShards} Shards`}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1b2920]">{def.name}</h3>
                  <p className="text-xs text-[#4b584e] mb-3">{def.subtitle}</p>
                  <div className="flex items-center justify-between text-xs font-mono-num mb-1">
                    <span>Light Bloom</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#d4cbb3] overflow-hidden">
                    <div className="h-full bg-[#4ba963]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!unlocked || isHere}
                  onClick={() => {
                    onFastTravel(id);
                    onCloseModal();
                  }}
                  className={`w-full py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    isHere
                      ? 'bg-[#d8d0ba] text-[#4b584e] cursor-default'
                      : unlocked
                      ? 'bg-[#3c8f53] hover:bg-[#337d47] text-white'
                      : 'bg-[#d8d0ba] text-[#7a8278] cursor-not-allowed'
                  }`}
                >
                  {isHere ? 'You Are Here' : unlocked ? 'Fast Travel' : 'Repair Bridge on Meadow'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
