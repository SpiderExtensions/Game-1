import React from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onStart: (fresh: boolean) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ hasSave, onStart }) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-12">
      {/* Upper-left Title Lockup over calm sky negative space */}
      <div className="max-w-lg pointer-events-auto">
        <div
          className="p-6 md:p-8 rounded-2xl"
          style={{
            backgroundColor: 'rgba(21, 31, 26, 0.78)',
            border: '1px solid rgba(236, 228, 204, 0.22)',
            boxShadow: '0 16px 42px rgba(8, 14, 10, 0.45)',
          }}
        >
          {/* Bespoke inline SVG Title Crest */}
          <svg
            viewBox="0 0 380 86"
            className="w-full max-w-[340px] h-auto mb-3"
            role="img"
            aria-label="Lumen and Leaf"
          >
            <g transform="translate(8, 12)">
              {/* Botanical Lantern Crest */}
              <path
                d="M24 4C14 14 8 25 8 36C8 46 15 54 24 56C33 54 40 46 40 36C40 25 34 14 24 4Z"
                fill="#59b86c"
                stroke="#f5f1e6"
                strokeWidth="2"
              />
              <circle cx="24" cy="34" r="8" fill="#ffd966" stroke="#1f2d24" strokeWidth="1.5" />
              <path d="M24 14V54" stroke="#1f2d24" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            <text
              x="66"
              y="44"
              fill="#f7f2e4"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="36"
              letterSpacing="1.2"
            >
              LUMEN &amp; LEAF
            </text>
            <text
              x="68"
              y="68"
              fill="#b7d9b0"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="14"
              letterSpacing="2.4"
            >
              THE LAST LITTLE GARDENER
            </text>
          </svg>

          <p className="text-sm md:text-base text-[#e2dfd2] leading-relaxed mb-6 max-w-md">
            Restore abandoned floating islands, uncover hidden seeds, and bring a quiet miniature sky world back into Light Bloom.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart(false);
              }}
              className="px-6 py-3 rounded-xl font-semibold text-base bg-[#63c276] hover:bg-[#74d387] text-[#112016] transition-transform duration-150 active:scale-95 shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {hasSave ? 'Continue Garden' : 'Begin Gardening'}
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart(true);
                }}
                className="px-5 py-3 rounded-xl font-medium text-sm bg-[#27382f] hover:bg-[#31473c] text-[#ece6d5] border border-[#dce4d0]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Garden
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="w-full text-center">
        <p
          className="inline-block text-xs md:text-sm font-medium text-[#f5f1e6] px-4 py-1.5 rounded-lg"
          style={{
            backgroundColor: 'rgba(18, 28, 22, 0.72)',
            textShadow: '0 1px 2px rgba(0,0,0,0.65)',
          }}
        >
          WASD / Arrows Move · Click or Space Garden · 1-4 Tools · Q/E Rotate Camera · Esc Pause
        </p>
      </div>
    </div>
  );
};
