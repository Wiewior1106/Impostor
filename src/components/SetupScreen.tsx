import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Clock,
  Crosshair,
  Eye,
  EyeOff,
  Film,
  Flame,
  Gamepad2,
  Handshake,
  HelpCircle,
  KeyRound,
  Layers,
  Megaphone,
  Minus,
  Package,
  Plane,
  Play,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Utensils,
} from 'lucide-react';
import logoEmblem from '../assets/images/impostor_logo_emblem_1797113475176.jpg';
import {
  DISCUSSION_DURATION_PRESETS_MIN,
  MAX_DISCUSSION_MINUTES,
  MAX_PLAYERS,
  MIN_DISCUSSION_MINUTES,
  MIN_PLAYERS,
  POINTS_CITIZEN_WIN,
  POINTS_IMPOSTOR_WIN,
  POINTS_JESTER_WIN,
  POINTS_MINION_WIN,
  POINTS_PARANOID_WIN,
  POINTS_SHERIFF_WIN,
  POINTS_SURVIVOR_WIN,
  canEnableMinion,
  getMaxImpostors,
  getRecommendedRoleChances,
  resolveSpecialRolesConfigForMode,
} from '../game/engine';
import { soundFX } from '../game/sound';
import type {
  CategoryDefinition,
  RoleMode,
  SpecialRoleId,
  SpecialRolesConfig,
} from '../game/types';

type SetupTab = 'GAME' | 'ROLES' | 'CATEGORIES' | 'PLAYERS';

interface SetupScreenProps {
  categories: CategoryDefinition[];
  selectedCategoryIds: string[];
  activeWordCount: number;
  usedWordCount: number;
  playerCount: number;
  impostorCount: number;
  impostorsKnowEachOther: boolean;
  showCategory: boolean;
  discussionMinutes: number;
  revealRoleAfterVote: boolean;
  roleMode: RoleMode;
  specialRolesConfig: SpecialRolesConfig;
  playerNames: string[];
  playerScores: number[];
  onToggleCategory: (categoryId: string) => void;
  onSelectAllCategories: () => void;
  onResetWordHistory: () => void;
  onChangePlayerCount: (next: number) => void;
  onChangeImpostorCount: (next: number) => void;
  onToggleImpostorsKnowEachOther: () => void;
  onToggleShowCategory: () => void;
  onChangeDiscussionMinutes: (minutes: number) => void;
  onToggleRevealRoleAfterVote: () => void;
  onChangeRoleMode: (nextMode: RoleMode) => void;
  onToggleSpecialRole: (roleId: SpecialRoleId) => void;
  onChangeSpecialRoleChance: (roleId: SpecialRoleId, chance: number) => void;
  onChangePlayerName: (index: number, value: string) => void;
  onClearPlayerNames: () => void;
  onResetScores: () => void;
  onStartRound: () => void;
  onBack: () => void;
}

interface SpecialRoleMeta {
  id: SpecialRoleId;
  name: string;
  shortLabel: string;
  points: number;
  teamLabel: string;
  description: string;
  icon: typeof Sparkles;
  activeCard: string;
  iconBox: string;
  iconColor: string;
  pointsColor: string;
  switchOn: string;
  sliderAccent: string;
  dotColor: string;
  barColor: string;
}

