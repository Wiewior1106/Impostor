import { useCallback, useEffect, useMemo, useState } from 'react';
import { DiscussionScreen } from './components/DiscussionScreen';
import { PassPhoneScreen } from './components/PassPhoneScreen';
import { RoundPromptScreen } from './components/RoundPromptScreen';
import { RulesScreen } from './components/RulesScreen';
import { SetupScreen } from './components/SetupScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { TitleScreen } from './components/TitleScreen';
import { VotingScreen } from './components/VotingScreen';
import {
  DEFAULT_DISCUSSION_MINUTES,
  DEFAULT_SPECIAL_ROLES_CONFIG,
  MAX_PLAYERS,
  MIN_PLAYERS,
  STORAGE_KEYS,
  applyRoundPoints,
  buildPoolFromCategories,
  buildSpecialRolesConfigFromChances,
  canEnableMinion,
  clampDiscussionMinutes,
  clampImpostorCount,
  clampPlayerCount,
  clampRoleChance,
  countValidWordsInCategories,
  createRound,
  getEligibleCategories,
  getRecommendedRoleChances,
  resolvePlayerNames,
  resolveSpecialRolesConfigForMode,
  sanitizeRoleMode,
  sanitizeSelectedCategoryIds,
  sanitizeSpecialRolesConfig,
} from './game/engine';
import { soundFX } from './game/sound';
import type {
  CategoryDefinition,
  RoleMode,
  RoundState,
  RoundWinner,
  ScreenState,
  SpecialRoleId,
  SpecialRolesConfig,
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
      { hasloGraczy: 'Pizza', hasloImpostora: 'Placek' },
      { hasloGraczy: 'Sushi', hasloImpostora: 'Ryba' },
      { hasloGraczy: 'Kebab', hasloImpostora: 'Sos' },
      { hasloGraczy: 'Rosół', hasloImpostora: 'Kostka' },
      { hasloGraczy: 'Ziemniaki', hasloImpostora: 'Koperek' },
      { hasloGraczy: 'Schabowy', hasloImpostora: 'Panierka' },
      { hasloGraczy: 'Pączek', hasloImpostora: 'Tłusty' },
      { hasloGraczy: 'Kawa', hasloImpostora: 'Czarna' },
      { hasloGraczy: 'Coca-Cola', hasloImpostora: 'Whisky' },
      { hasloGraczy: 'Naleśniki', hasloImpostora: 'Placki ziemniaczane' },
      { hasloGraczy: 'Sernik', hasloImpostora: 'Rodzynki' },
      { hasloGraczy: 'Tosty', hasloImpostora: 'Ser' },
      { hasloGraczy: 'Ramen', hasloImpostora: 'Zupka chińska' },
      { hasloGraczy: 'Arbuz', hasloImpostora: 'Pestki' },
      { hasloGraczy: 'Ogórek kiszony', hasloImpostora: 'Zagryzka' },
      { hasloGraczy: 'Masło orzechowe', hasloImpostora: 'Uczulenie' },
      { hasloGraczy: 'Popcorn', hasloImpostora: 'Sól' },
      { hasloGraczy: 'Lemoniada', hasloImpostora: 'Tymbark' },
      { hasloGraczy: 'Kaszanka', hasloImpostora: 'Krew' },
      { hasloGraczy: 'Pierogi', hasloImpostora: 'Lepienie' },
      { hasloGraczy: 'Bigos', hasloImpostora: 'Malik' },
      { hasloGraczy: 'Żurek', hasloImpostora: 'Chleb' },
      { hasloGraczy: 'Barszcz', hasloImpostora: 'Ucho' },
      { hasloGraczy: 'Burger', hasloImpostora: 'Drwal' },
      { hasloGraczy: 'Frytki', hasloImpostora: 'Belgijskie' },
      { hasloGraczy: 'Hot-dog', hasloImpostora: 'Orlen' },
      { hasloGraczy: 'Zapiekanka', hasloImpostora: 'Dworzec' },
      { hasloGraczy: 'Gofry', hasloImpostora: 'Morze' },
      { hasloGraczy: 'Lody', hasloImpostora: 'Ekipa' },
      { hasloGraczy: 'Czekolada', hasloImpostora: 'Tablica' },
      { hasloGraczy: 'Chipsy', hasloImpostora: 'Prawo jazdy' },
      { hasloGraczy: 'Herbata', hasloImpostora: 'Smakowa' },
      { hasloGraczy: 'Piwo', hasloImpostora: 'Kaucja' },
      { hasloGraczy: 'Wódka', hasloImpostora: 'Wesele' },
      { hasloGraczy: 'Wino', hasloImpostora: 'Korkociąg' },
      { hasloGraczy: 'Energetyk', hasloImpostora: '18 lat' },
      { hasloGraczy: 'Jajecznica', hasloImpostora: 'Ewa Makówka' },
      { hasloGraczy: 'Spaghetti', hasloImpostora: 'Mielone' },
      { hasloGraczy: 'Lasagne', hasloImpostora: 'Garfield' },
      { hasloGraczy: 'Krewetki', hasloImpostora: 'Biedronka' },
      { hasloGraczy: 'Banan', hasloImpostora: 'Skórka' },
      { hasloGraczy: 'Czosnek', hasloImpostora: 'Oddech' },
      { hasloGraczy: 'Cebula', hasloImpostora: 'Polak' },
      { hasloGraczy: 'Kremówka', hasloImpostora: 'Matura' },
      { hasloGraczy: 'Tatar', hasloImpostora: 'Surowe' },
      { hasloGraczy: 'Kefir', hasloImpostora: 'Maślanka' },
      { hasloGraczy: 'Mleko', hasloImpostora: 'Płatki' },
      { hasloGraczy: 'Grzybowa', hasloImpostora: 'Suszona' },
      { hasloGraczy: 'Oscypek', hasloImpostora: 'Ser' },
      { hasloGraczy: 'Woda gazowana', hasloImpostora: 'CO2' },
    ],
  },
  {
    id: 'cat-2',
    nazwa: 'Influencerzy',
    hasla: [
      { hasloGraczy: 'Friz', hasloImpostora: 'Dziki' },
      { hasloGraczy: 'Wersow', hasloImpostora: 'Maja' },
      { hasloGraczy: 'Budda', hasloImpostora: 'Loteria' },
      { hasloGraczy: 'Książulo', hasloImpostora: 'Pizza' },
      { hasloGraczy: 'Wardęga', hasloImpostora: 'Wilki' },
      { hasloGraczy: 'PashaBiceps', hasloImpostora: 'Wafel' },
      { hasloGraczy: 'Bedoes', hasloImpostora: '1998' },
      { hasloGraczy: 'Kizo', hasloImpostora: 'Taxi' },
      { hasloGraczy: 'Genzie', hasloImpostora: 'Minionki' },
      { hasloGraczy: 'Natsu', hasloImpostora: 'Pilot' },
      { hasloGraczy: 'Fagata', hasloImpostora: 'Plan' },
      { hasloGraczy: 'Wojtek Gola', hasloImpostora: 'Bi' },
      { hasloGraczy: 'Multi', hasloImpostora: 'Plecak' },
      { hasloGraczy: 'DisStream', hasloImpostora: 'Mustang' },
      { hasloGraczy: 'Szymool', hasloImpostora: 'Malta' },
      { hasloGraczy: 'Mortalcio', hasloImpostora: 'Kinderki' },
      { hasloGraczy: 'Sweety Fox', hasloImpostora: 'Lis' },
      { hasloGraczy: 'Boonie Blue', hasloImpostora: 'Wiatraczki' },
      { hasloGraczy: 'Tromba', hasloImpostora: 'Pikachu' },
      { hasloGraczy: 'Mini Majk', hasloImpostora: 'Proca' },
      { hasloGraczy: 'Patec', hasloImpostora: 'Ironman' },
      { hasloGraczy: 'Murcix', hasloImpostora: 'Mikser' },
      { hasloGraczy: 'Blowek', hasloImpostora: '5 milionów' },
      { hasloGraczy: 'Rezi', hasloImpostora: 'Grzmot' },
      { hasloGraczy: 'Stuu', hasloImpostora: 'UK' },
      { hasloGraczy: 'Boxdel', hasloImpostora: 'Afera' },
      { hasloGraczy: 'Gimper', hasloImpostora: 'Bombside' },
      { hasloGraczy: 'Książulo', hasloImpostora: 'Kebab' },
      { hasloGraczy: 'IsAmU', hasloImpostora: 'Pompa' },
      { hasloGraczy: 'Nitro', hasloImpostora: 'Ban' },
      { hasloGraczy: 'Kaluch', hasloImpostora: 'Julian' },
      { hasloGraczy: 'Ewron', hasloImpostora: 'Fortnite' },
      { hasloGraczy: 'Izak', hasloImpostora: 'Lojalność' },
      { hasloGraczy: 'Young Leosia', hasloImpostora: 'Różowe' },
      { hasloGraczy: 'Bambi', hasloImpostora: 'McDonald' },
      { hasloGraczy: 'Friz', hasloImpostora: 'Schody' },
      { hasloGraczy: 'OwcaWK', hasloImpostora: 'Dieta' },
      { hasloGraczy: 'Andziaks', hasloImpostora: 'Poród' },
      { hasloGraczy: 'Julia Żugaj', hasloImpostora: 'Obóz' },
      { hasloGraczy: 'Kacper Błoński', hasloImpostora: 'Elo' },
      { hasloGraczy: 'Marcin Dubiel', hasloImpostora: 'Prank' },
      { hasloGraczy: 'Lexy Chaplin', hasloImpostora: 'Ameryczka' },
      { hasloGraczy: 'Lilmasti', hasloImpostora: 'BMW X5' },
      { hasloGraczy: 'Konopskyy', hasloImpostora: 'Puszka Pandory' },
      { hasloGraczy: 'Zebo', hasloImpostora: 'Maska' },
      { hasloGraczy: 'Bandura', hasloImpostora: 'BOX' },
      { hasloGraczy: 'Dzinold', hasloImpostora: 'Givenchy (żiwąszi)' },
      { hasloGraczy: 'PashaBiceps', hasloImpostora: 'Papitki' },
      { hasloGraczy: 'Kamerzysta', hasloImpostora: 'Gówno' },
      { hasloGraczy: 'Mateusz Murański', hasloImpostora: 'Lombard' },
    ],
  },
  {
    id: 'cat-3',
    nazwa: 'Gry',
    hasla: [
      { hasloGraczy: 'Minecraft', hasloImpostora: 'Smok' },
      { hasloGraczy: 'Counter-Strike 2', hasloImpostora: '1.6' },
      { hasloGraczy: 'GTA VI', hasloImpostora: 'Kran' },
      { hasloGraczy: 'Fortnite', hasloImpostora: 'Kilof' },
      { hasloGraczy: 'EA Sports FC (FIFA)', hasloImpostora: 'Paczki' },
      { hasloGraczy: 'Among Us', hasloImpostora: 'Impostor' },
      { hasloGraczy: 'Roblox', hasloImpostora: 'Historyjki' },
      { hasloGraczy: 'Brawl stars', hasloImpostora: 'Legenda' },
      { hasloGraczy: 'Farming Symulator', hasloImpostora: 'Modhub' },
      { hasloGraczy: 'Need for Speed', hasloImpostora: 'Nitro' },
      { hasloGraczy: 'Szachy', hasloImpostora: 'Mat' },
      { hasloGraczy: 'Uno', hasloImpostora: 'Blokada' },
      { hasloGraczy: 'League of Legends', hasloImpostora: 'Liga' },
      { hasloGraczy: 'Valorant', hasloImpostora: 'Spike' },
      { hasloGraczy: 'Wiedźmin', hasloImpostora: 'Eliksir' },
      { hasloGraczy: 'Cyberpunk', hasloImpostora: 'Polska' },
      { hasloGraczy: 'The Sims', hasloImpostora: 'Diament' },
      { hasloGraczy: 'Assetto Corsa', hasloImpostora: 'Simracing' },
      { hasloGraczy: 'Euro Truck Simulator 2', hasloImpostora: 'Radio' },
      { hasloGraczy: 'Rocket League', hasloImpostora: 'Samochód' },
      { hasloGraczy: 'Call of Duty', hasloImpostora: 'Warzone' },
      { hasloGraczy: 'Red Dead Redemption 2', hasloImpostora: 'Koń' },
      { hasloGraczy: 'Hero Zero', hasloImpostora: 'Bohater' },
      { hasloGraczy: 'Wordle', hasloImpostora: '5 liter' },
      { hasloGraczy: 'Jenga', hasloImpostora: 'Grawitacja' },
      { hasloGraczy: 'Agario', hasloImpostora: 'Kulki' },
      { hasloGraczy: 'Assassin’s Creed', hasloImpostora: 'Parkur' },
      { hasloGraczy: 'World Of Tanks', hasloImpostora: 'Czolgi' },
      { hasloGraczy: 'Scrabble', hasloImpostora: 'Słowa' },
      { hasloGraczy: 'Warcaby', hasloImpostora: 'Damka' },
      { hasloGraczy: 'Phasmophobia', hasloImpostora: 'Duchy' },
      { hasloGraczy: 'Snake', hasloImpostora: 'Nokia' },
      { hasloGraczy: 'Fall Guys', hasloImpostora: 'Korona' },
      { hasloGraczy: 'Geometry Dash', hasloImpostora: 'Spacja' },
      { hasloGraczy: 'Clash Royale', hasloImpostora: 'Eliksir' },
      { hasloGraczy: 'Pokemon GO', hasloImpostora: '2016' },
      { hasloGraczy: 'Tetris', hasloImpostora: 'Nostalgia' },
      { hasloGraczy: 'Super Mario', hasloImpostora: 'Grzybek' },
      { hasloGraczy: 'Monopoly', hasloImpostora: 'Więzienie' },
      { hasloGraczy: 'Lotto', hasloImpostora: 'Szóstka' },
      { hasloGraczy: 'Kalambury', hasloImpostora: 'Tablica' },
      { hasloGraczy: 'Pasjans', hasloImpostora: 'Windows Xp' },
      { hasloGraczy: 'Saper', hasloImpostora: 'Bomba' },
      { hasloGraczy: 'Impostor', hasloImpostora: 'Podpowiedź' },
      { hasloGraczy: 'TheForest', hasloImpostora: 'Tyrolka' },
      { hasloGraczy: 'Zdrapka', hasloImpostora: 'Moneta' },
      { hasloGraczy: 'Brawl Stars', hasloImpostora: 'Kruk' },
      { hasloGraczy: 'Subway Surfers', hasloImpostora: 'Grafity' },
      { hasloGraczy: 'Uno', hasloImpostora: 'Duo' },
      { hasloGraczy: 'Bizness', hasloImpostora: 'Pieniadze' },
    ],
  },
  {
    id: 'cat-4',
    nazwa: 'Miejsca',
    hasla: [
      { hasloGraczy: 'Szpital', hasloImpostora: 'TVN' },
      { hasloGraczy: 'Lotnisko', hasloImpostora: 'Czolo' },
      { hasloGraczy: 'Kino', hasloImpostora: 'Ekran' },
      { hasloGraczy: 'Kościół', hasloImpostora: 'Cerkiew' },
      { hasloGraczy: 'Galeria handlowa', hasloImpostora: 'MobileFox' },
      { hasloGraczy: 'Magazyn', hasloImpostora: 'Wózek' },
      { hasloGraczy: 'Garaż', hasloImpostora: 'Klucze' },
      { hasloGraczy: 'Obora', hasloImpostora: 'Obornik' },
      { hasloGraczy: 'Las', hasloImpostora: 'Ambona' },
      { hasloGraczy: 'Salon fryzjerski', hasloImpostora: 'Maszynka' },
      { hasloGraczy: 'Stacja benzynowa', hasloImpostora: 'Bp' },
      { hasloGraczy: 'Biblioteka', hasloImpostora: 'Szkolna' },
      { hasloGraczy: 'Stadion piłkarski', hasloImpostora: 'PGE' },
      { hasloGraczy: 'Bank', hasloImpostora: 'Kantor' },
      { hasloGraczy: 'Poczta', hasloImpostora: 'Koperta' },
      { hasloGraczy: 'Apteka', hasloImpostora: 'Recepta' },
      { hasloGraczy: 'Kasyno', hasloImpostora: 'Pieniadze' },
      { hasloGraczy: 'Plaża', hasloImpostora: 'Kukurydza' },
      { hasloGraczy: 'Meczet', hasloImpostora: 'Arabia Saudyjska' },
      { hasloGraczy: 'Synagoga', hasloImpostora: 'Żydzi' },
      { hasloGraczy: 'Szkoła', hasloImpostora: 'Kreda' },
      { hasloGraczy: 'Uczelnia', hasloImpostora: 'Kolokwium' },
      { hasloGraczy: 'Siłownia', hasloImpostora: 'Lustro' },
      { hasloGraczy: 'Basen', hasloImpostora: 'Czepek' },
      { hasloGraczy: 'Cmentarz', hasloImpostora: 'Listopad' },
      { hasloGraczy: 'Więzienie', hasloImpostora: 'Gryps' },
      { hasloGraczy: 'Sąd', hasloImpostora: 'Świadek' },
      { hasloGraczy: 'Restauracja', hasloImpostora: 'Rezerwacja' },
      { hasloGraczy: 'Biedronka', hasloImpostora: 'Paleta' },
      { hasloGraczy: 'Hotel', hasloImpostora: 'Ręcznik' },
      { hasloGraczy: 'Muzeum', hasloImpostora: 'Historia' },
      { hasloGraczy: 'ZOO', hasloImpostora: 'Szyba' },
      { hasloGraczy: 'Energylandia', hasloImpostora: 'Przeciążenia' },
      { hasloGraczy: 'Dworzec', hasloImpostora: 'Megafon' },
      { hasloGraczy: 'Metro', hasloImpostora: 'Warszawa' },
      { hasloGraczy: 'Suntago', hasloImpostora: 'Zjeżdżalnia' },
      { hasloGraczy: 'Internat', hasloImpostora: 'Szkoła' },
      { hasloGraczy: 'Komenda', hasloImpostora: 'Glina' },
      { hasloGraczy: 'Księgarnia', hasloImpostora: 'Na własność' },
      { hasloGraczy: 'Hotel', hasloImpostora: 'Recepcja' },
      { hasloGraczy: 'Mars', hasloImpostora: 'Baton' },
      { hasloGraczy: 'Ambona', hasloImpostora: 'Las' },
      { hasloGraczy: 'Ziemia', hasloImpostora: 'Woda' },
      { hasloGraczy: 'Słońce', hasloImpostora: 'Mikołaj Kopernik' },
      { hasloGraczy: 'Dom', hasloImpostora: 'Azyl' },
      { hasloGraczy: 'Księżyc', hasloImpostora: 'Flaga' },
      { hasloGraczy: 'Pustynia', hasloImpostora: 'Fatamorgana' },
      { hasloGraczy: 'Wulkan', hasloImpostora: 'Lawa' },
      { hasloGraczy: 'Sanatorium', hasloImpostora: 'Turnus' },
      { hasloGraczy: 'Park', hasloImpostora: 'Ławka' },
    ],
  },
  {
    id: 'cat-5',
    nazwa: 'Filmy, Seriale i Bajki',
    hasla: [
      { hasloGraczy: 'Shrek', hasloImpostora: 'Toi toi' },
      { hasloGraczy: 'Batman', hasloImpostora: 'Ksiadz' },
      { hasloGraczy: 'Spider-Man', hasloImpostora: 'Pajak' },
      { hasloGraczy: 'Titanic', hasloImpostora: 'Lodowiec' },
      { hasloGraczy: 'Szybcy i wściekli', hasloImpostora: 'Tokio' },
      { hasloGraczy: 'Kevin sam w domu', hasloImpostora: 'Święta' },
      { hasloGraczy: 'Król Lew', hasloImpostora: 'Bracia' },
      { hasloGraczy: 'SpongeBob', hasloImpostora: 'Klarnet' },
      { hasloGraczy: 'Scooby-Doo', hasloImpostora: 'Chrupki' },
      { hasloGraczy: 'Kuchenne rewolucje', hasloImpostora: 'Noże' },
      { hasloGraczy: 'Familiada', hasloImpostora: 'TVP2' },
      { hasloGraczy: 'Harry Potter', hasloImpostora: 'Skarpetka' },
      { hasloGraczy: 'Gwiezdne Wojny', hasloImpostora: 'Ojciec' },
      { hasloGraczy: 'Piotruś Pan', hasloImpostora: 'Dzwoneczek' },
      { hasloGraczy: 'Stranger Things', hasloImpostora: 'Krótkofalówka' },
      { hasloGraczy: 'Dom z papieru', hasloImpostora: 'Mennica' },
      { hasloGraczy: 'Squid Game', hasloImpostora: 'Parasol' },
      { hasloGraczy: 'Breaking Bad', hasloImpostora: 'Kryształ' },
      { hasloGraczy: 'Strażak Sam', hasloImpostora: 'Rura' },
      { hasloGraczy: 'Bob Budowniczy', hasloImpostora: 'Koparka' },
      { hasloGraczy: 'Euforia', hasloImpostora: 'Makijaż' },
      { hasloGraczy: 'Dexter', hasloImpostora: 'Folia' },
      { hasloGraczy: 'Pamiętniki wampirów', hasloImpostora: 'Pierścień' },
      { hasloGraczy: 'Wednesday', hasloImpostora: 'Taniec' },
      { hasloGraczy: 'Barbie', hasloImpostora: 'Plastik' },
      { hasloGraczy: 'Mentalista', hasloImpostora: 'Blef' },
      { hasloGraczy: 'Avatar', hasloImpostora: 'Warkocz' },
      { hasloGraczy: 'Joker', hasloImpostora: 'Schody' },
      { hasloGraczy: 'Deadpool', hasloImpostora: 'Katana' },
      { hasloGraczy: 'Toy Story', hasloImpostora: 'Kowboj' },
      { hasloGraczy: 'Auta', hasloImpostora: 'Pitstop' },
      { hasloGraczy: 'Kraina Lodu', hasloImpostora: 'Moc' },
      { hasloGraczy: 'Minionki', hasloImpostora: 'Banany' },
      { hasloGraczy: 'Tom i Jerry', hasloImpostora: 'Ser' },
      { hasloGraczy: 'Pingwiny z Madagaskaru', hasloImpostora: 'Zoo' },
      { hasloGraczy: 'The Originals', hasloImpostora: 'Pierwotni' },
      { hasloGraczy: 'Ranczo', hasloImpostora: 'Urząd Gminy' },
      { hasloGraczy: 'M jak miłość', hasloImpostora: 'Kartony' },
      { hasloGraczy: 'Bridgertonowie', hasloImpostora: 'Plotka' },
      { hasloGraczy: 'Kopciuszek', hasloImpostora: 'Macocha' },
      { hasloGraczy: 'Nasz nowy dom', hasloImpostora: '5 dni' },
      { hasloGraczy: 'Jaka to melodia?', hasloImpostora: 'Muzyka' },
      { hasloGraczy: 'Milionerzy', hasloImpostora: 'Publiczność' },
      { hasloGraczy: 'Top Model', hasloImpostora: 'Metamorfoza' },
      { hasloGraczy: 'Mam Talent', hasloImpostora: 'Złoty' },
      { hasloGraczy: 'Eurowizja', hasloImpostora: '12 punktów' },
      { hasloGraczy: 'Szkoła TVN', hasloImpostora: 'Gruszka' },
      { hasloGraczy: 'Psi Patrol', hasloImpostora: 'Zbiórka' },
      { hasloGraczy: 'Lucyfer', hasloImpostora: 'Diabeł' },
      { hasloGraczy: 'Lupin', hasloImpostora: 'Dżentelmen' },
    ],
  },
  {
    id: 'cat-6',
    nazwa: 'Zawody',
    hasla: [
      { hasloGraczy: 'Policjant', hasloImpostora: 'Denis Załecki' },
      { hasloGraczy: 'Strażak', hasloImpostora: 'Sam' },
      { hasloGraczy: 'Nauczyciel', hasloImpostora: 'Korki' },
      { hasloGraczy: 'Programista', hasloImpostora: 'Kod' },
      { hasloGraczy: 'Prawnik', hasloImpostora: 'Marcin' },
      { hasloGraczy: 'Mechanik', hasloImpostora: 'Garaż' },
      { hasloGraczy: 'Ksiądz', hasloImpostora: 'Batman' },
      { hasloGraczy: 'Fotograf', hasloImpostora: 'Wesele' },
      { hasloGraczy: 'Weterynarz', hasloImpostora: 'Zwierzeta' },
      { hasloGraczy: 'Aktor', hasloImpostora: 'Film' },
      { hasloGraczy: 'Zakonnica', hasloImpostora: 'Siostra' },
      { hasloGraczy: 'Piekarz', hasloImpostora: 'Zakwas' },
      { hasloGraczy: 'Cukiernik', hasloImpostora: 'Tort' },
      { hasloGraczy: 'Rzeźnik', hasloImpostora: 'Łopatka' },
      { hasloGraczy: 'Kasjer', hasloImpostora: 'Grosik' },
      { hasloGraczy: 'Barista', hasloImpostora: 'Owsiane' },
      { hasloGraczy: 'Barman', hasloImpostora: 'Szot' },
      { hasloGraczy: 'Konduktor', hasloImpostora: 'Gwizdek' },
      { hasloGraczy: 'Lekarz', hasloImpostora: 'Pismo' },
      { hasloGraczy: 'Dentysta', hasloImpostora: 'Znieczulenie' },
      { hasloGraczy: 'Kucharz', hasloImpostora: 'Fartuch' },
      { hasloGraczy: 'Kelner', hasloImpostora: 'Rachunek' },
      { hasloGraczy: 'Listonosz', hasloImpostora: 'Awizo' },
      { hasloGraczy: 'Kurier', hasloImpostora: 'Paczkomat' },
      { hasloGraczy: 'Kierowca', hasloImpostora: 'Alkomat' },
      { hasloGraczy: 'Pilot', hasloImpostora: 'Autopilot' },
      { hasloGraczy: 'Astronauta', hasloImpostora: 'Grawitacja' },
      { hasloGraczy: 'Żołnierz', hasloImpostora: 'Poligon' },
      { hasloGraczy: 'Hydraulik', hasloImpostora: 'Uszczelka' },
      { hasloGraczy: 'Elektryk', hasloImpostora: 'Korki' },
      { hasloGraczy: 'Rolnik', hasloImpostora: 'Dopłaty' },
      { hasloGraczy: 'Kosmetyczka', hasloImpostora: 'Hybryda' },
      { hasloGraczy: 'Sędzia', hasloImpostora: 'VAR' },
      { hasloGraczy: 'Ratownik', hasloImpostora: 'Gwizdek' },
      { hasloGraczy: 'Szewc', hasloImpostora: 'Boso' },
      { hasloGraczy: 'Sprzątaczka', hasloImpostora: 'Podłoga' },
      { hasloGraczy: 'Ochroniarz', hasloImpostora: 'Bramki' },
      { hasloGraczy: 'Kominiarz', hasloImpostora: 'Guzik' },
      { hasloGraczy: 'Murarz', hasloImpostora: 'Zaprawa' },
      { hasloGraczy: 'Malarz', hasloImpostora: 'Wałek' },
      { hasloGraczy: 'Stolarz', hasloImpostora: 'Stół' },
      { hasloGraczy: 'Spawacz', hasloImpostora: 'Maska' },
      { hasloGraczy: 'Ślusarz', hasloImpostora: 'Zamek' },
      { hasloGraczy: 'Ogrodnik', hasloImpostora: 'Kret' },
      { hasloGraczy: 'Magazynier', hasloImpostora: 'Paleciak' },
      { hasloGraczy: 'Górnik', hasloImpostora: 'Dynamit' },
      { hasloGraczy: 'Taksówkarz', hasloImpostora: 'Noc' },
      { hasloGraczy: 'Tłumacz', hasloImpostora: 'Napisy' },
      { hasloGraczy: 'Detektyw', hasloImpostora: 'Rutkowski' },
      { hasloGraczy: 'Logopeda', hasloImpostora: 'Jowej' },
    ],
  },
  {
    id: 'cat-7',
    nazwa: '18+',
    hasla: [
      { hasloGraczy: 'NNN', hasloImpostora: 'Orzeszki' },
      { hasloGraczy: 'Gówno', hasloImpostora: 'Perła' },
      { hasloGraczy: 'BBC', hasloImpostora: 'Cook' },
      { hasloGraczy: 'Sweaty Fox', hasloImpostora: 'Lis' },
      { hasloGraczy: 'One men one jar', hasloImpostora: 'Słoik' },
      { hasloGraczy: 'Bonnie blue', hasloImpostora: 'Londyn' },
      { hasloGraczy: 'Knaga', hasloImpostora: 'Dzinold' },
      { hasloGraczy: 'Oral', hasloImpostora: 'Szczoteczka' },
      { hasloGraczy: 'Kondon', hasloImpostora: 'Balon' },
      { hasloGraczy: 'Złoty deszczyk', hasloImpostora: 'prysznic' },
      { hasloGraczy: 'Tirówka', hasloImpostora: 'Yanosik' },
      { hasloGraczy: 'Tampon', hasloImpostora: 'Herbata Vampira' },
      { hasloGraczy: 'Orgia', hasloImpostora: 'GangBang' },
      { hasloGraczy: 'BDSM', hasloImpostora: 'Piwnica' },
      { hasloGraczy: 'Johnny Sins', hasloImpostora: 'Wszechstronny' },
      { hasloGraczy: 'Lubrykant', hasloImpostora: 'Poślizg' },
      { hasloGraczy: 'Milf', hasloImpostora: 'Sąsiadka' },
      { hasloGraczy: 'Sugar Daddy', hasloImpostora: 'Pieniążki' },
      { hasloGraczy: 'Wibrator', hasloImpostora: 'Bzzzzzz' },
      { hasloGraczy: 'Netflix and chill', hasloImpostora: 'Przykrywka' },
      { hasloGraczy: 'Mia Khalifa', hasloImpostora: 'Cinquecento (czinkłeczento)' },
      { hasloGraczy: 'Pocket pussy', hasloImpostora: 'Pringrelsy' },
      { hasloGraczy: 'StepBro', hasloImpostora: 'Pralka' },
      { hasloGraczy: 'Dildo', hasloImpostora: 'Wielkie' },
      { hasloGraczy: 'Naplet', hasloImpostora: 'Serek (feta)' },
      { hasloGraczy: 'Sex', hasloImpostora: 'ciasto' },
      { hasloGraczy: '69', hasloImpostora: '67' },
      { hasloGraczy: 'Fake Taxi', hasloImpostora: 'Uber' },
      { hasloGraczy: 'Morning Wood', hasloImpostora: 'Drzewo' },
      { hasloGraczy: 'Squirt', hasloImpostora: 'Fontanna' },
      { hasloGraczy: 'Creampie', hasloImpostora: 'Ciasteczko' },
      { hasloGraczy: 'Minetka', hasloImpostora: 'Język' },
      { hasloGraczy: 'Sperma', hasloImpostora: 'Chusteczki' },
      { hasloGraczy: 'Sofie Rain', hasloImpostora: 'Deszcz' },
      { hasloGraczy: 'Stulejka', hasloImpostora: 'Kaptur' },
      { hasloGraczy: 'Lewatywa', hasloImpostora: 'Płukanie' },
      { hasloGraczy: 'Alimenciarz', hasloImpostora: 'Isamu' },
      { hasloGraczy: 'Celibat', hasloImpostora: 'Ksiądz' },
      { hasloGraczy: 'Prawiczek', hasloImpostora: 'Prawniczek' },
    ],
  },
  {
    id: 'cat-8',
    nazwa: 'Aplikacje',
    hasla: [
      { hasloGraczy: 'Instagram', hasloImpostora: 'Filtr' },
      { hasloGraczy: 'Facebook', hasloImpostora: 'Książka' },
      { hasloGraczy: 'Messenger', hasloImpostora: 'Błyskawica' },
      { hasloGraczy: 'WhatsApp', hasloImpostora: 'Europa' },
      { hasloGraczy: 'Snapchat', hasloImpostora: 'Punkty' },
      { hasloGraczy: 'Discord', hasloImpostora: 'Gify' },
      { hasloGraczy: 'X', hasloImpostora: 'Ptak' },
      { hasloGraczy: 'Telegram', hasloImpostora: 'Rosja' },
      { hasloGraczy: 'Reddit', hasloImpostora: 'Forum' },
      { hasloGraczy: 'Pinterest', hasloImpostora: 'Larp' },
      { hasloGraczy: 'Netflix', hasloImpostora: 'Chill' },
      { hasloGraczy: 'Tinder', hasloImpostora: 'Para' },
      { hasloGraczy: 'YouTube', hasloImpostora: 'Dzwonek' },
      { hasloGraczy: 'Spotify', hasloImpostora: 'Rodzina' },
      { hasloGraczy: 'Shazam', hasloImpostora: 'Nasłuch' },
      { hasloGraczy: 'Twitch', hasloImpostora: 'Cenzura' },
      { hasloGraczy: 'CapCut', hasloImpostora: 'Tiktok' },
      { hasloGraczy: 'Steam', hasloImpostora: 'Biblioteka' },
      { hasloGraczy: 'Epic Games', hasloImpostora: 'Prezent' },
      { hasloGraczy: 'Paint', hasloImpostora: 'Podstawówka' },
      { hasloGraczy: 'Microsoft Teams', hasloImpostora: 'Zdalne' },
      { hasloGraczy: 'Allegro', hasloImpostora: 'WOŚP' },
      { hasloGraczy: 'InPost', hasloImpostora: 'Von Halsky' },
      { hasloGraczy: 'OLX', hasloImpostora: 'Negocjacja' },
      { hasloGraczy: 'Vinted', hasloImpostora: 'Janusz' },
      { hasloGraczy: 'AliExpress', hasloImpostora: 'Juan' },
      { hasloGraczy: 'Zalando', hasloImpostora: 'Zwrot' },
      { hasloGraczy: 'ChatGPT', hasloImpostora: 'Szkoła' },
      { hasloGraczy: 'Revolut', hasloImpostora: 'Friz' },
      { hasloGraczy: 'mObywatel', hasloImpostora: 'Orzeł' },
      { hasloGraczy: 'Uber', hasloImpostora: 'Ocena' },
      { hasloGraczy: 'Bolt', hasloImpostora: 'Obcokrajowcy' },
      { hasloGraczy: 'Pyszne.pl', hasloImpostora: 'Torba' },
      { hasloGraczy: 'Booking.com', hasloImpostora: 'Wakacje' },
      { hasloGraczy: 'Winrar', hasloImpostora: 'Okres Próbny' },
      { hasloGraczy: 'Librus', hasloImpostora: 'Rodzic' },
      { hasloGraczy: 'Żappka', hasloImpostora: 'Punkty' },
      { hasloGraczy: 'Moja Biedronka', hasloImpostora: 'E-Paragon' },
      { hasloGraczy: 'Google Maps', hasloImpostora: 'Korek' },
      { hasloGraczy: 'Yanosik', hasloImpostora: 'Mandat' },
      { hasloGraczy: 'Jakdojade', hasloImpostora: 'Przesiadka' },
      { hasloGraczy: 'Tłumacz', hasloImpostora: 'Język' },
      { hasloGraczy: 'Duolingo', hasloImpostora: 'Passa' },
      { hasloGraczy: 'Photoshop', hasloImpostora: 'Edycja' },
      { hasloGraczy: 'Microsoft Word', hasloImpostora: 'Licencja' },
      { hasloGraczy: 'Microsoft Excel', hasloImpostora: 'Matematyka' },
      { hasloGraczy: 'Microsoft PowerPoint', hasloImpostora: 'Prezentacja' },
      { hasloGraczy: 'Canva', hasloImpostora: 'Szablon' },
      { hasloGraczy: 'Gmail', hasloImpostora: 'Załącznik' },
      { hasloGraczy: 'Google Chrome', hasloImpostora: 'Historia' },
    ],
  },
  {
    id: 'cat-9',
    nazwa: 'Przedmioty',
    hasla: [
      { hasloGraczy: 'iPhone', hasloImpostora: 'Jablko' },
      { hasloGraczy: 'Pralka', hasloImpostora: 'Cocolino' },
      { hasloGraczy: 'Odkurzacz', hasloImpostora: 'Ssacz' },
      { hasloGraczy: 'Poduszka', hasloImpostora: 'Pióra' },
      { hasloGraczy: 'Zegarek', hasloImpostora: 'Tarcza' },
      { hasloGraczy: 'Świeczka', hasloImpostora: 'Zapachowa' },
      { hasloGraczy: 'Klucze', hasloImpostora: 'Zamek' },
      { hasloGraczy: 'Powerbank', hasloImpostora: 'Ładowarka' },
      { hasloGraczy: 'Laptop', hasloImpostora: 'Touchpad' },
      { hasloGraczy: 'Słuchawki', hasloImpostora: 'Plątanina' },
      { hasloGraczy: 'Telefon', hasloImpostora: 'Abonament' },
      { hasloGraczy: 'Lodówka', hasloImpostora: 'Magnes' },
      { hasloGraczy: 'Mikrofalówka', hasloImpostora: 'Talerz' },
      { hasloGraczy: 'Szczoteczka do zębów', hasloImpostora: 'Pasta' },
      { hasloGraczy: 'Parasol', hasloImpostora: 'Wiatr' },
      { hasloGraczy: 'Okulary', hasloImpostora: 'Ściereczka' },
      { hasloGraczy: 'Portfel', hasloImpostora: 'Paragony' },
      { hasloGraczy: 'Plecak', hasloImpostora: 'Zamek' },
      { hasloGraczy: 'Młotek', hasloImpostora: 'Palec' },
      { hasloGraczy: 'Łóżko', hasloImpostora: 'Drzemka' },
      { hasloGraczy: 'Lustro', hasloImpostora: 'Para' },
      { hasloGraczy: 'Papier toaletowy', hasloImpostora: '2020' },
      { hasloGraczy: 'Karta płatnicza', hasloImpostora: 'NFC' },
      { hasloGraczy: 'Budzik', hasloImpostora: 'Drzemka' },
      { hasloGraczy: 'Zmywarka', hasloImpostora: 'Finish' },
      { hasloGraczy: 'Żelazko', hasloImpostora: 'Deska' },
      { hasloGraczy: 'Suszarka na pranie', hasloImpostora: 'Pralka' },
      { hasloGraczy: 'Telewizor', hasloImpostora: 'Pilot' },
      { hasloGraczy: 'Klawiatura', hasloImpostora: 'Okruchy' },
      { hasloGraczy: 'Myszka komputerowa', hasloImpostora: 'Czułość' },
      { hasloGraczy: 'Drukarka', hasloImpostora: 'Czerwony' },
      { hasloGraczy: 'Czajnik', hasloImpostora: 'Gwizdek' },
      { hasloGraczy: 'Toster', hasloImpostora: 'Trójkąt' },
      { hasloGraczy: 'Piekarnik', hasloImpostora: 'Blacha' },
      { hasloGraczy: 'Wiatrak', hasloImpostora: 'Lato' },
      { hasloGraczy: 'Patelnia', hasloImpostora: 'Gorąco' },
      { hasloGraczy: 'Słoik', hasloImpostora: 'Student' },
      { hasloGraczy: 'Miotła', hasloImpostora: 'Wiedźma' },
      { hasloGraczy: 'Waga', hasloImpostora: 'Masa' },
      { hasloGraczy: 'Ręcznik', hasloImpostora: 'Leżak' },
      { hasloGraczy: 'Szampon', hasloImpostora: 'Oczy' },
      { hasloGraczy: 'Prostownica', hasloImpostora: 'Palenie' },
      { hasloGraczy: 'Perfumy', hasloImpostora: 'Tester' },
      { hasloGraczy: 'Kaloryfer', hasloImpostora: 'Żebra' },
      { hasloGraczy: 'Dywan', hasloImpostora: 'Trzepak' },
      { hasloGraczy: 'Komputer', hasloImpostora: '010101' },
      { hasloGraczy: 'Okno', hasloImpostora: 'Przeciąg' },
      { hasloGraczy: 'Skarpetki', hasloImpostora: 'Sandały' },
      { hasloGraczy: 'Długopis', hasloImpostora: 'Sprężynka' },
      { hasloGraczy: 'Taśma klejąca', hasloImpostora: 'Początek' },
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

function loadSavedSpecialRolesConfig(): SpecialRolesConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.specialRolesConfig);
    if (raw) {
      return sanitizeSpecialRolesConfig(JSON.parse(raw));
    }
    // Migrate legacy toggles if v2 key isn't saved yet
    const legacyJester = localStorage.getItem(STORAGE_KEYS.jesterEnabled) === 'true';
    const legacySurvivor = localStorage.getItem(STORAGE_KEYS.survivorEnabled) === 'true';
    return {
      ...DEFAULT_SPECIAL_ROLES_CONFIG,
      jester: { enabled: legacyJester, chance: 100 },
      survivor: { enabled: legacySurvivor, chance: 100 },
      paranoid: { ...DEFAULT_SPECIAL_ROLES_CONFIG.paranoid },
      sheriff: { ...DEFAULT_SPECIAL_ROLES_CONFIG.sheriff },
      minion: { ...DEFAULT_SPECIAL_ROLES_CONFIG.minion },
    };
  } catch {
    return sanitizeSpecialRolesConfig(DEFAULT_SPECIAL_ROLES_CONFIG);
  }
}

