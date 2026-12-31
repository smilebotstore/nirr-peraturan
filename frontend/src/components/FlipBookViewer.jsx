import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Grid2x2,
  List,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Search,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

let sharedAudioCtx = null;
let cachedFlipBuffer = null;

function playPaperSound(enabled) {
  if (!enabled) return;
  try {
    if (!sharedAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      sharedAudioCtx = new Ctx();
      const duration = 0.17;
      const size = Math.floor(sharedAudioCtx.sampleRate * duration);
      cachedFlipBuffer = sharedAudioCtx.createBuffer(1, size, sharedAudioCtx.sampleRate);
      const data = cachedFlipBuffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        const t = i / size;
        const env = Math.sin(t * Math.PI) * (1 - 0.35 * t);
        data[i] = (Math.random() * 2 - 1) * env * 0.24;
      }
    }
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
    const src = sharedAudioCtx.createBufferSource();
    src.buffer = cachedFlipBuffer;
    const filter = sharedAudioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, sharedAudioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(480, sharedAudioCtx.currentTime + 0.16);
    filter.Q.value = 1.0;
    const gain = sharedAudioCtx.createGain();
    gain.gain.setValueAtTime(0.28, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.008, sharedAudioCtx.currentTime + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    src.start();
  } catch (_) {}
}

function renderLegalBlocks(blocks = []) {
  return blocks.map((b, idx) => {
    if (b.type === 'buku') {
      return (
        <div
          key={idx}
          className="text-center font-bold text-[#0f172a] text-[13.5px] uppercase tracking-wider border-y border-slate-900/20 py-1 my-2"
        >
          {b.text}
        </div>
      );
    }
    if (b.type === 'bab') {
      return (
        <div key={idx} className="text-center mt-2 mb-1.5">
          <div className="text-[14.5px] font-bold text-[#0f172a] tracking-wider">{b.text}</div>
          {b.subtitle && (
            <div className="text-[12.5px] font-bold text-sky-800 uppercase leading-snug">
              {b.subtitle}
            </div>
          )}
        </div>
      );
    }
    if (b.type === 'pasal') {
      return (
        <div key={idx} className="text-[13.5px] font-bold text-[#0f172a] mt-2 mb-0.5 leading-snug">
          {b.text}
        </div>
      );
    }
    if (b.type === 'signature') {
      return (
        <div
          key={idx}
          className="text-center font-semibold text-[#0f172a] text-[12.5px] leading-snug mt-1"
        >
          {b.text}
        </div>
      );
    }
    if (b.type === 'item') {
      return (
        <p key={idx} className="text-[13.2px] leading-[1.46] text-[#1e293b] text-justify pl-3 mb-1">
          {b.text}
        </p>
      );
    }
    return (
      <p key={idx} className="text-[13.4px] leading-[1.48] text-[#1e293b] text-justify mb-1.5">
        {b.text}
      </p>
    );
  });
}

