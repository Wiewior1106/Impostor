import {
  ArrowRight,
  Crosshair,
  Eye,
  EyeOff,
  Handshake,
  KeyRound,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import cardBackPattern from '../assets/images/card_back_pattern_1797113476359.jpg';
import type { AssignedPlayer } from '../game/types';

interface PassPhoneScreenProps {
  roundNumber: number;
  player: AssignedPlayer;
  fellowImpostorNames?: string[];
  impostorTeamNames?: string[];
  categoryName?: string | null;
  totalPlayers: number;
  isCardRevealed: boolean;
  onRevealCard: () => void;
  onHideAndNext: () => void;
  onAbortToMenu: () => void;
}

export function PassPhoneScreen({
  player,
  fellowImpostorNames = [],
  impostorTeamNames = [],
  categoryName = null,
  totalPlayers,
  isCardRevealed,
  onRevealCard,
  onHideAndNext,
  onAbortToMenu,
}: PassPhoneScreenProps) {
  const isImpostor = player.role === 'IMPOSTOR';
  const isJester = player.role === 'JESTER';
  const isSurvivor = player.role === 'SURVIVOR';
  const isSheriff = player.role === 'SHERIFF';
  const isMinion = player.role === 'MINION';
  // PARANOID deliberately renders 100% identically to CITIZEN (secretly holds impostor hint word!)
  const isLastPlayer = player.index === totalPlayers - 1;
  const progressPercent = Math.round(((player.index + 1) / totalPlayers) * 100);

  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Minimal Top Bar with Integrated Progress Rail */}
      <header className="relative bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A]">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <div className="text-sm font-extrabold text-white tabular-nums">
            <span>Gracz {player.index + 1} z {totalPlayers}</span>
          </div>

          <button
            type="button"
            onClick={onAbortToMenu}
            className="min-h-[44px] px-2.5 -mr-2 rounded-xl text-sm font-bold text-slate-300 hover:text-white hover:bg-[#0E1830] transition-colors cursor-pointer whitespace-nowrap"
          >
            Zakończ
          </button>
        </div>

        {/* Full-width Navy Progress Rail */}
        <div className="h-[2px] w-full bg-[#0E172B]" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Physical Card Stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-4 w-full animate-view-in">
        <div className="text-center mb-5">
          <div className="text-xs font-extrabold tracking-[0.06em] text-[#60A5FA] mb-1 flex items-center justify-center gap-1.5">
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Podaj telefon</span>
          </div>
          <h1
            data-testid="current-player-name"
            className="text-4xl font-black text-white tracking-tight"
          >
            {player.name}
          </h1>
        </div>

        {/* Physical 3:4 Collectible Card */}
        <div className="w-full max-w-[286px] card-perspective mb-5">
          <div
            className={`relative w-full aspect-[3/4] card-inner ${
              isCardRevealed ? 'is-flipped' : ''
            }`}
          >
            {/* Front Face (Bespoke Card Back Artwork) */}
            <button
              type="button"
              onClick={() => {
                if (!isCardRevealed) onRevealCard();
              }}
              aria-hidden={isCardRevealed}
              tabIndex={isCardRevealed ? -1 : 0}
              aria-label="Dotknij kartę, aby odkryć swoją rolę"
              className="card-face absolute inset-0 rounded-[26px] overflow-hidden bg-[#050811] border border-[#254B9E]/75 shadow-[0_24px_64px_rgba(0,0,0,0.8),0_0_40px_rgba(29,78,216,0.18)] cursor-pointer group active:scale-[0.985] transition-transform"
            >
              <img
                src={cardBackPattern}
                alt=""
                className="absolute inset-0 w-full h-full object-cover scale-[1.28] transition-transform duration-300 group-hover:scale-[1.32]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#030509]/92 via-transparent to-[#030509]/35" />

              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-[#040914]/88 backdrop-blur-md border border-[#254B9E]/60 px-3.5 py-2.5 flex items-center justify-center gap-2 text-center">
                <EyeOff className="w-4 h-4 text-[#93C5FD] shrink-0" />
                <span className="text-xs font-bold tracking-wide text-slate-100">
                  Karta ukryta · dotknij
                </span>
              </div>
            </button>

            {/* Back Face (Revealed Role & Word — STRICT DOM GUARD) */}
            <div
              aria-hidden={!isCardRevealed}
              data-testid="revealed-card"
              className={`card-face card-face-back absolute inset-0 rounded-[26px] overflow-hidden flex flex-col border shadow-[0_24px_64px_rgba(0,0,0,0.85)] ${
                isImpostor
                  ? 'bg-[#170912] border-rose-500/55 shadow-rose-950/35'
                  : isJester
                  ? 'bg-[#110D26] border-indigo-400/60 shadow-indigo-950/35'
                  : isSurvivor
                  ? 'bg-[#07191C] border-teal-400/60 shadow-teal-950/35'
                  : isSheriff
                  ? 'bg-[#191408] border-amber-400/60 shadow-amber-950/35'
                  : isMinion
                  ? 'bg-[#1B0A1A] border-fuchsia-400/60 shadow-fuchsia-950/35'
                  : 'bg-[#08132B] border-[#3B63C4]/75 shadow-blue-950/40'
              }`}
            >
              {isCardRevealed &&
                (isImpostor ? (
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-rose-500/25 flex items-center justify-between bg-[#210C18]/70">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-rose-300">
                        Jesteś Impostorem
                      </span>
                      <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-rose-200/90 mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div className="text-xs font-bold text-rose-200/75 mb-1.5">
                        Podpowiedź
                      </div>
                      <div
                        data-testid="secret-word"
                        className="text-3xl font-black text-white break-words max-w-full leading-tight mb-4"
                      >
                        {player.word}
                      </div>
                      {fellowImpostorNames.length > 0 && (
                        <div
                          data-testid="fellow-impostors"
                          className="w-full rounded-xl bg-rose-500/12 border border-rose-500/35 px-3 py-2 mb-3 text-xs"
                        >
                          <div className="text-[11px] font-bold text-rose-300 mb-0.5">
                            {fellowImpostorNames.length === 1
                              ? 'Drugi Impostor'
                              : 'Pozostali Impostorzy'}
                          </div>
                          <div className="text-white font-extrabold text-sm">
                            {fellowImpostorNames.join(', ')}
                          </div>
                        </div>
                      )}
                      <p className="text-[11px] font-extrabold text-rose-100/85 leading-snug max-w-[24ch]">
                        Nie znasz hasła. Blefuj i spróbuj je odgadnąć!
                      </p>
                    </div>
                  </>
                ) : isMinion ? (
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-fuchsia-400/25 flex items-center justify-between bg-[#280F26]/75">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-fuchsia-200">
                        Twoja rola: MINION
                      </span>
                      <Handshake className="w-5 h-5 text-fuchsia-300 shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-fuchsia-200/90 mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div
                        data-testid="minion-impostor-team"
                        className="w-full rounded-xl bg-fuchsia-500/12 border border-fuchsia-400/40 px-3.5 py-3 mb-4"
                      >
                        <div className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-fuchsia-300 mb-1">
                          Drużyna Impostorów
                        </div>
                        <div className="text-white font-black text-lg leading-snug break-words">
                          {impostorTeamNames.join(', ')}
                        </div>
                      </div>
                      <p className="text-[11px] font-extrabold text-fuchsia-100/85 leading-snug max-w-[24ch]">
                        Nie znasz hasła. Chroń Impostorów i myl Obywateli!
                      </p>
                    </div>
                  </>
                ) : isSheriff ? (
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-amber-400/25 flex items-center justify-between bg-[#261E0A]/75">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-amber-200">
                        Twoja rola: SZERYF
                      </span>
                      <Crosshair className="w-5 h-5 text-amber-300 shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-amber-200/90 mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div className="text-xs font-bold text-amber-200/75 mb-1.5">
                        Tajne hasło rundy
                      </div>
                      <div
                        data-testid="secret-word"
                        className="text-3xl font-black text-white break-words max-w-full leading-tight mb-4"
                      >
                        {player.word}
                      </div>
                      <p className="text-[11px] font-extrabold text-amber-100/85 leading-snug max-w-[25ch]">
                        Po przegłosowaniu możesz raz oddać strzał.
                      </p>
                    </div>
                  </>
                ) : isJester ? (
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-indigo-400/25 flex items-center justify-between bg-[#191338]/70">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-indigo-200">
                        Twoja rola: Błazen (Jester)
                      </span>
                      <Sparkles className="w-5 h-5 text-indigo-300 shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-indigo-200/90 mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div className="text-xs font-bold text-indigo-200/75 mb-1.5">
                        Tajne hasło rundy
                      </div>
                      <div
                        data-testid="secret-word"
                        className="text-3xl font-black text-white break-words max-w-full leading-tight mb-4"
                      >
                        {player.word}
                      </div>
                      <p className="text-[11px] font-extrabold text-indigo-100/85 leading-snug max-w-[24ch]">
                        Wygrywasz solo, jeśli zostaniesz przegłosowany!
                      </p>
                    </div>
                  </>
                ) : isSurvivor ? (
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-teal-400/25 flex items-center justify-between bg-[#0B2428]/75">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-teal-200">
                        Jesteś SURVIVOREM
                      </span>
                      <Shield className="w-5 h-5 text-teal-300 shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-teal-200/90 mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div className="text-xs font-bold text-teal-200/75 mb-1.5">
                        Tajne hasło rundy
                      </div>
                      <div
                        data-testid="secret-word"
                        className="text-3xl font-black text-white break-words max-w-full leading-tight mb-4"
                      >
                        {player.word}
                      </div>
                      <p className="text-[11px] font-extrabold text-teal-100/85 leading-snug max-w-[24ch]">
                        Przetrwaj do końca gry i nie daj się wyeliminować.
                      </p>
                    </div>
                  </>
                ) : (
                  /* CITIZEN & PARANOID share this exact identical visual template */
                  <>
                    <div className="px-5 pt-5 pb-3.5 border-b border-[#2B52A8]/35 flex items-center justify-between bg-[#0E1E44]/70">
                      <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#93C5FD]">
                        Twoja rola: Obywatel
                      </span>
                      <KeyRound className="w-5 h-5 text-[#93C5FD] shrink-0" />
                    </div>
                    <div className="flex-1 px-5 py-5 flex flex-col items-center justify-center text-center">
                      {categoryName && (
                        <div
                          data-testid="card-category"
                          className="text-xs font-extrabold text-[#93C5FD] mb-3"
                        >
                          Kategoria: {categoryName}
                        </div>
                      )}
                      <div className="text-xs font-bold text-blue-200/75 mb-1.5">
                        Tajne hasło rundy
                      </div>
                      <div
                        data-testid="secret-word"
                        className="text-3xl font-black text-white break-words max-w-full leading-tight mb-4"
                      >
                        {player.word}
                      </div>
                      <p className="text-[11px] font-extrabold text-blue-100/85 leading-snug max-w-[25ch]">
                        Podaj skojarzenie, nie zdradzając hasła Impostorowi.
                      </p>
                    </div>
                  </>
                ))}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Docked Action */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
        {!isCardRevealed ? (
          <button
            type="button"
            onClick={onRevealCard}
            className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 shadow-[0_10px_24px_rgba(29,78,216,0.4)] transition-all cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-5 h-5 shrink-0" />
            <span>Pokaż moją kartę</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onHideAndNext}
            className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-[#0B1426] hover:bg-[#12203D] active:scale-[0.985] border border-[#2B52A8]/70 text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <span>
              {isLastPlayer ? 'Ukryj i zacznij dyskusję' : 'Ukryj i przekaż dalej'}
            </span>
            <ArrowRight className="w-5 h-5 text-[#93C5FD] shrink-0" />
          </button>
        )}
      </footer>
    </div>
  );
}