function loadSavedRoleMode(): RoleMode {
  try {
    return sanitizeRoleMode(localStorage.getItem(STORAGE_KEYS.roleMode));
  } catch {
    return 'recommended';
  }
}

function loadSavedHasCustomRoles(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.hasSavedCustomRoles) === 'true';
  } catch {
    return false;
  }
}

function loadSavedImpostorsKnowEachOther(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.impostorsKnowEachOther) === 'true';
  } catch {
    return false;
  }
}

function loadSavedShowCategory(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.showCategory) === 'true';
  } catch {
    return false;
  }
}

function loadSavedDiscussionMinutes(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.discussionMinutes);
    if (!raw) return DEFAULT_DISCUSSION_MINUTES;
    return clampDiscussionMinutes(Number(raw));
  } catch {
    return DEFAULT_DISCUSSION_MINUTES;
  }
}

function loadSavedRevealRoleAfterVote(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.revealRoleAfterVote);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

function loadSavedStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

function loadSavedNullableString(key: string): string | null {
  try {
    const raw = localStorage.getItem(key);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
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
    () => countValidWordsInCategories(BAZA_HASEL),
    []
  );

  const activeWordCount = useMemo(
    () => countValidWordsInCategories(BAZA_HASEL, selectedCategoryIds),
    [selectedCategoryIds]
  );

  const wordPool = useMemo(
    () => buildPoolFromCategories(BAZA_HASEL, selectedCategoryIds),
    [selectedCategoryIds]
  );

  const [playerCount, setPlayerCount] = useState<number>(loadSavedPlayerCount);
  const [impostorCount, setImpostorCount] = useState<number>(() =>
    loadSavedImpostorCount(loadSavedPlayerCount())
  );
  const [impostorsKnowEachOther, setImpostorsKnowEachOther] = useState<boolean>(
    loadSavedImpostorsKnowEachOther
  );
  const [showCategory, setShowCategory] = useState<boolean>(
    loadSavedShowCategory
  );
  const [discussionMinutes, setDiscussionMinutes] = useState<number>(
    loadSavedDiscussionMinutes
  );
  const [revealRoleAfterVote, setRevealRoleAfterVote] = useState<boolean>(
    loadSavedRevealRoleAfterVote
  );
  const [specialRolesConfig, setSpecialRolesConfig] = useState<SpecialRolesConfig>(
    loadSavedSpecialRolesConfig
  );
  const [roleMode, setRoleMode] = useState<RoleMode>(loadSavedRoleMode);
  const [hasCustomRolesSaved, setHasCustomRolesSaved] = useState<boolean>(
    loadSavedHasCustomRoles
  );
  const [playerNames, setPlayerNames] = useState<string[]>(loadSavedPlayerNames);
  const [playerScores, setPlayerScores] = useState<number[]>(loadSavedPlayerScores);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const muted = loadSavedMuted();
    soundFX.setMuted(muted);
    return muted;
  });

  const [usedPairIds, setUsedPairIds] = useState<string[]>(() => {
    const validIds = new Set(buildPoolFromCategories(BAZA_HASEL).map((p) => p.id));
    return loadSavedStringArray(STORAGE_KEYS.usedPairIds).filter((id) =>
      validIds.has(id)
    );
  });
  const [usedCategoryIds, setUsedCategoryIds] = useState<string[]>(() => {
    const validCatIds = new Set(BAZA_HASEL.map((c) => c.id));
    return loadSavedStringArray(STORAGE_KEYS.usedCategoryIds).filter((id) =>
      validCatIds.has(id)
    );
  });
  const [lastPairId, setLastPairId] = useState<string | null>(() =>
    loadSavedNullableString(STORAGE_KEYS.lastPairId)
  );
  const [lastCategoryId, setLastCategoryId] = useState<string | null>(() => {
    const saved = loadSavedNullableString(STORAGE_KEYS.lastCategoryId);
    if (!saved) return null;
    const validIds = new Set(
      getEligibleCategories(BAZA_HASEL, null, null).activeCategories.map((c) => c.id)
    );
    return validIds.has(saved) ? saved : null;
  });
  const [recentWordKeys, setRecentWordKeys] = useState<string[]>(() =>
    loadSavedStringArray(STORAGE_KEYS.recentWordKeys)
  );
  const activeCategoryStats = useMemo(
    () =>
      getEligibleCategories(BAZA_HASEL, selectedCategoryIds, lastCategoryId, usedPairIds),
    [selectedCategoryIds, lastCategoryId, usedPairIds]
  );
  const [round, setRound] = useState<RoundState | null>(null);
  const [isCardRevealed, setIsCardRevealed] = useState(false);
  const [discussionNotice, setDiscussionNotice] = useState<string | null>(null);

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
      localStorage.setItem(
        STORAGE_KEYS.impostorsKnowEachOther,
        String(impostorsKnowEachOther)
      );
    } catch {
      // ignore
    }
  }, [impostorsKnowEachOther]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.showCategory,
        String(showCategory)
      );
    } catch {
      // ignore
    }
  }, [showCategory]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.discussionMinutes,
        String(discussionMinutes)
      );
    } catch {
      // ignore
    }
  }, [discussionMinutes]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.revealRoleAfterVote,
        String(revealRoleAfterVote)
      );
    } catch {
      // ignore
    }
  }, [revealRoleAfterVote]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.specialRolesConfig,
        JSON.stringify(specialRolesConfig)
      );
    } catch {
      // ignore
    }
  }, [specialRolesConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.roleMode, roleMode);
    } catch {
      // ignore
    }
  }, [roleMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.hasSavedCustomRoles,
        String(hasCustomRolesSaved)
      );
    } catch {
      // ignore
    }
  }, [hasCustomRolesSaved]);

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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.usedPairIds, JSON.stringify(usedPairIds));
    } catch {
      // ignore
    }
  }, [usedPairIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.usedCategoryIds,
        JSON.stringify(usedCategoryIds)
      );
    } catch {
      // ignore
    }
  }, [usedCategoryIds]);

  useEffect(() => {
    try {
      if (lastPairId) {
        localStorage.setItem(STORAGE_KEYS.lastPairId, lastPairId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.lastPairId);
      }
    } catch {
      // ignore
    }
  }, [lastPairId]);

  useEffect(() => {
    try {
      if (lastCategoryId) {
        localStorage.setItem(STORAGE_KEYS.lastCategoryId, lastCategoryId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.lastCategoryId);
      }
    } catch {
      // ignore
    }
  }, [lastCategoryId]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.recentWordKeys,
        JSON.stringify(recentWordKeys)
      );
    } catch {
      // ignore
    }
  }, [recentWordKeys]);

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
        soundFX.playTap('confirm');
        setScreen('SETUP');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleToggleMute]);

  const startNewRound = useCallback(
    (nextRoundNumber: number) => {
      if (
        activeCategoryStats.activeCategories.length === 0 ||
        activeCategoryStats.eligibleCategories.length === 0
      ) {
        return;
      }
      const activeNames = resolvePlayerNames(
        playerCount,
        playerNames.slice(0, playerCount)
      );
      const safeImpostors = clampImpostorCount(impostorCount, playerCount);
      const effectiveRolesConfig = resolveSpecialRolesConfigForMode({
        roleMode,
        playerCount,
        impostorCount: safeImpostors,
        customConfig: specialRolesConfig,
      });
      const result = createRound({
        roundNumber: nextRoundNumber,
        playerNames: activeNames,
        impostorCount: safeImpostors,
        impostorsKnowEachOther,
        showCategory,
        discussionDurationSeconds: discussionMinutes * 60,
        revealRoleAfterVote,
        specialRolesConfig: effectiveRolesConfig,
        categories: BAZA_HASEL,
        selectedCategoryIds,
        usedPairIds,
        usedCategoryIds,
        lastPairId,
        lastCategoryId,
        recentWordKeys,
      });

      setRound(result.round);
      setUsedPairIds(result.nextUsedPairIds);
      setUsedCategoryIds(result.nextUsedCategoryIds);
      setLastPairId(result.nextLastPairId);
      setLastCategoryId(result.nextLastCategoryId);
      setRecentWordKeys(result.nextRecentWordKeys);
      setIsCardRevealed(false);
      setDiscussionNotice(null);
      setScreen('PASS_PHONE');
    },
    [
      activeCategoryStats.activeCategories.length,
      activeCategoryStats.eligibleCategories.length,
      selectedCategoryIds,
      playerCount,
      impostorCount,
      impostorsKnowEachOther,
      showCategory,
      discussionMinutes,
      revealRoleAfterVote,
      roleMode,
      specialRolesConfig,
      playerNames,
      usedPairIds,
      usedCategoryIds,
      lastPairId,
      lastCategoryId,
      recentWordKeys,
    ]
  );

  const handleRevealCard = () => {
    if (!round) return;
    soundFX.playCardReveal();
    setIsCardRevealed(true);
  };

  const handleHideAndNext = () => {
    if (!round) return;
    soundFX.playCardHide();
    setIsCardRevealed(false);

    const nextIdx = round.currentPlayerIndex + 1;
    if (nextIdx >= round.players.length) {
      soundFX.playTap('confirm');
      setScreen('ROUND_PROMPT');
    } else {
      setRound({
        ...round,
        currentPlayerIndex: nextIdx,
      });
    }
  };

  const handleApplyEliminations = (nextEliminated: number[]) => {
    setRound((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        eliminatedIndices: nextEliminated,
      };
    });
  };

  const handleSheriffShotUsed = (nextEliminated: number[]) => {
    setRound((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        eliminatedIndices: nextEliminated,
        sheriffShotUsed: true,
      };
    });
  };

  const handleUseTimerExtension = () => {
    setRound((prev) => {
      if (!prev || prev.timerExtensionUsed) return prev;
      return {
        ...prev,
        timerExtensionUsed: true,
      };
    });
  };

  const handleContinueDiscussion = (notice: string) => {
    setDiscussionNotice(notice);
    setRound((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        discussionCycle: prev.discussionCycle + 1,
      };
    });
    soundFX.playTap('confirm');
    setScreen('ROUND_PROMPT');
  };

  const handleFinishRoundFromVoting = (
    winner: RoundWinner,
    reason: string,
    nextEliminated: number[]
  ) => {
    if (!round) return;
    const hasSurvivor = round.survivorIndex !== null;
    const survivorWasEliminated =
      hasSurvivor && nextEliminated.includes(round.survivorIndex!);
    const effectiveSurvivorSurvived = hasSurvivor && !survivorWasEliminated;
    const hasMinion = round.minionIndex !== null;

    // Defer final point commit only when Impostors won with Minion in game
    // so the host can explicitly confirm whether Minion also receives +100 pkt.
    const needsMinionConfirmation = winner === 'IMPOSTORS' && hasMinion;

    if (needsMinionConfirmation) {
      soundFX.playImpostorReveal();
      setRound({
        ...round,
        eliminatedIndices: nextEliminated,
        autoWinner: winner,
        endReason: reason,
        survivorSurvived: hasSurvivor ? effectiveSurvivorSurvived : null,
      });
      setScreen('SUMMARY');
      return;
    }

    soundFX.playWinnerAwarded(winner);
    setPlayerScores((prev) =>
      applyRoundPoints(
        prev,
        round.players,
        winner,
        effectiveSurvivorSurvived,
        false
      )
    );
    setRound({
      ...round,
      eliminatedIndices: nextEliminated,
      winner,
      autoWinner: winner,
      endReason: reason,
      survivorSurvived: hasSurvivor ? effectiveSurvivorSurvived : null,
      minionWon: hasMinion ? false : null,
    });
    setScreen('SUMMARY');
  };

  const handleRevealImpostor = () => {
    soundFX.playImpostorReveal();
    setScreen('SUMMARY');
  };

  const handleAwardWinner = (
    winner: RoundWinner,
    survivorSurvived = false,
    minionWon = false
  ) => {
    if (!round || round.winner !== null) return;
    const hasSurvivor = round.survivorIndex !== null;
    const survivorWasEliminated =
      hasSurvivor && round.eliminatedIndices.includes(round.survivorIndex!);
    const effectiveSurvivorSurvived =
      hasSurvivor && !survivorWasEliminated && survivorSurvived;
    const hasMinion = round.minionIndex !== null;
    const effectiveMinionWon = hasMinion && winner === 'IMPOSTORS' && minionWon;
    soundFX.playWinnerAwarded(winner);
    setPlayerScores((prev) =>
      applyRoundPoints(
        prev,
        round.players,
        winner,
        effectiveSurvivorSurvived,
        effectiveMinionWon
      )
    );
    setRound({
      ...round,
      winner,
      survivorSurvived: hasSurvivor ? effectiveSurvivorSurvived : null,
      minionWon: hasMinion ? effectiveMinionWon : null,
    });
  };

  const handleToggleCategory = (categoryId: string) => {
    setSelectedCategoryIds((prev) => {
      if (prev.includes(categoryId)) {
        if (prev.length === 1) {
          soundFX.playTap();
          return prev; // Keep at least 1 category active
        }
        soundFX.playCategoryToggle(false);
        return prev.filter((id) => id !== categoryId);
      }
      soundFX.playCategoryToggle(true);
      return [...prev, categoryId];
    });
  };

  const handleSelectAllCategories = () => {
    soundFX.playCategoryToggle(true);
    setSelectedCategoryIds(BAZA_HASEL.map((c) => c.id));
  };

  const handleResetWordHistory = () => {
    soundFX.playReset();
    setUsedPairIds([]);
    setUsedCategoryIds([]);
    setLastPairId(null);
    setLastCategoryId(null);
    setRecentWordKeys([]);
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
            soundFX.playTap('confirm');
            setScreen('SETUP');
          }}
          onGoToRules={() => {
            soundFX.playTap('nav');
            setScreen('RULES');
          }}
        />
      );
    }

    if (screen === 'RULES') {
      return (
        <RulesScreen
          onBack={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
          onStartGame={() => {
            soundFX.playTap('confirm');
            setScreen('SETUP');
          }}
        />
      );
    }

    if (screen === 'SETUP') {
      const usedSet = new Set(usedPairIds);
      const usedPairsInPool = wordPool.filter((p) => usedSet.has(p.id)).length;
      return (
        <SetupScreen
          categories={BAZA_HASEL}
          selectedCategoryIds={selectedCategoryIds}
          activeWordCount={activeWordCount}
          usedWordCount={usedPairsInPool}
          playerCount={playerCount}
          impostorCount={impostorCount}
          impostorsKnowEachOther={impostorsKnowEachOther}
          showCategory={showCategory}
          discussionMinutes={discussionMinutes}
          revealRoleAfterVote={revealRoleAfterVote}
          roleMode={roleMode}
          specialRolesConfig={specialRolesConfig}
          playerNames={playerNames}
          playerScores={playerScores}
          onToggleCategory={handleToggleCategory}
          onSelectAllCategories={handleSelectAllCategories}
          onResetWordHistory={handleResetWordHistory}
          onChangePlayerCount={(next) => {
            const clampedPlayers = clampPlayerCount(
              Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, next))
            );
            const nextImpostors = clampImpostorCount(impostorCount, clampedPlayers);
            soundFX.playStepper(clampedPlayers >= playerCount ? 'up' : 'down');
            setPlayerCount(clampedPlayers);
            setImpostorCount(nextImpostors);
            if (!canEnableMinion(nextImpostors)) {
              setSpecialRolesConfig((prev) =>
                prev.minion.enabled
                  ? { ...prev, minion: { ...prev.minion, enabled: false } }
                  : prev
              );
            }
          }}
          onChangeImpostorCount={(next) => {
            const clamped = clampImpostorCount(next, playerCount);
            soundFX.playStepper(clamped >= impostorCount ? 'up' : 'down');
            setImpostorCount(clamped);
            if (!canEnableMinion(clamped)) {
              setSpecialRolesConfig((prev) =>
                prev.minion.enabled
                  ? { ...prev, minion: { ...prev.minion, enabled: false } }
                  : prev
              );
            }
          }}
          onToggleImpostorsKnowEachOther={() => {
            setImpostorsKnowEachOther((prev) => {
              soundFX.playToggle(!prev);
              return !prev;
            });
          }}
          onToggleShowCategory={() => {
            setShowCategory((prev) => {
              soundFX.playToggle(!prev);
              return !prev;
            });
          }}
          onChangeDiscussionMinutes={(nextMins) => {
            const clamped = clampDiscussionMinutes(nextMins);
            soundFX.playTap();
            setDiscussionMinutes(clamped);
          }}
          onToggleRevealRoleAfterVote={() => {
            setRevealRoleAfterVote((prev) => {
              soundFX.playToggle(!prev);
              return !prev;
            });
          }}
          onChangeRoleMode={(nextMode: RoleMode) => {
            if (nextMode === roleMode) return;
            soundFX.playTabSwitch();
            if (
              roleMode === 'recommended' &&
              nextMode === 'custom' &&
              !hasCustomRolesSaved
            ) {
              setSpecialRolesConfig(
                buildSpecialRolesConfigFromChances(
                  getRecommendedRoleChances(playerCount, impostorCount)
                )
              );
            }
            setRoleMode(nextMode);
          }}
          onToggleSpecialRole={(roleId: SpecialRoleId) => {
            if (roleId === 'minion' && !canEnableMinion(impostorCount)) {
              soundFX.playTap();
              return;
            }
            setHasCustomRolesSaved(true);
            setSpecialRolesConfig((prev) => {
              const nextEnabled = !prev[roleId].enabled;
              soundFX.playToggle(nextEnabled);
              return {
                ...prev,
                [roleId]: { ...prev[roleId], enabled: nextEnabled },
              };
            });
          }}
          onChangeSpecialRoleChance={(roleId: SpecialRoleId, chance: number) => {
            const safeChance = clampRoleChance(chance);
            setHasCustomRolesSaved(true);
            setSpecialRolesConfig((prev) => ({
              ...prev,
              [roleId]: { ...prev[roleId], chance: safeChance },
            }));
          }}
          onChangePlayerName={(idx, val) => {
            setPlayerNames((prev) => {
              const copy = [...prev];
              copy[idx] = val;
              return copy;
            });
          }}
          onClearPlayerNames={() => {
            soundFX.playReset();
            setPlayerNames(Array.from({ length: MAX_PLAYERS }, () => ''));
          }}
          onResetScores={() => {
            soundFX.playReset();
            setPlayerScores(Array.from({ length: MAX_PLAYERS }, () => 0));
          }}
          onStartRound={() => {
            soundFX.playRoundStart();
            startNewRound(1);
          }}
          onBack={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'PASS_PHONE' && round) {
      const currentPlayer = round.players[round.currentPlayerIndex];
      const fellowImpostorNames =
        round.impostorsKnowEachOther && currentPlayer.role === 'IMPOSTOR'
          ? [
              ...round.impostorIndices.filter((idx) => idx !== currentPlayer.index),
              ...(round.minionIndex !== null ? [round.minionIndex] : []),
            ]
              .map((idx) => round.players[idx]?.name)
              .filter((name): name is string => Boolean(name))
          : [];
      const impostorTeamNames =
        currentPlayer.role === 'MINION'
          ? round.players
              .filter((p) => p.role === 'IMPOSTOR' || p.role === 'PARANOID')
              .map((p) => p.name)
          : [];
      return (
        <PassPhoneScreen
          key={`${round.roundNumber}-${currentPlayer.index}`}
          roundNumber={round.roundNumber}
          player={currentPlayer}
          fellowImpostorNames={fellowImpostorNames}
          impostorTeamNames={impostorTeamNames}
          categoryName={round.showCategory ? round.wordPair.categoryName : null}
          totalPlayers={round.players.length}
          isCardRevealed={isCardRevealed}
          onRevealCard={handleRevealCard}
          onHideAndNext={handleHideAndNext}
          onAbortToMenu={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'ROUND_PROMPT' && round) {
      return (
        <RoundPromptScreen
          roundNumber={round.discussionCycle}
          players={round.players}
          eliminatedIndices={round.eliminatedIndices}
          categoryName={round.showCategory ? round.wordPair.categoryName : null}
          lastCycleNotice={discussionNotice}
          onGoToDiscussion={() => {
            setScreen('DISCUSSION');
          }}
          onAbortToMenu={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'DISCUSSION' && round) {
      return (
        <DiscussionScreen
          roundNumber={round.roundNumber}
          discussionCycle={round.discussionCycle}
          discussionDurationSeconds={round.discussionDurationSeconds}
          timerExtensionUsed={round.timerExtensionUsed}
          players={round.players}
          impostorCount={
            round.impostorIndices.length +
            (round.paranoidIndex !== null ? 1 : 0) +
            (round.minionIndex !== null ? 1 : 0)
          }
          hasJester={round.jesterIndex !== null}
          hasSurvivor={round.survivorIndex !== null}
          hasSheriff={round.sheriffIndex !== null}
          hasParanoid={round.paranoidIndex !== null}
          hasMinion={round.minionIndex !== null}
          eliminatedIndices={round.eliminatedIndices}
          categoryName={round.showCategory ? round.wordPair.categoryName : null}
          lastCycleNotice={discussionNotice}
          onUseTimerExtension={handleUseTimerExtension}
          onStartVoting={() => {
            setScreen('VOTING');
          }}
          onRevealImpostor={handleRevealImpostor}
          onAbortToMenu={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'VOTING' && round) {
      return (
        <VotingScreen
          key={`${round.roundNumber}-${round.discussionCycle}`}
          roundNumber={round.roundNumber}
          players={round.players}
          eliminatedIndices={round.eliminatedIndices}
          sheriffShotUsed={round.sheriffShotUsed}
          revealRoleAfterVote={round.revealRoleAfterVote}
          categoryName={round.showCategory ? round.wordPair.categoryName : null}
          onApplyEliminations={handleApplyEliminations}
          onSheriffShotUsed={handleSheriffShotUsed}
          onContinueDiscussion={handleContinueDiscussion}
          onFinishRound={handleFinishRoundFromVoting}
          onAbortToMenu={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'SUMMARY' && round) {
      const usedSet = new Set(usedPairIds);
      const remainingUnused = wordPool.filter((p) => !usedSet.has(p.id)).length;
      const activeCategoryIds = Array.from(
        new Set(wordPool.map((p) => p.categoryId))
      );
      const usedCatSet = new Set(usedCategoryIds);
      const categoriesUsedInCycle = activeCategoryIds.filter((id) =>
        usedCatSet.has(id)
      ).length;
      return (
        <SummaryScreen
          round={round}
          playerScores={playerScores}
          remainingUnusedPairs={remainingUnused}
          totalPairs={wordPool.length}
          categoriesUsedInCycle={categoriesUsedInCycle}
          totalActiveCategories={activeCategoryIds.length}
          onAwardWinner={handleAwardWinner}
          onNextRound={() => {
            soundFX.playRoundStart();
            startNewRound(round.roundNumber + 1);
          }}
          onResetWordHistory={handleResetWordHistory}
          onGoToSetup={() => {
            soundFX.playTap('nav');
            setScreen('SETUP');
          }}
          onGoToTitle={() => {
            soundFX.playTap('nav');
            setScreen('TITLE');
          }}
        />
      );
    }

    return null;
  };

  return (
    <div className="min-h-dvh w-full bg-[#010205] flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-[#030509] sm:border-x sm:border-[#1A2948]/80 sm:shadow-[0_0_110px_rgba(29,78,216,0.22)] flex flex-col relative overflow-x-hidden">
        {renderScreen()}
      </div>
    </div>
  );
}
