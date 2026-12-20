import { BookOpen, Play, Volume2, VolumeX } from 'lucide-react';
import logoEmblem from '../assets/images/impostor_logo_emblem_1797113475176.jpg';
import heroStage from '../assets/images/noir_hero_stage_1797113477888.jpg';

interface TitleScreenProps {
  categoryCount: number;
  wordCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onGoToSetup: () => void;
  onGoToRules: () => void;
}

export function TitleScreen({
  categoryCount,
  wordCount,
  isMuted,
  onToggleMute,
  onGoToSetup,
  onGoToRules,
}: TitleScreenProps) {
  return (
    <div className="relative min-h-dvh w-full overflow-hidden flex flex-col justify-between bg-[#030509] text-slate-100">
      {/* Full-bleed Neo-Noir Obsidian & Midnight Navy Backdrop */}
      <div className="absolute inset-0 bg-[#030509]" aria-hidden="true">
        <img
          src={heroStage}
          alt=""
          className="h-full w-full object-cover object-bottom opacity-95"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#030509]/80 via-transparent to-[#030509]/80" />
        <div className="absolute inset-x-0 top-[14%] mx-auto w-[300px] h-[300px] rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.22)_0%,transparent_68%)] pointer-events-none" />
      </div>

      {/* Top Minimal Utility Bar */}
      <header className="relative z-10 flex items-center justify-end px-5 pt-5">

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
          title={isMuted ? 'Włącz dźwięk (M)' : 'Wycisz dźwięk (M)'}
          className="min-h-[44px] min-w-[44px] rounded-full bg-[#0A101F]/85 backdrop-blur-md border border-[#1E335C] flex items-center justify-center text-slate-200 hover:text-white hover:border-[#3B82F6]/70 active:scale-95 transition-all cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-[18px] h-[18px] text-slate-400" />
          ) : (
            <Volume2 className="w-[18px] h-[18px] text-[#60A5FA]" />
          )}
        </button>
      </header>

      {/* Hero Centerpiece: Generated Emblem Logo + Wordmark */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 text-center">
        <div className="animate-emblem-float relative mb-3 flex items-center justify-center">
          <div
            className="absolute inset-4 rounded-full bg-[#1D4ED8]/20 blur-2xl pointer-events-none"
            aria-hidden="true"
          />
          <img
            src={logoEmblem}
            alt="Logo gry Impostor"
            className="relative w-[228px] h-[228px] object-contain logo-blend select-none pointer-events-none drop-shadow-[0_18px_36px_rgba(30,64,175,0.5)]"
          />
        </div>

        <h1 className="text-[50px] font-black leading-none tracking-[0.05em] text-white uppercase drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
          IMPOSTOR
        </h1>

        <div className="my-3.5 flex items-center justify-center gap-3 w-full max-w-[210px]" aria-hidden="true">
          <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#2563EB]/85" />
          <span className="w-2 h-2 rotate-45 bg-[#60A5FA]" />
          <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#2563EB]/85" />
        </div>

        <p className="text-sm font-extrabold tracking-[0.34em] uppercase text-[#93C5FD] mb-4">
          Tajne Hasło
        </p>

        <p className="text-[15px] font-semibold text-slate-200/90 leading-relaxed max-w-[28ch]">
          Jeden telefon, tajne hasła i ukryci blefiarze. Odkryj, kto kłamie.
        </p>
      </main>

      {/* Bottom Launch Deck */}
      <footer className="relative z-10 px-5 pb-6 pt-3 w-full">
        <div className="rounded-[24px] bg-[#060B16]/85 backdrop-blur-xl border border-[#1B2D52] p-3 shadow-[0_-12px_40px_rgba(0,0,0,0.65)]">
          <button
            type="button"
            data-start="true"
            onClick={onGoToSetup}
            className="w-full min-h-[58px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#172D6B] via-[#1E3A8A] to-[#1D4ED8] hover:from-[#1E3A8A] hover:to-[#2563EB] active:scale-[0.985] border border-[#60A5FA]/35 text-white font-extrabold text-[17px] flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(29,78,216,0.42)] transition-all cursor-pointer whitespace-nowrap mb-2.5"
          >
            <Play className="w-5 h-5 fill-current shrink-0" />
            <span>Przejdź do gry</span>
          </button>

          <button
            type="button"
            onClick={onGoToRules}
            className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-[#0B1325] hover:bg-[#111E3A] active:scale-[0.985] border border-[#1D3158] text-slate-100 font-bold text-[15px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#60A5FA] shrink-0" />
            <span>Zasady gry</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
