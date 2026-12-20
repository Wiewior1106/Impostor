import { useState } from 'react';
import {
  Crosshair,
  Handshake,
  HelpCircle,
  Home,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserX,
} from 'lucide-react';
import logoEmblem from '../assets/images/impostor_logo_emblem_1797113475176.jpg';
import {
  POINTS_CITIZEN_WIN,
  POINTS_IMPOSTOR_WIN,
  POINTS_JESTER_WIN,
  POINTS_MINION_WIN,
  POINTS_SURVIVOR_WIN,
  getPointsDeltaForPlayer,
  getRoleLabel,
} from '../game/engine';
import { soundFX } from '../game/sound';
import type { PlayerRole, RoundState, RoundWinner } from '../game/types';

interface SummaryScreenProps {
  round: RoundState;
  playerScores: number[];
  remainingUnusedPairs: number;
  totalPairs: number;
  categoriesUsedInCycle: number;
  totalActiveCategories: number;
  onAwardWinner: (
    winner: RoundWinner,
    survivorSurvived?: boolean,
    minionWon?: boolean
  ) => void;
  onNextRound: () => void;
  onResetWordHistory: () => void;
  onGoToSetup: () => void;
  onGoToTitle: () => void;
}

function getRoleBadgeStyle(role: PlayerRole): string {
  switch (role) {
    case 'IMPOSTOR':
      return 'text-rose-400';
    case 'PARANOID':
      return 'text-purple-300';
    case 'MINION':
      return 'text-fuchsia-300';
    case 'SHERIFF':
      return 'text-amber-300';
    case 'JESTER':
      return 'text-indigo-300';
    case 'SURVIVOR':
      return 'text-teal-300';
    default:
      return 'text-[#93C5FD]';
  }
}

