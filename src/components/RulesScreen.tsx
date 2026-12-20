import {
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  Eye,
  Handshake,
  HelpCircle,
  KeyRound,
  Lightbulb,
  MessageSquare,
  Play,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  VolumeX,
} from 'lucide-react';
import logoEmblem from '../assets/images/impostor_logo_emblem_1797113475176.jpg';

interface RulesScreenProps {
  onBack: () => void;
  onStartGame: () => void;
}

const ROLE_GUIDES = [
  {
    name: 'Obywatel',
    team: 'Drużyna Obywateli',
    points: '+50 pkt',
    icon: KeyRound,
    cardStyle: 'bg-[#091530] border-[#2B52A8]/70',
    iconBox: 'bg-[#102657] border-[#3B63C4]/60 text-[#93C5FD]',
    pointsColor: 'text-[#93C5FD]',
    gets: 'Znasz prawdziwe tajne hasło rundy (np. „Pizza”). Jeśli w ustawieniach włączono widoczność kategorii, zobaczysz też nazwę kategorii.',
    todo: 'Podaj krótkie skojarzenie pasujące do hasła, żeby przekonać innych, że je znasz — ale nie zdradzaj słowa wprost i nie dawaj zbyt oczywistej podpowiedzi.',
    win: 'Wygrywacie (+50 pkt), gdy wyeliminujecie wszystkich Impostorów oraz Paranoika (jeśli jest w rundzie). Punkty dostajecie też, jeśli odpadliście wcześniej.',
  },
  {
    name: 'Impostor',
    team: 'Drużyna Impostorów',
    points: '+100 pkt',
    icon: ShieldAlert,
    cardStyle: 'bg-[#1B0A14] border-rose-500/50',
    iconBox: 'bg-[#2C1020] border-rose-500/45 text-rose-400',
    pointsColor: 'text-rose-400',
    gets: 'Nie znasz prawdziwego hasła! Dostajesz tylko krótką podpowiedź (np. „Placek”). Przy min. 2 osobach po stronie Impostorów i włączonej opcji „Impostorzy wiedzą o sobie” widzisz imiona innych Impostorów oraz Miniona — ale nie Paranoika.',
    todo: 'Słuchaj uważnie skojarzeń innych i dopasuj swoją odpowiedź tak, żeby nie wzbudzać podejrzeń. Staraj się odgadnąć prawdziwe hasło.',
    win: 'Wygrywasz (+100 pkt), jeśli drużyna Impostorów dotrwa do końca rundy lub nie zostanie w pełni wyeliminowana — także gdy w swojej turze głosowania wybierzesz „Deklaruję odgadnięcie hasła”, wypowiesz je na głos i grupa potwierdzi trafienie. Pudło oznacza eliminację. Nawet jeśli odpadłeś wcześniej, przy wygranej drużyny dostajesz +100 pkt.',
  },
  {
    name: 'Paranoik (tajny Impostor)',
    team: 'Drużyna Impostorów',
    points: '+100 pkt',
    icon: HelpCircle,
    cardStyle: 'bg-[#1A0E26] border-purple-400/55',
    iconBox: 'bg-[#261438] border-purple-400/45 text-purple-300',
    pointsColor: 'text-purple-300',
    gets: 'Zastępuje 1 z wybranych Impostorów (np. przy 2 Impostorach jest 1 Impostor + 1 Paranoik, a przy 1 — sam Paranoik). Twoja karta i ekran głosowania wyglądają w 100% jak u zwykłego Obywatela — nie wiesz, że jesteś Paranoikiem, i nie masz możliwości odgadywania hasła! Zamiast hasła graczy masz jednak podpowiedź Impostora.',
    todo: 'Graj normalnie tak, jak uważasz za słuszne. Inni Impostorzy Cię nie widzą (widzi Cię wyłącznie Minion). Prawda ujawnia się dopiero w podsumowaniu.',
    win: 'Wygrywasz i przegrywasz razem z drużyną Impostorów (+100 pkt, nawet jeśli odpadłeś wcześniej). Dla strzału Szeryfa liczysz się jako cel trafiony!',
  },
  {
    name: 'Minion (wspólnik)',
    team: 'Drużyna Impostorów',
    points: '+100 pkt',
    icon: Handshake,
    cardStyle: 'bg-[#1F0B1C] border-fuchsia-400/55',
    iconBox: 'bg-[#2F112A] border-fuchsia-400/45 text-fuchsia-300',
    pointsColor: 'text-fuchsia-300',
    gets: 'Dostępny tylko przy min. 2 wybranych Impostorach — zastępuje 1 z nich (np. zamiast 2 Impostorów jest 1 Impostor + 1 Minion). Nie dostajesz hasła ani podpowiedzi, ale widzisz imiona pozostałych Impostorów i Paranoika.',
    todo: 'Chroń swoich Impostorów, odwracaj uwagę i siej zamieszanie podczas dyskusji oraz głosowania.',
    win: 'Gdy wygrają Impostorzy, w podsumowaniu zaznaczacie wprost, czy Minion też wygrał (+100 pkt) czy nie (0 pkt). Uwaga: dla strzału Szeryfa Minion jest pudłem!',
  },
  {
    name: 'Szeryf',
    team: 'Drużyna Obywateli',
    points: '+50 pkt',
    icon: Crosshair,
    cardStyle: 'bg-[#1C1608] border-amber-400/55',
    iconBox: 'bg-[#2B220B] border-amber-400/45 text-amber-300',
    pointsColor: 'text-amber-300',
    gets: 'Znasz prawdziwe hasło Obywateli i masz jeden jednorazowy strzał na całą grę (na jedno hasło).',
    todo: 'Gdy grupa przegłosuje właśnie Ciebie (i nie zużyłeś jeszcze strzału), możesz wybrać żyjącego gracza i oddać strzał albo kliknąć „Wstrzymuję się ze strzałem” i normalnie odpaść.',
    win: 'Trafienie w Impostora lub Paranoika: cel odpada, Ty zostajesz w grze (strzał zużyty). Trafienie w Błazna (Jestera): Błazen odpada bez aktywacji wygranej, Ty również zostajesz w grze (strzał zużyty). Pudło (Obywatel, Minion lub Survivor): odpadacie oboje. Po zużyciu strzału ponowne przegłosowanie eliminuje Cię normalnie. Wygrywasz razem z Obywatelami (+50 pkt).',
  },
  {
    name: 'Błazen (Jester)',
    team: 'Neutralna',
    points: '+50 pkt',
    icon: Sparkles,
    cardStyle: 'bg-[#130E29] border-indigo-400/55',
    iconBox: 'bg-[#201745] border-indigo-400/45 text-indigo-300',
    pointsColor: 'text-indigo-300',
    gets: 'Dostajesz prawdziwe hasło Obywateli, ale nie grasz z żadną drużyną — działasz wyłącznie sam dla siebie.',
    todo: 'Mów lekko podejrzane skojarzenia, żeby przekonać resztę graczy, że to Ty jesteś Impostorem.',
    win: 'Wygrywasz solo (+50 pkt), jeśli grupa zagłosuje na Ciebie podczas głosowania (odpadnięcie po strzale Szeryfa nie daje wygranej). Wtedy pozostali dostają 0 pkt (poza żywym Survivorem).',
  },
  {
    name: 'Survivor (Ocalały)',
    team: 'Neutralna',
    points: '+50 pkt',
    icon: Shield,
    cardStyle: 'bg-[#071B1E] border-teal-400/55',
    iconBox: 'bg-[#0B2B30] border-teal-400/45 text-teal-300',
    pointsColor: 'text-teal-300',
    gets: 'Znasz prawdziwe hasło Obywateli i nie musisz pomagać żadnej drużynie — liczy się tylko Twoje przetrwanie.',
    todo: 'Bądź na tyle przekonywujący, żeby nikt nie chciał na Ciebie głosować ani w Ciebie strzelać.',
    win: 'Wygrywasz (+50 pkt) niezależnie od tego, czy zwyciężyli Obywatele, Impostorzy czy Błazen — o ile przetrwasz do końca rundy. Jeśli odpadłeś wcześniej, dostajesz 0 pkt.',
  },
];

