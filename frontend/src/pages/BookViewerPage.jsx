import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import FlipBookViewer from '../components/FlipBookViewer';
import { fetchRegulationBook, trackRegulationView } from '../api/client';
import { useSearchParams } from 'react-router-dom';

export default function BookViewerPage() {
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
    fetchRegulationBook('rules-nusantara')
      .then((data) => {
        if (!active) return;
        setRegulation(data.regulation);
        document.title = 'NIRR - Rules Nusantara';
        trackRegulationView('rules-nusantara');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        document.title = 'NIRR - Rules Nusantara';
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col book-stage-bg">
      {/* Top Navbar */}
      <Navbar />

      {/* Clean Back to Home Bar + Compact Status */}
      <div className="max-w-[1280px] w-full mx-auto px-3 sm:px-5 pt-2.5 sm:pt-3.5 pb-1 flex items-center justify-between gap-2 flex-wrap">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#1a130e]/90 border border-[#d4af63]/35 text-[#f5e7c6] hover:bg-[#2a1d14] hover:border-[#d4af63]/70 hover:-translate-x-1 active:scale-95 transition-all text-[12.5px] sm:text-[13.5px] font-semibold"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Kembali ke Beranda
        </Link>

        {regulation && (
          <div className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#17110d]/90 border border-[#d4af63]/28 text-xs text-amber-100/80 max-w-full">
            <span className="font-semibold tracking-wider text-[#f3dfb0]">RULES NUSANTARA</span>
            <span className="text-amber-500/45">•</span>
            <strong className="font-mono text-[#e2be70] truncate max-w-[200px] sm:max-w-[270px]">
              {pageStatus}
            </strong>
          </div>
        )}
      </div>

      {/* Classic Interactive FlipBook Stage */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-amber-100/80 gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#d4af63]/30 border-t-[#d4af63] animate-spin" />
          <p className="text-sm font-medium">Membuka kitab Rules Nusantara...</p>
        </div>
      ) : error || !regulation ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
          <p className="text-red-300 text-sm mb-4">{error || 'Buku tidak ditemukan.'}</p>
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-[#e5c57a] text-[#1c1007] font-bold text-sm"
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