const SPECIAL_ROLES_META: SpecialRoleMeta[] = [
  {
    id: 'jester',
    name: 'Błazen (Jester)',
    shortLabel: 'Błazen',
    points: POINTS_JESTER_WIN,
    teamLabel: 'Neutralna',
    description: 'Zna hasło. Wygrywa sam, gdy zostanie przegłosowany.',
    icon: Sparkles,
    activeCard: 'bg-[#130F29] border-indigo-400/60',
    iconBox: 'bg-[#191336] border-indigo-400/35',
    iconColor: 'text-indigo-300',
    pointsColor: 'text-indigo-300',
    switchOn: 'bg-[#4F46E5] border-indigo-300/75',
    sliderAccent: 'accent-indigo-400',
    dotColor: 'bg-indigo-400',
    barColor: 'bg-indigo-400',
  },
  {
    id: 'survivor',
    name: 'Survivor (Ocalały)',
    shortLabel: 'Survivor',
    points: POINTS_SURVIVOR_WIN,
    teamLabel: 'Neutralna',
    description: 'Zna hasło. Wygrywa, jeśli przetrwa do końca rundy.',
    icon: Shield,
    activeCard: 'bg-[#081F22] border-teal-400/60',
    iconBox: 'bg-[#0B292D] border-teal-400/35',
    iconColor: 'text-teal-300',
    pointsColor: 'text-teal-300',
    switchOn: 'bg-[#0F766E] border-teal-300/75',
    sliderAccent: 'accent-teal-400',
    dotColor: 'bg-teal-400',
    barColor: 'bg-teal-400',
  },
  {
    id: 'paranoid',
    name: 'Paranoik',
    shortLabel: 'Paranoik',
    points: POINTS_PARANOID_WIN,
    teamLabel: 'Impostorzy',
    description: 'Zastępuje Impostora. Myśli, że jest Obywatelem, ale ma podpowiedź Impostora.',
    icon: HelpCircle,
    activeCard: 'bg-[#1A0E26] border-purple-400/60',
    iconBox: 'bg-[#261438] border-purple-400/35',
    iconColor: 'text-purple-300',
    pointsColor: 'text-purple-300',
    switchOn: 'bg-[#7E22CE] border-purple-300/75',
    sliderAccent: 'accent-purple-400',
    dotColor: 'bg-purple-400',
    barColor: 'bg-purple-400',
  },
  {
    id: 'sheriff',
    name: 'Szeryf',
    shortLabel: 'Szeryf',
    points: POINTS_SHERIFF_WIN,
    teamLabel: 'Obywatele',
    description: 'Gdy odpadnie w głosowaniu, może strzelić w innego gracza.',
    icon: Crosshair,
    activeCard: 'bg-[#1C1608] border-amber-400/60',
    iconBox: 'bg-[#2B220B] border-amber-400/35',
    iconColor: 'text-amber-300',
    pointsColor: 'text-amber-300',
    switchOn: 'bg-[#B45309] border-amber-300/75',
    sliderAccent: 'accent-amber-400',
    dotColor: 'bg-amber-400',
    barColor: 'bg-amber-400',
  },
  {
    id: 'minion',
    name: 'Minion',
    shortLabel: 'Minion',
    points: POINTS_MINION_WIN,
    teamLabel: 'Impostorzy',
    description: 'Zastępuje 1 Impostora. Nie zna hasła, ale widzi resztę Impostorów.',
    icon: Handshake,
    activeCard: 'bg-[#1F0B1C] border-fuchsia-400/60',
    iconBox: 'bg-[#2F112A] border-fuchsia-400/35',
    iconColor: 'text-fuchsia-300',
    pointsColor: 'text-fuchsia-300',
    switchOn: 'bg-[#A21CAF] border-fuchsia-300/75',
    sliderAccent: 'accent-fuchsia-400',
    dotColor: 'bg-fuchsia-400',
    barColor: 'bg-fuchsia-400',
  },
];

const RECOMMENDED_DISPLAY_ORDER: readonly SpecialRoleId[] = [
  'sheriff',
  'jester',
  'survivor',
  'paranoid',
  'minion',
] as const;

const ROLE_MODE_OPTIONS: ReadonlyArray<{ id: RoleMode; label: string }> = [
  { id: 'classic', label: 'Klasyk' },
  { id: 'recommended', label: 'Zalecany' },
  { id: 'custom', label: 'Własny' },
];

function formatImpostorGenitive(count: number): string {
  return count === 1 ? 'Impostora' : 'Impostorów';
}

function getCategoryIcon(cat: CategoryDefinition) {
  const name = cat.nazwa.toLowerCase();
  if (name.includes('jedzen') || name.includes('pici')) return Utensils;
  if (name.includes('influenc')) return Megaphone;
  if (name.includes('gry')) return Gamepad2;
  if (name.includes('miejsc') || name.includes('podróż')) return Plane;
  if (name.includes('film') || name.includes('serial')) return Film;
  if (name.includes('zawod')) return Briefcase;
  if (name.includes('przedmiot')) return Package;
  if (name.includes('18+')) return Flame;
  if (name.includes('aplikacj')) return Smartphone;
  return Layers;
}

