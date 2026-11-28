import { useCallback, useEffect, useMemo, useState } from 'react';
import { DiscussionScreen } from './components/DiscussionScreen';
import { PassPhoneScreen } from './components/PassPhoneScreen';
import { RulesScreen } from './components/RulesScreen';
import { SetupScreen } from './components/SetupScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { TitleScreen } from './components/TitleScreen';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  STORAGE_KEYS,
  applyRoundPoints,
  buildPoolFromCategories,
  clampImpostorCount,
  clampPlayerCount,
  createRound,
  resolvePlayerNames,
  sanitizeSelectedCategoryIds,
} from './game/engine';
import { soundFX } from './game/sound';
import type {
  CategoryDefinition,
  RoundState,
  RoundWinner,
  ScreenState,
} from './game/types';

// ============================================================================
// GŁÓWNA BAZA HASEŁ Z PODZIAŁEM NA KATEGORIE (EDYTUJ PONIŻEJ)
// Zmień nazwy kategorii i wklej do tablic `hasla` własne pary słów!
// Każda kategoria ma:
//   - id: unikalny identyfikator (np. 'zwierzeta', 'jedzenie')
//   - nazwa: wyświetlana nazwa kategorii w grze
//   - hasla: lista par { hasloGraczy: '...', hasloImpostora: '...' }
// ============================================================================
export const BAZA_HASEL: CategoryDefinition[] = [
  {
        id: 'cat-1',
    nazwa: 'Jedzenie i Picie',
    hasla: [
      { hasloGraczy: 'Pizza', hasloImpostora: 'placek' },
      { hasloGraczy: 'Sushi', hasloImpostora: 'ryba' },
      { hasloGraczy: 'Kebab', hasloImpostora: 'sos' },
      { hasloGraczy: 'Rosół', hasloImpostora: 'pomidorowa' },
      { hasloGraczy: 'Ziemniaki', hasloImpostora: 'koperek' },
      { hasloGraczy: 'Schabowy', hasloImpostora: 'panierka' },
      { hasloGraczy: 'Pączek', hasloImpostora: 'tłusty' },
      { hasloGraczy: 'Kawa', hasloImpostora: 'perbata' },
      { hasloGraczy: 'Coca-Cola', hasloImpostora: 'pepsi' },
      { hasloGraczy: 'Naleśniki', hasloImpostora: 'placki ziemniaczane' },
      { hasloGraczy: 'Sernik', hasloImpostora: 'szarlotka' },
      { hasloGraczy: 'Tosty', hasloImpostora: 'kanapki' },
      { hasloGraczy: 'Ramen', hasloImpostora: 'zupa chińska' },
      { hasloGraczy: 'Arbuz', hasloImpostora: 'melon' },
      { hasloGraczy: 'Ogórek kiszony', hasloImpostora: 'kapusta kiszona' },
      { hasloGraczy: 'Masło orzechowe', hasloImpostora: 'nutella' },
      { hasloGraczy: 'Popcorn', hasloImpostora: 'nachosy' },
      { hasloGraczy: 'Lemoniada', hasloImpostora: 'cytryna' },
      { hasloGraczy: 'Kaszanka', hasloImpostora: 'krew' },
    ],
  },
  {
    id: 'cat-2',
    nazwa: 'Influencerzy',
    hasla: [
      { hasloGraczy: 'Friz', hasloImpostora: 'dziki' },
      { hasloGraczy: 'Wersow', hasloImpostora: 'maja' },
      { hasloGraczy: 'Budda', hasloImpostora: 'loteria' },
      { hasloGraczy: 'Książulo', hasloImpostora: 'pizza' },
      { hasloGraczy: 'Wardęga', hasloImpostora: 'wilki' },
      { hasloGraczy: 'PashaBiceps', hasloImpostora: 'wafel' },
      { hasloGraczy: 'Bedoes', hasloImpostora: '1998' },
      { hasloGraczy: 'Kizo', hasloImpostora: 'taxi' },
      { hasloGraczy: 'Genzie', hasloImpostora: 'minionki' },
      { hasloGraczy: 'Natsu', hasloImpostora: 'pilot' },
      { hasloGraczy: 'Fagata', hasloImpostora: 'plan' },
      { hasloGraczy: 'Wojtek Gola', hasloImpostora: 'bi' },
      { hasloGraczy: 'Multi', hasloImpostora: 'plecak' },
      { hasloGraczy: 'DisStream', hasloImpostora: 'mustang' },
      { hasloGraczy: 'Szymool', hasloImpostora: 'malta' },
      { hasloGraczy: 'Mortalcio', hasloImpostora: 'kinderki' },
    ],
  },
  {
    id: 'cat-3',
    nazwa: 'Gry',
    hasla: [
      { hasloGraczy: 'Minecraft', hasloImpostora: 'smok' },
      { hasloGraczy: 'Counter-Strike 2', hasloImpostora: '1.6' },
      { hasloGraczy: 'GTA VI', hasloImpostora: 'kran' },
      { hasloGraczy: 'Fortnite', hasloImpostora: 'kilof' },
      { hasloGraczy: 'EA Sports FC (FIFA)', hasloImpostora: 'karty' },
      { hasloGraczy: 'Among Us', hasloImpostora: 'impostor' },
      { hasloGraczy: 'Roblox', hasloImpostora: 'historyjki' },
      { hasloGraczy: 'brawl stars', hasloImpostora: 'legenda' },
      { hasloGraczy: 'Farming Symulator 25', hasloImpostora: 'modhub' },
      { hasloGraczy: 'Need for Speed', hasloImpostora: 'nitro' },
      { hasloGraczy: 'Szachy', hasloImpostora: 'Warcaby' },
      { hasloGraczy: 'Uno', hasloImpostora: 'blokada' },
    ],
  },
  {
    id: 'cat-4',
    nazwa: 'Miejsca i Podróże',
    hasla: [
      { hasloGraczy: 'Szpital', hasloImpostora: 'Przychodnia' },
      { hasloGraczy: 'Lotnisko', hasloImpostora: 'czolo' },
      { hasloGraczy: 'Kino', hasloImpostora: 'Teatr' },
      { hasloGraczy: 'Kościół', hasloImpostora: 'Cmentarz' },
      { hasloGraczy: 'Galeria handlowa', hasloImpostora: 'Bazar' },
      { hasloGraczy: 'Zakopane', hasloImpostora: 'oscypki' },
      { hasloGraczy: 'Paryż', hasloImpostora: 'bagietka' },
      { hasloGraczy: 'Turcja', hasloImpostora: 'przeszczep' },
      { hasloGraczy: 'Las', hasloImpostora: 'ambona' },
      { hasloGraczy: 'Fryzjer', hasloImpostora: 'barber' },
      { hasloGraczy: 'Stacja benzynowa', hasloImpostora: 'bp' },
      { hasloGraczy: 'Biblioteka', hasloImpostora: 'Księgarnia' },
      { hasloGraczy: 'Stadion piłkarski', hasloImpostora: 'PGE' },
      { hasloGraczy: 'Bank', hasloImpostora: 'Kantor' },
      { hasloGraczy: 'Poczta', hasloImpostora: 'Paczkomat' },
      { hasloGraczy: 'Apteka', hasloImpostora: 'Drogeria' },
      { hasloGraczy: 'Kasyno', hasloImpostora: 'pieniadze' },
      { hasloGraczy: 'Plaża', hasloImpostora: 'Molo' },
    ],
  },
  {
    id: 'cat-5',
    nazwa: 'Filmy, Seriale i Popkultura',
    hasla: [
      { hasloGraczy: 'Shrek', hasloImpostora: 'toi toi' },
      { hasloGraczy: 'Batman', hasloImpostora: 'ksiadz' },
      { hasloGraczy: 'Spider-Man', hasloImpostora: 'pajak' },
      { hasloGraczy: 'Titanic', hasloImpostora: 'lodowiec' },
      { hasloGraczy: 'Szybcy i wściekli', hasloImpostora: 'tokio' },
      { hasloGraczy: 'Kevin sam w domu', hasloImpostora: 'święta' },
      { hasloGraczy: 'Król Lew', hasloImpostora: 'Madagaskar' },
      { hasloGraczy: 'SpongeBob', hasloImpostora: 'bikini' },
      { hasloGraczy: 'Scooby-Doo', hasloImpostora: '' },
      { hasloGraczy: 'Kuchenne rewolucje', hasloImpostora: 'talerze' },
      { hasloGraczy: 'Familiada', hasloImpostora: 'TVP2' },
    ],
  },
  {
    id: 'cat-6',
    nazwa: 'Zawody i Przedmioty',
    hasla: [
      { hasloGraczy: 'Policjant', hasloImpostora: 'Denis Załecki' },
      { hasloGraczy: 'Strażak', hasloImpostora: 'Ratownik medyczny' },
      { hasloGraczy: 'Nauczyciel', hasloImpostora: 'korki' },
      { hasloGraczy: 'Programista', hasloImpostora: 'program' },
      { hasloGraczy: 'Prawnik', hasloImpostora: 'Sędzia' },
      { hasloGraczy: 'Mechanik', hasloImpostora: 'Elektryk' },
      { hasloGraczy: 'Ksiądz', hasloImpostora: 'batman' },
      { hasloGraczy: 'Fotograf', hasloImpostora: 'Kamerzysta' },
      { hasloGraczy: 'Weterynarz', hasloImpostora: 'zwierzeta' },
      { hasloGraczy: 'Aktor', hasloImpostora: 'film' },
      { hasloGraczy: 'iPhone', hasloImpostora: 'jablko' },
      { hasloGraczy: 'Pralka', hasloImpostora: 'Zmywarka' },
      { hasloGraczy: 'Odkurzacz', hasloImpostora: 'Mop' },
      { hasloGraczy: 'Poduszka', hasloImpostora: 'Kołdra' },
      { hasloGraczy: 'Zegarek', hasloImpostora: 'Bransoletka' },
      { hasloGraczy: 'Świeczka', hasloImpostora: 'Latarka' },
      { hasloGraczy: 'Klucze', hasloImpostora: 'Kłódka' },
      { hasloGraczy: 'Powerbank', hasloImpostora: 'Ładowarka' },
    ],
  },
];

