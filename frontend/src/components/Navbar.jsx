import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, ChevronDown, Home, Search } from 'lucide-react';

export default function Navbar({ categories = [], onQuickSearch }) {
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const mobileDropdownRef = useRef(null);

  const isHome = location.pathname === '/';
  const isRegulations =
    location.pathname.startsWith('/kategori') || location.pathname.startsWith('/buku');

  useEffect(() => {
    function handleOutside(e) {
      const inDesktop = dropdownRef.current && dropdownRef.current.contains(e.target);
      const inMobile = mobileDropdownRef.current && mobileDropdownRef.current.contains(e.target);
      if (!inDesktop && !inMobile) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 bg-[#061121]/95 border-b border-sky-400/15">
      {/* Top Row: Branding Left + Desktop Nav / Mobile Search Right */}
      <div className="max-w-[1220px] mx-auto px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group cursor-pointer min-w-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-sky-400/45 shadow-[0_0_14px_rgba(56,189,248,0.2)] transition-transform duration-200 group-hover:scale-105 bg-[#0c2344] shrink-0">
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
            <div className="text-[8.5px] sm:text-[10px] font-semibold tracking-[0.07em] sm:tracking-[0.09em] text-slate-400 uppercase mt-0.5 truncate">
              Nusantara Indonesia Roblox Roleplay
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links (md+) — ONLY Beranda & Peraturan (NO Tentang) */}
        <nav className="hidden md:flex items-center gap-2 shrink-0" aria-label="Navigasi Utama">
          <Link
            to="/"
            className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95 ${
              isHome
                ? 'text-white'
                : 'text-slate-300 hover:text-white hover:bg-sky-400/10'
            }`}
          >
            <Home className="w-4 h-4" />
            Beranda
            {isHome && (
              <span className="absolute left-3 right-3 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 to-blue-600 shadow-[0_0_10px_rgba(56,189,248,0.7)]" />
            )}
          </Link>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDropdownOpen((prev) => !prev);
              }}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer active:scale-95 ${
                isRegulations
                  ? 'text-white'
                  : 'text-slate-300 hover:text-white hover:bg-sky-400/10'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Peraturan
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
              {isRegulations && (
                <span className="absolute left-3 right-3 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 to-blue-600 shadow-[0_0_10px_rgba(56,189,248,0.7)]" />
              )}
            </button>

            <div
              role="menu"
              className={`absolute right-0 top-[calc(100%+10px)] w-[310px] bg-[#0b1b33] border border-sky-400/25 rounded-2xl p-2 shadow-[0_20px_44px_rgba(0,0,0,0.65)] transition-all duration-200 z-[60] ${
                dropdownOpen
                  ? 'opacity-100 visible translate-y-0 scale-100'
                  : 'opacity-0 invisible -translate-y-2 scale-[0.98] pointer-events-none'
              }`}
            >
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/kategori/${cat.slug}`}
                  role="menuitem"
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-slate-200 hover:text-white hover:bg-sky-400/15 hover:translate-x-1 transition-all duration-150"
                >
                  <span className="truncate">{cat.shortName}</span>
                  <span className="font-mono text-[11px] text-sky-400 bg-sky-400/12 px-2 py-0.5 rounded-full shrink-0">
                    {cat.count}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {onQuickSearch && (
            <button
              type="button"
              onClick={onQuickSearch}
              aria-label="Cari Peraturan"
              className="w-10 h-10 ml-1 rounded-xl border border-sky-400/20 bg-[#0f223f]/80 text-slate-200 hover:text-white hover:border-sky-400/50 hover:bg-sky-400/15 inline-flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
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
            aria-label="Cari Peraturan"
            className="md:hidden w-10 h-10 rounded-xl border border-sky-400/20 bg-[#0f223f]/80 text-slate-200 hover:text-white inline-flex items-center justify-center active:scale-95 shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mobile Sub-Nav Tab Bar (matching reference 1798608911597.jpg — clean 2-column Beranda | Peraturan, ZERO overflow!) */}
      <div
        ref={mobileDropdownRef}
        className="md:hidden relative border-t border-sky-400/12 bg-[#081529]/95"
      >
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
              <span className="absolute left-4 right-4 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 to-blue-600" />
            )}
          </Link>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDropdownOpen((prev) => !prev);
            }}
            aria-expanded={dropdownOpen}
            className={`relative flex items-center justify-center gap-2 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer ${
              isRegulations || dropdownOpen ? 'text-white' : 'text-slate-400 active:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Peraturan
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
            {isRegulations && (
              <span className="absolute left-4 right-4 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 to-blue-600" />
            )}
          </button>
        </nav>

        {/* Full-Width Mobile Category Dropdown (never clipped off-screen!) */}
        <div
          className={`absolute left-3 right-3 top-[calc(100%+6px)] bg-[#0b1b33] border border-sky-400/30 rounded-2xl p-2 shadow-[0_18px_40px_rgba(0,0,0,0.75)] transition-all duration-200 z-[70] ${
            dropdownOpen
              ? 'opacity-100 visible translate-y-0'
              : 'opacity-0 invisible -translate-y-2 pointer-events-none'
          }`}
        >
          <div className="grid grid-cols-1 gap-1">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/kategori/${cat.slug}`}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-slate-200 active:bg-sky-400/20 hover:bg-sky-400/15"
              >
                <span className="truncate">{cat.shortName}</span>
                <span className="font-mono text-[11px] text-sky-400 bg-sky-400/12 px-2.5 py-0.5 rounded-full shrink-0">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
