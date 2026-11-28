import { ArrowRight, Eye, EyeOff, KeyRound, ShieldAlert, Smartphone, Sparkles } from 'lucide-react';
import type { AssignedPlayer } from '../game/types';

interface PassPhoneScreenProps {
  roundNumber: number;
  player: AssignedPlayer;
  totalPlayers: number;
  isCardRevealed: boolean;
  onRevealCard: () => void;
  onHideAndNext: () => void;
  onAbortToMenu: () => void;
}

export function PassPhoneScreen({
  roundNumber,
  player,
  totalPlayers,
  isCardRevealed,
  onRevealCard,
  onHideAndNext,
  onAbortToMenu,
}: PassPhoneScreenProps) {
  const isImpostor = player.role === 'IMPOSTOR';
  const isJester = player.role === 'JESTER';
  const isLastPlayer = player.index === totalPlayers - 1;

  return (
    <div className="min-h-dvh bg-[#090B10] text-slate-100 flex flex-col">
      {/* Compact Top Bar */}
      <header className="px-4 pt-3.5 pb-1 w-full flex items-center justify-between gap-3">
        <div className="text-xs font-medium text-slate-400 tabular-nums">
          <span>Runda {roundNumber}</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
          <span>Gracz {player.index + 1} z {totalPlayers}</span>
        </div>

        <button
          type="button"
          onClick={onAbortToMenu}
          className="min-h-[44px] px-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          Zakończ
        </button>
      </header>

      {/* Main Pass & Play Card Stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-3 w-full">
        <div className="text-center mb-5">
          <div className="text-xs font-medium text-amber-400 mb-1 flex items-center justify-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Podaj telefon graczowi:</span>
          </div>
          <h1
            data-testid="current-player-name"
            className="text-3xl font-extrabold text-white tracking-tight"
          >
            {player.name}
          </h1>
        </div>

        {/* 3D Flip Card */}
        <div className="w-full card-perspective mb-5">
          <div
            className={`relative w-full min-h-[260px] card-inner ${
              isCardRevealed ? 'is-flipped' : ''
            }`}
          >
            {/* Front Face (Hidden / Cover) */}
            <div
              aria-hidden={isCardRevealed}
              className="card-face absolute inset-0 rounded-3xl bg-[#131722] border border-white/12 p-5 flex flex-col items-center justify-center text-center shadow-2xl"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#1B2030] border border-white/10 flex items-center justify-center mb-4">
                <EyeOff className="w-7 h-7 text-slate-300" />
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">
                Karta ukryta
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[26ch]">
                Upewnij się, że nikt inny nie patrzy na ekran, zanim odkryjesz swoje hasło.
              </p>
            </div>

            {/* Back Face (Revealed Role & Word) */}
            <div
              aria-hidden={!isCardRevealed}
              data-testid="revealed-card"
              className={`card-face card-face-back absolute inset-0 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-2xl border ${
                isImpostor
                  ? 'bg-[#1D1016] border-rose-500/45'
                  : isJester
                  ? 'bg-[#171124] border-violet-500/45'
                  : 'bg-[#0F1B18] border-emerald-500/40'
              }`}
            >
              {isCardRevealed &&
                (isImpostor ? (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center mb-3">
                      <ShieldAlert className="w-6 h-6 text-rose-400" />
                    </div>
                    <div className="text-sm font-bold tracking-wide text-rose-400 mb-0.5">
                      Jesteś Impostorem
                    </div>
                    <div className="text-xs text-slate-400 mb-2">
                      Twoje słowo / podpowiedź:
                    </div>
                    <div
                      data-testid="secret-word"
                      className="text-3xl font-extrabold text-white mb-3 break-words max-w-full"
                    >
                      {player.word}
                    </div>
                    <p className="text-xs text-rose-200/85 leading-relaxed max-w-[28ch]">
                      Nie znasz głównego hasła Obywateli. Blefuj i dopasuj skojarzenia do rozmowy!
                    </p>
                  </>
                ) : isJester ? (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/35 flex items-center justify-center mb-3">
                      <Sparkles className="w-6 h-6 text-violet-400" />
                    </div>
                    <div className="text-sm font-bold tracking-wide text-violet-400 mb-0.5">
                      Twoja rola: Jester
                    </div>
                    <div className="text-xs text-slate-400 mb-2">
                      Tajne hasło rundy:
                    </div>
                    <div
                      data-testid="secret-word"
                      className="text-3xl font-extrabold text-white mb-3 break-words max-w-full"
                    >
                      {player.word}
                    </div>
                    <p className="text-xs text-violet-200/85 leading-relaxed max-w-[29ch]">
                      Znasz normalne hasło, ale Twój cel to zostać przegłosowanym przez innych (+50 pkt)!
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mb-3">
                      <KeyRound className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div className="text-sm font-bold tracking-wide text-emerald-400 mb-0.5">
                      Twoja rola: Obywatel
                    </div>
                    <div className="text-xs text-slate-400 mb-2">
                      Tajne hasło rundy:
                    </div>
                    <div
                      data-testid="secret-word"
                      className="text-3xl font-extrabold text-white mb-3 break-words max-w-full"
                    >
                      {player.word}
                    </div>
                    <p className="text-xs text-emerald-200/85 leading-relaxed max-w-[28ch]">
                      Podaj skojarzenie pasujące do hasła, ale nie zdradzaj go Impostorowi!
                    </p>
                  </>
                ))}
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="w-full">
          {!isCardRevealed ? (
            <button
              type="button"
              onClick={onRevealCard}
              className="w-full min-h-[54px] px-5 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-amber-950/30 transition-all cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-5 h-5 shrink-0" />
              <span>Pokaż moją kartę</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onHideAndNext}
              className="w-full min-h-[54px] px-5 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-rose-950/40 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {isLastPlayer ? 'Ukryj i zacznij dyskusję' : 'Ukryj i przekaż dalej'}
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          )}
        </div>
      </main>

      {/* Progress Dots */}
      <footer className="pb-5 px-4 flex items-center justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: totalPlayers }, (_, idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-all duration-200 ${
              idx === player.index
                ? 'w-5 bg-amber-400'
                : idx < player.index
                ? 'w-2 bg-emerald-500/70'
                : 'w-2 bg-white/15'
            }`}
          />
        ))}
      </footer>
    </div>
  );
}
