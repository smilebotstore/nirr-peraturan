import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import FlipBookViewer from '../components/FlipBookViewer';
import { fetchRegulationBook, trackRegulationView } from '../api/client';

export default function BookViewerPage({ categories = [] }) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const initialPage = parseInt(searchParams.get('page') || '1', 10) || 1;

  const [regulation, setRegulation] = useState(null);
  const [pageStatus, setPageStatus] = useState('Sampul Depan');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchRegulationBook(slug)
      .then((data) => {
        if (!active) return;
        setRegulation(data.regulation);
        document.title = `NIRR - ${data.regulation.number}`;
        trackRegulationView(slug);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        document.title = 'NIRR - Peraturan';
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const catSlug = regulation?.category || 'kuhap';
  const catShort = regulation?.categoryMeta?.shortName || catSlug.toUpperCase();

  return (
    <div className="min-h-screen flex flex-col book-stage-bg">
      {/* 1. ONLY Top Navbar */}
      <Navbar categories={categories} />

      {/* 2. ONLY Back button to previous Category list page + compact page indicator */}
      <div className="max-w-[1280px] w-full mx-auto px-3 sm:px-5 pt-2.5 sm:pt-3.5 pb-1 flex items-center justify-between gap-2 flex-wrap">
        <Link
          to={`/kategori/${catSlug}`}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#0d213d] border border-sky-400/30 text-slate-50 hover:bg-sky-400/18 hover:border-sky-400/65 hover:-translate-x-1 active:scale-95 transition-all text-[12.5px] sm:text-[13.5px] font-semibold"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Kembali ke Kategori {catShort}
        </Link>

        {regulation && (
          <div className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#0b1b33] border border-sky-400/22 text-xs text-slate-300 max-w-full">
            <span className="truncate max-w-[200px] sm:max-w-[300px]">{regulation.number}</span>
            <span className="text-slate-500">•</span>
            <strong className="font-mono text-sky-400 truncate max-w-[190px] sm:max-w-[260px]">
              {pageStatus}
            </strong>
          </div>
        )}
      </div>

      {/* 3. Full-Focus Interactive 3D E-Book Stage */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-slate-300 gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-sky-400/30 border-t-sky-400 animate-spin" />
          <p className="text-sm font-medium">Menyiapkan buku peraturan...</p>
        </div>
      ) : error || !regulation ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
          <p className="text-red-300 text-sm mb-4">{error || 'Peraturan tidak ditemukan.'}</p>
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-white text-[#061121] font-bold text-sm"
          >
            Kembali ke Beranda
          </Link>
        </div>
      ) : (
        <FlipBookViewer
          key={regulation.slug}
          regulation={regulation}
          initialPage={initialPage}
          onPageStateChange={setPageStatus}
        />
      )}
    </div>
  );
}