export function SetupScreen({
  categories,
  selectedCategoryIds,
  activeWordCount,
  usedWordCount,
  playerCount,
  impostorCount,
  impostorsKnowEachOther,
  showCategory,
  discussionMinutes,
  revealRoleAfterVote,
  roleMode,
  specialRolesConfig,
  playerNames,
  playerScores,
  onToggleCategory,
  onSelectAllCategories,
  onResetWordHistory,
  onChangePlayerCount,
  onChangeImpostorCount,
  onToggleImpostorsKnowEachOther,
  onToggleShowCategory,
  onChangeDiscussionMinutes,
  onToggleRevealRoleAfterVote,
  onChangeRoleMode,
  onToggleSpecialRole,
  onChangeSpecialRoleChance,
  onChangePlayerName,
  onClearPlayerNames,
  onResetScores,
  onStartRound,
  onBack,
}: SetupScreenProps) {
  const [activeTab, setActiveTab] = useState<SetupTab>('GAME');

  const maxImpostors = getMaxImpostors(playerCount);
  const canImpostorsKnow = impostorCount > 1;
  const minionAllowed = canEnableMinion(impostorCount);
  const recommendedChances = getRecommendedRoleChances(playerCount, impostorCount);
  const effectiveRolesConfig = resolveSpecialRolesConfigForMode({
    roleMode,
    playerCount,
    impostorCount,
    customConfig: specialRolesConfig,
  });

  const activeSpecialRoles = SPECIAL_ROLES_META.filter((meta) => {
    if (meta.id === 'minion' && !minionAllowed) return false;
    return effectiveRolesConfig[meta.id].enabled;
  });

  const recommendedOrderedMeta = RECOMMENDED_DISPLAY_ORDER.map(
    (id) => SPECIAL_ROLES_META.find((m) => m.id === id)!
  );

  const nonImpostorSeats = Math.max(0, playerCount - impostorCount);
  const hasAnyCustomName = playerNames
    .slice(0, playerCount)
    .some((n) => n.trim().length > 0);
  const hasAnyPoints = playerScores.slice(0, playerCount).some((s) => s > 0);
  const allSelected =
    categories.length > 0 && selectedCategoryIds.length === categories.length;
  const progressPct =
    activeWordCount > 0 ? Math.min(100, Math.round((usedWordCount / activeWordCount) * 100)) : 0;

  const handleTabChange = (next: SetupTab) => {
    if (next === activeTab) return;
    soundFX.playTabSwitch();
    setActiveTab(next);
  };

  // Visual seat pips show guaranteed Impostors + remaining seats (special roles are probabilistic!)
  const rolePips: Array<'IMPOSTOR' | 'OTHER'> = [
    ...Array.from({ length: nonImpostorSeats }, () => 'OTHER' as const),
    ...Array.from({ length: impostorCount }, () => 'IMPOSTOR' as const),
  ];

  const tabs: Array<{ id: SetupTab; label: string; icon: typeof SlidersHorizontal }> = [
    { id: 'GAME', label: 'Gra', icon: SlidersHorizontal },
    { id: 'ROLES', label: 'Role', icon: Sparkles },
    { id: 'CATEGORIES', label: 'Kategorie', icon: Layers },
    { id: 'PLAYERS', label: 'Gracze', icon: Users },
  ];

  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Sticky Brand Header + Tab Switcher */}
      <header className="sticky top-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A]">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1.5 text-sm font-bold text-[#93C5FD] hover:text-white hover:bg-[#0E1830] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <img
              src={logoEmblem}
              alt=""
              className="w-7 h-7 object-contain logo-blend shrink-0"
            />
            <h1 className="text-lg font-extrabold text-white tracking-tight truncate">
              Konfiguracja gry
            </h1>
          </div>

          <div className="w-14 shrink-0" aria-hidden="true" />
        </div>

        {/* Segmented 4-Tab Bar */}
        <div role="tablist" aria-label="Sekcje konfiguracji" className="px-4 pb-3">
          <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#070D1A] border border-[#172848] p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab.id)}
                  className={`min-h-[50px] px-1.5 py-1.5 rounded-xl text-[11px] leading-none font-extrabold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#172D6B] text-white border border-[#3B63C4]/60 shadow-[0_4px_14px_rgba(29,78,216,0.32)]'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#93C5FD]' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Active Tab Content */}
      <main className="flex-1 w-full px-4 py-4 pb-6">
        {activeTab === 'GAME' && (
          <div className="space-y-4 animate-view-in">
            {/* Live Visual Role-Balance Bar */}
            <section
              aria-label="Podgląd składu rundy"
              className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-extrabold text-white">
                  Skład rundy
                </span>
                <div className="flex items-center flex-wrap justify-end gap-x-2.5 gap-y-0.5 text-xs font-bold tabular-nums">
                  <span className="text-[#93C5FD]">{nonImpostorSeats} innych</span>
                  <span className="text-rose-400">{impostorCount} Imp.</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {rolePips.map((role, idx) => (
                  <div
                    key={`${role}-${idx}`}
                    title={role === 'IMPOSTOR' ? 'Impostor' : 'Obywatel lub rola specjalna'}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all ${
                      role === 'IMPOSTOR'
                        ? 'bg-[#210D18] border-rose-500/50 text-rose-400'
                        : 'bg-[#0C1C3D] border-[#2B52A8]/65 text-[#93C5FD]'
                    }`}
                  >
                    {role === 'IMPOSTOR' ? (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                  </div>
                ))}
              </div>

              {roleMode === 'classic' ? (
                <div className="mt-3 pt-2.5 border-t border-[#142340] text-xs font-semibold text-slate-400">
                  Tryb: Klasyk (bez ról specjalnych)
                </div>
              ) : activeSpecialRoles.length > 0 ? (
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 pt-2.5 border-t border-[#142340] text-xs font-extrabold tabular-nums">
                  {activeSpecialRoles.map((meta) => (
                    <span key={meta.id} className={meta.pointsColor}>
                      {meta.shortLabel} {effectiveRolesConfig[meta.id].chance}%
                    </span>
                  ))}
                </div>
              ) : null}
            </section>

            {/* Large Tactile Steppers */}
            <div className="grid grid-cols-2 gap-3">
              <section
                aria-labelledby="player-count-heading"
                className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-center gap-1.5 mb-3">
                  <Users className="w-4 h-4 text-[#60A5FA]" />
                  <h2 id="player-count-heading" className="text-sm font-extrabold text-white">
                    Gracze
                  </h2>
                </div>

                <div
                  data-testid="player-count-value"
                  className="text-4xl font-black text-white tabular-nums text-center mb-3 leading-none"
                >
                  {playerCount}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangePlayerCount(playerCount - 1)}
                    disabled={playerCount <= MIN_PLAYERS}
                    aria-label="Zmniejsz liczbę graczy"
                    className="min-h-[46px] rounded-xl bg-[#0E182E] hover:bg-[#16274A] border border-[#1E335C] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePlayerCount(playerCount + 1)}
                    disabled={playerCount >= MAX_PLAYERS}
                    aria-label="Zwiększ liczbę graczy"
                    className="min-h-[46px] rounded-xl bg-[#162C63] hover:bg-[#1E3A8A] border border-[#3B63C4]/50 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </section>

              <section
                aria-labelledby="impostor-count-heading"
                className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-center gap-1.5 mb-3">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <h2 id="impostor-count-heading" className="text-sm font-extrabold text-white">
                    Impostorzy
                  </h2>
                </div>

                <div
                  data-testid="impostor-count-value"
                  className="text-4xl font-black text-rose-400 tabular-nums text-center mb-3 leading-none"
                >
                  {impostorCount}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeImpostorCount(impostorCount - 1)}
                    disabled={impostorCount <= 1}
                    aria-label="Zmniejsz liczbę Impostorów"
                    className="min-h-[46px] rounded-xl bg-[#0E182E] hover:bg-[#16274A] border border-[#1E335C] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeImpostorCount(impostorCount + 1)}
                    disabled={impostorCount >= maxImpostors}
                    aria-label="Zwiększ liczbę Impostorów"
                    className="min-h-[46px] rounded-xl bg-[#24101B] hover:bg-[#331626] border border-rose-500/40 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-rose-200 active:scale-95 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </section>
            </div>

            {/* General Match Options */}
            <div className="space-y-2.5">
              <section
                aria-labelledby="impostors-know-heading"
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all ${
                  canImpostorsKnow && impostorsKnowEachOther
                    ? 'bg-[#0C1936] border-[#3B63C4]/75'
                    : 'bg-[#070C18] border-[#192B4E]'
                } ${canImpostorsKnow ? '' : 'opacity-50'}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#102042] border border-[#24427D] flex items-center justify-center shrink-0">
                    <Eye className="w-5 h-5 text-[#93C5FD]" />
                  </div>
                  <div className="min-w-0">
                    <h2 id="impostors-know-heading" className="text-[15px] font-extrabold text-white">
                      Impostorzy wiedzą o sobie
                    </h2>
                    <p className="text-xs font-semibold text-slate-400 leading-snug mt-0.5">
                      {canImpostorsKnow
                        ? 'Zobaczysz imiona pozostałych Impostorów na karcie.'
                        : 'Dostępne przy więcej niż 1 Impostorze.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={canImpostorsKnow && impostorsKnowEachOther}
                  aria-labelledby="impostors-know-heading"
                  disabled={!canImpostorsKnow}
                  onClick={onToggleImpostorsKnowEachOther}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                    canImpostorsKnow ? 'cursor-pointer' : 'cursor-not-allowed'
                  } ${
                    canImpostorsKnow && impostorsKnowEachOther
                      ? 'bg-[#1D4ED8] border-[#60A5FA]/70'
                      : 'bg-[#04070E] border-[#22365E]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      canImpostorsKnow && impostorsKnowEachOther
                        ? 'translate-x-7'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </section>

              <section
                aria-labelledby="show-category-heading"
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all ${
                  showCategory
                    ? 'bg-[#0C1936] border-[#3B63C4]/75'
                    : 'bg-[#070C18] border-[#192B4E]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#102042] border border-[#24427D] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5 text-[#93C5FD]" />
                  </div>
                  <div className="min-w-0">
                    <h2 id="show-category-heading" className="text-[15px] font-extrabold text-white">
                      Widoczność kategorii
                    </h2>
                    <p className="text-xs font-semibold text-slate-400 leading-snug mt-0.5">
                      Pokazuje wylosowaną kategorię na kartach i w dyskusji.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={showCategory}
                  aria-labelledby="show-category-heading"
                  onClick={onToggleShowCategory}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    showCategory
                      ? 'bg-[#1D4ED8] border-[#60A5FA]/70'
                      : 'bg-[#04070E] border-[#22365E]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      showCategory ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </section>

              {/* Ujawnianie ról po głosowaniu */}
              <section
                aria-labelledby="reveal-role-vote-heading"
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all ${
                  revealRoleAfterVote
                    ? 'bg-[#0C1936] border-[#3B63C4]/75'
                    : 'bg-[#070C18] border-[#192B4E]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#102042] border border-[#24427D] flex items-center justify-center shrink-0">
                    {revealRoleAfterVote ? (
                      <Eye className="w-5 h-5 text-[#93C5FD]" />
                    ) : (
                      <EyeOff className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 id="reveal-role-vote-heading" className="text-[15px] font-extrabold text-white">
                      Ujawnianie ról po głosowaniu
                    </h2>
                    <p className="text-xs font-semibold text-slate-400 leading-snug mt-0.5">
                      {revealRoleAfterVote
                        ? 'Po eliminacji pokaże prawdziwą rolę gracza.'
                        : 'Rola wyeliminowanego gracza pozostanie tajemnicą.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  data-testid="toggle-reveal-role-after-vote"
                  aria-checked={revealRoleAfterVote}
                  aria-labelledby="reveal-role-vote-heading"
                  onClick={onToggleRevealRoleAfterVote}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    revealRoleAfterVote
                      ? 'bg-[#1D4ED8] border-[#60A5FA]/70'
                      : 'bg-[#04070E] border-[#22365E]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      revealRoleAfterVote ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </section>

              {/* Czas dyskusji (Timer) */}
              <section
                aria-labelledby="discussion-timer-heading"
                className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#102042] border border-[#24427D] flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-[#93C5FD]" />
                    </div>
                    <div className="min-w-0">
                      <h2 id="discussion-timer-heading" className="text-[15px] font-extrabold text-white">
                        Czas dyskusji
                      </h2>
                      <p className="text-xs font-semibold text-slate-400 leading-snug mt-0.5">
                        Wybierz gotowy czas lub ustaw własną liczbę minut.
                      </p>
                    </div>
                  </div>
                  <span
                    data-testid="discussion-minutes-value"
                    className="text-sm font-black text-[#93C5FD] tabular-nums shrink-0"
                  >
                    {discussionMinutes} min
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Szybki wybór czasu dyskusji">
                  {DISCUSSION_DURATION_PRESETS_MIN.map((mins) => {
                    const isActive = discussionMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        data-testid={`timer-preset-${mins}`}
                        aria-pressed={isActive}
                        onClick={() => onChangeDiscussionMinutes(mins)}
                        className={`min-h-[40px] px-1 rounded-xl border text-xs font-extrabold tabular-nums transition-all cursor-pointer active:scale-95 ${
                          isActive
                            ? 'bg-[#172D6B] border-[#60A5FA]/70 text-white shadow-[0_4px_12px_rgba(29,78,216,0.3)]'
                            : 'bg-[#0B1221] border-[#1A2B4B] text-slate-400 hover:text-white hover:border-[#2B467D]'
                        }`}
                      >
                        {mins} min
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#142340]">
                  <label
                    htmlFor="custom-discussion-minutes"
                    className="text-xs font-bold text-slate-300"
                  >
                    Własny czas ({MIN_DISCUSSION_MINUTES}–{MAX_DISCUSSION_MINUTES} min)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeDiscussionMinutes(discussionMinutes - 1)}
                      disabled={discussionMinutes <= MIN_DISCUSSION_MINUTES}
                      aria-label="Zmniejsz czas dyskusji o minutę"
                      className="w-9 h-9 rounded-lg bg-[#0E182E] hover:bg-[#16274A] border border-[#1E335C] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      id="custom-discussion-minutes"
                      data-testid="custom-discussion-minutes-input"
                      type="number"
                      min={MIN_DISCUSSION_MINUTES}
                      max={MAX_DISCUSSION_MINUTES}
                      inputMode="numeric"
                      value={discussionMinutes}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (Number.isFinite(parsed) && parsed >= MIN_DISCUSSION_MINUTES) {
                          onChangeDiscussionMinutes(parsed);
                        }
                      }}
                      className="w-12 h-9 rounded-lg bg-[#04070E] border border-[#22365E] text-center text-sm font-extrabold text-white tabular-nums focus:outline-none focus:border-[#60A5FA]"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeDiscussionMinutes(discussionMinutes + 1)}
                      disabled={discussionMinutes >= MAX_DISCUSSION_MINUTES}
                      aria-label="Zwiększ czas dyskusji o minutę"
                      className="w-9 h-9 rounded-lg bg-[#162C63] hover:bg-[#1E3A8A] border border-[#3B63C4]/50 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'ROLES' && (
          <div className="space-y-3 animate-view-in">
            <section aria-labelledby="special-roles-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h2 id="special-roles-heading" className="text-lg font-black text-white">
                  Role Specjalne
                </h2>
                <span className="text-xs font-extrabold text-[#93C5FD] tabular-nums shrink-0">
                  {activeSpecialRoles.length}/{SPECIAL_ROLES_META.length}
                </span>
              </div>

              {/* 3-Mode Segmented Control: Klasyk | Zalecany | Własny */}
              <div
                role="radiogroup"
                aria-label="Tryb ról specjalnych"
                className="grid grid-cols-3 gap-1 rounded-2xl bg-[#070D1A] border border-[#172848] p-1"
              >
                {ROLE_MODE_OPTIONS.map((opt) => {
                  const isActive = roleMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      data-testid={`role-mode-${opt.id}`}
                      aria-checked={isActive}
                      onClick={() => onChangeRoleMode(opt.id)}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#172D6B] text-white border border-[#3B63C4]/65 shadow-[0_4px_14px_rgba(29,78,216,0.32)]'
                          : 'text-slate-400 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* CLASSIC MODE */}
              {roleMode === 'classic' && (
                <div
                  data-testid="role-mode-classic-card"
                  className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4 flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#102042] border border-[#24427D] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5 text-[#93C5FD]" />
                  </div>
                  <p className="text-sm font-bold text-slate-200 leading-snug">
                    Klasyczna rozgrywka — tylko Obywatele i Impostorzy, bez ról specjalnych.
                  </p>
                </div>
              )}

              {/* RECOMMENDED MODE */}
              {roleMode === 'recommended' && (
                <div data-testid="role-mode-recommended-panel" className="space-y-2.5">
                  <p
                    data-testid="recommended-subtitle"
                    className="text-xs font-semibold text-slate-300 px-0.5 leading-snug"
                  >
                    Automatycznie dobrane dla{' '}
                    <span className="text-white font-extrabold tabular-nums">
                      {playerCount}
                    </span>{' '}
                    graczy i{' '}
                    <span className="text-white font-extrabold tabular-nums">
                      {impostorCount}
                    </span>{' '}
                    {formatImpostorGenitive(impostorCount)}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {recommendedOrderedMeta.map((meta) => {
                      const pct = recommendedChances[meta.id];
                      const isMinionLocked = meta.id === 'minion' && !minionAllowed;
                      const isZero = pct === 0;
                      const spanFull = meta.id === 'minion';

                      return (
                        <div
                          key={meta.id}
                          data-testid={`recommended-tile-${meta.id}`}
                          className={`rounded-2xl border px-3 py-2.5 transition-all ${
                            spanFull ? 'col-span-2' : ''
                          } ${
                            isMinionLocked || isZero
                              ? 'bg-[#060A14] border-[#16233E] opacity-55'
                              : `${meta.activeCard}`
                          }`}
                        >
                          <div
                            className={`flex items-center justify-between gap-2 ${
                              spanFull ? '' : 'mb-1.5'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    isMinionLocked || isZero
                                      ? 'bg-slate-600'
                                      : meta.dotColor
                                  }`}
                                />
                                <span className="text-xs font-extrabold text-white truncate">
                                  {meta.shortLabel}
                                </span>
                              </div>
                              {isMinionLocked && (
                                <div className="text-[11px] font-bold text-slate-400 mt-0.5 pl-3.5">
                                  (min. 2 Imp.)
                                </div>
                              )}
                              {!isMinionLocked && playerCount < 4 && (
                                <div className="text-[10px] font-bold text-slate-500 mt-0.5 pl-3.5">
                                  min. 4 graczy
                                </div>
                              )}
                            </div>

                            <span
                              data-testid={`recommended-pct-${meta.id}`}
                              className={`text-xl font-black tabular-nums leading-none shrink-0 ${
                                isMinionLocked || isZero
                                  ? 'text-slate-500'
                                  : meta.pointsColor
                              }`}
                            >
                              {pct}%
                            </span>
                          </div>

                          <div
                            className={`h-1.5 w-full rounded-full bg-[#04070E] overflow-hidden ${
                              spanFull ? 'mt-2' : ''
                            }`}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isMinionLocked || isZero
                                  ? 'bg-slate-700'
                                  : meta.barColor
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs font-semibold text-slate-400 text-center pt-0.5">
                    Chcesz zmienić wartości ręcznie? Przełącz na{' '}
                    <button
                      type="button"
                      onClick={() => onChangeRoleMode('custom')}
                      className="text-[#93C5FD] font-extrabold hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      Własny
                    </button>
                    .
                  </p>
                </div>
              )}

              {/* CUSTOM MODE */}
              {roleMode === 'custom' && (
                <div data-testid="role-mode-custom-panel" className="space-y-2.5">
                  {SPECIAL_ROLES_META.map((meta) => {
                    const Icon = meta.icon;
                    const setting = specialRolesConfig[meta.id];
                    const isLocked = meta.id === 'minion' && !minionAllowed;
                    const isEnabled = !isLocked && setting.enabled;
                    const recPct = recommendedChances[meta.id];

                    return (
                      <article
                        key={meta.id}
                        aria-labelledby={`role-heading-${meta.id}`}
                        className={`rounded-2xl border p-4 transition-all ${
                          isEnabled ? meta.activeCard : 'bg-[#070C18] border-[#192B4E]'
                        } ${isLocked ? 'opacity-55' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.iconBox}`}
                            >
                              <Icon className={`w-5 h-5 ${meta.iconColor}`} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3
                                  id={`role-heading-${meta.id}`}
                                  className="text-[15px] font-extrabold text-white leading-tight"
                                >
                                  {meta.name}
                                </h3>
                                <span className={`text-xs font-extrabold tabular-nums ${meta.pointsColor}`}>
                                  +{meta.points} pkt
                                </span>
                                <span
                                  data-testid={`role-recommended-hint-${meta.id}`}
                                  className="text-[11px] font-bold text-slate-400 tabular-nums"
                                >
                                  (zalecane: {recPct}%)
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-slate-400 leading-snug mt-0.5">
                                {isLocked ? 'Wymaga min. 2 Impostorów' : meta.description}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            aria-labelledby={`role-heading-${meta.id}`}
                            disabled={isLocked}
                            onClick={() => onToggleSpecialRole(meta.id)}
                            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                              isLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                            } ${
                              isEnabled
                                ? meta.switchOn
                                : 'bg-[#04070E] border-[#22365E]'
                            }`}
                          >
                            <span
                              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                                isEnabled ? 'translate-x-7' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>

                        {isEnabled && (
                          <div className="mt-3 pt-3 border-t border-white/10">
                            <div className="flex items-center justify-between gap-2 mb-1.5 text-xs font-extrabold">
                              <label
                                htmlFor={`role-chance-${meta.id}`}
                                className="text-slate-300"
                              >
                                Szansa pojawienia się
                              </label>
                              <span
                                data-testid={`role-chance-value-${meta.id}`}
                                className={`${meta.pointsColor} tabular-nums text-sm`}
                              >
                                {setting.chance}%
                              </span>
                            </div>
                            <input
                              id={`role-chance-${meta.id}`}
                              data-testid={`role-chance-slider-${meta.id}`}
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={setting.chance}
                              onChange={(e) =>
                                onChangeSpecialRoleChance(meta.id, Number(e.target.value))
                              }
                              aria-label={`Szansa pojawienia się roli ${meta.name}`}
                              className={`w-full h-2 rounded-lg bg-[#04070E] cursor-pointer ${meta.sliderAccent}`}
                            />
                            <div className="flex justify-between text-[11px] font-bold text-slate-500 mt-1 tabular-nums">
                              <span>0%</span>
                              <span>Drużyna: {meta.teamLabel}</span>
                              <span>100%</span>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}

                  {activeSpecialRoles.filter((meta) => meta.id !== 'minion' && meta.id !== 'paranoid').length > nonImpostorSeats && (
                    <div className="rounded-xl bg-[#1A1308] border border-amber-400/35 px-3 py-2 text-xs font-semibold text-amber-200">
                      Wybrano więcej ról specjalnych niż wolnych miejsc ({nonImpostorSeats}) — w każdej rundzie wylosowane zostaną tylko te, które się zmieszczą.
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl bg-[#070C18] border border-[#192B4E] px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                <span className="text-[#93C5FD]">Obywatele / Szeryf: +{POINTS_CITIZEN_WIN}</span>
                <span className="text-rose-400">Drużyna Imp.: +{POINTS_IMPOSTOR_WIN}</span>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'CATEGORIES' && (
          <div className="space-y-4 animate-view-in">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Kategorie haseł
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-0.5">
                  Najpierw losuje się kategoria, potem nowe hasło z tej kategorii.
                </p>
              </div>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAllCategories}
                  className="min-h-[36px] px-3 rounded-xl bg-[#0C1936] border border-[#254B9E]/60 text-xs font-extrabold text-[#93C5FD] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Zaznacz wszystkie
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {categories.map((cat) => {
                const isSelected = selectedCategoryIds.includes(cat.id);
                const Icon = getCategoryIcon(cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleCategory(cat.id)}
                    className={`relative min-h-[82px] p-3.5 rounded-2xl text-left flex flex-col justify-between border transition-all cursor-pointer active:scale-[0.98] ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#0F2149] to-[#091229] border-[#3B63C4]/80 text-white shadow-[0_6px_18px_rgba(29,78,216,0.18)]'
                        : 'bg-[#070C18] border-[#182846] text-slate-400 hover:border-[#243E75] hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                          isSelected
                            ? 'bg-[#17316B] border-[#60A5FA]/40 text-[#93C5FD]'
                            : 'bg-[#0B1221] border-[#1A2B4B] text-slate-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#1D4ED8] border-[#60A5FA] text-white'
                            : 'bg-transparent border-[#223558]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>

                    <span className="text-xs font-bold leading-tight mt-2.5 break-words">
                      {cat.nazwa}
                    </span>
                  </button>
                );
              })}
            </div>

            {usedWordCount > 0 && (
              <div className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-300 tabular-nums">
                    Rozegrane bez powtórek: {usedWordCount}/{activeWordCount}
                  </span>
                  <button
                    type="button"
                    onClick={onResetWordHistory}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#0E1A35] hover:bg-[#162852] text-xs font-bold text-[#93C5FD] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Resetuj pulę</span>
                  </button>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#0E1729] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#60A5FA] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'PLAYERS' && (
          <div className="space-y-4 animate-view-in">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">
                  Imiona graczy
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Opcjonalne — puste pola przyjmą nazwy Gracz 1, 2…
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {hasAnyPoints && (
                  <button
                    type="button"
                    onClick={onResetScores}
                    className="min-h-[34px] px-2.5 rounded-xl bg-[#0D1A36] border border-[#243E75] text-xs font-bold text-[#93C5FD] hover:text-white flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Reset pkt</span>
                  </button>
                )}
                {hasAnyCustomName && (
                  <button
                    type="button"
                    onClick={onClearPlayerNames}
                    className="min-h-[34px] px-2.5 rounded-xl bg-[#0A1120] border border-[#192B4E] text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Wyczyść</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {Array.from({ length: playerCount }, (_, idx) => {
                const pts = playerScores[idx] ?? 0;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#070C18] border border-[#192B4E] px-3 py-2 flex items-center gap-3 focus-within:border-[#3B82F6] transition-colors"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#0E1A35] border border-[#213866] text-xs font-extrabold text-[#93C5FD] flex items-center justify-center tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <input
                      id={`player-name-${idx}`}
                      type="text"
                      maxLength={24}
                      value={playerNames[idx] ?? ''}
                      onChange={(e) => onChangePlayerName(idx, e.target.value)}
                      placeholder={`Gracz ${idx + 1}`}
                      aria-label={`Imię gracza ${idx + 1}`}
                      className="flex-1 min-w-0 min-h-[40px] bg-transparent text-[15px] font-bold text-white placeholder:text-slate-600 focus:outline-none"
                    />
                    {pts > 0 && (
                      <span className="text-xs font-extrabold text-[#60A5FA] tabular-nums shrink-0">
                        {pts} pkt
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeWordCount === 0 && (
          <div
            role="alert"
            className="mt-4 rounded-2xl bg-[#190B14] border border-rose-500/40 p-3.5 text-xs font-semibold text-rose-200"
          >
            Wybrane kategorie nie zawierają żadnych haseł. Zaznacz inną kategorię lub dodaj hasła w tablicy <span className="font-extrabold">BAZA_HASEL</span>.
          </div>
        )}

        {activeWordCount > 0 && usedWordCount >= activeWordCount && (
          <div
            role="alert"
            className="mt-4 rounded-2xl bg-[#19120B] border border-amber-500/45 p-3.5 flex items-center justify-between gap-3"
          >
            <p className="text-xs font-semibold text-amber-100 leading-relaxed">
              Wszystkie hasła w wybranych kategoriach zostały już wykorzystane. Kliknij reset, aby zagrać ponownie.
            </p>
            <button
              type="button"
              onClick={onResetWordHistory}
              className="min-h-[36px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-xs font-extrabold text-amber-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resetuj pulę</span>
            </button>
          </div>
        )}
      </main>

      {/* Sticky Bottom Launch Dock */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3.5">
        <button
          type="button"
          onClick={onStartRound}
          disabled={activeWordCount === 0 || usedWordCount >= activeWordCount}
          className="w-full min-h-[56px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] disabled:opacity-40 disabled:pointer-events-none active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(29,78,216,0.42)] transition-all cursor-pointer whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-current shrink-0" />
          <span>Rozpocznij rundę</span>
        </button>
      </footer>
    </div>
  );
}
