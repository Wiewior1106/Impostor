import { ArrowLeft, Award, Eye, MessageSquare, Play, ShieldCheck, UserX, Vote } from 'lucide-react';

interface RulesScreenProps {
  onBack: () => void;
  onStartGame: () => void;
}

const RULE_STEPS = [
  {
    step: '01',
    title: 'Cel gry',
    icon: ShieldCheck,
    accent: 'text-emerald-400',
    body: 'Większość graczy to Obywatele, którzy znają to samo Tajne Hasło. Wśród nich ukrywa się jeden lub kilku Impostorów, a opcjonalnie także Jester. Obywatele chcą wykryć Impostora, Impostorzy próbują nie dać się złapać, a Jester próbuje zostać przegłosowany.',
  },
  {
    step: '02',
    title: 'Role w rundzie',
    icon: UserX,
    accent: 'text-rose-400',
    body: 'Obywatele dostają główne hasło rundy. Impostorzy widzą informację o swojej roli i inne, zbliżone słowo. Jeśli włączysz opcjonalną rolę Jestera, wylosowany gracz otrzymuje normalne hasło Obywateli, lecz gra sam na siebie — wygrywa, gdy grupa wytypuje właśnie jego.',
  },
  {
    step: '03',
    title: 'Przekazywanie telefonu (Pass & Play)',
    icon: Eye,
    accent: 'text-amber-400',
    body: 'Telefon krąży z rąk do rąk. Gdy zobaczysz swoje imię na ekranie, zasłoń ekran przed innymi, dotknij „Pokaż moją kartę”, zapamiętaj słowo i naciśnij „Ukryj i przekaż dalej”.',
  },
  {
    step: '04',
    title: 'Skojarzenia i dyskusja',
    icon: MessageSquare,
    accent: 'text-sky-400',
    body: 'Gdy wszyscy sprawdzą swoje karty, zaczyna się czas na dyskusję. Po kolei każdy gracz podaje jedno skojarzenie lub krótkie zdanie związane ze swoim hasłem (nie mówiąc go wprost!).',
  },
  {
    step: '05',
    title: 'Głosowanie i odkrycie',
    icon: Vote,
    accent: 'text-amber-300',
    body: 'Wspólnie wskażcie osobę lub osoby podejrzane o bycie Impostorem, a następnie naciśnijcie „Odkryj Impostora” i potwierdźcie wybór, aby sprawdzić wszystkie role.',
  },
  {
    step: '06',
    title: 'Punktacja',
    icon: Award,
    accent: 'text-emerald-300',
    body: 'Po rundzie zaznaczcie zwycięzcę: Obywatele zdobywają po +50 pkt za wykrycie Impostora, Impostorzy po +100 pkt za przetrwanie, a Jester +50 pkt wyłącznie dla siebie, jeśli uda mu się zostać przegłosowanym.',
  },
];

export function RulesScreen({ onBack, onStartGame }: RulesScreenProps) {
  return (
    <div className="min-h-dvh bg-[#090B10] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-[#090B10]/90 backdrop-blur-md border-b border-white/8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3 -ml-2 rounded-xl flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Wróć</span>
          </button>

          <h1 className="text-base sm:text-lg font-bold text-white truncate">
            Zasady gry
          </h1>

          <div className="w-16 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Jak grać w Impostora?
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Krótki przewodnik krok po kroku dla nowych graczy. Wystarczy jeden telefon
            i od 3 do 12 osób w jednym pokoju.
          </p>
        </div>

        <ol className="space-y-4">
          {RULE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="rounded-2xl bg-[#131722] border border-white/8 p-5 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#1B2030] border border-white/8 flex items-center justify-center shrink-0">
                    <Icon className={`w-5 h-5 ${item.accent}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-slate-400 mb-1 tabular-nums">
                      Krok {item.step}
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 pb-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onStartGame}
            className="flex-1 min-h-[52px] px-6 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>Przejdź do gry</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#131722] hover:bg-[#1B2030] border border-white/10 text-slate-200 font-medium text-base transition-colors cursor-pointer whitespace-nowrap"
          >
            Menu główne
          </button>
        </div>
      </main>
    </div>
  );
}
