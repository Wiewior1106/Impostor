import { useMemo, useState } from 'react';
import {
  Check,
  Crosshair,
  EyeOff,
  Handshake,
  HelpCircle,
  KeyRound,
  Lock,
  MessageSquareText,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Trophy,
  UserX,
  Users,
} from 'lucide-react';
import {
  checkPostEliminationWinner,
  getRoleInstrumentalLabel,
  getRoleLabel,
  resolveSheriffShot,
  resolveVotingRound,
  type VotingResolutionOutcome,
} from '../game/engine';
import { soundFX } from '../game/sound';
import type {
  AssignedPlayer,
  ImpostorGuessDeclaration,
  PlayerRole,
  RoundWinner,
  VoteEntry,
} from '../game/types';

interface VotingScreenProps {
  roundNumber: number;
  players: AssignedPlayer[];
  eliminatedIndices: number[];
  sheriffShotUsed: boolean;
  revealRoleAfterVote: boolean;
  categoryName?: string | null;
  onApplyEliminations: (nextEliminated: number[]) => void;
  onSheriffShotUsed: (nextEliminated: number[]) => void;
  onContinueDiscussion: (notice: string) => void;
  onFinishRound: (
    winner: RoundWinner,
    reason: string,
    nextEliminated: number[]
  ) => void;
  onAbortToMenu: () => void;
}

type VotingPhase = 'HANDOFF' | 'CAST_VOTE' | 'RESULT';
type SheriffStep = 'DECISION' | 'SHERIFF_RESULT';

function formatVotesWord(count: number): string {
  if (count === 1) return 'głos';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) {
    return 'głosy';
  }
  return 'głosów';
}

