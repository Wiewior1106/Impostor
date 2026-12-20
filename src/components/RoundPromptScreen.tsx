import { ArrowRight, MessageSquare, UserX, Users } from 'lucide-react';
import { soundFX } from '../game/sound';
import type { AssignedPlayer } from '../game/types';

interface RoundPromptScreenProps {
  roundNumber: number;
  players: AssignedPlayer[];
  eliminatedIndices: number[];
  categoryName?: string | null;
  lastCycleNotice?: string | null;
  onGoToDiscussion: () => void;
  onAbortToMenu: () => void;
}

export function RoundPromptScreen({
  roundNumber,
  players,
  eliminatedIndices,
  categoryName = null,
  lastCycleNotice = null,
  onGoToDiscussion,
  onAbortToMenu,
}: RoundPromptScreenProps) {
  const eliminatedSet = new Set(eliminatedIndices);
  const alivePlayers = players.filter((p) => !eliminatedSet.has(p.index));

  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Minimal Header */}
      <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-extrabold text-white tabular-nums whitespace-nowrap">
            Runda {roundNumber}
          </span>
        </div>

        <button
          type="button"
          onClick={onAbortToMenu}
          className="min-h-[40px] px-2.5 -mr-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-[#0E1830] transition-colors cursor-pointer whitespace-nowrap"
        >
          Menu
        </button>
      </header>

      {/* Main Prompt Stage */}
      <main className="flex-1 flex flex-col items-center justify-between px-4 py-6 w-full text-center animate-view-in">
        <div className="w-full">
          {lastCycleNotice && (
            <div
              data-testid="round-prompt-notice"
              className="w-full rounded-xl bg-[#0B1733] border border-[#2B52A8]/65 px-3.5 py-2.5 text-xs font-bold text-[#BFDBFE] text-left"
            >
              {lastCycleNotice}
            </div>
          )}
        </div>

        {/* Center Focal Medallion & Copy */}
        <div className="w-full flex flex-col items-center justify-center py-6 px-2">
          <div className="relative flex items-center justify-center w-36 h-36 mb-7">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#1D4ED8]/16 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute inset-1 rounded-full border border-[#254B9E]/40"
            />
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full border border-[#3B82F6]/30"
            />
            <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-[#0F1E42] via-[#0B1530] to-[#060C1C] border border-[#3B82F6]/45 shadow-[0_12px_36px_rgba(29,78,216,0.38)] flex items-center justify-center">
              <MessageSquare className="w-9 h-9 text-[#93C5FD]" />
            </div>
          </div>

          <h1
            data-testid="round-prompt-heading"
            className="text-[30px] sm:text-[34px] font-black text-white tracking-tight leading-[1.15] max-w-[360px]"
          >
            Runda {roundNumber}: Podaj swoje hasło
          </h1>

          <p className="mt-3 text-[15px] font-medium text-slate-400 leading-relaxed max-w-[330px]">
            Każdy gracz po kolei mówi jedno skojarzenie do hasła
          </p>

          {categoryName && (
            <div
              data-testid="round-prompt-category"
              className="mt-4 text-sm font-extrabold text-[#93C5FD]"
            >
              Kategoria: {categoryName}
            </div>
          )}
        </div>

        {/* Compact Alive Players Roster */}
        <section
          aria-label="Żywi gracze"
          className="w-full rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5 text-left"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-white">
              <Users className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>
                W grze ({alivePlayers.length}/{players.length})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {players.map((p) => {
              const isEliminated = eliminatedSet.has(p.index);
              return (
                <div
                  key={p.index}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                    isEliminated
                      ? 'bg-[#060911] border-[#141F35] text-slate-500 line-through opacity-55'
                      : 'bg-[#0B1325] border-[#1E325B] text-slate-100'
                  }`}
                >
                  {isEliminated && <UserX className="w-3 h-3 shrink-0" />}
                  <span className="truncate max-w-[120px]">{p.name}</span>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sticky Bottom CTA */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
        <button
          type="button"
          data-testid="start-discussion-btn"
          onClick={() => {
            soundFX.playDiscussionStart();
            onGoToDiscussion();
          }}
          className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] border border-[#60A5FA]/35 shadow-[0_10px_28px_rgba(29,78,216,0.42)] text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap active:scale-[0.985]"
        >
          <span>Przejdź do dyskusji</span>
          <ArrowRight className="w-5 h-5 shrink-0" />
        </button>
      </footer>
    </div>
  );
}