const EXAMPLE_LINES = [
  {
    speaker: 'Ania',
    role: 'Obywatel',
    roleColor: 'text-[#93C5FD]',
    quote: '„Gorące i z ciągnącym się serem!”',
  },
  {
    speaker: 'Kuba',
    role: 'Obywatel',
    roleColor: 'text-[#93C5FD]',
    quote: '„Kroi się w trójkąty i zamawia ze znajomymi.”',
  },
  {
    speaker: 'Olek',
    role: 'Impostor',
    roleColor: 'text-rose-400',
    quote: '„Można zrobić na patelni z jabłkami…”',
  },
];

const INTERACTION_RULES = [
  {
    icon: Handshake,
    iconColor: 'text-fuchsia-300',
    title: 'Paranoik i Minion zastępują Impostora',
    body: 'Obie role zajmują slot wybranego Impostora (nie dodają dodatkowej osoby). Przy 2 Impostorach wylosuje się maksymalnie 1 z nich, więc zawsze zostaje min. 1 zwykły Impostor; dopiero przy 3+ Impostorach mogą wystąpić obie naraz. Minion wymaga min. 2 Impostorów.',
  },
  {
    icon: Eye,
    iconColor: 'text-rose-300',
    title: 'Kto kogo widzi na karcie?',
    body: 'Impostorzy (przy włączonej opcji) widzą innych Impostorów i Miniona. Minion widzi Impostorów i Paranoika. Paranoik nie wie o swojej roli.',
  },
  {
    icon: Crosshair,
    iconColor: 'text-amber-300',
    title: 'Strzał Szeryfa (jednorazowy na całą grę)',
    body: 'Impostor lub Paranoik: cel odpada, Szeryf zostaje (strzał zużyty). Błazen (Jester): Błazen odpada bez aktywacji wygranej, Szeryf zostaje (strzał zużyty). Pudło (Obywatel, Minion, Survivor): odpadają obie osoby. Po zużyciu strzału ponowne przegłosowanie eliminuje Szeryfa normalnie.',
  },
  {
    icon: Users,
    iconColor: 'text-[#93C5FD]',
    title: 'Limit ról i losowanie %',
    body: 'Każdy gracz dostaje maksymalnie 1 rolę specjalną. Każda włączona rola losuje się osobno według suwaka 0%–100%.',
  },
  {
    icon: VolumeX,
    iconColor: 'text-teal-300',
    title: 'Uczciwe dźwięki kart i głosów',
    body: 'Odkrycie i ukrycie karty oraz oddanie głosu (na gracza, „Gramy dalej” lub próbę odgadnięcia hasła) brzmią zawsze identycznie — nie da się rozpoznać roli ani decyzji po słuchu.',
  },
  {
    icon: MessageSquare,
    iconColor: 'text-[#93C5FD]',
    title: 'Głos „Gramy dalej” (bez wyrzucania)',
    body: 'Pełnoprawny głos równoważny ze wskazaniem gracza. Przy większości głosów lub remisie z graczem wygrywa „Gramy dalej” — nikt nie odpada i przechodzicie do kolejnej rundy.',
  },
  {
    icon: Users,
    iconColor: 'text-amber-300',
    title: 'Automatyczna dogrywka',
    body: 'Gdy min. 2 graczy zremisuje z najwyższą liczbą głosów (powyżej „Gramy dalej”), od razu rusza dogrywka wyłącznie między nimi — bez opcji „Gramy dalej”. Ponowny remis kończy głosowanie bez eliminacji.',
  },
];

