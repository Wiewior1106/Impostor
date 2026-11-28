import { useState } from 'react';
import { Eye, MessageSquare, ShieldAlert } from 'lucide-react';
import type { AssignedPlayer } from '../game/types';

interface DiscussionScreenProps {
  roundNumber: number;
  players: AssignedPlayer[];
  impostorCount: number;
  hasJester: boolean;
  onRevealImpostor: () => void;
  onAbortToMenu: () => void;
}

export function DiscussionScreen({
  roundNumber,
  players,
  impostorCount,
  hasJester,
  onRevealImpostor,
  onAbortToMenu,
}: DiscussionScreenProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const revealLabel = impostorCount > 1 ? 'Odkryj Impostorów' : 'Odkryj Impostora';
  const confirmTitle =
    impostorCount > 1
      ? 'Czy na pewno chcesz odkryć Impostorów?'
      : 'Czy na pewno chcesz odkryć Impostora?';

  return (
    <div className="min-h-dvh bg-[#090B10] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="px-4 pt-3.5 pb-1 w-full flex items-center justify-between gap-3">
        <div className="text-xs font-medium text-slate-400 tabular-nums">
          <span>Runda {roundNumber}</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
          <span>
            {impostorCount} {impostorCount === 1 ? 'Impostor' : 'Impostorów'}
          </span>
          {hasJester && (
            <>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
              <span className="text-violet-400">Jester</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onAbortToMenu}
          className="min-h-[44px] px-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          Menu
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-5 w-full text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center mb-4">
          <MessageSquare className="w-7 h-7 text-amber-400" />
        </div>

        <h1 className="text-2xl font-extrabold text-white mb-2.5">
          Dyskusja i głosowanie
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed max-w-[34ch] mb-6">
          Wszyscy sprawdzili już swoje karty. Podawajcie po kolei skojarzenia,
          rozmawiajcie bez presji czasu i wspólnie wskażcie osobę podejrzaną o bycie Impostorem.
          {hasJester && ' Uważajcie też na Jestera, który chce zostać przegłosowany!'}
        </p>

        {/* Players Roster Reminder */}
        <div className="w-full rounded-2xl bg-[#131722] border border-white/8 p-4 mb-6">
          <div className="text-xs font-medium text-slate-400 mb-1.5">
            Gracze w tej rundzie ({players.length})
          </div>
          <div className="text-sm text-slate-100 leading-relaxed">
            {players.map((p, idx) => (
              <span key={p.index}>
                <span className="font-semibold">{p.name}</span>
                {idx < players.length - 1 && (
                  <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Primary Reveal Action (triggers confirmation dialog) */}
        <div className="w-full">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[54px] px-5 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-rose-950/50 transition-all cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-5 h-5 shrink-0" />
            <span>{revealLabel}</span>
          </button>
        </div>
      </main>

      {/* Confirmation Modal to prevent accidental reveal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-reveal-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#131722] border border-white/15 p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <h2 id="confirm-reveal-title" className="text-xl font-bold text-white mb-2">
              {confirmTitle}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Upewnij się, że wszyscy gracze zakończyli już głosowanie i nikt nie odkrywa wyniku przez przypadek.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onRevealImpostor();
                }}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
              >
                Tak, odkryj
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1B2030] hover:bg-[#242B40] border border-white/10 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
