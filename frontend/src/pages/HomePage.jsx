import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import RulesBook3D from '../components/RulesBook3D';

export default function HomePage({ book = null, startOpen = false }) {
  const [showBook, setShowBook] = useState(startOpen);
  const [bookReady, setBookReady] = useState(false);

  useEffect(() => {
    document.title = 'NIRR - Rules Nusantara';
  }, []);

  useEffect(() => {
    if (startOpen) {
      setBookReady(false);
      setShowBook(true);
    }
  }, [startOpen]);

  const handleOpenBook = () => {
    setBookReady(false);
    setShowBook(true);
  };

  const handleCloseBook = () => {
    setShowBook(false);
    setBookReady(false);
  };

  const handleBookReady = useCallback(() => {
    setBookReady(true);
  }, []);

  const isLoadingBook = showBook && (!book || !bookReady);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050c17] text-white select-none">
      {/* Centered Landing Page */}
      {!showBook && (
        <main className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-5 py-10">
          <div className="hero-logo-bg" aria-hidden="true" />
          <div className="landing-dark-tint" aria-hidden="true" />

          <div className="relative z-10 flex flex-col items-center text-center max-w-[780px] mx-auto animate-fade-up">
            {/* Server Logo above Big Title */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[24px] overflow-hidden border-2 border-sky-400/50 shadow-[0_14px_40px_rgba(56,189,248,0.28)] bg-[#0c2344] mb-6">
              <img
                src="/logo-nirr.jpg"
                alt="Logo Server NIRR"
                className="w-full h-full object-cover block"
              />
            </div>

            {/* Big Centered Title */}
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.08] text-white drop-shadow-[0_10px_36px_rgba(0,0,0,0.65)] mb-8">
              Rules Nusantara
            </h1>

            {/* Trigger Button to Reveal 3D Book */}
            <button
              type="button"
              onClick={handleOpenBook}
              className="inline-flex items-center justify-center gap-3 bg-white hover:bg-sky-50 text-[#061121] text-sm sm:text-base font-bold px-7 sm:px-9 py-4 rounded-full shadow-[0_12px_34px_rgba(56,189,248,0.3)] hover:shadow-[0_18px_44px_rgba(56,189,248,0.48)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer group"
            >
              <span>Welcome To Rules Nusantara</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </main>
      )}

      {/* Fullscreen Interactive 3D Book Stage */}
      {showBook && (
        <section
          aria-label="Buku 3D Rules Nusantara"
          className="relative h-[100dvh] w-full flex flex-col book-stage-bg"
        >
          {/* Minimal Back Link Only */}
          <div className="absolute top-3.5 left-3.5 sm:top-5 sm:left-5 z-50">
            <button
              type="button"
              onClick={handleCloseBook}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0a1930]/80 backdrop-blur-sm border border-sky-400/25 text-xs sm:text-sm font-semibold text-slate-200 hover:text-white hover:border-sky-400/60 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Kembali
            </button>
          </div>

          {book && <RulesBook3D regulation={book} onReady={handleBookReady} />}

          {/* Simple Loading Screen (Spinner + Text Only) */}
          <div
            role="status"
            aria-live="polite"
            className={`fixed inset-0 z-40 flex flex-col items-center justify-center gap-3.5 bg-[#050c17] transition-opacity duration-200 ${
              isLoadingBook ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="w-9 h-9 rounded-full border-2 border-sky-400/25 border-t-sky-400 animate-spin" />
            <p className="text-sm font-medium text-slate-300">Menyiapkan buku...</p>
          </div>
        </section>
      )}
    </div>
  );
}