const SCORING_TABLE = [
  { label: 'Obywatel i Szeryf', when: 'Wygrana Obywateli', pts: '+50 pkt', color: 'text-[#93C5FD]' },
  { label: 'Impostor i Paranoik', when: 'Wygrana Impostorów', pts: '+100 pkt', color: 'text-rose-400' },
  { label: 'Minion', when: 'Wygrana Impostorów (po potwierdzeniu „Tak”)', pts: '+100 pkt', color: 'text-fuchsia-300' },
  { label: 'Błazen (Jester)', when: 'Przegłosowany w głosowaniu', pts: '+50 pkt', color: 'text-indigo-300' },
  { label: 'Survivor (Ocalały)', when: 'Przetrwał do końca (przy dowolnym wyniku)', pts: '+50 pkt', color: 'text-teal-300' },
];

const RULE_STEPS = [
  {
    step: '01',
    icon: Users,
    title: 'Skonfiguruj rundę w 4 zakładkach',
    body: 'W „Gra” wybierz liczbę Impostorów, opcję „Impostorzy wiedzą o sobie”, widoczność kategorii, „Ujawnianie ról po głosowaniu” oraz czas dyskusji (timer). W „Role”, „Kategorie” i „Gracze” ustaw resztę opcji.',
  },
  {
    step: '02',
    icon: Smartphone,
    title: 'Podajcie sobie telefon',
    body: 'Każdy gracz po kolei odkrywa swoją kartę, zapamiętuje hasło lub rolę i chowa ją przed oddaniem telefonu dalej. Dźwięki są identyczne dla wszystkich ról.',
  },
  {
    step: '03',
    icon: MessageSquare,
    title: 'Podajcie hasła i dyskutujcie (+30 sek)',
    body: 'Po rozdaniu kart pojawia się ekran „Runda 1: Podaj swoje hasło” — każdy po kolei mówi jedno skojarzenie bez zdradzania słowa wprost. Dopiero kliknięcie „Przejdź do dyskusji” uruchamia timer, który można zapauzować lub raz na całe hasło wydłużyć o „+30 sek”.',
  },
  {
    step: '04',
    icon: Eye,
    title: 'Tajne głosowanie „Podaj telefon”',
    body: 'Każdy żyjący gracz po kolei głosuje na inną osobę albo wybiera „Gramy dalej” (bez wyrzucania). Prawdziwy Impostor (nie Paranoik!) może zamiast głosowania kliknąć „Deklaruję odgadnięcie hasła” — kończy wtedy turę bez głosu, a wynik potwierdzacie wspólnie na głos po głosowaniu.',
  },
  {
    step: '05',
    icon: ShieldAlert,
    title: 'Rozstrzygnięcie i dogrywka',
    body: 'Najpierw sprawdzane są deklaracje odgadnięcia hasła przez Impostora: trafienie natychmiast kończy rundę wygraną Impostorów (nawet jeśli przegłosowano Błazna), a pudło eliminuje Impostora i przechodzi do podliczenia głosów z tej rundy (Błazen nadal może wygrać, jeśli dostał najwięcej głosów). Następnie: większość lub remis dla „Gramy dalej” = nikt nie odpada; remis między graczami = automatyczna dogrywka wyłącznie między nimi (bez „Gramy dalej”, ponowny remis = nikt nie odpada); gracz odpada tylko przy ściśle największej liczbie głosów (Szeryf = decyzja o strzale).',
  },
  {
    step: '06',
    icon: Trophy,
    title: 'Kolejna runda lub podsumowanie',
    body: 'Jeśli gra trwa dalej, zobaczycie ekran „Runda 2: Podaj swoje hasło” (i kolejne), z nowym timerem (zużyte „+30 sek” nie wraca na tym samym haśle). Po zakończeniu gry przyznawane są punkty; gdy wygrają Impostorzy z Minionem, potwierdzacie punkty dla Miniona oraz żywego Survivora.',
  },
];

