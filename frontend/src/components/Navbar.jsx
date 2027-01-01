import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Home, Search } from 'lucide-react';

export default function Navbar({ onQuickSearch }) {
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isBook =
    location.pathname.startsWith('/buku') || location.pathname.startsWith('/rules');

  return (
    <header className="sticky top-0 z-50 bg-[#061121]/95 border-b border-amber-500/18">
      {/* Top Row: Branding Left + Desktop Nav / Mobile Search Right */}
      <div className="max-w-[1220px] mx-auto px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group cursor-pointer min-w-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-amber-400/45 shadow-[0_0_14px_rgba(212,175,99,0.2)] transition-transform duration-200 group-hover:scale-105 bg-[#0c2344] shrink-0">
            <img
              src="/logo-nirr.jpg"
              alt="Logo Resmi NIRR"
              className="w-full h-full object-cover block"
            />
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-xl font-extrabold tracking-wider leading-none text-white">
              NIRR
            </div>
            <div className="text-[8.5px] sm:text-[10px] font-semibold tracking-[0.07em] sm:tracking-[0.09em] text-amber-200/75 uppercase mt-0.5 truncate">
              Rules Nusantara • NIRR
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links (md+) — Beranda & Rules Nusantara */}
        <nav className="hidden md:flex items-center gap-2 shrink-0" aria-label="Navigasi Utama">
          <Link
            to="/"
            className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95 ${
              isHome
                ? 'text-white'
                : 'text-slate-300 hover:text-white hover:bg-amber-400/10'
            }`}
          >
            <Home className="w-4 h-4" />
            Beranda
            {isHome && (
              <span className="absolute left-3 right-3 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#d4af63] to-[#f0d590] shadow-[0_0_10px_rgba(212,175,99,0.65)]" />
            )}
          </Link>

          <Link
            to="/buku/rules-nusantara"
            className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95 ${
              isBook
                ? 'text-white'
                : 'text-slate-300 hover:text-white hover:bg-amber-400/10'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Rules Nusantara
            {isBook && (
              <span className="absolute left-3 right-3 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#d4af63] to-[#f0d590] shadow-[0_0_10px_rgba(212,175,99,0.65)]" />
            )}
          </Link>

          {onQuickSearch && (
            <button
              type="button"
              onClick={onQuickSearch}
              aria-label="Cari di Rules Nusantara"
              className="w-10 h-10 ml-1 rounded-xl border border-amber-400/20 bg-[#0f223f]/80 text-slate-200 hover:text-white hover:border-amber-400/50 hover:bg-amber-400/15 inline-flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
        </nav>

        {/* Mobile Quick Search Button (only on HomePage) */}
        {onQuickSearch && (
          <button
            type="button"
            onClick={onQuickSearch}
            aria-label="Cari di Rules Nusantara"
            className="md:hidden w-10 h-10 rounded-xl border border-amber-400/20 bg-[#0f223f]/80 text-slate-200 hover:text-white inline-flex items-center justify-center active:scale-95 shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mobile Sub-Nav Tab Bar — Clean 2-col grid, ZERO overflow */}
      <div className="md:hidden border-t border-amber-400/12 bg-[#081529]/95">
        <nav className="grid grid-cols-2" aria-label="Navigasi Mobile">
          <Link
            to="/"
            className={`relative flex items-center justify-center gap-2 py-2.5 text-[13.5px] font-semibold transition-colors ${
              isHome ? 'text-white' : 'text-slate-400 active:text-white'
            }`}
          >
            <Home className="w-4 h-4" />
            Beranda
            {isHome && (
              <span className="absolute left-4 right-4 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#d4af63] to-[#f0d590]" />
            )}
          </Link>

          <Link
            to="/buku/rules-nusantara"
            className={`relative flex items-center justify-center gap-2 py-2.5 text-[13.5px] font-semibold transition-colors ${
              isBook ? 'text-white' : 'text-slate-400 active:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Rules Nusantara
            {isBook && (
              <span className="absolute left-4 right-4 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#d4af63] to-[#f0d590]" />
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
