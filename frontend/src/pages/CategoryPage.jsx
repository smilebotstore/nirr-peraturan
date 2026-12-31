import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, FileText, Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import MiniBookCover from '../components/MiniBookCover';
import { fetchCategoryDetail } from '../api/client';

export default function CategoryPage({ categories = [] }) {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState(null);
  const [regulations, setRegulations] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchCategoryDetail(slug, query.trim())
      .then((data) => {
        if (!active) return;
        setCategory(data.category);
        setRegulations(data.regulations || []);
        document.title = `NIRR - ${data.category?.shortName || 'Daftar Peraturan'}`;
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        document.title = 'NIRR - Daftar Peraturan';
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, query]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background:
          'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(14, 165, 233, 0.14), transparent 70%), #061121'
      }}
    >
      <Navbar categories={categories} />

      <main className="flex-1 max-w-[1080px] w-full mx-auto px-4 sm:px-5 pt-7 pb-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f223f]/80 border border-sky-400/20 text-slate-200 hover:text-white hover:border-sky-400/50 hover:bg-sky-400/15 hover:-translate-x-1 transition-all text-[13.5px] font-semibold mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        {/* Category Switcher Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {categories.map((cat) => {
            const active = cat.slug === slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setQuery('');
                  navigate(`/kategori/${cat.slug}`);
                }}
                className={`px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap border transition-all cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-transparent shadow-[0_6px_20px_rgba(14,165,233,0.35)]'
                    : 'bg-[#0f223f]/70 text-slate-400 border-sky-400/15 hover:text-white hover:border-sky-400/40'
                }`}
              >
                {cat.shortName} ({cat.count})
              </button>
            );
          })}
        </div>

        {/* Category Header Banner */}
        {category && (
          <section className="p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-[#10274a]/95 to-[#0a182e]/95 border border-sky-400/25 mb-6 flex items-center justify-between gap-5 flex-wrap shadow-[0_18px_40px_rgba(3,10,22,0.45)] animate-fade-up">
            <div className="flex items-start gap-4 max-w-[720px]">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400/25 to-blue-600/35 border border-sky-400/40 flex items-center justify-center text-white shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase text-sky-400 mb-1.5">
                  {category.overline}
                </div>
                <h1 className="text-xl sm:text-3xl font-extrabold text-white leading-tight mb-2">
                  {category.name}
                </h1>
                <p className="text-sm text-slate-400 leading-relaxed">{category.description}</p>
              </div>
            </div>
            <div className="font-mono text-[13px] font-semibold text-sky-300 bg-sky-400/12 border border-sky-400/30 px-4 py-2 rounded-xl whitespace-nowrap">
              {category.count} Dokumen Resmi
            </div>
          </section>
        )}

        {/* Filter Within Category */}
        <div className="relative mb-6">
          <input
            id="category-regulation-search"
            name="categorySearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari nomor UU atau topik dalam ${category?.shortName || 'kategori ini'}...`}
            className="w-full py-3.5 pl-4 pr-11 rounded-xl bg-[#0f223f]/80 border-[1.5px] border-sky-400/18 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-400/15 transition-all"
          />
          <Search className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Loading / Error / Regulation List */}
        {error ? (
          <div className="p-8 rounded-2xl bg-red-950/35 border border-red-500/30 text-center text-red-200 text-sm">
            {error}
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 rounded-2xl bg-[#0f223f]/65 border border-sky-400/10 animate-pulse"
              />
            ))}
          </div>
        ) : regulations.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0f223f]/65 border border-sky-400/15 text-center text-slate-400 text-sm">
            Tidak ada peraturan yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <section aria-label="Daftar Nomor Undang-Undang" className="space-y-4">
            {regulations.map((doc, idx) => (
              <Link
                key={doc.slug}
                to={`/buku/${doc.slug}`}
                style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
                className="group animate-fade-up flex flex-col md:flex-row md:items-center gap-5 p-5 rounded-2xl bg-gradient-to-br from-[#102442]/95 to-[#0a182e]/95 border border-sky-400/18 hover:border-sky-400/50 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(3,10,22,0.55),0_0_22px_rgba(56,189,248,0.12)] active:scale-[0.99] transition-all duration-200"
              >
                <div className="flex items-start gap-5 flex-1 min-w-0">
                  <MiniBookCover
                    gradient={category?.coverTheme?.gradient}
                    ribbonText={category?.coverTheme?.ribbonText || 'NIRR'}
                    numberText={doc.shortNumber}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="inline-flex items-center font-mono text-xs font-semibold text-sky-300 bg-sky-400/12 border border-sky-400/25 px-2.5 py-1 rounded-lg mb-2">
                      {doc.number}
                    </div>
                    <h2 className="text-lg font-bold text-white leading-snug mb-1.5">
                      {doc.title}
                    </h2>
                    <p className="text-[13.5px] text-slate-400 leading-relaxed mb-3 line-clamp-2">
                      {doc.about}
                    </p>
                    <div className="flex items-center gap-4 flex-wrap text-xs text-slate-400">
                      {doc.stats?.babCount > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                          {doc.stats.babCount} BAB
                        </span>
                      )}
                      {doc.stats?.pasalCount > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-sky-400" />
                          {doc.stats.pasalCount} Pasal
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                        {doc.enactedDate}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white group-hover:bg-sky-100 text-[#061121] text-[13px] font-bold shrink-0 shadow-[0_8px_22px_rgba(56,189,248,0.22)] transition-all group-hover:translate-x-1">
                  Buka Buku
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
