import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Eye,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  UserX,
  Users,
  Vote,
} from 'lucide-react';
import {
  TIMER_EXTEND_SECONDS,
  formatTimerMMSS,
} from '../game/engine';
import { soundFX } from '../game/sound';
import type { AssignedPlayer } from '../game/types';

interface DiscussionScreenProps {
  roundNumber: number;
  discussionCycle: number;
  discussionDurationSeconds: number;
  timerExtensionUsed: boolean;
  players: AssignedPlayer[];
  impostorCount: number;
  hasJester: boolean;
  hasSurvivor?: boolean;
  hasSheriff?: boolean;
  hasParanoid?: boolean;
  hasMinion?: boolean;
  eliminatedIndices: number[];
  categoryName?: string | null;
  lastCycleNotice?: string | null;
  onUseTimerExtension: () => void;
  onStartVoting: () => void;
  onRevealImpostor: () => void;
  onAbortToMenu: () => void;
}

const RING_SIZE = 236;
const RING_STROKE = 12;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function DiscussionScreen({
  roundNumber,
  discussionCycle,
  discussionDurationSeconds,
  timerExtensionUsed,
  players,
  impostorCount,
  hasJester,
  hasSurvivor = false,
  hasSheriff = false,
  eliminatedIndices,
  categoryName = null,
  lastCycleNotice = null,
  onUseTimerExtension,
  onStartVoting,
  onRevealImpostor,
  onAbortToMenu,
}: DiscussionScreenProps) {
  const safeInitial = Math.max(10, Math.round(discussionDurationSeconds));
  const [totalSeconds, setTotalSeconds] = useState(safeInitial);
  const [remainingSeconds, setRemainingSeconds] = useState(safeInitial);
  const [isPaused, setIsPaused] = useState(false);
  const [confirmRevealOpen, setConfirmRevealOpen] = useState(false);

  const endSoundPlayedRef = useRef(false);

  // Reset countdown cleanly whenever a new discussion cycle begins
  // (timerExtensionUsed is tracked per word/round in parent state so it never resets on the same word)
  useEffect(() => {
    const nextTotal = Math.max(10, Math.round(discussionDurationSeconds));
    setTotalSeconds(nextTotal);
    setRemainingSeconds(nextTotal);
    setIsPaused(false);
    endSoundPlayedRef.current = false;
  }, [roundNumber, discussionCycle, discussionDurationSeconds]);

  // Countdown tick
  useEffect(() => {
    if (isPaused || remainingSeconds <= 0) return;

    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isPaused, remainingSeconds <= 0]);

  // Play timer end chime exactly once upon hitting 00:00
  useEffect(() => {
    if (remainingSeconds === 0 && !endSoundPlayedRef.current) {
      endSoundPlayedRef.current = true;
      soundFX.playTimerEnd();
    }
  }, [remainingSeconds]);

  const eliminatedSet = new Set(eliminatedIndices);
  const alivePlayers = players.filter((p) => !eliminatedSet.has(p.index));

  const isFinished = remainingSeconds === 0;
  const isCritical = remainingSeconds > 0 && remainingSeconds <= 10;
  const isWarning = remainingSeconds > 0 && remainingSeconds <= 30;

  const progressRatio =
    totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  let ringStrokeColor = '#3B82F6';
  let ringGlowClass = 'drop-shadow-[0_0_20px_rgba(59,130,246,0.5)]';
  let timeTextColor = 'text-white';
  let statusText = isPaused ? 'Wstrzymano' : 'Czas dyskusji';
  let statusColor = isPaused ? 'text-amber-300' : 'text-[#93C5FD]';
  let ringOuterGlow = 'bg-[#1D4ED8]/14';

  if (isFinished) {
    ringStrokeColor = '#F43F5E';
    ringGlowClass = 'drop-shadow-[0_0_26px_rgba(244,63,94,0.65)]';
    timeTextColor = 'text-rose-400';
    statusText = 'Czas minął!';
    statusColor = 'text-rose-300';
    ringOuterGlow = 'bg-rose-500/18';
  } else if (isCritical) {
    ringStrokeColor = '#F43F5E';
    ringGlowClass = 'drop-shadow-[0_0_24px_rgba(244,63,94,0.6)]';
    timeTextColor = 'text-rose-300';
    statusText = 'Koniec czasu!';
    statusColor = 'text-rose-300';
    ringOuterGlow = 'bg-rose-500/16';
  } else if (isWarning) {
    ringStrokeColor = '#F59E0B';
    ringGlowClass = 'drop-shadow-[0_0_22px_rgba(245,158,11,0.55)]';
    timeTextColor = 'text-amber-200';
    statusText = 'Ostatnie sekundy!';
    statusColor = 'text-amber-300';
    ringOuterGlow = 'bg-amber-500/14';
  }

  const handleExtendTimer = () => {
    if (timerExtensionUsed) return;
    soundFX.playTimerExtend();
    endSoundPlayedRef.current = false;
    setTotalSeconds((prev) => prev + TIMER_EXTEND_SECONDS);
    setRemainingSeconds((prev) => prev + TIMER_EXTEND_SECONDS);
    onUseTimerExtension();
    if (isFinished) {
      setIsPaused(false);
    }
  };

  const handleTogglePause = () => {
    if (isFinished) return;
    soundFX.playTap();
    setIsPaused((prev) => !prev);
  };

  const revealLabel =
    impostorCount > 1 ? 'Zakończ i odkryj role' : 'Odkryj Impostora';
  const confirmTitle =
    impostorCount > 1
      ? 'Czy na pewno chcesz odkryć role?'
      : 'Czy na pewno chcesz odkryć Impostora?';

  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Minimal Header */}
      <header className="bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A] px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-extrabold text-white tabular-nums whitespace-nowrap">
            Runda {roundNumber}
          </span>
          {discussionCycle > 1 && (
            <span className="text-xs font-bold text-[#93C5FD] tabular-nums whitespace-nowrap">
              · Etap {discussionCycle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.playModalOpen();
              setConfirmRevealOpen(true);
            }}
            className="min-h-[40px] px-2.5 rounded-xl text-xs font-bold text-[#93C5FD] hover:text-white hover:bg-[#0E1830] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Odkryj</span>
          </button>
          <button
            type="button"
            onClick={onAbortToMenu}
            className="min-h-[40px] px-2.5 -mr-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-[#0E1830] transition-colors cursor-pointer whitespace-nowrap"
          >
            Menu
          </button>
        </div>
      </header>

      {/* Main Discussion Timer Stage */}
      <main className="flex-1 flex flex-col items-center justify-between px-4 py-5 w-full text-center animate-view-in">
        <div className="w-full space-y-2">
          <h1 className="text-[26px] font-black text-white tracking-tight leading-tight">
            Dyskusja
          </h1>

          {categoryName && (
            <div
              data-testid="discussion-category"
              className="text-sm font-extrabold text-[#93C5FD]"
            >
              Kategoria: {categoryName}
            </div>
          )}

          {lastCycleNotice && (
            <div
              data-testid="discussion-notice"
              className="w-full rounded-xl bg-[#0B1733] border border-[#2B52A8]/65 px-3.5 py-2.5 text-xs font-bold text-[#BFDBFE] text-left"
            >
              {lastCycleNotice}
            </div>
          )}
        </div>

        {/* Animated Circular SVG Countdown Timer */}
        <div className="flex flex-col items-center my-4">
          <div
            className="relative flex items-center justify-center"
            style={{ width: RING_SIZE, height: RING_SIZE }}
          >
            {/* Ambient radial glow */}
            <div
              aria-hidden="true"
              className={`absolute inset-4 rounded-full blur-2xl transition-colors duration-700 ${ringOuterGlow} ${
                isFinished || isCritical ? 'animate-pulse' : ''
              }`}
            />

            <svg
              width={RING_SIZE}
              height={RING_SIZE}
              viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
              className={`relative -rotate-90 transition-all duration-500 ${ringGlowClass}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="timerRingGradBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1D4ED8" />
                  <stop offset="55%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#60A5FA" />
                </linearGradient>
                <linearGradient id="timerRingGradWarn" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
                <linearGradient id="timerRingGradCrit" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#BE123C" />
                  <stop offset="100%" stopColor="#FB7185" />
                </linearGradient>
              </defs>

              {/* Inner navy plate */}
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS - 14}
                fill="#060B17"
                stroke="#152647"
                strokeWidth={1.5}
              />

              {/* Background Track */}
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke="#12213F"
                strokeWidth={RING_STROKE}
              />

              {/* Animated Progress Arc */}
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={
                  isFinished || isCritical
                    ? 'url(#timerRingGradCrit)'
                    : isWarning
                    ? 'url(#timerRingGradWarn)'
                    : 'url(#timerRingGradBlue)'
                }
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                style={{
                  transition: 'stroke-dashoffset 900ms linear, stroke 500ms ease',
                  color: ringStrokeColor,
                }}
              />
            </svg>

            {/* Center Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className={`w-3.5 h-3.5 ${statusColor}`} />
                <span className={`text-[11px] font-extrabold uppercase tracking-[0.12em] ${statusColor}`}>
                  {statusText}
                </span>
              </div>
              <div
                data-testid="discussion-timer-readout"
                aria-live="off"
                className={`font-display text-[56px] font-black leading-none tracking-tight tabular-nums transition-colors duration-300 ${timeTextColor}`}
              >
                {formatTimerMMSS(remainingSeconds)}
              </div>
              <div className="text-[11px] font-bold text-slate-400 tabular-nums mt-2">
                {isFinished
                  ? 'Przejdźcie do tajnego głosowania'
                  : `Ustawiono: ${formatTimerMMSS(totalSeconds)}`}
              </div>
            </div>
          </div>

          {/* Timer Controls */}
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-[330px] mt-5">
            <button
              type="button"
              data-testid="timer-extend-btn"
              disabled={timerExtensionUsed}
              onClick={handleExtendTimer}
              className={`min-h-[48px] px-3 py-2.5 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                timerExtensionUsed
                  ? 'bg-[#070C18] border-[#15223B] text-slate-500 cursor-not-allowed'
                  : 'bg-[#0D1C3D] hover:bg-[#152B5C] border-[#2E5AB8]/70 text-[#BFDBFE] hover:text-white cursor-pointer active:scale-[0.97]'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{timerExtensionUsed ? 'Wykorzystano' : '+30 sek'}</span>
            </button>

            <button
              type="button"
              data-testid="timer-pause-btn"
              disabled={isFinished}
              onClick={handleTogglePause}
              className={`min-h-[48px] px-3 py-2.5 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                isFinished
                  ? 'bg-[#070C18] border-[#15223B] text-slate-500 cursor-not-allowed'
                  : isPaused
                  ? 'bg-[#1D2B10] hover:bg-[#263B14] border-emerald-400/50 text-emerald-200 cursor-pointer active:scale-[0.97]'
                  : 'bg-[#0A1326] hover:bg-[#122140] border-[#1F3561] text-slate-100 cursor-pointer active:scale-[0.97]'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Wznów</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Pauza</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact Alive Players Roster */}
        <section
          aria-label="Żywi gracze"
          className="w-full rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5 text-left"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-white">
              <Users className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>W grze ({alivePlayers.length}/{players.length})</span>
            </div>
            <div className="text-[11px] font-bold text-slate-400 truncate">
              {[
                hasJester ? 'Błazen' : null,
                hasSurvivor ? 'Survivor' : null,
                hasSheriff ? 'Szeryf' : null,
              ]
                .filter(Boolean)
                .join(' · ')}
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

      {/* Sticky Bottom Action Dock */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5 space-y-2">
        <button
          type="button"
          data-testid="go-to-voting-btn"
          onClick={() => {
            soundFX.playTap('confirm');
            onStartVoting();
          }}
          className={`w-full min-h-[56px] px-5 py-3.5 rounded-2xl border text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap active:scale-[0.985] ${
            isFinished
              ? 'bg-gradient-to-r from-[#BE123C] to-[#E11D48] hover:to-[#F43F5E] border-rose-300/45 shadow-[0_10px_28px_rgba(225,29,72,0.45)] animate-pulse'
              : 'bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] border-[#60A5FA]/35 shadow-[0_10px_28px_rgba(29,78,216,0.42)]'
          }`}
        >
          <Vote className="w-5 h-5 shrink-0" />
          <span>{isFinished ? 'Rozpocznij głosowanie' : 'Przejdź do głosowania'}</span>
        </button>
      </footer>

      {/* Confirmation Modal for Manual Early Reveal */}
      {confirmRevealOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-reveal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
        >
          <div className="w-full max-w-[380px] rounded-3xl bg-[#070C18] border border-[#254B9E]/75 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)] animate-view-in">
            <div className="w-13 h-13 rounded-2xl bg-[#190B14] border border-rose-500/45 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <h2 id="confirm-reveal-title" className="text-xl font-extrabold text-white mb-2">
              {confirmTitle}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Pomijasz głosowanie i od razu ujawniasz wszystkie role oraz oba hasła.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmRevealOpen(false);
                  onRevealImpostor();
                }}
                className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] border border-[#60A5FA]/35 text-white font-bold text-base transition-all cursor-pointer whitespace-nowrap active:scale-[0.985]"
              >
                {revealLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playModalCancel();
                  setConfirmRevealOpen(false);
                }}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0C1427] hover:bg-[#13203D] border border-[#1E335C] text-slate-200 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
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
