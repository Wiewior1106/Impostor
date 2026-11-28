import { BookOpen, Play, Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  categoryCount: number;
  wordCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onGoToSetup: () => void;
  onGoToRules: () => void;
}

export function TitleScreen({
  categoryCount,
  wordCount,
  isMuted,
  onToggleMute,
  onGoToSetup,
  onGoToRules,
}: TitleScreenProps) {
  return (
    <div className="relative min-h-dvh w-full overflow-hidden flex flex-col justify-between">
      {/* Key-Art Tabletop Backdrop with Graceful Fallback & Measured Scrim */}
      <div className="absolute inset-0 bg-[#090B10]" aria-hidden="true">
        <img
          src="/src/assets/images/spy_table_backdrop_1795882554178.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-45"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090B10]/80 via-[#090B10]/65 to-[#090B10]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(225,29,72,0.12),transparent_65%)]" />
      </div>

      {/* Top Utility Row */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 w-full">
        <div className="text-xs font-medium tracking-wide text-slate-400 tabular-nums">
          <span>Pass &amp; Play</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
          <span>{categoryCount} kat.</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
          <span>{wordCount} par</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
          title={isMuted ? 'Włącz dźwięk (M)' : 'Wycisz dźwięk (M)'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#131722]/90 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Focal Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-4 w-full text-center">
        {/* Bespoke SVG Title Lockup */}
        <div className="mb-4 w-full max-w-[300px]">
          <svg
            viewBox="0 0 420 156"
            className="w-full h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
            role="img"
            aria-label="Impostor: Tajne Hasło"
          >
            <g transform="translate(182, 6)">
              <rect
                x="4"
                y="4"
                width="48"
                height="48"
                rx="12"
                fill="#131722"
                stroke="#E11D48"
                strokeWidth="2"
              />
              <path
                d="M16 28 C21 20, 35 20, 40 28 C35 36, 21 36, 16 28 Z"
                fill="none"
                stroke="#F8FAFC"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="28" cy="28" r="4.5" fill="#E11D48" />
            </g>

            <text
              x="210"
              y="108"
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="'Bricolage Grotesque', sans-serif"
              fontWeight="800"
              fontSize="54"
              letterSpacing="2"
            >
              IMPOSTOR
            </text>

            <line
              x1="92"
              y1="122"
              x2="328"
              y2="122"
              stroke="#E11D48"
              strokeWidth="2"
              strokeOpacity="0.85"
            />

            <text
              x="210"
              y="144"
              textAnchor="middle"
              fill="#F59E0B"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontWeight="700"
              fontSize="15"
              letterSpacing="5.5"
            >
              TAJNE HASŁO
            </text>
          </svg>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-[32ch] mb-8">
          Jeden telefon, jedno tajne hasło i ukryci Impostorzy.
          Podawaj celne skojarzenia i odkryj, kto blefuje.
        </p>

        {/* Main Actions (only Przejdź do gry and Zasady gry) */}
        <div className="w-full flex flex-col gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onGoToSetup}
            className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-rose-950/50 transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current shrink-0" />
            <span>Przejdź do gry</span>
          </button>

          <button
            type="button"
            onClick={onGoToRules}
            className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#131722]/95 hover:bg-[#1B2030] active:scale-[0.99] border border-white/12 text-slate-100 font-medium text-sm flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Zasady gry</span>
          </button>
        </div>
      </main>

      {/* Flat Control Hint in Safe Bottom Margin */}
      <div className="relative z-10 pb-5 px-4 text-center text-xs text-slate-500">
        <span>Enter Start</span>
        <span className="mx-2 text-slate-700" aria-hidden="true">·</span>
        <span>M Dźwięk</span>
        <span className="mx-2 text-slate-700" aria-hidden="true">·</span>
        <span>3–12 graczy</span>
      </div>
    </div>
  );
}
