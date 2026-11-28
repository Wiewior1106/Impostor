import { ArrowLeft, Layers, Minus, Play, Plus, RotateCcw, ShieldAlert, Sparkles, Trophy, Users } from 'lucide-react';
import { MAX_PLAYERS, MIN_PLAYERS, getMaxImpostors } from '../game/engine';
import type { CategoryDefinition } from '../game/types';

interface SetupScreenProps {
  categories: CategoryDefinition[];
  selectedCategoryIds: string[];
  activeWordCount: number;
  playerCount: number;
  impostorCount: number;
  jesterEnabled: boolean;
  playerNames: string[];
  playerScores: number[];
  onToggleCategory: (categoryId: string) => void;
  onSelectAllCategories: () => void;
  onChangePlayerCount: (next: number) => void;
  onChangeImpostorCount: (next: number) => void;
  onToggleJester: () => void;
  onChangePlayerName: (index: number, value: string) => void;
  onClearPlayerNames: () => void;
  onResetScores: () => void;
  onStartRound: () => void;
  onBack: () => void;
}

export function SetupScreen({
  categories,
  selectedCategoryIds,
  activeWordCount,
  playerCount,
  impostorCount,
  jesterEnabled,
  playerNames,
  playerScores,
  onToggleCategory,
  onSelectAllCategories,
  onChangePlayerCount,
  onChangeImpostorCount,
  onToggleJester,
  onChangePlayerName,
  onClearPlayerNames,
  onResetScores,
  onStartRound,
  onBack,
}: SetupScreenProps) {
  const maxImpostors = getMaxImpostors(playerCount);
  const citizenCount = Math.max(1, playerCount - impostorCount - (jesterEnabled ? 1 : 0));
  const hasAnyCustomName = playerNames
    .slice(0, playerCount)
    .some((n) => n.trim().length > 0);
  const hasAnyPoints = playerScores.slice(0, playerCount).some((s) => s > 0);
  const allSelected =
    categories.length > 0 && selectedCategoryIds.length === categories.length;

  return (
    <div className="min-h-dvh bg-[#090B10] text-slate-100 flex flex-col">
      {/* Compact Phone Top Bar */}
      <header className="border-b border-white/8">
        <div className="px-4 h-13 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <h1 className="text-base font-bold text-white truncate">
            Konfiguracja gry
          </h1>

          <div className="w-14 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 w-full px-4 py-4 space-y-3.5 pb-6">
        {/* Compact 2-Column Player & Impostor Steppers */}
        <div className="grid grid-cols-2 gap-2.5">
          <section
            aria-labelledby="player-count-heading"
            className="rounded-2xl bg-[#131722] border border-white/8 p-3.5"
          >
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 id="player-count-heading" className="text-xs font-bold text-white truncate">
                  Gracze
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                {citizenCount} Obyw.
              </span>
            </div>

            <div className="flex items-center justify-between gap-1 bg-[#090B10] rounded-xl p-1.5 border border-white/8">
              <button
                type="button"
                onClick={() => onChangePlayerCount(playerCount - 1)}
                disabled={playerCount <= MIN_PLAYERS}
                aria-label="Zmniejsz liczbę graczy"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#1B2030] hover:bg-[#242B40] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div
                data-testid="player-count-value"
                className="text-2xl font-extrabold text-white tabular-nums leading-none text-center"
              >
                {playerCount}
              </div>

              <button
                type="button"
                onClick={() => onChangePlayerCount(playerCount + 1)}
                disabled={playerCount >= MAX_PLAYERS}
                aria-label="Zwiększ liczbę graczy"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#1B2030] hover:bg-[#242B40] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </section>

          <section
            aria-labelledby="impostor-count-heading"
            className="rounded-2xl bg-[#131722] border border-white/8 p-3.5"
          >
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <h2 id="impostor-count-heading" className="text-xs font-bold text-white truncate">
                  Impostorzy
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                maks. {maxImpostors}
              </span>
            </div>

            <div className="flex items-center justify-between gap-1 bg-[#090B10] rounded-xl p-1.5 border border-white/8">
              <button
                type="button"
                onClick={() => onChangeImpostorCount(impostorCount - 1)}
                disabled={impostorCount <= 1}
                aria-label="Zmniejsz liczbę Impostorów"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#1B2030] hover:bg-[#242B40] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div
                data-testid="impostor-count-value"
                className="text-2xl font-extrabold text-rose-400 tabular-nums leading-none text-center"
              >
                {impostorCount}
              </div>

              <button
                type="button"
                onClick={() => onChangeImpostorCount(impostorCount + 1)}
                disabled={impostorCount >= maxImpostors}
                aria-label="Zwiększ liczbę Impostorów"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#1B2030] hover:bg-[#242B40] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Optional Jester Role Toggle */}
        <section
          aria-labelledby="jester-role-heading"
          className="rounded-2xl bg-[#131722] border border-white/8 p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-violet-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 id="jester-role-heading" className="text-sm font-bold text-white">
                  Rola Jester
                </h2>
                <span className="text-[11px] font-medium text-slate-400">
                  (opcjonalna)
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-snug mt-0.5">
                Dostaje normalne hasło i wygrywa (+50 pkt), gdy zostanie przegłosowany.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={jesterEnabled}
            aria-labelledby="jester-role-heading"
            onClick={onToggleJester}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              jesterEnabled
                ? 'bg-violet-600 border-violet-400/60'
                : 'bg-[#090B10] border-white/15'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                jesterEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </section>

        {/* Category Selection */}
        <section
          aria-labelledby="categories-heading"
          className="rounded-2xl bg-[#131722] border border-white/8 p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-400 shrink-0" />
              <h2 id="categories-heading" className="text-sm font-bold text-white">
                Kategorie haseł
              </h2>
            </div>

            {allSelected ? (
              <span className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap">
                Wszystkie ({activeWordCount})
              </span>
            ) : (
              <button
                type="button"
                onClick={onSelectAllCategories}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Zaznacz wszystkie
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleCategory(cat.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-400/60 text-white'
                      : 'bg-[#090B10] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-semibold truncate">
                    {cat.nazwa}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Player Names */}
        <section
          aria-labelledby="player-names-heading"
          className="rounded-2xl bg-[#131722] border border-white/8 p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 id="player-names-heading" className="text-sm font-bold text-white">
              Imiona graczy (opcjonalnie)
            </h2>
            <div className="flex items-center gap-1.5">
              {hasAnyPoints && (
                <button
                  type="button"
                  onClick={onResetScores}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-amber-300 hover:text-amber-200 hover:bg-white/5 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Reset pkt</span>
                </button>
              )}
              {hasAnyCustomName && (
                <button
                  type="button"
                  onClick={onClearPlayerNames}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Wyczyść</span>
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-2.5">
            Puste pola przyjmą nazwy Gracz 1, Gracz 2 itd.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: playerCount }, (_, idx) => {
              const pts = playerScores[idx] ?? 0;
              return (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={`player-name-${idx}`}
                      className="text-[11px] font-medium text-slate-400 tabular-nums"
                    >
                      Gracz {idx + 1}
                    </label>
                    {pts > 0 && (
                      <span className="text-[11px] font-semibold text-amber-400 tabular-nums">
                        {pts} pkt
                      </span>
                    )}
                  </div>
                  <input
                    id={`player-name-${idx}`}
                    type="text"
                    maxLength={24}
                    value={playerNames[idx] ?? ''}
                    onChange={(e) => onChangePlayerName(idx, e.target.value)}
                    placeholder={`Gracz ${idx + 1}`}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#090B10] border border-white/12 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {activeWordCount === 0 && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-950/40 border border-rose-500/30 p-3.5 text-xs text-rose-200"
          >
            Wybrane kategorie nie zawierają żadnych haseł. Zaznacz inną kategorię lub dodaj hasła w tablicy <span className="font-semibold">BAZA_HASEL</span>.
          </div>
        )}

        {/* Primary Action */}
        <button
          type="button"
          onClick={onStartRound}
          disabled={activeWordCount === 0}
          className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-rose-950/50 transition-all cursor-pointer whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-current shrink-0" />
          <span>Rozpocznij rundę</span>
        </button>
      </main>
    </div>
  );
}
