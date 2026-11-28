import { Home, KeyRound, RefreshCw, Settings2, ShieldAlert, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { POINTS_CITIZEN_WIN, POINTS_IMPOSTOR_WIN, POINTS_JESTER_WIN } from '../game/engine';
import type { RoundState, RoundWinner } from '../game/types';

interface SummaryScreenProps {
  round: RoundState;
  playerScores: number[];
  remainingUnusedPairs: number;
  totalPairs: number;
  onAwardWinner: (winner: RoundWinner) => void;
  onNextRound: () => void;
  onGoToSetup: () => void;
  onGoToTitle: () => void;
}

export function SummaryScreen({
  round,
  playerScores,
  remainingUnusedPairs,
  totalPairs,
  onAwardWinner,
  onNextRound,
  onGoToSetup,
  onGoToTitle,
}: SummaryScreenProps) {
  const impostors = round.impostorIndices
    .map((idx) => round.players[idx])
    .filter(Boolean);
  const multipleImpostors = impostors.length > 1;
  const impostorNamesText = impostors.map((p) => p.name).join(', ');
  const jester = round.jesterIndex !== null ? round.players[round.jesterIndex] ?? null : null;

  const sortedStandings = [...round.players]
    .map((player) => {
      const total = playerScores[player.index] ?? 0;
      let delta = 0;
      if (round.winner === 'IMPOSTORS' && player.role === 'IMPOSTOR') {
        delta = POINTS_IMPOSTOR_WIN;
      } else if (round.winner === 'CITIZENS' && player.role === 'CITIZEN') {
        delta = POINTS_CITIZEN_WIN;
      } else if (round.winner === 'JESTER' && player.role === 'JESTER') {
        delta = POINTS_JESTER_WIN;
      }
      return { player, total, delta };
    })
    .sort((a, b) => b.total - a.total || a.player.index - b.player.index);

  return (
    <div className="min-h-dvh bg-[#090B10] text-slate-100 flex flex-col">
      <main className="flex-1 w-full px-4 py-5 flex flex-col justify-center">
        <div className="text-center mb-3.5">
          <div className="text-xs font-medium text-slate-400 mb-0.5 tabular-nums">
            <span>Podsumowanie rundy {round.roundNumber}</span>
            <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
            <span>{round.wordPair.categoryName}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            Tożsamość ujawniona
          </h1>
        </div>

        {/* Impostor(s) Identity Card */}
        <section
          aria-label="Zdemaskowany Impostor"
          className="rounded-2xl bg-[#1D1016] border border-rose-500/40 p-4 text-center mb-3 shadow-lg"
        >
          <div className="text-xs font-bold tracking-wide text-rose-400 mb-0.5">
            {multipleImpostors ? 'Impostorami byli' : 'Impostorem był(a)'}
          </div>
          <div
            data-testid="revealed-impostor-name"
            className="text-2xl font-extrabold text-white break-words"
          >
            {impostorNamesText || 'Nieznany gracz'}
          </div>
        </section>

        {/* Jester Identity Card (if enabled this round) */}
        {jester && (
          <section
            aria-label="Ujawniony Jester"
            className="rounded-2xl bg-[#171124] border border-violet-500/40 p-3.5 text-center mb-3 shadow-lg"
          >
            <div className="text-xs font-bold tracking-wide text-violet-400 mb-0.5">
              Jesterem był(a)
            </div>
            <div
              data-testid="revealed-jester-name"
              className="text-lg font-extrabold text-white break-words"
            >
              {jester.name}
            </div>
          </section>
        )}

        {/* Word Pair Comparison (2 compact columns on phone) */}
        <div className="grid grid-cols-2 gap-2.5 mb-3.5">
          <div className="rounded-2xl bg-[#131722] border border-emerald-500/25 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 mb-1">
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span>{jester ? 'Obywatele i Jester' : 'Obywatele'}</span>
            </div>
            <div
              data-testid="summary-citizen-word"
              className="text-lg font-bold text-white break-words leading-snug"
            >
              {round.wordPair.hasloGraczy}
            </div>
          </div>

          <div className="rounded-2xl bg-[#131722] border border-rose-500/25 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-400 mb-1">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{multipleImpostors ? 'Impostorzy' : 'Impostor'}</span>
            </div>
            <div
              data-testid="summary-impostor-word"
              className="text-lg font-bold text-white break-words leading-snug"
            >
              {round.wordPair.hasloImpostora}
            </div>
          </div>
        </div>

        {/* Round Winner / Points Attribution */}
        <section
          aria-labelledby="winner-heading"
          className="rounded-2xl bg-[#131722] border border-white/10 p-3.5 mb-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 id="winner-heading" className="text-sm font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{round.winner ? 'Punkty przyznane' : 'Kto wygrał rundę?'}</span>
            </h2>
            {round.winner && (
              <span className="text-xs font-semibold text-amber-400 tabular-nums">
                {round.winner === 'CITIZENS'
                  ? `Obywatele +${POINTS_CITIZEN_WIN}`
                  : round.winner === 'JESTER'
                  ? `Jester +${POINTS_JESTER_WIN}`
                  : `${multipleImpostors ? 'Impostorzy' : 'Impostor'} +${POINTS_IMPOSTOR_WIN}`}
              </span>
            )}
          </div>

          {!round.winner && (
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => onAwardWinner('CITIZENS')}
                className="min-h-[46px] px-2.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Obywatele (+{POINTS_CITIZEN_WIN})</span>
              </button>

              <button
                type="button"
                onClick={() => onAwardWinner('IMPOSTORS')}
                className="min-h-[46px] px-2.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {multipleImpostors
                    ? `Impostorzy (+${POINTS_IMPOSTOR_WIN})`
                    : `Impostor (+${POINTS_IMPOSTOR_WIN})`}
                </span>
              </button>

              {jester && (
                <button
                  type="button"
                  onClick={() => onAwardWinner('JESTER')}
                  className="col-span-2 min-h-[46px] px-3 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>Jester przegłosowany (+{POINTS_JESTER_WIN})</span>
                </button>
              )}
            </div>
          )}

          {/* Standings */}
          <ul className="divide-y divide-white/8" aria-label="Punktacja graczy">
            {sortedStandings.map(({ player, total, delta }) => (
              <li
                key={player.index}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-white truncate">
                    {player.name}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span
                    className={`font-medium ${
                      player.role === 'IMPOSTOR'
                        ? 'text-rose-400'
                        : player.role === 'JESTER'
                        ? 'text-violet-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {player.role === 'IMPOSTOR'
                      ? 'Impostor'
                      : player.role === 'JESTER'
                      ? 'Jester'
                      : 'Obywatel'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                  {delta > 0 && (
                    <span className="font-bold text-amber-400">
                      +{delta}
                    </span>
                  )}
                  <span className="font-bold text-white">
                    {total} pkt
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-center text-[11px] text-slate-400 mb-3.5 tabular-nums">
          {remainingUnusedPairs > 0
            ? `Pozostało ${remainingUnusedPairs} z ${totalPairs} nieużytych haseł.`
            : `Wszystkie ${totalPairs} pary rozegrane — kolejna runda przetasuje pulę.`}
        </p>

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onNextRound}
            className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-rose-950/50 transition-all cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Następna runda</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onGoToSetup}
              className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-[#131722] hover:bg-[#1B2030] border border-white/10 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Zmień graczy</span>
            </button>

            <button
              type="button"
              onClick={onGoToTitle}
              className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-[#131722] hover:bg-[#1B2030] border border-white/10 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Menu główne</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
