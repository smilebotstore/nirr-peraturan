import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  Scale,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import Navbar from '../components/Navbar';
import MiniBookCover from '../components/MiniBookCover';
import { searchRegulations } from '../api/client';

export default function HomePage({ book = null }) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef(null);
  const daftarRef = useRef(null);

  useEffect(() => {
    document.title = 'NIRR - Rules Nusantara';
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      searchRegulations({ q: trimmed })
        .then((data) => setSearchResults(data.regulations || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const scrollToSearch = () => {
    daftarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInputRef.current?.focus(), 320);
  };

  const chapters = book?.toc || [];
  const totalPages = book?.stats?.bookPages || 46;
  const totalBab = book?.stats?.babCount || 15;
  const totalPasal = book?.stats?.pasalCount || 23;

  return (
    <div className="min-h-screen flex flex-col bg-[#061121]">
      <Navbar onQuickSearch={scrollToSearch} />

      {/* HERO SECTION: Full-Bleed NIRR Logo Background + Dark Overlay */}
      <section className="hero-section py-20 sm:py-24 px-5">
        <div className="hero-logo-bg" aria-hidden="true" />
        <div className="hero-dark-tint" aria-hidden="true" />

        <div className="relative z-10 max-w-[880px] mx-auto text-center animate-fade-up">
          <div className="inline-flex items-center gap-2.5 text-[11px] sm:text-[11.5px] font-bold tracking-[0.2em] uppercase text-[#e6c478] bg-[#d4af63]/10 border border-[#d4af63]/30 px-4 py-1.5 rounded-full mb-5">
            <span className="w-2 h-2 rounded-full bg-[#d4af63] shadow-[0_0_10px_#d4af63]" />
            Peraturan Resmi Komunitas NIRR
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.08] text-white drop-shadow-[0_10px_36px_rgba(0,0,0,0.65)] mb-4">
            Welcome To Rules Nusantara
          </h1>

          <p className="text-sm sm:text-lg font-medium text-slate-200 leading-relaxed max-w-[620px] mx-auto mb-8">
            Pedoman resmi tata tertib, etika roleplay, perlindungan komunitas, kerahasiaan
            Nusantara Emas V5, dan ketentuan sanksi anggota Nusantara Indonesia Roblox Roleplay.
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link
              to="/buku/rules-nusantara"
              className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#e5c57a] to-[#cfa34e] hover:from-[#eed495] hover:to-[#d8ae5b] text-[#1c1007] text-[15px] font-bold px-7 py-3.5 rounded-full shadow-[0_10px_30px_rgba(212,175,99,0.28)] hover:shadow-[0_16px_38px_rgba(212,175,99,0.42)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer group"
            >
              <BookOpen className="w-4 h-4" />
              Buka Buku Rules Nusantara
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT: Single Official Book Showcase + Chapter Index */}
      <main className="flex-1 max-w-[1060px] w-full mx-auto px-4 sm:px-5 pt-10 pb-20">
        {/* Single Book Highlight Card */}
        <section aria-label="Buku Rules Nusantara" className="mb-12 animate-fade-up">
          <Link
            to="/buku/rules-nusantara"
            className="group flex flex-col md:flex-row md:items-center gap-6 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-[#1b140f]/95 via-[#121623]/95 to-[#0b1526]/95 border border-[#d4af63]/30 hover:border-[#d4af63]/65 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(0,0,0,0.55),0_0_24px_rgba(212,175,99,0.14)] active:scale-[0.99] transition-all duration-200"
          >
            <div className="flex items-start gap-5 sm:gap-6 flex-1 min-w-0">
              <MiniBookCover title="RULES NUSANTARA" />
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#e6c478] bg-[#d4af63]/12 border border-[#d4af63]/30 px-2.5 py-1 rounded-lg mb-2.5 uppercase">
                  <Scale className="w-3.5 h-3.5" />
                  Kitab Klasik Resmi NIRR
                </div>
                <h2 className="font-['Cormorant_Garamond',Georgia,serif] text-2xl sm:text-3xl font-bold text-[#f7ebd1] tracking-wide leading-tight mb-2">
                  RULES NUSANTARA
                </h2>
                <p className="text-[13.5px] sm:text-sm text-slate-300/90 leading-relaxed mb-4">
                  Wajib dibaca, dipahami, dan ditaati oleh seluruh anggota lama maupun anggota
                  baru Nusantara Indonesia Roblox Roleplay (NIRR) tanpa terkecuali.
                </p>
                <div className="flex items-center gap-4 flex-wrap text-xs text-amber-100/75">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#d4af63]" />
                    {totalBab} BAB Lengkap
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#d4af63]" />
                    {totalPasal} Pasal
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#d4af63]" />
                    {totalPages} Halaman Klasik
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#d4af63]" />
                    Founder &amp; Co-Founder NIRR
                  </span>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#e5c57a] to-[#cfa34e] text-[#1c1007] text-[14px] font-bold shrink-0 shadow-[0_8px_22px_rgba(212,175,99,0.22)] transition-transform group-hover:translate-x-1">
              Baca Buku
              <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </section>

        {/* Search Inside Rules Nusantara + Quick BAB Jump List */}
        <section ref={daftarRef} id="daftar-bab" aria-labelledby="daftar-heading">
          <div className="flex items-end justify-between gap-4 mb-4 flex-wrap">
            <div>
              <h2 id="daftar-heading" className="text-xl sm:text-2xl font-extrabold text-white">
                Daftar Isi &amp; Pencarian Rules Nusantara
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Cari kata kunci aturan atau pilih langsung salah satu BAB untuk membuka halaman
                buku.
              </p>
            </div>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e6c478] bg-[#d4af63]/12 border border-[#d4af63]/30 px-3 py-1.5 rounded-full hover:bg-[#d4af63]/20 cursor-pointer"
              >
                Bersihkan Pencarian
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Search Input */}
          <div className="relative mb-6">
            <input
              ref={searchInputRef}
              id="rules-search"
              name="rulesSearch"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aturan: alt account, anti-leak, doxing, Nusantara Emas V5, banned..."
              aria-label="Cari pasal dalam Rules Nusantara"
              className="w-full py-3.5 sm:py-4 pl-5 pr-12 rounded-2xl bg-[#0e1b30]/90 border-[1.5px] border-[#d4af63]/22 text-white placeholder-slate-500 text-sm sm:text-[15px] focus:outline-none focus:border-[#d4af63] focus:ring-4 focus:ring-[#d4af63]/15 transition-all"
            />
            <Search className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {query.trim() ? (
            <div>
              <div className="text-xs font-mono text-[#e6c478] mb-3">
                {searching
                  ? 'Mencari di dalam kitab Rules Nusantara...'
                  : searchResults?.length
                  ? `Kata kunci "${query.trim()}" ditemukan di Rules Nusantara`
                  : `Tidak ditemukan kecocokan untuk "${query.trim()}"`}
              </div>

              {searchResults && searchResults.length > 0 && (
                <div className="space-y-3">
                  {searchResults.map((reg) => (
                    <Link
                      key={reg.slug}
                      to={
                        reg.matchPage
                          ? `/buku/${reg.slug}?page=${reg.matchPage}`
                          : `/buku/${reg.slug}`
                      }
                      className="group flex items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-br from-[#19130f] to-[#0d182b] border border-[#d4af63]/30 hover:border-[#d4af63]/65 transition-all"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[#e6c478] bg-[#d4af63]/12 border border-[#d4af63]/30 px-2.5 py-0.5 rounded-full">
                            RULES NUSANTARA
                          </span>
                          {reg.matchPage && (
                            <span className="font-mono text-[11px] text-amber-300">
                              Cocok di Halaman {reg.matchPage}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed line-clamp-2">
                          {reg.matchSnippet || reg.about}
                        </p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-[#d4af63] shrink-0 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {chapters.map((ch, idx) => {
                const [babPart, ...rest] = ch.label.split(' — ');
                const titlePart = rest.join(' — ');
                return (
                  <Link
                    key={idx}
                    to={`/buku/rules-nusantara?page=${ch.page}`}
                    className="group flex items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-br from-[#131826]/95 to-[#0b1526]/95 border border-[#d4af63]/16 hover:border-[#d4af63]/50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold text-[#e2be70] tracking-wider">
                        {babPart}
                      </div>
                      <div className="text-[13.5px] font-semibold text-slate-100 leading-snug mt-0.5 line-clamp-2">
                        {titlePart || babPart}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 group-hover:text-[#e6c478] bg-white/5 px-2.5 py-1 rounded-lg shrink-0">
                      Hal. {ch.page}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[#d4af63]/15 bg-[#081529]/85 py-6 px-5 text-center">
        <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-200">
          <span className="font-mono font-extrabold text-[#d4af63] tracking-tighter">//</span>
          Menjaga Persatuan, Menegakkan Ketertiban, Membangun Nusantara
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Rules Nusantara — Nusantara Indonesia Roblox Roleplay (NIRR)
        </p>
      </footer>
    </div>
  );
}