const QUICK_TIPS = [
  'Nie dawaj zbyt oczywistego skojarzenia — Impostor szybko odgadnie hasło i wtopi się w grupę.',
  'Nie mów słowa z hasła, jego synonimów z tym samym rdzeniem ani nie pokazuj na gesty.',
  'Jeśli chcesz bardziej zaskakujących rund, ustaw rolom specjalnym szansę 30%–70% zamiast 100%.',
];

export function RulesScreen({ onBack, onStartGame }: RulesScreenProps) {
  return (
    <div className="min-h-dvh bg-[#030509] bg-dossier-grid text-slate-100 flex flex-col">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-b border-[#18294A]">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1.5 text-sm font-bold text-[#93C5FD] hover:text-white hover:bg-[#0E1830] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Wróć</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <img
              src={logoEmblem}
              alt=""
              className="w-7 h-7 object-contain logo-blend shrink-0"
            />
            <h1 className="text-lg font-extrabold text-white tracking-tight truncate">
              Zasady gry
            </h1>
          </div>

          <div className="w-14 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 w-full px-4 py-5 pb-6 space-y-6 animate-view-in">
        {/* Intro */}
        <section
          aria-labelledby="rules-intro-heading"
          className="rounded-2xl bg-gradient-to-br from-[#0A1734] to-[#060C1A] border border-[#243F78] p-4"
        >
          <h2 id="rules-intro-heading" className="text-xl font-black text-white tracking-tight mb-2">
            Na czym polega gra?
          </h2>
          <p className="text-[14px] font-semibold text-slate-200 leading-relaxed">
            Gra towarzyska dla <span className="text-white font-extrabold">3–12 graczy</span> na
            jednym telefonie. Prawie każdy dostaje to samo tajne hasło (np.{' '}
            <span className="text-[#93C5FD] font-extrabold">„Pizza”</span>), a{' '}
            <span className="text-rose-400 font-extrabold">Impostor</span> dostaje
            jedynie podpowiedź (np.{' '}
            <span className="text-rose-300 font-extrabold">„Placek”</span>).
          </p>
          <p className="text-[14px] font-semibold text-slate-300 leading-relaxed mt-2">
            Cel Obywateli to wyeliminować wszystkich Impostorów i Paranoika. Impostorzy
            próbują przetrwać do końca, nie zdradzając się — a opcjonalne Role Specjalne
            potrafią całkowicie odwrócić przebieg rundy.
          </p>
        </section>

        {/* Mini Example */}
        <section aria-labelledby="rules-example-heading">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5 text-[#60A5FA] shrink-0" />
            <h2 id="rules-example-heading" className="text-lg font-extrabold text-white tracking-tight">
              Przykład jednej rundy
            </h2>
          </div>

          <div className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#162544] text-xs font-extrabold">
              <span className="text-[#93C5FD]">Hasło: Pizza</span>
              <span className="text-rose-400">Podpowiedź: Placek</span>
            </div>

            <div className="space-y-2.5">
              {EXAMPLE_LINES.map((line) => (
                <div
                  key={line.speaker}
                  className="rounded-xl bg-[#0B1325] border border-[#1A2D52] px-3 py-2.5"
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-xs font-extrabold text-white">{line.speaker}</span>
                    <span className={`text-xs font-bold ${line.roleColor}`}>
                      ({line.role})
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold text-slate-200 leading-snug">
                    {line.quote}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs font-bold text-[#93C5FD] leading-relaxed pt-1">
              Olek powiedział o jabłkach, bo myślał o placku — i tak właśnie inni go złapali!
            </p>
          </div>
        </section>

        {/* All Roles & Scoring */}
        <section aria-labelledby="rules-roles-heading">
          <h2 id="rules-roles-heading" className="text-lg font-extrabold text-white tracking-tight mb-3">
            Wszystkie role i punktacja
          </h2>

          <div className="space-y-3">
            {ROLE_GUIDES.map((role) => {
              const Icon = role.icon;
              return (
                <article
                  key={role.name}
                  className={`rounded-2xl border p-4 ${role.cardStyle}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${role.iconBox}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-black text-white leading-tight">
                          {role.name}
                        </h3>
                        <span className="text-xs font-semibold text-slate-400">
                          {role.team}
                        </span>
                      </div>
                    </div>
                    <span className={`text-sm font-black tabular-nums shrink-0 ${role.pointsColor}`}>
                      {role.points}
                    </span>
                  </div>

                  <dl className="space-y-1.5 text-[13px] leading-relaxed">
                    <div>
                      <dt className="font-extrabold text-white inline">Co dostajesz: </dt>
                      <dd className="font-medium text-slate-200 inline">{role.gets}</dd>
                    </div>
                    <div>
                      <dt className="font-extrabold text-white inline">Co robisz: </dt>
                      <dd className="font-medium text-slate-200 inline">{role.todo}</dd>
                    </div>
                    <div>
                      <dt className="font-extrabold text-white inline">Wygrana: </dt>
                      <dd className="font-medium text-slate-200 inline">{role.win}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>

        {/* Key Interactions & Edge Cases */}
        <section aria-labelledby="rules-interactions-heading">
          <h2 id="rules-interactions-heading" className="text-lg font-extrabold text-white tracking-tight mb-3">
            Ważne zasady i zależności
          </h2>
          <ul className="space-y-2.5">
            {INTERACTION_RULES.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="rounded-2xl bg-[#070C18] border border-[#192B4E] px-4 py-3.5 flex items-start gap-3"
                >
                  <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${item.iconColor}`} />
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-extrabold text-white leading-snug mb-0.5">
                      {item.title}
                    </h3>
                    <p className="text-[13px] font-medium text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Compact Scoring Table */}
        <section aria-labelledby="rules-scoring-heading">
          <h2 id="rules-scoring-heading" className="text-lg font-extrabold text-white tracking-tight mb-3">
            Punktacja w skrócie
          </h2>
          <ul className="rounded-2xl bg-[#070C18] border border-[#192B4E] divide-y divide-[#152442] overflow-hidden">
            {SCORING_TABLE.map((row) => (
              <li
                key={row.label}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[14px] font-extrabold text-white leading-tight">
                    {row.label}
                  </div>
                  <div className="text-xs font-medium text-slate-400 leading-snug mt-0.5">
                    {row.when}
                  </div>
                </div>
                <span className={`text-sm font-black tabular-nums shrink-0 ${row.color}`}>
                  {row.pts}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Step-by-Step Guide */}
        <section aria-labelledby="rules-steps-heading">
          <h2 id="rules-steps-heading" className="text-lg font-extrabold text-white tracking-tight mb-3">
            Jak grać krok po kroku?
          </h2>

          <ol className="space-y-2.5">
            {RULE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.step}
                  className="relative overflow-hidden rounded-2xl bg-[#070C18] border border-[#192B4E] p-4"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -right-1 -top-3 font-display text-[56px] font-black leading-none text-[#1A3163]/80 tabular-nums"
                  >
                    {item.step}
                  </span>
                  <div className="relative flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#0E1B38] border border-[#243E75] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-[#93C5FD]" />
                    </div>
                    <div className="flex-1 min-w-0 pr-5">
                      <h3 className="text-[15px] font-extrabold text-white mb-1">
                        {item.title}
                      </h3>
                      <p className="text-[13px] font-medium text-slate-300/95 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Quick Tips */}
        <section aria-labelledby="rules-tips-heading">
          <h2 id="rules-tips-heading" className="text-lg font-extrabold text-white tracking-tight mb-3">
            3 złote zasady
          </h2>
          <ul className="rounded-2xl bg-[#070C18] border border-[#192B4E] p-4 space-y-2.5">
            {QUICK_TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5 text-[13px] font-semibold text-slate-200 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* Bottom Docked CTA Bar */}
      <footer className="sticky bottom-0 z-20 bg-[#030509]/92 backdrop-blur-xl border-t border-[#18294A] px-4 py-3 flex gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-4 rounded-xl bg-[#0A1224] hover:bg-[#111E3A] border border-[#1D3158] text-slate-100 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Menu główne
        </button>
        <button
          type="button"
          onClick={onStartGame}
          className="flex-1 min-h-[52px] px-5 rounded-xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:to-[#2563EB] active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(29,78,216,0.4)] transition-all cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current shrink-0" />
          <span>Przejdź do gry</span>
        </button>
      </footer>
    </div>
  );
}