export function SummaryScreen({
  round,
  playerScores,
  remainingUnusedPairs,
  onAwardWinner,
  onNextRound,
  onResetWordHistory,
  onGoToSetup,
  onGoToTitle,
}: SummaryScreenProps) {
  const [pendingWinner, setPendingWinner] = useState<RoundWinner | null>(null);
  const [draftSurvivorWon, setDraftSurvivorWon] = useState(true);
  const [draftMinionWon, setDraftMinionWon] = useState(true);

  const impostors = round.impostorIndices
    .map((idx) => round.players[idx])
    .filter(Boolean);
  const multipleImpostors = impostors.length > 1;
  const impostorNamesText = impostors.map((p) => p.name).join(', ');
  const paranoid =
    round.paranoidIndex !== null ? round.players[round.paranoidIndex] ?? null : null;
  const minion =
    round.minionIndex !== null ? round.players[round.minionIndex] ?? null : null;
  const sheriff =
    round.sheriffIndex !== null ? round.players[round.sheriffIndex] ?? null : null;
  const jester =
    round.jesterIndex !== null ? round.players[round.jesterIndex] ?? null : null;
  const survivor =
    round.survivorIndex !== null ? round.players[round.survivorIndex] ?? null : null;

  const eliminatedSet = new Set(round.eliminatedIndices);
  const survivorEliminatedInVoting = survivor
    ? eliminatedSet.has(survivor.index)
    : false;
  const minionEliminatedInVoting = minion
    ? eliminatedSet.has(minion.index)
    : false;

  const sortedStandings = [...round.players]
    .map((player) => {
      const total = playerScores[player.index] ?? 0;
      const delta = getPointsDeltaForPlayer(
        player.role,
        round.winner,
        round.survivorSurvived,
        round.minionWon
      );
      return {
        player,
        total,
        delta,
        isEliminated: eliminatedSet.has(player.index),
      };
    })
    .sort((a, b) => b.total - a.total || a.player.index - b.player.index);

  const maxScore = Math.max(1, ...sortedStandings.map((s) => s.total));

  const askSurvivorForPending = Boolean(
    pendingWinner && survivor && !survivorEliminatedInVoting
  );
  const askMinionForPending = Boolean(
    pendingWinner === 'IMPOSTORS' && minion
  );

  const handleSelectFactionWinner = (winner: RoundWinner) => {
    const askSurvivor = Boolean(survivor && !survivorEliminatedInVoting);
    const askMinion = Boolean(winner === 'IMPOSTORS' && minion);
    if (askSurvivor || askMinion) {
      soundFX.playModalOpen();
      setDraftSurvivorWon(true);
      setDraftMinionWon(!minionEliminatedInVoting);
      setPendingWinner(winner);
      return;
    }
    onAwardWinner(winner, false, false);
  };

  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Compact Brand Header */}
      <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={logoEmblem}
            alt=""
            className="w-7 h-7 object-contain logo-blend shrink-0"
          />
          <div className="text-sm font-extrabold text-white truncate tabular-nums">
            <span>Runda {round.roundNumber}</span>
            <span className="mx-1.5 text-[#3B63C4]" aria-hidden="true">·</span>
            <span className="text-[#93C5FD]">{round.wordPair.categoryName}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-4 py-4 pb-6 space-y-3.5 animate-view-in">
        <div className="text-center pt-1">
          <h1 className="text-[28px] font-black text-white tracking-tight">
            Tożsamość ujawniona
          </h1>
          {round.endReason && (
            <p
              data-testid="summary-end-reason"
              className="mt-1.5 text-sm font-bold text-[#93C5FD] leading-snug"
            >
              {round.endReason}
            </p>
          )}
        </div>

        {/* Dramatic Identity Reveal Cards */}
        <div className="space-y-2.5">
          {impostors.length > 0 && (
            <section
              aria-label="Zdemaskowany Impostor"
              className="rounded-2xl bg-gradient-to-br from-[#230B17] to-[#130810] border border-rose-500/50 p-4 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-rose-400" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-rose-300 mb-0.5">
                  {multipleImpostors ? 'Impostorami byli' : 'Impostorem był(a)'}
                </div>
                <div
                  data-testid="revealed-impostor-name"
                  className="text-2xl font-black text-white break-words leading-tight"
                >
                  {impostorNamesText}
                </div>
              </div>
            </section>
          )}

          {paranoid && (
            <section
              aria-label="Ujawniony Paranoik"
              className="rounded-2xl bg-gradient-to-br from-[#1F102E] to-[#11081A] border border-purple-400/50 p-3.5 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5 text-purple-300" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-purple-300 mb-0.5">
                  Paranoikiem był(a) · drużyna Impostorów
                </div>
                <div
                  data-testid="revealed-paranoid-name"
                  className="text-xl font-black text-white break-words leading-tight"
                >
                  {paranoid.name}
                </div>
              </div>
            </section>
          )}

          {minion && (
            <section
              aria-label="Ujawniony Minion"
              className="rounded-2xl bg-gradient-to-br from-[#260E23] to-[#140713] border border-fuchsia-400/50 p-3.5 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-11 h-11 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/40 flex items-center justify-center shrink-0">
                <Handshake className="w-5 h-5 text-fuchsia-300" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-fuchsia-300 mb-0.5">
                  Minionem był(a) · drużyna Impostorów
                </div>
                <div
                  data-testid="revealed-minion-name"
                  className="text-xl font-black text-white break-words leading-tight"
                >
                  {minion.name}
                </div>
              </div>
            </section>
          )}

          {sheriff && (
            <section
              aria-label="Ujawniony Szeryf"
              className="rounded-2xl bg-gradient-to-br from-[#241B08] to-[#120E04] border border-amber-400/50 p-3.5 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Crosshair className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-amber-300 mb-0.5">
                  Szeryfem był(a) · drużyna Obywateli
                </div>
                <div
                  data-testid="revealed-sheriff-name"
                  className="text-xl font-black text-white break-words leading-tight"
                >
                  {sheriff.name}
                </div>
              </div>
            </section>
          )}

          {jester && (
            <section
              aria-label="Ujawniony Błazen"
              className="rounded-2xl bg-gradient-to-br from-[#19123B] to-[#0E0B21] border border-indigo-400/50 p-3.5 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-indigo-300" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-indigo-300 mb-0.5">
                  Błaznem (Jester) był(a)
                </div>
                <div
                  data-testid="revealed-jester-name"
                  className="text-xl font-black text-white break-words leading-tight"
                >
                  {jester.name}
                </div>
              </div>
            </section>
          )}

          {survivor && (
            <section
              aria-label="Ujawniony Survivor"
              className="rounded-2xl bg-gradient-to-br from-[#0A2529] to-[#061417] border border-teal-400/50 p-3.5 flex items-center gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              <div className="w-11 h-11 rounded-2xl bg-teal-500/15 border border-teal-400/40 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-teal-300" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold uppercase tracking-[0.08em] text-teal-300 mb-0.5">
                  Survivorem był(a)
                </div>
                <div
                  data-testid="revealed-survivor-name"
                  className="text-xl font-black text-white break-words leading-tight"
                >
                  {survivor.name}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Secret Word Dossier Compare */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#091530] border border-[#254B9E]/65 p-3.5 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#93C5FD] mb-1.5">
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span className="leading-tight">Hasło graczy</span>
            </div>
            <div
              data-testid="summary-citizen-word"
              className="text-lg font-black text-white break-words leading-snug"
            >
              {round.wordPair.hasloGraczy}
            </div>
          </div>

          <div className="rounded-2xl bg-[#130912] border border-rose-500/35 p-3.5 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-rose-400 mb-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span className="leading-tight">
                {paranoid ? 'Podpowiedź (Imp. i Par.)' : 'Podpowiedź Impostora'}
              </span>
            </div>
            <div
              data-testid="summary-impostor-word"
              className="text-lg font-black text-white break-words leading-snug"
            >
              {round.wordPair.hasloImpostora}
            </div>
          </div>
        </div>

        {/* Winner Attribution + Bar Leaderboard */}
        <section
          aria-labelledby="winner-heading"
          className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 id="winner-heading" className="text-[15px] font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>{round.winner ? 'Punkty przyznane' : 'Kto wygrał rundę?'}</span>
            </h2>
            {round.winner && (
              <span className="text-xs font-extrabold text-[#93C5FD] tabular-nums text-right">
                {round.winner === 'CITIZENS'
                  ? `Obywatele +${POINTS_CITIZEN_WIN}`
                  : round.winner === 'JESTER'
                  ? `Błazen +${POINTS_JESTER_WIN}`
                  : `Impostorzy +${POINTS_IMPOSTOR_WIN}`}
              </span>
            )}
          </div>

          {round.winner && survivor && (
            <div
              data-testid="survivor-award-banner"
              className={`mb-2.5 rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-2 ${
                round.survivorSurvived
                  ? 'bg-[#081F22] border-teal-400/45 text-teal-200'
                  : 'bg-[#0B1221] border-[#1E3156] text-slate-300'
              }`}
            >
              <Shield
                className={`w-4 h-4 shrink-0 ${
                  round.survivorSurvived ? 'text-teal-300' : 'text-slate-400'
                }`}
              />
              <span>
                {round.survivorSurvived
                  ? `Survivor (${survivor.name}) przetrwał i zdobył +${POINTS_SURVIVOR_WIN} pkt!`
                  : `Survivor (${survivor.name}) odpadł wcześniej (0 pkt).`}
              </span>
            </div>
          )}

          {round.winner === 'IMPOSTORS' && minion && (
            <div
              data-testid="minion-award-banner"
              className={`mb-3 rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-2 ${
                round.minionWon
                  ? 'bg-[#260E23] border-fuchsia-400/45 text-fuchsia-200'
                  : 'bg-[#0B1221] border-[#1E3156] text-slate-300'
              }`}
            >
              <Handshake
                className={`w-4 h-4 shrink-0 ${
                  round.minionWon ? 'text-fuchsia-300' : 'text-slate-400'
                }`}
              />
              <span>
                {round.minionWon
                  ? `Minion (${minion.name}) wygrał i zdobył +${POINTS_MINION_WIN} pkt!`
                  : `Minion (${minion.name}) nie zdobył punktów (0 pkt).`}
              </span>
            </div>
          )}

          {!round.winner && round.autoWinner === 'IMPOSTORS' && minion && (
            <div className="mb-4 rounded-2xl bg-[#1A0918] border border-fuchsia-400/50 p-3.5 space-y-3">
              <div className="text-xs font-extrabold text-fuchsia-200 text-center">
                Wygrali Impostorzy — potwierdź punkty dla ról specjalnych
              </div>

              <div className="space-y-2.5">
                {survivor && !survivorEliminatedInVoting && (
                  <div className="rounded-xl bg-[#071A1D] border border-teal-400/40 p-3">
                    <div className="text-xs font-extrabold text-white mb-2">
                      Czy wygrał Survivor? ({survivor.name})
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={draftSurvivorWon}
                        onClick={() => {
                          soundFX.playTap();
                          setDraftSurvivorWon(true);
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-extrabold cursor-pointer ${
                          draftSurvivorWon
                            ? 'bg-[#0F766E] border-teal-300/70 text-white'
                            : 'bg-[#051013] border-[#18383D] text-slate-400'
                        }`}
                      >
                        Tak (+{POINTS_SURVIVOR_WIN} pkt)
                      </button>
                      <button
                        type="button"
                        aria-pressed={!draftSurvivorWon}
                        onClick={() => {
                          soundFX.playTap();
                          setDraftSurvivorWon(false);
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-extrabold cursor-pointer ${
                          !draftSurvivorWon
                            ? 'bg-[#17233B] border-[#3A568C] text-white'
                            : 'bg-[#051013] border-[#18383D] text-slate-400'
                        }`}
                      >
                        Nie (0 pkt)
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-[#1F0B1C] border border-fuchsia-400/40 p-3">
                  <div className="text-xs font-extrabold text-white mb-2">
                    Czy wygrał Minion? ({minion.name})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={draftMinionWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftMinionWon(true);
                      }}
                      className={`min-h-[38px] rounded-xl border text-xs font-extrabold cursor-pointer ${
                        draftMinionWon
                          ? 'bg-[#A21CAF] border-fuchsia-300/70 text-white'
                          : 'bg-[#120610] border-[#3D1B38] text-slate-400'
                      }`}
                    >
                      Tak (+{POINTS_MINION_WIN} pkt)
                    </button>
                    <button
                      type="button"
                      aria-pressed={!draftMinionWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftMinionWon(false);
                      }}
                      className={`min-h-[38px] rounded-xl border text-xs font-extrabold cursor-pointer ${
                        !draftMinionWon
                          ? 'bg-[#17233B] border-[#3A568C] text-white'
                          : 'bg-[#120610] border-[#3D1B38] text-slate-400'
                      }`}
                    >
                      Nie (0 pkt)
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="confirm-auto-minion-btn"
                onClick={() =>
                  onAwardWinner(
                    'IMPOSTORS',
                    survivor && !survivorEliminatedInVoting ? draftSurvivorWon : false,
                    draftMinionWon
                  )
                }
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#9F1239] to-[#BE123C] hover:to-[#E11D48] border border-rose-300/40 text-white font-extrabold text-sm cursor-pointer active:scale-[0.985]"
              >
                Zatwierdź i przyznaj punkty
              </button>
            </div>
          )}

          {!round.winner && !(round.autoWinner === 'IMPOSTORS' && minion) && (
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => handleSelectFactionWinner('CITIZENS')}
                className="min-h-[52px] px-2.5 py-2 rounded-xl bg-[#0C1D42] hover:bg-[#142B5E] border border-[#2B52A8]/70 text-blue-100 font-extrabold text-xs leading-tight text-center flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.985]"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#60A5FA] shrink-0" />
                  <span>Wygrali Obywatele</span>
                </span>
                <span className="text-[11px] font-bold text-[#93C5FD]/85 tabular-nums">
                  +{POINTS_CITIZEN_WIN} pkt
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectFactionWinner('IMPOSTORS')}
                className="min-h-[52px] px-2.5 py-2 rounded-xl bg-[#1F0B16] hover:bg-[#2E1121] border border-rose-500/45 text-rose-200 font-extrabold text-xs leading-tight text-center flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.985]"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Wygrali Impostorzy</span>
                </span>
                <span className="text-[11px] font-bold text-rose-300/85 tabular-nums">
                  +{POINTS_IMPOSTOR_WIN} pkt
                </span>
              </button>

              {jester && (
                <button
                  type="button"
                  onClick={() => handleSelectFactionWinner('JESTER')}
                  className="col-span-2 min-h-[48px] px-3 py-2 rounded-xl bg-[#161030] hover:bg-[#211847] border border-indigo-400/50 text-indigo-200 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap active:scale-[0.985]"
                >
                  <Sparkles className="w-4 h-4 text-indigo-300 shrink-0" />
                  <span>Wygrał Błazen (Jester) (+{POINTS_JESTER_WIN} pkt)</span>
                </button>
              )}
            </div>
          )}

          {/* Full Standings with True Roles & Score Bars */}
          <ul className="space-y-2" aria-label="Punktacja graczy">
            {sortedStandings.map(({ player, total, delta, isEliminated }, rankIdx) => {
              const barPct = total > 0 ? Math.max(8, Math.round((total / maxScore) * 100)) : 0;
              return (
                <li
                  key={player.index}
                  className={`relative overflow-hidden rounded-xl border px-3 py-2.5 ${
                    rankIdx === 0 && total > 0
                      ? 'bg-[#0B1733] border-[#2B52A8]/65'
                      : 'bg-[#0A1121] border-[#172645]'
                  }`}
                >
                  {barPct > 0 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-[#1E3A8A]/22 transition-all duration-300"
                      style={{ width: `${barPct}%` }}
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-2 text-[13px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-xs font-extrabold w-5 tabular-nums shrink-0 ${
                          rankIdx === 0 && total > 0 ? 'text-[#60A5FA]' : 'text-slate-500'
                        }`}
                      >
                        {rankIdx + 1}.
                      </span>
                      <span className="font-extrabold text-white truncate">
                        {player.name}
                      </span>
                      <span className={`text-xs font-bold shrink-0 ${getRoleBadgeStyle(player.role)}`}>
                        {getRoleLabel(player.role)}
                      </span>
                      {isEliminated && (
                        <UserX
                          className="w-3.5 h-3.5 text-slate-500 shrink-0"
                          aria-label="Wyeliminowany"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      {delta > 0 && (
                        <span
                          className={`font-extrabold ${getRoleBadgeStyle(player.role)}`}
                        >
                          +{delta}
                        </span>
                      )}
                      <span className="font-extrabold text-white">
                        {total} pkt
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      {/* Sticky Bottom Action Dock */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3 space-y-2">
        {remainingUnusedPairs === 0 ? (
          <div className="space-y-2">
            <div
              role="alert"
              className="rounded-xl bg-[#19120B] border border-amber-500/45 px-3.5 py-2.5 text-xs font-semibold text-amber-100 leading-snug text-center"
            >
              Wszystkie hasła w wybranych kategoriach zostały już wykorzystane. Kliknij reset, aby zagrać dalej.
            </div>
            <button
              type="button"
              onClick={onResetWordHistory}
              className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#B45309] to-[#D97706] hover:to-[#F59E0B] active:scale-[0.985] border border-amber-300/40 text-white font-extrabold text-[16px] flex items-center justify-center gap-2.5 shadow-[0_10px_24px_rgba(217,119,6,0.3)] transition-all cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Resetuj pulę haseł</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-start="true"
            onClick={onNextRound}
            className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 shadow-[0_10px_24px_rgba(29,78,216,0.4)] transition-all cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Następna runda</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onGoToSetup}
            className="min-h-[46px] px-3 py-2 rounded-xl bg-[#0A1224] hover:bg-[#111E3A] border border-[#1D3158] text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4 text-[#60A5FA] shrink-0" />
            <span>Zmień graczy</span>
          </button>

          <button
            type="button"
            onClick={onGoToTitle}
            className="min-h-[46px] px-3 py-2 rounded-xl bg-[#0A1224] hover:bg-[#111E3A] border border-[#1D3158] text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-[#60A5FA] shrink-0" />
            <span>Menu główne</span>
          </button>
        </div>
      </footer>

      {/* Winner Role Check Modal: Survivor (all factions when alive) + Minion (when Impostors win) */}
      {pendingWinner && (askSurvivorForPending || askMinionForPending) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-award-confirm-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
        >
          {askSurvivorForPending && askMinionForPending && survivor && minion ? (
            <div className="w-full max-w-[390px] rounded-3xl bg-[#070C18] border border-rose-500/50 p-5 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)] animate-view-in">
              <div className="w-12 h-12 rounded-2xl bg-[#230B17] border border-rose-500/45 flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-6 h-6 text-rose-400" />
              </div>
              <h2
                id="role-award-confirm-title"
                className="text-xl font-extrabold text-white mb-1 leading-snug"
              >
                Wygrali Impostorzy
              </h2>
              <p className="text-xs font-semibold text-slate-400 mb-4">
                Potwierdź punkty dla ról specjalnych w tej rundzie.
              </p>

              <div className="space-y-3 text-left mb-5">
                {/* Survivor toggle */}
                <div className="rounded-2xl bg-[#071A1D] border border-teal-400/40 p-3.5">
                  <div className="flex items-center gap-2 mb-2.5">
                    <Shield className="w-4 h-4 text-teal-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white leading-tight">
                        Czy wygrał Survivor?
                      </div>
                      <div className="text-xs font-semibold text-teal-300 truncate">
                        {survivor.name}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="modal-survivor-yes"
                      aria-pressed={draftSurvivorWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftSurvivorWon(true);
                      }}
                      className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        draftSurvivorWon
                          ? 'bg-[#0F766E] border-teal-300/70 text-white'
                          : 'bg-[#051013] border-[#18383D] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Tak (+{POINTS_SURVIVOR_WIN} pkt)
                    </button>
                    <button
                      type="button"
                      data-testid="modal-survivor-no"
                      aria-pressed={!draftSurvivorWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftSurvivorWon(false);
                      }}
                      className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        !draftSurvivorWon
                          ? 'bg-[#17233B] border-[#3A568C] text-white'
                          : 'bg-[#051013] border-[#18383D] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Nie (0 pkt)
                    </button>
                  </div>
                </div>

                {/* Minion toggle */}
                <div className="rounded-2xl bg-[#1F0B1C] border border-fuchsia-400/40 p-3.5">
                  <div className="flex items-center gap-2 mb-2.5">
                    <Handshake className="w-4 h-4 text-fuchsia-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white leading-tight">
                        Czy wygrał Minion?
                      </div>
                      <div className="text-xs font-semibold text-fuchsia-300 truncate">
                        {minion.name}
                        {minionEliminatedInVoting ? ' · odpadł wcześniej' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="modal-minion-yes"
                      aria-pressed={draftMinionWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftMinionWon(true);
                      }}
                      className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        draftMinionWon
                          ? 'bg-[#A21CAF] border-fuchsia-300/70 text-white'
                          : 'bg-[#120610] border-[#3D1B38] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Tak (+{POINTS_MINION_WIN} pkt)
                    </button>
                    <button
                      type="button"
                      data-testid="modal-minion-no"
                      aria-pressed={!draftMinionWon}
                      onClick={() => {
                        soundFX.playTap();
                        setDraftMinionWon(false);
                      }}
                      className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        !draftMinionWon
                          ? 'bg-[#17233B] border-[#3A568C] text-white'
                          : 'bg-[#120610] border-[#3D1B38] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Nie (0 pkt)
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  data-testid="modal-confirm-roles"
                  onClick={() => {
                    const chosen = pendingWinner;
                    setPendingWinner(null);
                    onAwardWinner(chosen, draftSurvivorWon, draftMinionWon);
                  }}
                  className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#9F1239] to-[#BE123C] hover:to-[#E11D48] border border-rose-300/40 text-white font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap active:scale-[0.985]"
                >
                  Zatwierdź i przyznaj punkty
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playModalCancel();
                    setPendingWinner(null);
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl text-slate-400 hover:text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Anuluj
                </button>
              </div>
            </div>
          ) : askMinionForPending && minion ? (
            <div className="w-full max-w-[380px] rounded-3xl bg-[#070C18] border border-fuchsia-400/60 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)] animate-view-in">
              <div className="w-13 h-13 rounded-2xl bg-[#260E23] border border-fuchsia-400/45 flex items-center justify-center mx-auto mb-4">
                <Handshake className="w-6 h-6 text-fuchsia-300" />
              </div>
              <h2
                id="role-award-confirm-title"
                className="text-xl font-extrabold text-white mb-2 leading-snug"
              >
                Czy wygrał Minion?
              </h2>
              <p className="text-sm font-medium text-slate-300 leading-relaxed mb-6">
                W tej rundzie Minionem był(a){' '}
                <span className="font-extrabold text-fuchsia-300">{minion.name}</span>
                {minionEliminatedInVoting ? ' (odpadł wcześniej w głosowaniu).' : '.'}
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const chosen = pendingWinner;
                    setPendingWinner(null);
                    onAwardWinner(chosen, false, true);
                  }}
                  className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#86198F] to-[#A21CAF] hover:to-[#C026D3] border border-fuchsia-300/45 text-white font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap active:scale-[0.985]"
                >
                  Tak, wygrał (+{POINTS_MINION_WIN} pkt)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = pendingWinner;
                    setPendingWinner(null);
                    onAwardWinner(chosen, false, false);
                  }}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0C1427] hover:bg-[#13203D] border border-[#1E335C] text-slate-200 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap active:scale-[0.985]"
                >
                  Nie, nie wygrał (0 pkt)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playModalCancel();
                    setPendingWinner(null);
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl text-slate-400 hover:text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Anuluj
                </button>
              </div>
            </div>
          ) : (
            survivor && (
              <div className="w-full max-w-[380px] rounded-3xl bg-[#070C18] border border-teal-400/60 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)] animate-view-in">
                <div className="w-13 h-13 rounded-2xl bg-[#082226] border border-teal-400/45 flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-6 h-6 text-teal-300" />
                </div>
                <h2
                  id="role-award-confirm-title"
                  className="text-xl font-extrabold text-white mb-2 leading-snug"
                >
                  Czy Survivor przetrwał do końca gry?
                </h2>
                <p className="text-sm font-medium text-slate-300 leading-relaxed mb-6">
                  W tej rundzie Survivorem był(a){' '}
                  <span className="font-extrabold text-teal-300">{survivor.name}</span>.
                </p>
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = pendingWinner;
                      setPendingWinner(null);
                      onAwardWinner(chosen, true, false);
                    }}
                    className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:to-[#14B8A6] border border-teal-300/45 text-white font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap active:scale-[0.985]"
                  >
                    Tak, przetrwał (+{POINTS_SURVIVOR_WIN} pkt)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = pendingWinner;
                      setPendingWinner(null);
                      onAwardWinner(chosen, false, false);
                    }}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0C1427] hover:bg-[#13203D] border border-[#1E335C] text-slate-200 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap active:scale-[0.985]"
                  >
                    Nie, odpadł wcześniej (0 pkt)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalCancel();
                      setPendingWinner(null);
                    }}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl text-slate-400 hover:text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Anuluj
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