function formatTiedPlayersList(names: string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} a ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} i ${names[names.length - 1]}`;
}

function getRoleAccent(role: PlayerRole): {
  card: string;
  iconBox: string;
  text: string;
  icon: typeof KeyRound;
} {
  switch (role) {
    case 'IMPOSTOR':
      return {
        card: 'from-[#230B17] to-[#130810] border-rose-500/55',
        iconBox: 'bg-rose-500/15 border-rose-500/40 text-rose-400',
        text: 'text-rose-300',
        icon: ShieldAlert,
      };
    case 'PARANOID':
      return {
        card: 'from-[#1F102E] to-[#11081A] border-purple-400/55',
        iconBox: 'bg-purple-500/15 border-purple-400/40 text-purple-300',
        text: 'text-purple-300',
        icon: HelpCircle,
      };
    case 'MINION':
      return {
        card: 'from-[#260E23] to-[#140713] border-fuchsia-400/55',
        iconBox: 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-300',
        text: 'text-fuchsia-300',
        icon: Handshake,
      };
    case 'SHERIFF':
      return {
        card: 'from-[#241B08] to-[#120E04] border-amber-400/55',
        iconBox: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
        text: 'text-amber-300',
        icon: Crosshair,
      };
    case 'JESTER':
      return {
        card: 'from-[#19123B] to-[#0E0B21] border-indigo-400/55',
        iconBox: 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300',
        text: 'text-indigo-300',
        icon: Sparkles,
      };
    case 'SURVIVOR':
      return {
        card: 'from-[#0A2529] to-[#061417] border-teal-400/55',
        iconBox: 'bg-teal-500/15 border-teal-400/40 text-teal-300',
        text: 'text-teal-300',
        icon: Shield,
      };
    default:
      return {
        card: 'from-[#0B1C40] to-[#071127] border-[#3B63C4]/60',
        iconBox: 'bg-[#102657] border-[#3B63C4]/50 text-[#93C5FD]',
        text: 'text-[#93C5FD]',
        icon: KeyRound,
      };
  }
}

export function VotingScreen({
  roundNumber,
  players,
  eliminatedIndices,
  sheriffShotUsed,
  revealRoleAfterVote,
  categoryName = null,
  onApplyEliminations,
  onSheriffShotUsed,
  onContinueDiscussion,
  onFinishRound,
  onAbortToMenu,
}: VotingScreenProps) {
  const alivePlayers = useMemo(() => {
    const eliminatedSet = new Set(eliminatedIndices);
    return players.filter((p) => !eliminatedSet.has(p.index));
  }, [players, eliminatedIndices]);

  const [phase, setPhase] = useState<VotingPhase>('HANDOFF');
  const [voterPos, setVoterPos] = useState(0);
  const [votes, setVotes] = useState<VoteEntry[]>([]);
  const [guessDeclarations, setGuessDeclarations] = useState<
    ImpostorGuessDeclaration[]
  >([]);
  const [runoffIndices, setRunoffIndices] = useState<number[] | null>(null);

  // Per-voter UI state
  const [selectedTarget, setSelectedTarget] = useState<number | 'SKIP' | null>(null);

  // Resolution state
  const [outcome, setOutcome] = useState<VotingResolutionOutcome | null>(null);
  const [guessQueuePos, setGuessQueuePos] = useState(0);
  const [missedGuessers, setMissedGuessers] = useState<
    ImpostorGuessDeclaration[]
  >([]);
  const [sheriffStep, setSheriffStep] = useState<SheriffStep>('DECISION');
  const [selectedSheriffTarget, setSelectedSheriffTarget] = useState<number | null>(null);
  const [sheriffResolved, setSheriffResolved] = useState<{
    action: 'PASS' | 'HIT' | 'HIT_JESTER' | 'MISS';
    sheriffName: string;
    targetName?: string;
    targetRole?: PlayerRole;
    nextEliminated: number[];
    winner: RoundWinner | null;
  } | null>(null);

  const currentVoter = alivePlayers[voterPos] ?? null;
  const isTrueImpostor = currentVoter?.role === 'IMPOSTOR';

  const candidateTargets = useMemo(() => {
    if (!currentVoter) return [];
    const base = runoffIndices
      ? alivePlayers.filter((p) => runoffIndices.includes(p.index))
      : alivePlayers;
    return base.filter((p) => p.index !== currentVoter.index);
  }, [alivePlayers, currentVoter, runoffIndices]);

  const effectiveEliminatedIndices = useMemo(() => {
    if (missedGuessers.length === 0) return eliminatedIndices;
    const set = new Set(eliminatedIndices);
    for (const m of missedGuessers) set.add(m.playerIndex);
    return Array.from(set).sort((a, b) => a - b);
  }, [eliminatedIndices, missedGuessers]);

  const applyOutcomeSideEffects = (result: VotingResolutionOutcome) => {
    if (result.kind === 'GUESS_PENDING') {
      soundFX.playModalOpen();
    } else if (result.kind === 'JESTER_WIN') {
      soundFX.playImpostorReveal();
      onApplyEliminations(result.nextEliminated);
    } else if (result.kind === 'POST_MISS_RESULT') {
      soundFX.playImpostorReveal();
      onApplyEliminations(result.nextEliminated);
    } else if (
      result.kind === 'TIE' ||
      result.kind === 'RUNOFF_TIE' ||
      result.kind === 'NO_VOTES' ||
      result.kind === 'CONTINUE_WIN' ||
      result.kind === 'CONTINUE_TIE'
    ) {
      soundFX.playTieAlert();
    } else if (result.kind === 'SHERIFF_PROMPT') {
      soundFX.playModalOpen();
    } else if (result.kind === 'ELIMINATION') {
      soundFX.playImpostorReveal();
      onApplyEliminations(result.nextEliminated);
    }
  };

  const finalizeAfterLastVoter = (
    finalVotes: VoteEntry[],
    finalDeclarations: ImpostorGuessDeclaration[]
  ) => {
    const result = resolveVotingRound({
      players,
      eliminatedIndices,
      sheriffShotUsed,
      votes: finalVotes,
      guessDeclarations: finalDeclarations,
      isRunoff: runoffIndices !== null,
    });

    setOutcome(result);
    setGuessQueuePos(0);
    setMissedGuessers([]);
    setSheriffStep('DECISION');
    setSelectedSheriffTarget(null);
    setSheriffResolved(null);
    setPhase('RESULT');
    applyOutcomeSideEffects(result);
  };

  const advanceToNextVoter = (
    nextVotes: VoteEntry[],
    nextDeclarations: ImpostorGuessDeclaration[]
  ) => {
    setSelectedTarget(null);
    setVotes(nextVotes);
    setGuessDeclarations(nextDeclarations);

    if (voterPos + 1 >= alivePlayers.length) {
      finalizeAfterLastVoter(nextVotes, nextDeclarations);
    } else {
      setVoterPos((prev) => prev + 1);
      setPhase('HANDOFF');
    }
  };

  const handleConfirmVote = () => {
    if (!currentVoter || selectedTarget === null) return;
    // Strictly identical sound for vote, "Gramy dalej", or guess declaration!
    soundFX.playVoteCast();
    const entry: VoteEntry = {
      voterIndex: currentVoter.index,
      targetIndex: selectedTarget === 'SKIP' ? null : selectedTarget,
    };
    advanceToNextVoter([...votes, entry], guessDeclarations);
  };

  const handleDeclareImpostorGuess = () => {
    if (!currentVoter || !isTrueImpostor) return;
    // Strictly identical sound so nobody hears that Impostor declared a guess!
    soundFX.playVoteCast();
    const declaration: ImpostorGuessDeclaration = {
      playerIndex: currentVoter.index,
      playerName: currentVoter.name,
    };
    // Mutually exclusive with voting: ends turn immediately with no vote cast.
    advanceToNextVoter(votes, [...guessDeclarations, declaration]);
  };

  const handleStartRunoff = (tiedIndices: number[]) => {
    soundFX.playTap('confirm');
    setRunoffIndices(tiedIndices);
    setVoterPos(0);
    setVotes([]);
    setGuessDeclarations([]);
    setSelectedTarget(null);
    setOutcome(null);
    setGuessQueuePos(0);
    setMissedGuessers([]);
    setPhase('HANDOFF');
  };

  const handleSheriffPass = (sheriff: AssignedPlayer) => {
    soundFX.playTap('default');
    const nextElim = Array.from(
      new Set([...effectiveEliminatedIndices, sheriff.index])
    ).sort((a, b) => a - b);
    onApplyEliminations(nextElim);
    const win = checkPostEliminationWinner(players, nextElim);
    setSheriffResolved({
      action: 'PASS',
      sheriffName: sheriff.name,
      nextEliminated: nextElim,
      winner: win,
    });
    setSheriffStep('SHERIFF_RESULT');
  };

  const handleSheriffShoot = (
    sheriff: AssignedPlayer,
    target: AssignedPlayer
  ) => {
    const shot = resolveSheriffShot(
      sheriff.index,
      target.index,
      players,
      effectiveEliminatedIndices
    );
    soundFX.playImpostorReveal();
    onSheriffShotUsed(shot.nextEliminated);
    const win = checkPostEliminationWinner(players, shot.nextEliminated);
    setSheriffResolved({
      action:
        shot.hitKind === 'JESTER'
          ? 'HIT_JESTER'
          : shot.hitKind === 'IMPOSTOR_TEAM'
          ? 'HIT'
          : 'MISS',
      sheriffName: sheriff.name,
      targetName: target.name,
      targetRole: target.role,
      nextEliminated: shot.nextEliminated,
      winner: win,
    });
    setSheriffStep('SHERIFF_RESULT');
  };

  const missedNamesText = missedGuessers.map((m) => m.playerName).join(', ');
  const renderMissedGuessBanner = () => {
    if (missedGuessers.length === 0) return null;
    return (
      <div
        data-testid="missed-guess-banner"
        className="w-full rounded-xl bg-[#1F0B16] border border-rose-500/45 px-3.5 py-2.5 text-xs font-bold text-rose-200 text-left flex items-center gap-2"
      >
        <UserX className="w-4 h-4 text-rose-400 shrink-0" />
        <span>
          {missedNamesText} chybił(a) hasło i odpada z gry — poniżej wynik głosowania.
        </span>
      </div>
    );
  };
  const withMissedPrefix = (notice: string) =>
    missedGuessers.length > 0
      ? `${missedNamesText} chybił(a) hasło i odpada. ${notice}`
      : notice;

  const renderVoteBreakdown = (
    counts: Record<number, number>,
    skippedCount: number
  ) => {
    const rows: Array<{
      key: string;
      label: string;
      count: number;
      isContinue?: boolean;
    }> = Object.entries(counts)
      .map(([idxStr, count]) => ({
        player: players[Number(idxStr)],
        count,
      }))
      .filter((e) => Boolean(e.player))
      .map(({ player, count }) => ({
        key: `p-${player.index}`,
        label: player.name,
        count,
      }));

    if (skippedCount > 0) {
      rows.push({
        key: 'continue',
        label: 'Gramy dalej',
        count: skippedCount,
        isContinue: true,
      });
    }

    rows.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.isContinue && !b.isContinue) return -1;
      if (!a.isContinue && b.isContinue) return 1;
      return a.label.localeCompare(b.label, 'pl');
    });

    if (rows.length === 0) return null;

    return (
      <section
        aria-label="Wyniki głosowania"
        className="w-full rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5 text-left"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5 text-xs font-extrabold text-slate-300">
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Podsumowanie głosów (anonimowe)</span>
          </span>
        </div>
        <ul className="space-y-1.5">
          {rows.map((row) => (
            <li
              key={row.key}
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold ${
                row.isContinue
                  ? 'bg-[#0C1A35] border-[#2B52A8]/65'
                  : 'bg-[#0B1325] border-[#182B4E]'
              }`}
            >
              <span
                className={`truncate flex items-center gap-1.5 ${
                  row.isContinue ? 'text-[#BFDBFE]' : 'text-white'
                }`}
              >
                {row.isContinue && <SkipForward className="w-3.5 h-3.5 shrink-0 text-[#60A5FA]" />}
                <span>{row.label}</span>
              </span>
              <span className="text-[#93C5FD] tabular-nums shrink-0">
                {row.count} {formatVotesWord(row.count)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  // ==================== HANDOFF ====================
  if (phase === 'HANDOFF' && currentVoter) {
    return (
      <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
        <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-sm font-extrabold text-white tabular-nums">
            <span>Tajne głosowanie</span>
            {runoffIndices && (
              <span className="text-xs font-extrabold text-amber-300">· Dogrywka</span>
            )}
          </div>
          <span className="text-xs font-extrabold text-[#93C5FD] tabular-nums shrink-0">
            {voterPos + 1}/{alivePlayers.length}
          </span>
        </header>

        <div className="w-full h-1 bg-[#0C1427]" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA] transition-all duration-300"
            style={{
              width: `${Math.round((voterPos / Math.max(1, alivePlayers.length)) * 100)}%`,
            }}
          />
        </div>

        <main className="flex-1 flex flex-col items-center justify-center px-5 py-8 text-center animate-view-in">
          <div className="w-20 h-20 rounded-3xl bg-[#0B1733] border border-[#2B52A8]/70 flex items-center justify-center mb-6 shadow-[0_14px_40px_rgba(29,78,216,0.28)]">
            <Lock className="w-9 h-9 text-[#93C5FD]" />
          </div>

          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#93C5FD] mb-2">
            Podaj telefon do
          </p>
          <h1
            data-testid="voting-handoff-player-name"
            className="text-4xl font-black text-white tracking-tight break-words max-w-full mb-3"
          >
            {currentVoter.name}
          </h1>
          <p className="text-sm font-semibold text-slate-400 max-w-[30ch] leading-relaxed">
            Upewnij się, że nikt inny nie patrzy na ekran przed oddaniem głosu.
          </p>
        </main>

        <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5 space-y-2">
          <button
            type="button"
            data-testid="voting-ready-btn"
            onClick={() => {
              soundFX.playTap();
              setSelectedTarget(null);
              setPhase('CAST_VOTE');
            }}
            className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(29,78,216,0.42)] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Jestem gotowy</span>
          </button>
          <button
            type="button"
            onClick={onAbortToMenu}
            className="w-full min-h-[40px] rounded-xl text-xs font-bold text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
          >
            Wróć do menu
          </button>
        </footer>
      </div>
    );
  }

  // ==================== CAST_VOTE ====================
  if (phase === 'CAST_VOTE' && currentVoter) {
    return (
      <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
        <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-white truncate">
            Głosuje: <span className="text-[#93C5FD]">{currentVoter.name}</span>
          </div>
          <span className="text-xs font-extrabold text-[#93C5FD] tabular-nums shrink-0">
            {voterPos + 1}/{alivePlayers.length}
          </span>
        </header>

        <main className="flex-1 w-full px-4 py-4 pb-6 space-y-4 animate-view-in">
          <div className="text-center pt-1">
            <h1 className="text-2xl font-black text-white tracking-tight">
              {runoffIndices ? 'Dogrywka — kogo eliminujesz?' : 'Na kogo głosujesz?'}
            </h1>
            {categoryName && (
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Kategoria: {categoryName}
              </p>
            )}
          </div>

          {/* Candidate Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            {candidateTargets.map((target) => {
              const selected = selectedTarget === target.index;
              return (
                <button
                  key={target.index}
                  type="button"
                  data-testid={`vote-target-${target.index}`}
                  aria-pressed={selected}
                  onClick={() => {
                    soundFX.playTap();
                    setSelectedTarget(target.index);
                  }}
                  className={`min-h-[62px] px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer active:scale-[0.98] ${
                    selected
                      ? 'bg-gradient-to-br from-[#162C63] to-[#0D1A38] border-[#60A5FA] text-white shadow-[0_6px_18px_rgba(37,99,235,0.28)]'
                      : 'bg-[#070C18] hover:bg-[#0D172E] border-[#1A2D52] text-slate-200'
                  }`}
                >
                  <span className="text-[15px] font-extrabold truncate">
                    {target.name}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#2563EB] border-[#93C5FD] text-white'
                        : 'border-[#2B4370]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Continue Playing ("Gramy dalej") Option — hidden during runoff */}
          {!runoffIndices && (
            <button
              type="button"
              data-testid="vote-skip-btn"
              aria-pressed={selectedTarget === 'SKIP'}
              onClick={() => {
                soundFX.playTap();
                setSelectedTarget('SKIP');
              }}
              className={`w-full min-h-[60px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.985] ${
                selectedTarget === 'SKIP'
                  ? 'bg-gradient-to-br from-[#162C63] to-[#0D1A38] border-[#60A5FA] text-white shadow-[0_6px_18px_rgba(37,99,235,0.28)]'
                  : 'bg-[#070C18] hover:bg-[#0D172E] border-[#1A2D52] text-slate-200'
              }`}
            >
              <span className="flex items-center gap-3 text-left min-w-0">
                <SkipForward
                  className={`w-5 h-5 shrink-0 ${
                    selectedTarget === 'SKIP' ? 'text-[#93C5FD]' : 'text-slate-400'
                  }`}
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-[15px] font-extrabold">Gramy dalej</span>
                  <span className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    bez wyrzucania
                  </span>
                </span>
              </span>
              <span
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                  selectedTarget === 'SKIP'
                    ? 'bg-[#2563EB] border-[#93C5FD] text-white'
                    : 'border-[#2B4370]'
                }`}
              >
                {selectedTarget === 'SKIP' && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          )}

          {/* True Impostor ONLY: Declare Word Guess (mutually exclusive with voting) */}
          {isTrueImpostor && (
            <section className="pt-2.5 border-t border-[#152442]">
              <button
                type="button"
                data-testid="impostor-guess-declare-btn"
                onClick={handleDeclareImpostorGuess}
                className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-gradient-to-r from-[#2B0D1C] to-[#1A0812] hover:from-[#3A1125] border border-rose-500/60 text-rose-200 font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(225,29,72,0.2)] transition-all cursor-pointer active:scale-[0.985]"
              >
                <MessageSquareText className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Deklaruję odgadnięcie hasła</span>
              </button>
            </section>
          )}
        </main>

        <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
          <button
            type="button"
            data-testid="confirm-vote-btn"
            disabled={selectedTarget === null}
            onClick={handleConfirmVote}
            className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] disabled:opacity-40 disabled:pointer-events-none active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(29,78,216,0.42)] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Zatwierdź głos</span>
          </button>
        </footer>
      </div>
    );
  }

  // ==================== RESULT ====================
  if (phase === 'RESULT' && outcome) {
    // 1. Impostor declared a word guess — group listens aloud and confirms the outcome
    if (outcome.kind === 'GUESS_PENDING') {
      const currentDecl =
        outcome.declarations[guessQueuePos] ?? outcome.declarations[0];

      const handleConfirmHit = () => {
        soundFX.playImpostorReveal();
        // Absolute priority: no vote elimination (including Jester) takes effect
        const reason = `${currentDecl.playerName} odgadł(a) hasło graczy!`;
        onFinishRound('IMPOSTORS', reason, eliminatedIndices);
      };

      const handleConfirmMiss = () => {
        const nextMissedList = [...missedGuessers, currentDecl];
        const nextMissedIndices = nextMissedList.map((m) => m.playerIndex);
        const mergedElim = Array.from(
          new Set([...eliminatedIndices, ...nextMissedIndices])
        ).sort((a, b) => a - b);

        setMissedGuessers(nextMissedList);
        onApplyEliminations(mergedElim);

        const nextPos = guessQueuePos + 1;
        if (nextPos < outcome.declarations.length) {
          soundFX.playImpostorReveal();
          setGuessQueuePos(nextPos);
          return;
        }

        // All declared Impostors missed -> NOW tally the standard votes from this same round!
        const nextOutcome = resolveVotingRound({
          players,
          eliminatedIndices,
          sheriffShotUsed,
          votes,
          guessDeclarations: [],
          missedGuesserIndices: nextMissedIndices,
          isRunoff: runoffIndices !== null,
        });
        setOutcome(nextOutcome);
        setSheriffStep('DECISION');
        setSelectedSheriffTarget(null);
        setSheriffResolved(null);
        applyOutcomeSideEffects(nextOutcome);
      };

      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Deklaracja
            </span>
            {outcome.declarations.length > 1 && (
              <span className="text-xs font-extrabold text-rose-300 tabular-nums">
                {guessQueuePos + 1}/{outcome.declarations.length}
              </span>
            )}
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-5">
            {renderMissedGuessBanner()}

            <div className="relative flex items-center justify-center w-28 h-28">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-rose-500/20 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-1 rounded-full border border-rose-500/35"
              />
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-[#2B0C1A] to-[#14070D] border border-rose-500/60 flex items-center justify-center shadow-[0_14px_45px_rgba(225,29,72,0.38)]">
                <MessageSquareText className="w-9 h-9 text-rose-400" />
              </div>
            </div>

            <div className="space-y-2.5">
              <h1
                data-testid="vote-result-headline"
                className="text-[28px] font-black text-white leading-tight"
              >
                Impostor odgaduje hasło
              </h1>
              <p className="text-base font-bold text-rose-200 leading-snug">
                {currentDecl.playerName} deklaruje próbę odgadnięcia!
              </p>
            </div>
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5 space-y-2.5">
            <button
              type="button"
              data-testid="impostor-guess-hit-btn"
              onClick={handleConfirmHit}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#9F1239] to-[#E11D48] hover:to-[#F43F5E] border border-rose-300/45 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(190,18,60,0.42)] transition-all cursor-pointer active:scale-[0.985]"
            >
              <Trophy className="w-5 h-5 shrink-0" />
              <span>Impostor odgadł hasło</span>
            </button>
            <button
              type="button"
              data-testid="impostor-guess-miss-btn"
              onClick={handleConfirmMiss}
              className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] border border-[#60A5FA]/35 text-white font-extrabold text-base flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.985]"
            >
              <UserX className="w-5 h-5 shrink-0" />
              <span>Impostor chybił</span>
            </button>
          </footer>
        </div>
      );
    }

    // 1b. Post-miss outcome (missed Impostor was the last threat, or votes landed on that same missed Impostor)
    if (outcome.kind === 'POST_MISS_RESULT') {
      const names = outcome.missedGuesserIndices
        .map((idx) => players[idx]?.name)
        .filter(Boolean)
        .join(', ');
      const citizensWon = outcome.winner === 'CITIZENS';
      const reason = citizensWon
        ? `${names} chybił(a) hasło i odpada z gry — wygrali Obywatele!`
        : `${names} chybił(a) hasło i odpada z gry.`;
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-[#0C1D42] border border-[#3B63C4]/65 flex items-center justify-center shadow-[0_14px_40px_rgba(29,78,216,0.3)]">
              {citizensWon ? (
                <ShieldCheck className="w-10 h-10 text-[#60A5FA]" />
              ) : (
                <UserX className="w-9 h-9 text-rose-400" />
              )}
            </div>

            <div>
              <h1
                data-testid="vote-result-headline"
                className="text-2xl font-black text-white leading-tight"
              >
                {citizensWon
                  ? 'Wygrali Obywatele!'
                  : `${names} chybił(a) i odpada z gry!`}
              </h1>
            </div>

            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            {citizensWon ? (
              <button
                type="button"
                data-testid="vote-result-finish-btn"
                onClick={() =>
                  onFinishRound('CITIZENS', reason, outcome.nextEliminated)
                }
                className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
              >
                <Trophy className="w-5 h-5 shrink-0" />
                <span>Wygrali Obywatele · Punkty</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="continue-discussion-btn"
                onClick={() => onContinueDiscussion(reason)}
                className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
              >
                <RefreshCw className="w-5 h-5 shrink-0" />
                <span>Kolejna runda</span>
              </button>
            )}
          </footer>
        </div>
      );
    }

    // 3a. "Gramy dalej" won outright
    if (outcome.kind === 'CONTINUE_WIN') {
      const notice = 'Większość wybrała: Gramy dalej – nikt nie odpada!';
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            {renderMissedGuessBanner()}
            <div className="w-20 h-20 rounded-3xl bg-[#0B1733] border border-[#2B52A8]/65 flex items-center justify-center shadow-[0_14px_40px_rgba(29,78,216,0.28)]">
              <SkipForward className="w-9 h-9 text-[#93C5FD]" />
            </div>
            <div>
              <h1
                data-testid="vote-result-headline"
                className="text-2xl font-black text-white leading-tight"
              >
                {notice}
              </h1>
            </div>
            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="continue-discussion-btn"
              onClick={() => onContinueDiscussion(withMissedPrefix(notice))}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
            >
              <RefreshCw className="w-5 h-5 shrink-0" />
              <span>Kolejna runda</span>
            </button>
          </footer>
        </div>
      );
    }

    // 3b. Tie between "Gramy dalej" and one or more players ("Gramy dalej" wins priority)
    if (outcome.kind === 'CONTINUE_TIE') {
      const notice = 'Remis ze wskazaniem na „Gramy dalej” – nikt nie odpada!';
      const tiedNames = outcome.tiedIndices
        .map((idx) => players[idx]?.name)
        .filter(Boolean)
        .join(', ');
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            {renderMissedGuessBanner()}
            <div className="w-20 h-20 rounded-3xl bg-[#0B1733] border border-[#3B63C4]/70 flex items-center justify-center shadow-[0_14px_40px_rgba(29,78,216,0.28)]">
              <SkipForward className="w-9 h-9 text-[#93C5FD]" />
            </div>
            <div>
              <h1
                data-testid="vote-result-headline"
                className="text-2xl font-black text-white leading-tight mb-2"
              >
                {notice}
              </h1>
              <p className="text-sm font-semibold text-slate-300 max-w-[34ch] mx-auto leading-relaxed">
                Po {outcome.skippedCount} {formatVotesWord(outcome.skippedCount)}: „Gramy dalej” oraz{' '}
                <span className="text-white font-extrabold">{tiedNames}</span>
              </p>
            </div>
            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="continue-discussion-btn"
              onClick={() => onContinueDiscussion(withMissedPrefix(notice))}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
            >
              <RefreshCw className="w-5 h-5 shrink-0" />
              <span>Kolejna runda</span>
            </button>
          </footer>
        </div>
      );
    }

    // 3c. No votes at all (edge case)
    if (outcome.kind === 'NO_VOTES') {
      const notice = 'Większość wybrała: Gramy dalej – nikt nie odpada!';
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-[#0B1733] border border-[#2B52A8]/60 flex items-center justify-center">
              <SkipForward className="w-9 h-9 text-[#93C5FD]" />
            </div>
            <h1 data-testid="vote-result-headline" className="text-2xl font-black text-white">
              Nikt nie odpada
            </h1>
            <p className="text-sm font-semibold text-slate-400 max-w-[30ch] leading-relaxed">
              Brak głosów na graczy. Przechodzimy do kolejnej rundy!
            </p>
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="continue-discussion-btn"
              onClick={() => onContinueDiscussion(notice)}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
            >
              <RefreshCw className="w-5 h-5 shrink-0" />
              <span>Kolejna runda</span>
            </button>
          </footer>
        </div>
      );
    }

    // 4a. Automatic runoff transition screen (tie between 2+ players)
    if (outcome.kind === 'TIE') {
      const tiedNamesList = outcome.tiedIndices
        .map((idx) => players[idx]?.name)
        .filter((name): name is string => Boolean(name));
      const formattedTied = formatTiedPlayersList(tiedNamesList);
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Remis
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-5">
            {renderMissedGuessBanner()}
            <div className="relative flex items-center justify-center w-28 h-28">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-amber-500/18 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-1 rounded-full border border-amber-400/35"
              />
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-[#261B0A] to-[#120D05] border border-amber-400/55 flex items-center justify-center shadow-[0_14px_40px_rgba(245,158,11,0.28)]">
                <Users className="w-9 h-9 text-amber-300" />
              </div>
            </div>

            <div className="space-y-2">
              <h1
                data-testid="vote-result-headline"
                className="text-[34px] font-black tracking-tight text-white leading-none"
              >
                DOGRYWKA
              </h1>
              <p
                data-testid="runoff-subtitle"
                className="text-base font-bold text-amber-200 leading-snug max-w-[34ch] mx-auto"
              >
                Dogrywka między: <span className="text-white font-black">{formattedTied}</span>
              </p>
            </div>

            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="start-runoff-btn"
              onClick={() => handleStartRunoff(outcome.tiedIndices)}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(29,78,216,0.42)] cursor-pointer active:scale-[0.985]"
            >
              <RefreshCw className="w-5 h-5 shrink-0" />
              <span>Przejdź do głosowania</span>
            </button>
          </footer>
        </div>
      );
    }

    // 4b. Second tie in runoff -> nobody eliminated, advance to next round
    if (outcome.kind === 'RUNOFF_TIE') {
      const tiedNamesList = outcome.tiedIndices
        .map((idx) => players[idx]?.name)
        .filter((name): name is string => Boolean(name));
      const formattedTied = formatTiedPlayersList(tiedNamesList);
      const notice = `Ponowny remis w dogrywce (${formattedTied}) – nikt nie odpada!`;
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik dogrywki
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            {renderMissedGuessBanner()}
            <div className="w-20 h-20 rounded-3xl bg-[#0B1733] border border-[#3B63C4]/70 flex items-center justify-center shadow-[0_14px_40px_rgba(29,78,216,0.28)]">
              <Users className="w-9 h-9 text-[#93C5FD]" />
            </div>
            <div>
              <h1
                data-testid="vote-result-headline"
                className="text-2xl font-black text-white leading-tight mb-2"
              >
                Ponowny remis w dogrywce!
              </h1>
              <p className="text-sm font-semibold text-slate-300 max-w-[34ch] mx-auto leading-relaxed">
                Po {outcome.maxVotes} {formatVotesWord(outcome.maxVotes)}:{' '}
                <span className="text-white font-extrabold">{formattedTied}</span>
              </p>
            </div>
            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="continue-discussion-btn"
              onClick={() => onContinueDiscussion(notice)}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
            >
              <RefreshCw className="w-5 h-5 shrink-0" />
              <span>Kolejna runda</span>
            </button>
          </footer>
        </div>
      );
    }

    // 5. Jester voted out -> instant solo win!
    if (outcome.kind === 'JESTER_WIN') {
      const reason = `Błazen (${outcome.eliminatedPlayer.name}) został przegłosowany i wygrywa!`;
      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-5">
            {renderMissedGuessBanner()}
            <div className="w-22 h-22 rounded-3xl bg-gradient-to-br from-[#231954] to-[#110C2B] border border-indigo-400/65 flex items-center justify-center shadow-[0_14px_45px_rgba(99,102,241,0.42)]">
              <Sparkles className="w-10 h-10 text-indigo-300" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-indigo-300 mb-2">
                Solo zwycięstwo
              </p>
              <h1
                data-testid="vote-result-headline"
                className="text-[28px] font-black text-white leading-tight mb-2"
              >
                Wygrał Błazen (Jester)!
              </h1>
              <p className="text-base font-bold text-indigo-200 leading-snug">
                {outcome.eliminatedPlayer.name} został(a) przegłosowany(a)!
              </p>
            </div>
            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            <button
              type="button"
              data-testid="vote-result-finish-btn"
              onClick={() => onFinishRound('JESTER', reason, outcome.nextEliminated)}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#4338CA] to-[#6366F1] hover:to-[#818CF8] border border-indigo-300/45 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(99,102,241,0.42)] cursor-pointer active:scale-[0.985]"
            >
              <Trophy className="w-5 h-5 shrink-0" />
              <span>Podsumowanie i punkty</span>
            </button>
          </footer>
        </div>
      );
    }

    // 6. Sheriff voted out (with unused shot) -> interactive shot mechanic!
    if (outcome.kind === 'SHERIFF_PROMPT') {
      const sheriff = outcome.sheriffPlayer;
      const effectiveSet = new Set(effectiveEliminatedIndices);
      const shootTargets = players.filter(
        (p) => !effectiveSet.has(p.index) && p.index !== sheriff.index
      );
      const pickedTarget =
        selectedSheriffTarget !== null
          ? shootTargets.find((t) => t.index === selectedSheriffTarget) ?? null
          : null;

      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Szeryf
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            {sheriffStep === 'DECISION' && renderMissedGuessBanner()}
            <div className="relative flex items-center justify-center w-24 h-24">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-amber-500/18 blur-2xl"
              />
              <div className="relative w-20 h-20 rounded-3xl bg-[#261D08] border border-amber-400/60 flex items-center justify-center shadow-[0_14px_40px_rgba(245,158,11,0.28)]">
                <Crosshair className="w-10 h-10 text-amber-300" />
              </div>
            </div>

            {sheriffStep === 'DECISION' && (
              <>
                <div className="space-y-1.5">
                  <h1
                    data-testid="vote-result-headline"
                    className="text-2xl sm:text-[26px] font-black text-white leading-tight"
                  >
                    {sheriff.name} był SZERYFEM!
                  </h1>
                  <p className="text-sm font-bold text-amber-200 leading-snug max-w-[34ch] mx-auto">
                    Czas na jego decyzję – czy chce oddać strzał?
                  </p>
                </div>

                <div className="w-full space-y-2 text-left pt-1">
                  <div className="text-xs font-extrabold text-amber-200/90 px-0.5">
                    Wybierz cel strzału
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 w-full">
                    {shootTargets.map((target) => {
                      const isPicked = selectedSheriffTarget === target.index;
                      return (
                        <button
                          key={target.index}
                          type="button"
                          data-testid={`sheriff-target-${target.index}`}
                          aria-pressed={isPicked}
                          onClick={() => {
                            soundFX.playTap();
                            setSelectedSheriffTarget(target.index);
                          }}
                          className={`min-h-[56px] px-3 py-2.5 rounded-2xl border font-extrabold text-sm flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.97] ${
                            isPicked
                              ? 'bg-gradient-to-br from-[#422806] to-[#261603] border-amber-300 text-white shadow-[0_6px_18px_rgba(245,158,11,0.3)]'
                              : 'bg-[#0C1220] hover:bg-[#171A1D] border-[#253654] text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <Crosshair
                              className={`w-4 h-4 shrink-0 ${
                                isPicked ? 'text-amber-300' : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{target.name}</span>
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              isPicked
                                ? 'bg-amber-500 border-amber-200 text-[#120D05]'
                                : 'border-[#33486E]'
                            }`}
                          >
                            {isPicked && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
              </>
            )}

            {sheriffStep === 'SHERIFF_RESULT' && sheriffResolved && (
              <>
                <h1
                  data-testid="vote-result-headline"
                  className={`text-2xl font-black leading-tight ${
                    sheriffResolved.action === 'HIT'
                      ? 'text-amber-300'
                      : sheriffResolved.action === 'HIT_JESTER'
                      ? 'text-indigo-300'
                      : sheriffResolved.action === 'MISS'
                      ? 'text-rose-400'
                      : 'text-white'
                  }`}
                >
                  {sheriffResolved.action === 'HIT'
                    ? 'Szeryf trafił!'
                    : sheriffResolved.action === 'HIT_JESTER'
                    ? 'Szeryf trafił w Błazna!'
                    : sheriffResolved.action === 'MISS'
                    ? 'Pudło!'
                    : `${sheriffResolved.sheriffName} został(a) wyeliminowany(a)`}
                </h1>
                <p className="text-sm font-semibold text-slate-200 leading-relaxed max-w-[34ch]">
                  {sheriffResolved.action === 'HIT' &&
                    `${sheriffResolved.targetName} (${
                      sheriffResolved.targetRole
                        ? getRoleLabel(sheriffResolved.targetRole)
                        : 'Impostor'
                    }) odpada, a ${sheriffResolved.sheriffName} zostaje w grze.`}
                  {sheriffResolved.action === 'HIT_JESTER' &&
                    `${sheriffResolved.targetName} odpada, a ${sheriffResolved.sheriffName} zostaje w grze.`}
                  {sheriffResolved.action === 'MISS' &&
                    `Odpadają ${sheriffResolved.targetName} i ${sheriffResolved.sheriffName}.`}
                  {sheriffResolved.action === 'PASS' &&
                    `${sheriffResolved.sheriffName} wstrzymał się ze strzałem i odpada.`}
                </p>

                {sheriffResolved.winner && (
                  <div
                    data-testid="vote-game-over-banner"
                    className={`w-full rounded-2xl border p-4 font-black text-lg ${
                      sheriffResolved.winner === 'CITIZENS'
                        ? 'bg-[#0C1D42] border-[#3B63C4]/70 text-blue-100'
                        : 'bg-[#230B17] border-rose-500/60 text-rose-200'
                    }`}
                  >
                    {sheriffResolved.winner === 'CITIZENS'
                      ? 'Wygrali Obywatele!'
                      : 'Wygrali Impostorzy!'}
                  </div>
                )}
              </>
            )}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5 space-y-2">
            {sheriffStep === 'DECISION' && (
              <>
                <button
                  type="button"
                  data-testid="sheriff-fire-btn"
                  disabled={!pickedTarget}
                  onClick={() => {
                    if (!pickedTarget) return;
                    handleSheriffShoot(sheriff, pickedTarget);
                  }}
                  className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#B45309] to-[#D97706] hover:to-[#F59E0B] disabled:opacity-40 disabled:pointer-events-none border border-amber-300/45 text-white font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
                >
                  <Crosshair className="w-4 h-4 shrink-0" />
                  <span>
                    {pickedTarget
                      ? `Oddaj strzał w: ${pickedTarget.name}`
                      : 'Wybierz gracza i oddaj strzał'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="sheriff-pass-btn"
                  onClick={() => handleSheriffPass(sheriff)}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0C1427] hover:bg-[#13203D] border border-[#1E335C] text-slate-200 font-bold text-sm cursor-pointer active:scale-[0.985]"
                >
                  Wstrzymuję się ze strzałem
                </button>
              </>
            )}

            {sheriffStep === 'SHERIFF_RESULT' && sheriffResolved && (
              sheriffResolved.winner ? (
                <button
                  type="button"
                  data-testid="vote-result-finish-btn"
                  onClick={() =>
                    onFinishRound(
                      sheriffResolved.winner!,
                      sheriffResolved.winner === 'CITIZENS'
                        ? 'Wyeliminowano wszystkich Impostorów i Paranoika!'
                        : 'Drużyna Impostorów zyskała przewagę liczebną!',
                      sheriffResolved.nextEliminated
                    )
                  }
                  className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
                >
                  <Trophy className="w-5 h-5 shrink-0" />
                  <span>Podsumowanie i punkty</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="continue-discussion-btn"
                  onClick={() =>
                    onContinueDiscussion(
                      withMissedPrefix(
                        sheriffResolved.action === 'HIT'
                          ? `Szeryf trafił! ${sheriffResolved.targetName} (${
                              sheriffResolved.targetRole
                                ? getRoleLabel(sheriffResolved.targetRole)
                                : 'Impostor'
                            }) odpada.`
                          : sheriffResolved.action === 'HIT_JESTER'
                          ? `Szeryf trafił w Błazna! ${sheriffResolved.targetName} odpada.`
                          : sheriffResolved.action === 'MISS'
                          ? `Pudło! Odpadają ${sheriffResolved.targetName} i ${sheriffResolved.sheriffName}.`
                          : `${sheriffResolved.sheriffName} wstrzymał się ze strzałem i odpada.`
                      )
                    )
                  }
                  className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
                >
                  <RefreshCw className="w-5 h-5 shrink-0" />
                  <span>Kolejna runda</span>
                </button>
              )
            )}
          </footer>
        </div>
      );
    }

    // 7. Standard Elimination
    if (outcome.kind === 'ELIMINATION') {
      const eliminated = outcome.eliminatedPlayer;
      const accent = getRoleAccent(eliminated.role);
      const RoleIcon = accent.icon;
      const roleMessage = revealRoleAfterVote
        ? `${eliminated.name} był(a) ${getRoleInstrumentalLabel(eliminated.role)}.`
        : `${eliminated.name} został(a) wyeliminowany(a). Rola pozostaje tajemnicą.`;

      const endReason =
        outcome.winner === 'CITIZENS'
          ? 'Wyeliminowano wszystkich Impostorów i Paranoika!'
          : outcome.winner === 'IMPOSTORS'
          ? 'Drużyna Impostorów zrównała się lub przewyższyła pozostałych graczy!'
          : roleMessage;

      return (
        <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
          <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between">
            <span className="text-sm font-extrabold text-white tabular-nums">
              Runda {roundNumber} · Wynik
            </span>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center animate-view-in space-y-4">
            {renderMissedGuessBanner()}
            <div
              className={`w-full rounded-3xl bg-gradient-to-br border p-5 flex flex-col items-center shadow-[0_14px_40px_rgba(0,0,0,0.45)] ${
                revealRoleAfterVote
                  ? accent.card
                  : 'from-[#0B1733] to-[#070C18] border-[#254B9E]/65'
              }`}
            >
              <div
                className={`w-16 h-16 rounded-2xl border flex items-center justify-center mb-3.5 ${
                  revealRoleAfterVote
                    ? accent.iconBox
                    : 'bg-[#102042] border-[#2B52A8]/60 text-[#93C5FD]'
                }`}
              >
                {revealRoleAfterVote ? (
                  <RoleIcon className="w-8 h-8" />
                ) : (
                  <EyeOff className="w-8 h-8" />
                )}
              </div>

              <div className="text-xs font-extrabold uppercase tracking-[0.12em] text-slate-400 mb-1">
                Wyeliminowany gracz
              </div>
              <h1
                data-testid="vote-result-headline"
                className="text-3xl font-black text-white leading-tight mb-2"
              >
                {eliminated.name}
              </h1>

              {revealRoleAfterVote ? (
                <div
                  data-testid="revealed-eliminated-role"
                  className={`text-sm font-extrabold ${accent.text}`}
                >
                  {eliminated.name} był(a) {getRoleInstrumentalLabel(eliminated.role)} ({getRoleLabel(eliminated.role)})
                </div>
              ) : (
                <div
                  data-testid="hidden-eliminated-role"
                  className="text-sm font-semibold text-slate-300"
                >
                  Rola pozostaje tajemnicą.
                </div>
              )}
            </div>

            {outcome.winner && (
              <div
                data-testid="vote-game-over-banner"
                className={`w-full rounded-2xl border p-4 text-center ${
                  outcome.winner === 'CITIZENS'
                    ? 'bg-[#0C1D42] border-[#3B63C4]/70 text-blue-100'
                    : 'bg-[#230B17] border-rose-500/60 text-rose-100'
                }`}
              >
                <div className="text-xl font-black mb-1">
                  {outcome.winner === 'CITIZENS'
                    ? 'Wygrali Obywatele!'
                    : 'Wygrali Impostorzy!'}
                </div>
                <div className="text-xs font-semibold opacity-90">{endReason}</div>
              </div>
            )}

            {renderVoteBreakdown(outcome.counts, outcome.skippedCount)}
          </main>

          <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
            {outcome.winner ? (
              <button
                type="button"
                data-testid="vote-result-finish-btn"
                onClick={() =>
                  onFinishRound(outcome.winner!, endReason, outcome.nextEliminated)
                }
                className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
              >
                <Trophy className="w-5 h-5 shrink-0" />
                <span>Podsumowanie i punkty</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="continue-discussion-btn"
                onClick={() =>
                  onContinueDiscussion(withMissedPrefix(roleMessage))
                }
                className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
              >
                <RefreshCw className="w-5 h-5 shrink-0" />
                <span>Kolejna runda dyskusji</span>
              </button>
            )}
          </footer>
        </div>
      );
    }
  }

  return null;
}
