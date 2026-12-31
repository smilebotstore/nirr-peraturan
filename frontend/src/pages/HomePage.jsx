import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  FileText,
  Landmark,
  LayoutGrid,
  Scale,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { searchRegulations } from '../api/client';

const CATEGORY_ICONS = {
  scale: Scale,
  shield: ShieldCheck,
  book: BookOpen,
  landmark: Landmark,
  filetext: FileText,
  award: Award
};

const DOMAINS = [
  { id: 'utama', title: 'Peraturan Utama', sub: 'Rules & PERPRES', icon: BookOpen },
  { id: 'pemerintahan', title: 'Pemerintahan', sub: 'UUD & UU Negara', icon: Landmark },
  { id: 'keamanan', title: 'Keamanan & Pidana', sub: 'KUHAP & KUHP', icon: ShieldCheck },
  { id: 'all', title: 'Semua Kategori', sub: '29 Dokumen Lengkap', icon: LayoutGrid }
];

export default function HomePage({ categories = [], totalRegulations = 29 }) {
  const [activeDomain, setActiveDomain] = useState('all');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef(null);
  const daftarRef = useRef(null);

  useEffect(() => {
    document.title = 'NIRR - Peraturan Resmi';
  }, []);

  // Backend full-text search across all 29 laws & every Pasal
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      searchRegulations({ q: trimmed, domain: activeDomain !== 'all' ? activeDomain : '' })
        .then((data) => setSearchResults(data.regulations || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [query, activeDomain]);

  const scrollToDaftar = (focusSearch = false) => {
    daftarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focusSearch) {
      setTimeout(() => searchInputRef.current?.focus(), 320);
    }
  };

  const filteredCategories = categories.filter(
    (c) => activeDomain === 'all' || c.domain === activeDomain
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#061121]">
      <Navbar categories={categories} onQuickSearch={() => scrollToDaftar(true)} />

      {/* HERO SECTION: Full-Bleed NIRR Logo Background + Dark Overlay (No Map/Grid/Box) */}
      <section className="hero-section py-20 sm:py-24 px-5">
        <div className="hero-logo-bg" aria-hidden="true" />
        <div className="hero-dark-tint" aria-hidden="true" />

        <div className="relative z-10 max-w-[820px] mx-auto text-center animate-fade-up">
          <div className="inline-flex items-center gap-2.5 text-[11.5px] font-bold tracking-[0.22em] uppercase text-sky-300 bg-sky-400/10 border border-sky-400/25 px-4 py-1.5 rounded-full mb-5">
            <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8]" />
            Portal Peraturan Resmi
          </div>

          <h1 className="text-6xl sm:text-8xl font-extrabold tracking-[0.06em] leading-none text-white drop-shadow-[0_10px_36px_rgba(0,0,0,0.55)] mb-4">
            NIRR
          </h1>

          <p className="text-base sm:text-xl font-medium text-slate-200 leading-relaxed max-w-[580px] mx-auto mb-8">
            Menegakkan Aturan, Membangun Nusantara — Arsip Digital Kitab Undang-Undang &amp;
            Peraturan Komunitas NIRR
          </p>

          <button
            type="button"
            onClick={() => scrollToDaftar(false)}
            className="inline-flex items-center gap-2.5 bg-white hover:bg-sky-50 text-[#061121] text-[15px] font-bold px-7 py-3.5 rounded-full shadow-[0_10px_30px_rgba(56,189,248,0.26)] hover:shadow-[0_16px_38px_rgba(56,189,248,0.4)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer group"
          >
            Jelajahi Peraturan
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-5 pt-9 pb-20">
        {/* 4 Quick Domain Cards */}
        <section aria-label="Filter Bidang Peraturan" className="mb-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {DOMAINS.map((dom, idx) => {
              const Icon = dom.icon;
              const selected = activeDomain === dom.id && dom.id !== 'all';
              return (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => {
                    setActiveDomain((prev) => (prev === dom.id ? 'all' : dom.id));
                    scrollToDaftar(false);
                  }}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className={`animate-fade-up flex flex-col items-center justify-center text-center gap-3 p-5 sm:p-6 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.97] hover:-translate-y-1 ${
                    selected
                      ? 'bg-gradient-to-br from-[#143866] to-[#0d2344] border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.45),0_14px_30px_rgba(14,165,233,0.2)]'
                      : 'bg-gradient-to-br from-[#132b4f]/90 to-[#0b1b33]/95 border-sky-400/15 hover:border-sky-400/45 hover:shadow-[0_14px_32px_rgba(6,17,33,0.55)]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-sky-400/12 border border-sky-400/25 flex items-center justify-center text-white">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-white">{dom.title}</div>
                    <div className="text-xs text-slate-400 font-medium mt-0.5">{dom.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daftar Peraturan Section */}
        <section ref={daftarRef} id="daftar-peraturan" aria-labelledby="daftar-heading">
          <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
            <div>
              <h2 id="daftar-heading" className="text-2xl sm:text-3xl font-extrabold text-white">
                Daftar Peraturan
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Pilih kategori undang-undang atau cari langsung nomor UU maupun isi pasal.
              </p>
            </div>
            {activeDomain !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveDomain('all')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 bg-sky-400/12 border border-sky-400/30 px-3.5 py-1.5 rounded-full hover:bg-sky-400/20 cursor-pointer transition-colors"
              >
                Tampilkan Semua Kategori
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Live Backend Search Input */}
          <div className="relative mb-6">
            <input
              ref={searchInputRef}
              id="home-regulation-search"
              name="regulationSearch"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari peraturan, nomor UU, POLRI, KUHAP, korupsi, sanksi..."
              aria-label="Cari peraturan"
              className="w-full py-4 pl-5 pr-12 rounded-2xl bg-[#0f223f]/85 border-[1.5px] border-sky-400/18 text-white placeholder-slate-500 text-[15px] focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 transition-all"
            />
            <Search className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Live Search Results (from Backend Full-Text Index across all 29 laws!) */}
          {query.trim() ? (
            <div>
              <div className="text-xs font-mono text-sky-300 mb-3">
                {searching
                  ? 'Mencari di seluruh dokumen peraturan...'
                  : `Ditemukan ${searchResults?.length || 0} peraturan cocok untuk "${query.trim()}"`}
              </div>
              {searchResults && searchResults.length === 0 && !searching && (
                <div className="p-8 rounded-2xl bg-[#0f223f]/65 border border-sky-400/15 text-center text-slate-400 text-sm">
                  Tidak ditemukan peraturan yang cocok. Coba kata kunci lain seperti{' '}
                  <span className="text-sky-300">KUHAP</span>,{' '}
                  <span className="text-sky-300">POLRI</span>, atau{' '}
                  <span className="text-sky-300">korupsi</span>.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(searchResults || []).map((reg) => (
                  <Link
                    key={reg.slug}
                    to={
                      reg.matchPage
                        ? `/buku/${reg.slug}?page=${reg.matchPage}`
                        : `/buku/${reg.slug}`
                    }
                    className="group flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#102442] to-[#0b1a31] border border-sky-400/18 hover:border-sky-400/50 hover:-translate-y-0.5 transition-all"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-mono text-[11px] font-semibold text-sky-300 bg-sky-400/12 border border-sky-400/25 px-2.5 py-0.5 rounded-full">
                          {reg.number}
                        </span>
                        {reg.matchPage && (
                          <span className="font-mono text-[10.5px] text-amber-300">
                            Cocok di Hal. {reg.matchPage}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[15.5px] font-bold text-white leading-snug mb-1">
                        {reg.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2">
                        {reg.matchSnippet || reg.about}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-sky-300 shrink-0 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            /* 6 Category Cards */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredCategories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.icon] || BookOpen;
                return (
                  <Link
                    key={cat.slug}
                    to={`/kategori/${cat.slug}`}
                    className="group flex items-center gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#102442]/95 to-[#0b1a31]/95 border border-sky-400/16 hover:border-sky-400/50 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(4,12,24,0.55),0_0_18px_rgba(56,189,248,0.12)] active:scale-[0.985] transition-all duration-200"
                  >
                    <div className="w-[54px] h-[54px] rounded-2xl bg-gradient-to-br from-blue-600/35 to-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-100 shrink-0 transition-transform duration-200 group-hover:scale-105">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="text-[16px] font-bold text-white leading-snug">
                          {cat.name}
                        </h3>
                        <span className="font-mono text-[11px] font-semibold text-sky-300 bg-sky-400/14 border border-sky-400/25 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {cat.count} Dokumen
                        </span>
                      </div>
                      <p className="text-[13px] text-slate-400 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-sky-300 shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-sky-400/12 bg-[#081529]/85 py-6 px-5 text-center">
        <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-200">
          <span className="font-mono font-extrabold text-sky-400 tracking-tighter">//</span>
          Bersatu, Maju, dan Berdaulat
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Portal Peraturan Resmi Nusantara Indonesia Roblox Roleplay (NIRR)
        </p>
      </footer>
    </div>
  );
}