export default function FlipBookViewer({
  regulation,
  initialPage = 1,
  onPageStateChange
}) {
  const templateRef = useRef(null);
  const hostRef = useRef(null);
  const flipRef = useRef(null);
  const deskRef = useRef(null);
  const stackLeftRef = useRef(null);
  const stackRightRef = useRef(null);
  const soundRef = useRef(true);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );
  const [userPage, setUserPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawerMode, setDrawerMode] = useState(null); // null | 'toc' | 'thumbs' | 'search'
  const [bookSearch, setBookSearch] = useState('');
  const [pageInputValue, setPageInputValue] = useState('1');

  const coverThemeClass = `cover-theme-${regulation.category || 'kuhap'}`;

  const coverTheme = regulation.categoryMeta?.coverTheme || {
    gradient: 'linear-gradient(155deg, #102e5c 0%, #091c38 54%, #050f22 100%)',
    accent: '#e2b857',
    ribbonText: regulation.category?.toUpperCase() || 'NIRR'
  };

  // Build ordered real pages descriptor array
  const realPages = useMemo(() => {
    const list = [
      { kind: 'front-cover', pageNum: 1, title: 'Sampul Depan', searchStr: `${regulation.number} ${regulation.title}` },
      { kind: 'endpaper-front', pageNum: 2, title: 'Sampul Dalam', searchStr: 'Arsip Hukum Negara NIRR' },
      {
        kind: 'muka-surat',
        pageNum: 3,
        title: 'Muka Surat Resmi',
        searchStr: `${regulation.number} ${regulation.title} ${regulation.enactedBy} ${regulation.enactedDate}`
      },
      {
        kind: 'toc',
        pageNum: 4,
        title: 'Daftar Isi',
        searchStr: (regulation.toc || []).map((t) => t.label).join(' ')
      }
    ];

    for (const pg of regulation.pages || []) {
      list.push({
        kind: 'content',
        pageNum: pg.pageNumber,
        title: pg.sectionTitle || `Halaman ${pg.pageNumber}`,
        sectionTitle: pg.sectionTitle,
        isArchiveNote: pg.isArchiveNote,
        blocks: pg.blocks || [],
        searchStr: (pg.blocks || [])
          .map((b) => [b.text, b.subtitle].filter(Boolean).join(' '))
          .join(' ')
      });
    }

    const totalBeforeBack = list.length;
    list.push({
      kind: 'endpaper-back',
      pageNum: totalBeforeBack + 1,
      title: 'Sampul Dalam Belakang',
      searchStr: 'Akhir Dokumen Resmi'
    });
    list.push({
      kind: 'back-cover',
      pageNum: totalBeforeBack + 2,
      title: 'Sampul Belakang',
      searchStr: 'Bersatu Maju dan Berdaulat'
    });

    return list;
  }, [regulation]);

  const realCount = realPages.length;
  const hasGhosts = !isMobile;
  const lastSpreadRaw = hasGhosts ? realCount : realCount - 1;

  const toRawIdx = (pgNum) => {
    const clamped = Math.max(1, Math.min(realCount, pgNum));
    if (!hasGhosts) return clamped - 1;
    if (clamped === 1) return 0;
    if (clamped === realCount) return lastSpreadRaw;
    return clamped;
  };

  const toUserPage = (rawIdx) => {
    if (!hasGhosts) return Math.min(realCount, Math.max(1, rawIdx + 1));
    if (rawIdx <= 0) return 1;
    if (rawIdx >= lastSpreadRaw) return realCount;
    return rawIdx;
  };

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const updateDesk = (rawIdx) => {
    if (!deskRef.current || isMobile) return;
    const atStart = rawIdx <= 0;
    const atEnd = rawIdx >= lastSpreadRaw;
    deskRef.current.classList.toggle('is-open', !atStart && !atEnd);
    deskRef.current.classList.toggle('is-back', atEnd);

    const progress = rawIdx / Math.max(1, lastSpreadRaw);
    const leftPx = Math.max(2, Math.round(progress * 9));
    const rightPx = Math.max(2, Math.round((1 - progress) * 9));
    if (stackLeftRef.current) {
      stackLeftRef.current.style.width = `${leftPx}px`;
      stackLeftRef.current.style.left = `-${leftPx}px`;
    }
    if (stackRightRef.current) {
      stackRightRef.current.style.width = `${rightPx}px`;
      stackRightRef.current.style.right = `-${rightPx}px`;
    }
  };

  // Mount / Re-mount StPageFlip safely inside an isolated imperative container
  // (Prevents React reconciler conflicts with StPageFlip DOM mutations!)
  useEffect(() => {
    const host = hostRef.current;
    const tpl = templateRef.current;
    if (!host || !tpl) return;

    // Clone static page nodes from hidden template ref into fresh StPageFlip container
    const templateNodes = Array.from(tpl.children).map((node) => node.cloneNode(true));

    host.innerHTML = '';
    const bookRoot = document.createElement('div');
    bookRoot.className = 'flipbook-container';
    templateNodes.forEach((n) => bookRoot.appendChild(n));
    host.appendChild(bookRoot);

    const pf = new PageFlip(bookRoot, {
      width: isMobile ? 336 : 425,
      height: isMobile ? 490 : 570,
      size: 'fixed',
      minWidth: 280,
      maxWidth: 500,
      minHeight: 420,
      maxHeight: 660,
      drawShadow: true,
      flippingTime: 660,
      usePortrait: isMobile,
      startZIndex: 0,
      autoSize: false,
      maxShadowOpacity: 0.48,
      showCover: false, // Enables 100% realistic diagonal SoftFlip fold from Cover -> Page!
      mobileScrollSupport: false,
      showPageCorners: true,
      swipeDistance: 24,
      clickEventForward: true
    });

    pf.loadFromHTML(bookRoot.querySelectorAll('.book-page'));
    flipRef.current = pf;

    // Wire in-page Daftar Isi click jumps
    bookRoot.querySelectorAll('[data-toc-jump]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetPg = parseInt(btn.getAttribute('data-toc-jump'), 10);
        if (!Number.isNaN(targetPg)) {
          const raw = toRawIdx(targetPg);
          if (raw > 0 && raw < lastSpreadRaw && !isMobile) {
            deskRef.current?.classList.add('is-open');
          }
          pf.flip(raw);
        }
      });
    });

    const syncFromRaw = (rawIdx) => {
      const uPg = toUserPage(rawIdx);
      setUserPage(uPg);
      setPageInputValue(String(uPg));
      updateDesk(rawIdx);
      const pgInfo = realPages[uPg - 1];
      const label =
        uPg === 1
          ? 'Sampul Depan'
          : uPg === realCount
          ? 'Sampul Belakang'
          : `Hal. ${uPg} • ${pgInfo?.title || ''}`;
      onPageStateChange?.(label);
    };

    pf.on('changeState', (e) => {
      if (e.data === 'flipping') {
        const cur = pf.getCurrentPageIndex();
        if (cur <= 0 && !isMobile) deskRef.current?.classList.add('is-open');
      } else if (e.data === 'read') {
        updateDesk(pf.getCurrentPageIndex());
      }
    });

    pf.on('flip', (e) => {
      playPaperSound(soundRef.current);
      syncFromRaw(e.data);
    });

    syncFromRaw(0);

    // Jump to requested initialPage if deep-linked from search
    if (initialPage && initialPage > 1 && initialPage <= realCount) {
      const raw = toRawIdx(initialPage);
      setTimeout(() => {
        if (raw > 0 && raw < lastSpreadRaw && !isMobile) {
          deskRef.current?.classList.add('is-open');
        }
        pf.flip(raw);
      }, 150);
    }

    return () => {
      try {
        pf.destroy();
      } catch (_) {}
      flipRef.current = null;
      host.innerHTML = '';
    };
  }, [regulation.slug, isMobile, realCount]);

  // Actions
  const flipNext = () => {
    const pf = flipRef.current;
    if (!pf || pf.getCurrentPageIndex() >= lastSpreadRaw) return;
    if (pf.getCurrentPageIndex() <= 0 && !isMobile) deskRef.current?.classList.add('is-open');
    pf.flipNext('bottom');
  };

  const flipPrev = () => {
    const pf = flipRef.current;
    if (!pf || pf.getCurrentPageIndex() <= 0) return;
    pf.flipPrev('bottom');
  };

  const jumpToUserPage = (pgNum) => {
    const pf = flipRef.current;
    if (!pf) return;
    const raw = toRawIdx(pgNum);
    if (raw > 0 && raw < lastSpreadRaw && !isMobile) deskRef.current?.classList.add('is-open');
    pf.flip(raw);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && drawerMode) {
        setDrawerMode(null);
        return;
      }
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') flipNext();
      if (e.key === 'ArrowLeft') flipPrev();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerMode, isMobile, lastSpreadRaw]);

  // Auto-flip timer
  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      const pf = flipRef.current;
      if (!pf || pf.getCurrentPageIndex() >= lastSpreadRaw) {
        setAutoPlay(false);
      } else {
        flipNext();
      }
    }, 2800);
    return () => clearInterval(id);
  }, [autoPlay, lastSpreadRaw, isMobile]);

  const toggleDrawer = (mode) => {
    setDrawerMode((prev) => (prev === mode ? null : mode));
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  const searchHits = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return [];
    return realPages.filter((p) => p.searchStr.toLowerCase().includes(q));
  }, [bookSearch, realPages]);

  const atStart = userPage <= 1;
  const atEnd = userPage >= realCount;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-5 pt-2 pb-6 relative overflow-hidden">
      {/* Hidden static React template of all book pages (cloned once into StPageFlip) */}
      <div ref={templateRef} className="book-page-template hidden" aria-hidden="true">
        {hasGhosts && <div className="book-page ghost-cap" data-density="soft" />}

        {realPages.map((pg) => {
          if (pg.kind === 'front-cover') {
            return (
              <div
                key="front-cover"
                className={`book-page cover-front-page ${coverThemeClass}`}
                data-density="soft"
              >
                <div className="cover-frame">
                  <div className="font-mono text-[9.5px] tracking-[0.2em] text-[#e2b857] uppercase">
                    Lembaran Negara Republik NIRR
                  </div>
                  <div>
                    <div className="w-[82px] h-[82px] rounded-[20px] p-1 bg-gradient-to-br from-[#e2b857]/75 to-sky-400/45 mx-auto mb-3.5">
                      <img
                        src="/logo-nirr.jpg"
                        alt="Lambang NIRR"
                        className="w-full h-full object-cover rounded-[16px] block"
                      />
                    </div>
                    <div className="inline-block font-mono text-[10px] font-bold tracking-[0.14em] text-[#061121] bg-gradient-to-r from-[#e2b857] to-[#f5d887] px-3.5 py-1 rounded-full uppercase">
                      {coverTheme.ribbonText}
                    </div>
                    <h1 className="font-serif text-[23px] font-bold leading-[1.18] text-white mt-2.5 px-1 line-clamp-3">
                      {regulation.title}
                    </h1>
                    <div className="inline-block font-mono text-[11.5px] text-sky-300 mt-2.5 px-3 py-1 border border-sky-400/35 rounded-lg bg-sky-400/10">
                      {regulation.number}
                    </div>
                  </div>
                  <div>
                    <div className="w-[76px] h-[1.5px] bg-gradient-to-r from-transparent via-[#e2b857] to-transparent mx-auto my-2.5" />
                    <div className="text-[10px] text-slate-300 tracking-[0.08em] uppercase">
                      Nusantara Indonesia Roblox Roleplay
                    </div>
                    <div className="mt-2 text-[11px] text-sky-300">
                      Tarik pojok sampul atau klik untuk membuka →
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          if (pg.kind === 'endpaper-front') {
            return (
              <div key="endpaper-front" className="book-page endpaper-page" data-density="soft">
                <div className="h-full w-full border border-[#e2b857]/30 rounded flex flex-col items-center justify-center text-center p-6">
                  <div className="w-[104px] h-[104px] rounded-3xl overflow-hidden opacity-25 mb-4 border border-[#e2b857]/40">
                    <img src="/logo-nirr.jpg" alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="font-serif text-[15px] tracking-[0.08em] text-[#e2b857]/80 uppercase">
                    Arsip Hukum Negara NIRR
                  </div>
                  <div className="font-mono text-[10px] text-slate-400/70 mt-2 tracking-[0.12em]">
                    NUSANTARA INDONESIA ROBLOX ROLEPLAY
                  </div>
                </div>
              </div>
            );
          }

          if (pg.kind === 'muka-surat') {
            return (
              <div key="muka-surat" className="book-page" data-density="soft">
                <div className="paper-inner">
                  <div className="h-full border-2 border-double border-slate-900/25 rounded p-4 flex flex-col items-center justify-center text-center">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-900/20 mb-3">
                      <img src="/logo-nirr.jpg" alt="NIRR" className="w-full h-full object-cover" />
                    </div>
                    <div className="font-sans text-[9.5px] font-bold tracking-[0.16em] text-sky-700 mb-1.5">
                      MUKA SURAT RESMI
                    </div>
                    <div className="font-serif text-[17px] font-bold text-[#0f172a] leading-snug mb-1.5">
                      {regulation.title}
                    </div>
                    <div className="font-serif text-[13px] font-semibold text-slate-700">
                      {regulation.number}
                    </div>
                    <div className="w-20 h-[1.5px] bg-slate-900/35 my-3" />
                    <div className="font-serif text-[12.5px] text-slate-600 leading-relaxed">
                      <strong>Disahkan oleh:</strong>
                      <br />
                      {regulation.enactedBy}
                      <br />
                      <br />
                      <strong>Status &amp; Pengesahan:</strong>
                      <br />
                      {regulation.enactedDate}
                      <br />
                      <br />
                      <em>
                        {regulation.stats?.babCount > 0 ? `${regulation.stats.babCount} BAB • ` : ''}
                        {regulation.stats?.pasalCount > 0
                          ? `${regulation.stats.pasalCount} Pasal • `
                          : ''}
                        {realCount} Halaman Digital
                      </em>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          if (pg.kind === 'toc') {
            return (
              <div key="toc" className="book-page" data-density="soft">
                <div className="paper-inner">
                  <div className="flex justify-between items-center font-sans text-[9px] font-bold tracking-[0.11em] uppercase text-slate-500 pb-2 border-b border-slate-900/15 mb-3">
                    <span className="truncate max-w-[240px]">{regulation.shortNumber}</span>
                    <span>Daftar Isi</span>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="text-center text-[15px] font-bold text-[#0f172a] tracking-wider mb-2">
                      DAFTAR ISI
                    </div>
                    <ul className="space-y-1">
                      {(regulation.toc || []).slice(0, 14).map((entry, idx) => (
                        <li
                          key={idx}
                          data-toc-jump={entry.page}
                          className="flex justify-between items-baseline gap-2 py-1 px-1.5 rounded border-b border-dotted border-slate-900/15 text-[12.5px] text-[#0f172a] hover:bg-sky-500/15 hover:text-sky-800 cursor-pointer"
                        >
                          <span className={`truncate ${entry.level === 0 ? 'font-bold' : ''}`}>
                            {entry.label}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-500 shrink-0">
                            Hal. {entry.page}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {(regulation.toc || []).length > 14 && (
                      <p className="mt-2 text-[11px] italic text-slate-500 text-center">
                        Buka tombol Daftar Isi di toolbar bawah untuk melihat seluruh{' '}
                        {regulation.toc.length} bagian.
                      </p>
                    )}
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-slate-900/10 flex justify-between font-mono text-[10px] text-slate-500">
                    <span>Hal. 4</span>
                    <span>Lembaran Negara NIRR</span>
                  </div>
                </div>
              </div>
            );
          }

          if (pg.kind === 'endpaper-back') {
            return (
              <div
                key="endpaper-back"
                className="book-page endpaper-page endpaper-back"
                data-density="soft"
              >
                <div className="h-full w-full border border-[#e2b857]/30 rounded flex flex-col items-center justify-center text-center p-6">
                  <div className="font-serif text-[15px] tracking-[0.08em] text-[#e2b857]/80 uppercase">
                    Akhir Dokumen Resmi
                  </div>
                  <div className="font-mono text-[10px] text-slate-400/70 mt-2 tracking-[0.12em]">
                    LEMBARAN NEGARA REPUBLIK NIRR • 2026
                  </div>
                </div>
              </div>
            );
          }

          if (pg.kind === 'back-cover') {
            return (
              <div
                key="back-cover"
                className={`book-page cover-back-page ${coverThemeClass}`}
                data-density="soft"
              >
                <div className="cover-frame justify-center gap-3.5">
                  <div className="w-[74px] h-[74px] rounded-[18px] p-1 bg-gradient-to-br from-[#e2b857]/75 to-sky-400/45">
                    <img
                      src="/logo-nirr.jpg"
                      alt="Segel Resmi NIRR"
                      className="w-full h-full object-cover rounded-[14px] block"
                    />
                  </div>
                  <div className="font-serif text-[22px] font-bold text-white">Republik NIRR</div>
                  <div className="font-mono text-[11px] text-sky-300">
                    // Bersatu, Maju, dan Berdaulat
                  </div>
                  <p className="text-[12px] text-slate-400 max-w-[240px] leading-relaxed">
                    Arsip Digital Resmi Kitab Undang-Undang Nusantara Indonesia Roblox Roleplay.
                  </p>
                </div>
              </div>
            );
          }

          // Regular Content Page
          return (
            <div key={`p-${pg.pageNum}`} className="book-page" data-density="soft">
              <div className="paper-inner">
                <div className="flex justify-between items-center gap-2 font-sans text-[8.5px] font-bold tracking-[0.1em] uppercase text-slate-500 pb-2 border-b border-slate-900/15 mb-2.5">
                  <span className="truncate">{pg.sectionTitle || regulation.shortNumber}</span>
                  <span className="shrink-0">{regulation.shortNumber}</span>
                </div>
                <div className="flex-1 overflow-hidden">
                  {pg.isArchiveNote ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-4 text-slate-600">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-900/15 mb-3 opacity-80">
                        <img src="/logo-nirr.jpg" alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="font-bold text-slate-800 text-[14px] mb-2">
                        Catatan Arsip Digital NIRR
                      </div>
                      {renderLegalBlocks(pg.blocks)}
                    </div>
                  ) : (
                    renderLegalBlocks(pg.blocks)
                  )}
                </div>
                <div className="mt-2 pt-1.5 border-t border-slate-900/10 flex justify-between font-mono text-[10px] text-slate-500">
                  <span>{pg.pageNum % 2 === 0 ? `Hal. ${pg.pageNum}` : 'Lembaran Negara NIRR'}</span>
                  <span>{pg.pageNum % 2 === 1 ? `Hal. ${pg.pageNum}` : 'Republik NIRR'}</span>
                </div>
              </div>
            </div>
          );
        })}

        {hasGhosts && <div className="book-page ghost-cap" data-density="soft" />}
      </div>

      {/* Main 3D Stage Row */}
      <div className="flex items-center justify-center gap-5 w-full max-w-[1240px] relative">
        <button
          type="button"
          onClick={flipPrev}
          disabled={atStart}
          aria-label="Halaman Sebelumnya"
          className="hidden md:inline-flex w-12 h-12 rounded-full border border-sky-400/35 bg-[#0b1d37] text-white items-center justify-center cursor-pointer shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-sky-400/20 hover:border-sky-400 hover:scale-105 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed z-20"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="zoom-viewport" style={{ transform: `scale(${zoom})` }}>
          <div className="book-desk" ref={deskRef}>
            <div className="hardcover-board-rim" aria-hidden="true" />
            <div className="paper-stack-left" ref={stackLeftRef} aria-hidden="true" />
            <div className="paper-stack-right" ref={stackRightRef} aria-hidden="true" />
            <div className="closed-thickness-right" aria-hidden="true" />
            {/* Block stray hover/click on the empty ghost half when cover is closed */}
            {!isMobile && atStart && (
              <div
                className="absolute left-0 top-0 bottom-0 w-1/2 z-20 cursor-default"
                aria-hidden="true"
              />
            )}
            {!isMobile && atEnd && (
              <div
                className="absolute right-0 top-0 bottom-0 w-1/2 z-20 cursor-default"
                aria-hidden="true"
              />
            )}
            <div ref={hostRef} />
          </div>
        </div>

        <button
          type="button"
          onClick={flipNext}
          disabled={atEnd}
          aria-label="Halaman Berikutnya"
          className="hidden md:inline-flex w-12 h-12 rounded-full border border-sky-400/35 bg-[#0b1d37] text-white items-center justify-center cursor-pointer shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-sky-400/20 hover:border-sky-400 hover:scale-105 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed z-20"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Floating AnyFlip-Style Interactive Control Dock */}
      <div
        role="toolbar"
        aria-label="Kontrol Buku Interaktif"
        className="mt-4 inline-flex items-center gap-1 sm:gap-1.5 px-3 py-2 rounded-2xl bg-[#0a182e] border border-sky-400/25 shadow-[0_12px_30px_rgba(0,0,0,0.5)] flex-wrap justify-center z-30"
      >
        <button
          type="button"
          onClick={() => jumpToUserPage(1)}
          disabled={atStart}
          title="Sampul Depan"
          aria-label="Sampul Depan"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={flipPrev}
          disabled={atStart}
          title="Halaman Sebelumnya"
          aria-label="Halaman Sebelumnya"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 px-1">
          <input
            id="book-page-input"
            name="bookPage"
            type="number"
            min={1}
            max={realCount}
            value={pageInputValue}
            onChange={(e) => setPageInputValue(e.target.value)}
            onBlur={() => jumpToUserPage(parseInt(pageInputValue, 10) || 1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                jumpToUserPage(parseInt(pageInputValue, 10) || 1);
                e.currentTarget.blur();
              }
            }}
            aria-label="Nomor Halaman"
            className="w-11 py-1 px-1.5 rounded-lg bg-[#061121] border border-sky-400/30 text-white text-center font-mono text-xs focus:outline-none focus:border-sky-400"
          />
          <span>/ {realCount}</span>
        </div>

        <button
          type="button"
          onClick={flipNext}
          disabled={atEnd}
          title="Halaman Berikutnya"
          aria-label="Halaman Berikutnya"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => jumpToUserPage(realCount)}
          disabled={atEnd}
          title="Sampul Belakang"
          aria-label="Sampul Belakang"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-sky-400/20 mx-1" />

        <button
          type="button"
          onClick={() => toggleDrawer('toc')}
          title="Daftar Isi"
          aria-label="Daftar Isi"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            drawerMode === 'toc'
              ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
              : 'text-slate-300 hover:text-white hover:bg-sky-400/15'
          }`}
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => toggleDrawer('thumbs')}
          title="Thumbnail Semua Halaman"
          aria-label="Thumbnail Semua Halaman"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            drawerMode === 'thumbs'
              ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
              : 'text-slate-300 hover:text-white hover:bg-sky-400/15'
          }`}
        >
          <Grid2x2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => toggleDrawer('search')}
          title="Cari Pasal / Kata di Buku"
          aria-label="Cari di Buku"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            drawerMode === 'search'
              ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
              : 'text-slate-300 hover:text-white hover:bg-sky-400/15'
          }`}
        >
          <Search className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-sky-400/20 mx-1" />

        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
          title="Perkecil"
          aria-label="Perkecil"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
          title="Perbesar"
          aria-label="Perbesar"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setAutoPlay((p) => !p)}
          title={autoPlay ? 'Hentikan Auto-Flip' : 'Auto-Flip Otomatis'}
          aria-label="Auto-Flip"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            autoPlay
              ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
              : 'text-slate-300 hover:text-white hover:bg-sky-400/15'
          }`}
        >
          {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          title={soundEnabled ? 'Suara Kertas Aktif' : 'Suara Kertas Mati'}
          aria-label="Suara Kertas"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            soundEnabled
              ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
              : 'text-slate-300 hover:text-white hover:bg-sky-400/15'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          aria-label="Layar Penuh"
          className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      <p className="mt-2.5 text-xs text-slate-400 text-center">
        Tarik pojok halaman dengan mouse/sentuhan untuk membalik kertas, atau pakai tombol panah{' '}
        <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#0f223f] border border-sky-400/25 text-slate-200">
          ←
        </kbd>{' '}
        <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#0f223f] border border-sky-400/25 text-slate-200">
          →
        </kbd>
      </p>

      {/* Side Interactive Drawers (Fixed z-index 9999 & zero horizontal overflow) */}
      <div
        className={`drawer-overlay ${drawerMode ? 'open' : ''}`}
        onClick={() => setDrawerMode(null)}
      />
      <aside className={`drawer-panel ${drawerMode ? 'open' : ''}`} aria-hidden={!drawerMode}>
        <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between shrink-0">
          <h3 className="text-[15px] font-bold text-white truncate">
            {drawerMode === 'toc' && `Daftar Isi — ${regulation.shortNumber}`}
            {drawerMode === 'thumbs' && 'Thumbnail Semua Halaman'}
            {drawerMode === 'search' && 'Cari Pasal / Kata di Buku'}
          </h3>
          <button
            type="button"
            onClick={() => setDrawerMode(null)}
            aria-label="Tutup Panel"
            className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-sky-400/15 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="drawer-body">
          {drawerMode === 'toc' && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  jumpToUserPage(1);
                  setDrawerMode(null);
                }}
                className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-sky-400/15 bg-[#0f223f] hover:bg-sky-400/15 hover:border-sky-400/45 text-[13px] font-semibold text-slate-100 text-left cursor-pointer transition-colors"
              >
                <span className="truncate">Sampul Depan</span>
                <span className="font-mono text-[11px] text-sky-300 shrink-0">Hal. 1</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  jumpToUserPage(3);
                  setDrawerMode(null);
                }}
                className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-sky-400/15 bg-[#0f223f] hover:bg-sky-400/15 hover:border-sky-400/45 text-[13px] font-semibold text-slate-100 text-left cursor-pointer transition-colors"
              >
                <span className="truncate">Muka Surat Resmi</span>
                <span className="font-mono text-[11px] text-sky-300 shrink-0">Hal. 3</span>
              </button>
              {(regulation.toc || []).map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    jumpToUserPage(item.page);
                    setDrawerMode(null);
                  }}
                  className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-sky-400/15 bg-[#0f223f] hover:bg-sky-400/15 hover:border-sky-400/45 text-[13px] font-semibold text-slate-100 text-left cursor-pointer transition-colors"
                >
                  <span className="truncate">{item.label}</span>
                  <span className="font-mono text-[11px] text-sky-300 shrink-0">
                    Hal. {item.page}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  jumpToUserPage(realCount);
                  setDrawerMode(null);
                }}
                className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-sky-400/15 bg-[#0f223f] hover:bg-sky-400/15 hover:border-sky-400/45 text-[13px] font-semibold text-slate-100 text-left cursor-pointer transition-colors"
              >
                <span className="truncate">Sampul Belakang</span>
                <span className="font-mono text-[11px] text-sky-300 shrink-0">
                  Hal. {realCount}
                </span>
              </button>
            </div>
          )}

          {drawerMode === 'thumbs' && (
            <div className="thumb-grid">
              {realPages.map((pg) => {
                const isCurrent = pg.pageNum === userPage;
                return (
                  <button
                    key={pg.pageNum}
                    type="button"
                    onClick={() => {
                      jumpToUserPage(pg.pageNum);
                      setDrawerMode(null);
                    }}
                    className={`min-w-0 w-full overflow-hidden p-2 rounded-xl border bg-[#0d1f3a] hover:bg-[#122a4d] hover:-translate-y-0.5 text-center cursor-pointer transition-all ${
                      isCurrent
                        ? 'border-sky-400 ring-1 ring-sky-400'
                        : 'border-sky-400/20 hover:border-sky-400/60'
                    }`}
                  >
                    {(pg.kind === 'front-cover' || pg.kind === 'back-cover') && (
                      <div
                        className="w-full h-[146px] rounded-[5px] mb-2 p-2 border border-[#e2b857]/60 flex flex-col items-center justify-center"
                        style={{ background: coverTheme.gradient }}
                      >
                        <div className="w-full h-full border border-[#e2b857]/45 rounded-[3px] p-1.5 flex flex-col items-center justify-between">
                          <img
                            src="/logo-nirr.jpg"
                            alt="NIRR"
                            className="w-8 h-8 rounded-lg object-cover border border-[#e2b857]/60"
                          />
                          <span className="font-mono text-[6.5px] font-bold text-[#061121] bg-[#e2b857] px-1.5 py-[1px] rounded-full uppercase">
                            {coverTheme.ribbonText}
                          </span>
                          <div className="font-serif text-[10px] font-bold text-white leading-tight line-clamp-2">
                            {pg.kind === 'front-cover' ? regulation.shortNumber : 'Republik NIRR'}
                          </div>
                          <div className="font-mono text-[7px] text-sky-300 truncate w-full">
                            {pg.kind === 'front-cover' ? 'Sampul Depan' : 'Sampul Belakang'}
                          </div>
                        </div>
                      </div>
                    )}

                    {(pg.kind === 'endpaper-front' || pg.kind === 'endpaper-back') && (
                      <div className="w-full h-[146px] rounded-[5px] mb-2 p-2 bg-gradient-to-br from-[#0b203f] to-[#07152b] border border-[#e2b857]/35 flex flex-col items-center justify-center gap-2">
                        <img
                          src="/logo-nirr.jpg"
                          alt=""
                          className="w-8 h-8 rounded-lg object-cover opacity-30"
                        />
                        <div className="font-serif text-[9.5px] text-[#e2b857]/80 uppercase tracking-wider">
                          Arsip Negara NIRR
                        </div>
                      </div>
                    )}

                    {(pg.kind === 'muka-surat' || pg.kind === 'toc' || pg.kind === 'content') && (
                      <div className="w-full h-[146px] rounded-[5px] mb-2 p-2 bg-[#faf6ec] text-[#0f172a] border border-slate-900/15 flex flex-col text-left overflow-hidden">
                        <div className="font-serif text-[9.5px] font-bold text-sky-800 border-b border-slate-900/10 pb-1 mb-1.5 text-center truncate">
                          {pg.title}
                        </div>
                        <div className="font-serif text-[8px] leading-[1.35] text-slate-700 break-words line-clamp-6">
                          {pg.searchStr.slice(0, 150)}
                        </div>
                      </div>
                    )}

                    <div className="font-mono text-[11px] font-semibold text-slate-200">
                      Hal. {pg.pageNum}
                    </div>
                    <div className="text-[10.5px] text-slate-400 truncate mt-0.5">{pg.title}</div>
                  </button>
                );
              })}
            </div>
          )}

          {drawerMode === 'search' && (
            <div>
              <input
                id="inbook-search"
                name="inBookSearch"
                type="search"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Ketik kata kunci: korupsi, sidang, pasal 5..."
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#061121] border border-sky-400/30 text-white text-sm mb-3.5 focus:outline-none focus:border-sky-400"
              />
              {!bookSearch.trim() ? (
                <p className="text-[13px] text-slate-400">
                  Ketik kata kunci untuk mencari di seluruh {realCount} halaman buku ini.
                </p>
              ) : searchHits.length === 0 ? (
                <p className="text-[13px] text-slate-400">
                  Tidak ditemukan kecocokan untuk &ldquo;{bookSearch}&rdquo;.
                </p>
              ) : (
                <div className="space-y-2">
                  {searchHits.map((hit) => (
                    <button
                      key={hit.pageNum}
                      type="button"
                      onClick={() => {
                        jumpToUserPage(hit.pageNum);
                        setDrawerMode(null);
                      }}
                      className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-sky-400/15 bg-[#0f223f] hover:bg-sky-400/15 hover:border-sky-400/45 text-[13px] font-semibold text-slate-100 text-left cursor-pointer transition-colors"
                    >
                      <span className="truncate">{hit.title}</span>
                      <span className="font-mono text-[11px] text-sky-300 shrink-0">
                        Hal. {hit.pageNum}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