function loadSavedSelectedCategories(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.selectedCategories);
    if (!raw) return BAZA_HASEL.map((c) => c.id);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return sanitizeSelectedCategoryIds(
        BAZA_HASEL,
        parsed.filter((item): item is string => typeof item === 'string')
      );
    }
    return BAZA_HASEL.map((c) => c.id);
  } catch {
    return BAZA_HASEL.map((c) => c.id);
  }
}

function loadSavedPlayerCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.playerCount);
    if (!raw) return 4;
    return clampPlayerCount(Number(raw));
  } catch {
    return 4;
  }
}

function loadSavedImpostorCount(playerCount: number): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.impostorCount);
    if (!raw) return 1;
    return clampImpostorCount(Number(raw), playerCount);
  } catch {
    return 1;
  }
}

function loadSavedPlayerNames(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.playerNames);
    if (!raw) return Array.from({ length: MAX_PLAYERS }, () => '');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return Array.from({ length: MAX_PLAYERS }, (_, i) =>
        typeof parsed[i] === 'string' ? parsed[i] : ''
      );
    }
    return Array.from({ length: MAX_PLAYERS }, () => '');
  } catch {
    return Array.from({ length: MAX_PLAYERS }, () => '');
  }
}

function loadSavedPlayerScores(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.playerScores);
    if (!raw) return Array.from({ length: MAX_PLAYERS }, () => 0);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return Array.from({ length: MAX_PLAYERS }, (_, i) =>
        typeof parsed[i] === 'number' && Number.isFinite(parsed[i]) && parsed[i] >= 0
          ? parsed[i]
          : 0
      );
    }
    return Array.from({ length: MAX_PLAYERS }, () => 0);
  } catch {
    return Array.from({ length: MAX_PLAYERS }, () => 0);
  }
}

function loadSavedMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.muted) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'SETUP';
      }
    }
    return 'TITLE';
  });

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    loadSavedSelectedCategories
  );

  const allWordsCount = useMemo(
    () => buildPoolFromCategories(BAZA_HASEL).length,
    []
  );

  const wordPool = useMemo(
    () => buildPoolFromCategories(BAZA_HASEL, selectedCategoryIds),
    [selectedCategoryIds]
  );

  const [playerCount, setPlayerCount] = useState<number>(loadSavedPlayerCount);
  const [impostorCount, setImpostorCount] = useState<number>(() =>
    loadSavedImpostorCount(loadSavedPlayerCount())
  );
  const [playerNames, setPlayerNames] = useState<string[]>(loadSavedPlayerNames);
  const [playerScores, setPlayerScores] = useState<number[]>(loadSavedPlayerScores);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const muted = loadSavedMuted();
    soundFX.setMuted(muted);
    return muted;
  });

  const [usedPairIds, setUsedPairIds] = useState<string[]>([]);
  const [lastPairId, setLastPairId] = useState<string | null>(null);
  const [round, setRound] = useState<RoundState | null>(null);
  const [isCardRevealed, setIsCardRevealed] = useState(false);

  useEffect(() => {
    let bodyState = 'playing';
    if (screen === 'TITLE') bodyState = 'title';
    else if (screen === 'SUMMARY') bodyState = 'gameover';
    document.body.dataset.state = bodyState;
  }, [screen]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.selectedCategories,
        JSON.stringify(selectedCategoryIds)
      );
    } catch {
      // ignore
    }
  }, [selectedCategoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.playerCount, String(playerCount));
    } catch {
      // ignore
    }
  }, [playerCount]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.impostorCount, String(impostorCount));
    } catch {
      // ignore
    }
  }, [impostorCount]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.playerNames, JSON.stringify(playerNames));
    } catch {
      // ignore
    }
  }, [playerNames]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.playerScores, JSON.stringify(playerScores));
    } catch {
      // ignore
    }
  }, [playerScores]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      try {
        localStorage.setItem(STORAGE_KEYS.muted, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (isInput) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (screen === 'TITLE' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        soundFX.playTap();
        setScreen('SETUP');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleToggleMute]);

  const startNewRound = useCallback(
    (nextRoundNumber: number) => {
      if (wordPool.length === 0) return;
      const activeNames = resolvePlayerNames(
        playerCount,
        playerNames.slice(0, playerCount)
      );
      const safeImpostors = clampImpostorCount(impostorCount, playerCount);
      const result = createRound({
        roundNumber: nextRoundNumber,
        playerNames: activeNames,
        impostorCount: safeImpostors,
        pool: wordPool,
        usedPairIds,
        lastPairId,
      });

      setRound(result.round);
      setUsedPairIds(result.nextUsedPairIds);
      setLastPairId(result.round.wordPair.id);
      setIsCardRevealed(false);
      setScreen('PASS_PHONE');
    },
    [wordPool, playerCount, impostorCount, playerNames, usedPairIds, lastPairId]
  );

  const handleRevealCard = () => {
    if (!round) return;
    const current = round.players[round.currentPlayerIndex];
    soundFX.playCardReveal(current.role === 'IMPOSTOR');
    setIsCardRevealed(true);
  };

  const handleHideAndNext = () => {
    if (!round) return;
    soundFX.playCardHide();
    setIsCardRevealed(false);

    const nextIdx = round.currentPlayerIndex + 1;
    if (nextIdx >= round.players.length) {
      soundFX.playDiscussionStart();
      setScreen('DISCUSSION');
    } else {
      setRound({
        ...round,
        currentPlayerIndex: nextIdx,
      });
    }
  };

  const handleRevealImpostor = () => {
    soundFX.playImpostorReveal();
    setScreen('SUMMARY');
  };

  const handleAwardWinner = (winner: RoundWinner) => {
    if (!round || round.winner !== null) return;
    soundFX.playTap();
    setPlayerScores((prev) => applyRoundPoints(prev, round.players, winner));
    setRound({ ...round, winner });
  };

  const handleToggleCategory = (categoryId: string) => {
    soundFX.playTap();
    setSelectedCategoryIds((prev) => {
      if (prev.includes(categoryId)) {
        if (prev.length === 1) return prev; // Keep at least 1 category active
        return prev.filter((id) => id !== categoryId);
      }
      return [...prev, categoryId];
    });
  };

  const handleSelectAllCategories = () => {
    soundFX.playTap();
    setSelectedCategoryIds(BAZA_HASEL.map((c) => c.id));
  };

  const renderScreen = () => {
    if (screen === 'TITLE') {
      return (
        <TitleScreen
          categoryCount={BAZA_HASEL.length}
          wordCount={allWordsCount}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onGoToSetup={() => {
            soundFX.playTap();
            setScreen('SETUP');
          }}
          onGoToRules={() => {
            soundFX.playTap();
            setScreen('RULES');
          }}
        />
      );
    }

    if (screen === 'RULES') {
      return (
        <RulesScreen
          onBack={() => {
            soundFX.playTap();
            setScreen('TITLE');
          }}
          onStartGame={() => {
            soundFX.playTap();
            setScreen('SETUP');
          }}
        />
      );
    }

    if (screen === 'SETUP') {
      return (
        <SetupScreen
          categories={BAZA_HASEL}
          selectedCategoryIds={selectedCategoryIds}
          activeWordCount={wordPool.length}
          playerCount={playerCount}
          impostorCount={impostorCount}
          playerNames={playerNames}
          playerScores={playerScores}
          onToggleCategory={handleToggleCategory}
          onSelectAllCategories={handleSelectAllCategories}
          onChangePlayerCount={(next) => {
            soundFX.playTap();
            const clampedPlayers = clampPlayerCount(
              Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, next))
            );
            setPlayerCount(clampedPlayers);
            setImpostorCount((prevImp) =>
              clampImpostorCount(prevImp, clampedPlayers)
            );
          }}
          onChangeImpostorCount={(next) => {
            soundFX.playTap();
            setImpostorCount(clampImpostorCount(next, playerCount));
          }}
          onChangePlayerName={(idx, val) => {
            setPlayerNames((prev) => {
              const copy = [...prev];
              copy[idx] = val;
              return copy;
            });
          }}
          onClearPlayerNames={() => {
            soundFX.playTap();
            setPlayerNames(Array.from({ length: MAX_PLAYERS }, () => ''));
          }}
          onResetScores={() => {
            soundFX.playTap();
            setPlayerScores(Array.from({ length: MAX_PLAYERS }, () => 0));
          }}
          onStartRound={() => {
            soundFX.playTap();
            startNewRound(1);
          }}
          onBack={() => {
            soundFX.playTap();
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'PASS_PHONE' && round) {
      const currentPlayer = round.players[round.currentPlayerIndex];
      return (
        <PassPhoneScreen
          key={`${round.roundNumber}-${currentPlayer.index}`}
          roundNumber={round.roundNumber}
          player={currentPlayer}
          totalPlayers={round.players.length}
          isCardRevealed={isCardRevealed}
          onRevealCard={handleRevealCard}
          onHideAndNext={handleHideAndNext}
          onAbortToMenu={() => {
            soundFX.playTap();
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'DISCUSSION' && round) {
      return (
        <DiscussionScreen
          roundNumber={round.roundNumber}
          players={round.players}
          impostorCount={round.impostorIndices.length}
          onRevealImpostor={handleRevealImpostor}
          onAbortToMenu={() => {
            soundFX.playTap();
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'SUMMARY' && round) {
      const usedSet = new Set(usedPairIds);
      const remainingUnused = wordPool.filter((p) => !usedSet.has(p.id)).length;
      return (
        <SummaryScreen
          round={round}
          playerScores={playerScores}
          remainingUnusedPairs={remainingUnused}
          totalPairs={wordPool.length}
          onAwardWinner={handleAwardWinner}
          onNextRound={() => {
            soundFX.playTap();
            startNewRound(round.roundNumber + 1);
          }}
          onGoToSetup={() => {
            soundFX.playTap();
            setScreen('SETUP');
          }}
          onGoToTitle={() => {
            soundFX.playTap();
            setScreen('TITLE');
          }}
        />
      );
    }

    return null;
  };

  return (
    <div className="min-h-dvh w-full bg-[#05060A] flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-[#090B10] sm:border-x sm:border-white/8 sm:shadow-[0_0_80px_rgba(0,0,0,0.85)] flex flex-col relative overflow-x-hidden">
        {renderScreen()}
      </div>
    </div>
  );
}
