import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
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
      const duration = 0.15;
      const size = Math.floor(sharedAudioCtx.sampleRate * duration);
      cachedFlipBuffer = sharedAudioCtx.createBuffer(1, size, sharedAudioCtx.sampleRate);
      const data = cachedFlipBuffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        const t = i / size;
        const env = Math.sin(t * Math.PI) * (1 - 0.35 * t);
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
    }
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
    const src = sharedAudioCtx.createBufferSource();
    src.buffer = cachedFlipBuffer;
    const filter = sharedAudioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, sharedAudioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(440, sharedAudioCtx.currentTime + 0.14);
    filter.Q.value = 1.0;
    const gain = sharedAudioCtx.createGain();
    gain.gain.setValueAtTime(0.26, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.008, sharedAudioCtx.currentTime + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    src.start();
  } catch (_) {}
}

function renderLegalBlocks(blocks = []) {
  return blocks.map((b, idx) => {
    if (b.type === 'bab') {
      return (
        <div key={idx} className="text-center mt-2 mb-1.5 border-y border-[#5c4327]/25 py-1">
          <div className="font-['Cormorant_Garamond',Georgia,serif] text-[16px] font-bold text-[#24160c] tracking-[0.08em]">
            {b.text}
          </div>
          {b.subtitle && (
            <div className="text-[11.5px] font-bold text-[#6e2412] uppercase tracking-wide leading-snug">
              {b.subtitle}
            </div>
          )}
        </div>
      );
    }
    if (b.type === 'pasal') {
      return (
        <div key={idx} className="text-[13px] font-bold text-[#24160c] mt-2 mb-0.5 leading-snug">
          {b.text}
        </div>
      );
    }
    if (b.type === 'signature') {
      return (
        <div
          key={idx}
          className="text-center font-semibold text-[#2b1b0e] text-[12px] tracking-wide leading-snug mt-1"
        >
          {b.text}
        </div>
      );
    }
    if (b.type === 'item') {
      return (
        <p key={idx} className="text-[12.8px] leading-[1.45] text-[#342214] text-justify pl-2.5 mb-1">
          {b.text}
        </p>
      );
    }
    return (
      <p key={idx} className="text-[13px] leading-[1.48] text-[#342214] text-justify mb-1.5">
        {b.text}
      </p>
    );
  });
}

// Memoized hidden template so page flips NEVER trigger React reconciliation of heavy pages!
const BookPagesTemplate = memo(function BookPagesTemplate({
  templateRef,
  hasGhosts,
  realPages,
  realCount,
  regulation,
  isMobile
}) {
  return (
    <div ref={templateRef} className="book-page-template hidden" aria-hidden="true">
      {hasGhosts && <div className="book-page ghost-cap" data-density="soft" />}

      {realPages.map((pg) => {
        if (pg.kind === 'front-cover') {
          return (
            <div
              key="front-cover"
              className="book-page cover-front-page cover-theme-classic"
              data-density="soft"
            >
              <div className="cover-surface front cover-theme-classic">
                <div className="cover-frame">
                  <div className="font-mono text-[9px] tracking-[0.22em] text-[#d4af63] uppercase">
                    Kitab Peraturan Resmi
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] rounded-[18px] p-1 bg-gradient-to-br from-[#d4af63]/80 via-[#9d7536]/60 to-[#5c3e18]/75 mx-auto mb-4 shadow-[0_6px_18px_rgba(0,0,0,0.5)]">
                      <img
                        src="/logo-nirr.jpg"
                        alt="Lambang NIRR"
                        className="w-full h-full object-cover rounded-[14px] block sepia-[.18]"
                      />
                    </div>
                    <div className="w-[54px] h-[1px] bg-gradient-to-r from-transparent via-[#d4af63] to-transparent mb-3" />
                    <h1 className="font-['Cormorant_Garamond',Georgia,serif] text-[30px] sm:text-[34px] font-bold tracking-[0.07em] leading-[1.08] text-[#f4e2b8] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                      RULES NUSANTARA
                    </h1>
                    <div className="w-[54px] h-[1px] bg-gradient-to-r from-transparent via-[#d4af63] to-transparent mt-3" />
                  </div>

                  <div>
                    <div className="text-[9.5px] text-[#e5cfa0] tracking-[0.14em] uppercase font-semibold">
                      Nusantara Indonesia Roblox Roleplay
                    </div>
                    <div className="mt-2 text-[10.5px] text-[#d4af63]/85 italic font-serif">
                      {isMobile
                        ? 'Geser atau ketuk untuk membuka →'
                        : 'Tarik pojok sampul atau klik untuk membuka →'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (pg.kind === 'endpaper-front') {
          return (
            <div key="endpaper-front" className="book-page endpaper-page" data-density="soft">
              <div className="h-full w-full border border-[#d4af63]/35 rounded flex flex-col items-center justify-center text-center p-6">
                <div className="w-[96px] h-[96px] rounded-3xl overflow-hidden opacity-25 mb-4 border border-[#d4af63]/45">
                  <img src="/logo-nirr.jpg" alt="" className="w-full h-full object-cover sepia-[.4]" />
                </div>
                <div className="font-['Cormorant_Garamond',Georgia,serif] text-[17px] font-bold tracking-[0.12em] text-[#d4af63]/85 uppercase">
                  Rules Nusantara
                </div>
                <div className="font-mono text-[9.5px] text-[#b79c68]/75 mt-2 tracking-[0.14em]">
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
                <div className="h-full border-2 border-double border-[#5a4124]/40 rounded p-4 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border border-[#5a4124]/35 mb-3">
                    <img src="/logo-nirr.jpg" alt="NIRR" className="w-full h-full object-cover sepia-[.25]" />
                  </div>
                  <div className="font-sans text-[9px] font-bold tracking-[0.18em] text-[#6e2412] mb-1.5 uppercase">
                    Lembar Judul Resmi
                  </div>
                  <div className="font-['Cormorant_Garamond',Georgia,serif] text-[22px] sm:text-[24px] font-bold text-[#24160c] tracking-wide leading-tight mb-1">
                    RULES NUSANTARA
                  </div>
                  <div className="font-serif text-[12.5px] font-semibold text-[#4a341f]">
                    Nusantara Indonesia Roblox Roleplay (NIRR)
                  </div>
                  <div className="w-24 h-[1.5px] bg-[#5a4124]/40 my-3" />
                  <div className="font-serif text-[12px] text-[#3d2917] leading-relaxed">
                    <strong>Ditetapkan oleh:</strong>
                    <br />
                    {regulation.enactedBy}
                    <br />
                    <br />
                    <strong>Edisi Resmi:</strong>
                    <br />
                    {regulation.enactedDate}
                    <br />
                    <br />
                    <em>
                      {regulation.stats?.babCount || 15} BAB •{' '}
                      {regulation.stats?.pasalCount || 23} Pasal • {realCount} Halaman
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
                <div className="flex justify-between items-center font-sans text-[8.5px] font-bold tracking-[0.12em] uppercase text-[#664e36] pb-1.5 border-b border-[#5a4124]/25 mb-2">
                  <span>Rules Nusantara</span>
                  <span>Daftar Isi</span>
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="font-['Cormorant_Garamond',Georgia,serif] text-center text-[16px] font-bold text-[#24160c] tracking-[0.1em] mb-1.5 uppercase">
                    Daftar Isi
                  </div>
                  <ul className="space-y-[2px]">
                    {(regulation.toc || []).map((entry, idx) => (
                      <li
                        key={idx}
                        data-toc-jump={isMobile ? entry.page - 1 : entry.page}
                        className="flex justify-between items-baseline gap-2 py-[2.5px] px-1 rounded border-b border-dotted border-[#5a4124]/22 text-[11px] sm:text-[11.5px] text-[#2c1c0f] hover:bg-[#8c6b3f]/15 hover:text-[#6e2412] cursor-pointer"
                      >
                        <span className="truncate font-medium">{entry.label}</span>
                        <span className="font-mono text-[9.5px] text-[#5e462d] shrink-0">
                          Hal. {isMobile ? entry.page - 1 : entry.page}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[#5a4124]/18 flex justify-between font-mono text-[9.5px] text-[#664e36]">
                  <span>Hal. {pg.pageNum}</span>
                  <span>Kitab Rules NIRR</span>
                </div>
              </div>
            </div>
          );
        }

        if (pg.kind === 'endpaper-back') {
          return (
            <div key="endpaper-back" className="book-page endpaper-page" data-density="soft">
              <div className="h-full w-full border border-[#d4af63]/35 rounded flex flex-col items-center justify-center text-center p-6">
                <div className="font-['Cormorant_Garamond',Georgia,serif] text-[16px] font-bold tracking-[0.1em] text-[#d4af63]/85 uppercase">
                  Akhir Kitab Peraturan
                </div>
                <div className="font-mono text-[9.5px] text-[#b79c68]/75 mt-2 tracking-[0.12em]">
                  RULES NUSANTARA • NIRR
                </div>
              </div>
            </div>
          );
        }

        if (pg.kind === 'back-cover') {
          return (
            <div
              key="back-cover"
              className="book-page cover-back-page cover-theme-classic"
              data-density="soft"
            >
              <div className="cover-surface back cover-theme-classic">
                <div className="cover-frame justify-center gap-4">
                  <div className="w-[70px] h-[70px] rounded-[16px] p-1 bg-gradient-to-br from-[#d4af63]/80 to-[#6e4c1d]/65">
                    <img
                      src="/logo-nirr.jpg"
                      alt="Segel Resmi NIRR"
                      className="w-full h-full object-cover rounded-[12px] block sepia-[.18]"
                    />
                  </div>
                  <div className="font-['Cormorant_Garamond',Georgia,serif] text-[24px] font-bold tracking-[0.06em] text-[#f4e2b8] uppercase">
                    RULES NUSANTARA
                  </div>
                  <div className="font-mono text-[10.5px] text-[#d4af63] tracking-wider">
                    // Menjaga Persatuan &amp; Ketertiban
                  </div>
                  <p className="text-[11.5px] text-[#d9c49e]/85 max-w-[230px] leading-relaxed font-serif italic">
                    Kitab Peraturan Resmi Nusantara Indonesia Roblox Roleplay (NIRR).
                  </p>
                </div>
              </div>
            </div>
          );
        }

        return (
          <div key={`p-${pg.pageNum}`} className="book-page" data-density="soft">
            <div className="paper-inner">
              <div className="flex justify-between items-center gap-2 font-sans text-[8.5px] font-bold tracking-[0.11em] uppercase text-[#664e36] pb-1.5 border-b border-[#5a4124]/25 mb-2">
                <span className="truncate">{pg.sectionTitle || 'Rules Nusantara'}</span>
                <span className="shrink-0">NIRR</span>
              </div>
              <div className="flex-1 overflow-hidden">
                {pg.isArchiveNote ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-3 text-[#3d2917]">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#5a4124]/30 mb-3 opacity-80">
                      <img src="/logo-nirr.jpg" alt="" className="w-full h-full object-cover sepia-[.25]" />
                    </div>
                    <div className="font-['Cormorant_Garamond',Georgia,serif] font-bold text-[#24160c] text-[16px] uppercase tracking-wider mb-2">
                      Catatan Arsip Klasik
                    </div>
                    {renderLegalBlocks(pg.blocks)}
                  </div>
                ) : (
                  renderLegalBlocks(pg.blocks)
                )}
              </div>
              <div className="mt-1.5 pt-1.5 border-t border-[#5a4124]/18 flex justify-between font-mono text-[9.5px] text-[#664e36]">
                <span>{pg.pageNum % 2 === 0 ? `Hal. ${pg.pageNum}` : 'Rules Nusantara'}</span>
                <span>{pg.pageNum % 2 === 1 ? `Hal. ${pg.pageNum}` : 'Republik NIRR'}</span>
              </div>
            </div>
          </div>
        );
      })}

      {hasGhosts && <div className="book-page ghost-cap" data-density="soft" />}
    </div>
  );
});

function getViewportDims() {
  if (typeof window === 'undefined') return { isMobile: false, pageW: 425, pageH: 570 };
  const vw = window.innerWidth;
  const isMobile = vw < 900;
  if (!isMobile) return { isMobile: false, pageW: 425, pageH: 570 };
  const pageW = Math.max(296, Math.min(360, vw - 28));
  const pageH = Math.max(430, Math.min(500, Math.round(pageW * 1.38)));
  return { isMobile: true, pageW, pageH };
}

export default function FlipBookViewer({ regulation, initialPage = 1, onPageStateChange }) {
  const templateRef = useRef(null);
  const hostRef = useRef(null);
  const flipRef = useRef(null);
  const deskRef = useRef(null);
  const stackLeftRef = useRef(null);
  const stackRightRef = useRef(null);
  const soundRef = useRef(true);

  const [dims, setDims] = useState(getViewportDims);
  const { isMobile, pageW, pageH } = dims;

  const [userPage, setUserPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawerMode, setDrawerMode] = useState(null);
  const [bookSearch, setBookSearch] = useState('');
  const [pageInputValue, setPageInputValue] = useState('1');

  // On Mobile single-page portrait mode, skip decorative endpapers so flipping Cover opens directly to Lembar Judul Resmi!
  const realPages = useMemo(() => {
    const list = [
      {
        kind: 'front-cover',
        pageNum: 1,
        title: 'Sampul Depan',
        searchStr: 'RULES NUSANTARA Nusantara Indonesia Roblox Roleplay'
      }
    ];

    if (!isMobile) {
      list.push({
        kind: 'endpaper-front',
        pageNum: 2,
        title: 'Sampul Dalam',
        searchStr: 'Rules Nusantara NIRR'
      });
    }

    list.push({
      kind: 'muka-surat',
      pageNum: list.length + 1,
      title: 'Lembar Judul Resmi',
      searchStr: `${regulation.title} ${regulation.enactedBy} ${regulation.enactedDate}`
    });

    list.push({
      kind: 'toc',
      pageNum: list.length + 1,
      title: 'Daftar Isi',
      searchStr: (regulation.toc || []).map((t) => t.label).join(' ')
    });

    for (const pg of regulation.pages || []) {
      list.push({
        kind: 'content',
        pageNum: list.length + 1,
        title: pg.sectionTitle || `Halaman ${list.length + 1}`,
        sectionTitle: pg.sectionTitle,
        isArchiveNote: pg.isArchiveNote,
        blocks: pg.blocks || [],
        searchStr: (pg.blocks || [])
          .map((b) => [b.text, b.subtitle].filter(Boolean).join(' '))
          .join(' ')
      });
    }

    if (!isMobile) {
      list.push({
        kind: 'endpaper-back',
        pageNum: list.length + 1,
        title: 'Sampul Dalam Belakang',
        searchStr: 'Akhir Kitab Peraturan'
      });
    }

    list.push({
      kind: 'back-cover',
      pageNum: list.length + 1,
      title: 'Sampul Belakang',
      searchStr: 'Menjaga Persatuan dan Ketertiban'
    });

    return list;
  }, [regulation, isMobile]);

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
    let timer = null;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setDims(getViewportDims()), 180);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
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

  useEffect(() => {
    const host = hostRef.current;
    const tpl = templateRef.current;
    if (!host || !tpl) return;

    const templateNodes = Array.from(tpl.children).map((node) => node.cloneNode(true));
    host.innerHTML = '';
    const bookRoot = document.createElement('div');
    bookRoot.className = 'flipbook-container';
    templateNodes.forEach((n) => bookRoot.appendChild(n));
    host.appendChild(bookRoot);

    const pf = new PageFlip(bookRoot, {
      width: pageW,
      height: pageH,
      size: 'fixed',
      minWidth: 280,
      maxWidth: 500,
      minHeight: 400,
      maxHeight: 660,
      drawShadow: true,
      flippingTime: 480,
      usePortrait: isMobile,
      startZIndex: 0,
      autoSize: false,
      maxShadowOpacity: 0.36,
      showCover: false,
      useMouseEvents: true,
      mobileScrollSupport: false,
      showPageCorners: true,
      swipeDistance: 18,
      clickEventForward: false
    });

    pf.loadFromHTML(bookRoot.querySelectorAll('.book-page'));
    flipRef.current = pf;

    // Unify Mobile touch physics & PC mouse physics + never abort an active flip animation:
    const ui = pf.getUI?.();
    if (ui && typeof ui.removeHandlers === 'function' && typeof ui.setHandlers === 'function') {
      ui.removeHandlers();
      const origMouseDown = ui.onMouseDown;
      ui.onMouseDown = (t) => {
        if (pf.getState() === 'flipping') return;
        origMouseDown(t);
      };

      if (isMobile) {
        ui.swipeTimeout = 0;
        let holdStartMs = 0;

        ui.onTouchStart = (t) => {
          if (pf.getState() === 'flipping') return;
          if (ui.checkTarget(t.target) && t.changedTouches.length > 0) {
            const e = t.changedTouches[0];
            const pos = ui.getMousePos(e.clientX, e.clientY);
            holdStartMs = Date.now();
            ui.touchPoint = { point: pos, time: holdStartMs };
            pf.startUserTouch(pos); // Synchronous 0ms fold — identical to PC cursor!
            if (!pf.getSettings().mobileScrollSupport && t.cancelable) {
              t.preventDefault();
            }
          }
        };

        ui.onTouchEnd = (t) => {
          if (t.changedTouches.length > 0) {
            const e = t.changedTouches[0];
            const pos = ui.getMousePos(e.clientX, e.clientY);
            const heldMs = Date.now() - holdStartMs;
            ui.touchPoint = null;
            // If user held the paper without moving (>220ms), cancel accidental tap-flip on release!
            const cancelTapFlip = !pf.isUserMove && heldMs > 220;
            pf.userStop(pos, cancelTapFlip);
          }
        };
      }
      ui.setHandlers();
    }

    if (isMobile) {
      const ctrl = pf.getFlipController?.();
      if (ctrl && typeof ctrl.stopMove === 'function') {
        const origStopMove = ctrl.stopMove.bind(ctrl);
        ctrl.stopMove = function patchedPortraitStopMove() {
          const calc = this.getCalculation?.();
          if (!calc) return origStopMove();
          const pos = calc.getPosition();
          const rect = this.getBoundsRect();
          const yTarget = calc.getCorner() === 'bottom' ? rect.height : 0;
          if (pos.x <= rect.pageWidth * 0.55) {
            this.animateFlippingTo(pos, { x: -rect.pageWidth, y: yTarget }, true);
          } else {
            this.animateFlippingTo(pos, { x: rect.pageWidth, y: yTarget }, false);
          }
        };
      }
    }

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
      updateDesk(rawIdx);
      requestAnimationFrame(() => {
        setUserPage(uPg);
        setPageInputValue(String(uPg));
        const pgInfo = realPages[uPg - 1];
        const label =
          uPg === 1
            ? 'Sampul Depan'
            : uPg === realCount
            ? 'Sampul Belakang'
            : `Hal. ${uPg} • ${pgInfo?.title || ''}`;
        onPageStateChange?.(label);
      });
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

    if (initialPage && initialPage > 1 && initialPage <= realCount) {
      const targetPg = isMobile ? Math.max(1, initialPage - 1) : initialPage;
      const raw = toRawIdx(targetPg);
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
  }, [regulation.slug, isMobile, pageW, pageH, realCount]);

  const flipNext = () => {
    const pf = flipRef.current;
    if (!pf || pf.getState() !== 'read' || pf.getCurrentPageIndex() >= lastSpreadRaw) return;
    if (pf.getCurrentPageIndex() <= 0 && !isMobile) deskRef.current?.classList.add('is-open');
    pf.flipNext('bottom');
  };

  const flipPrev = () => {
    const pf = flipRef.current;
    if (!pf || pf.getState() !== 'read' || pf.getCurrentPageIndex() <= 0) return;
    pf.flipPrev('bottom');
  };

  const jumpToUserPage = (pgNum) => {
    const pf = flipRef.current;
    if (!pf) return;
    const raw = toRawIdx(pgNum);
    if (raw > 0 && raw < lastSpreadRaw && !isMobile) deskRef.current?.classList.add('is-open');
    pf.flip(raw);
  };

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

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      const pf = flipRef.current;
      if (!pf || pf.getCurrentPageIndex() >= lastSpreadRaw) setAutoPlay(false);
      else flipNext();
    }, 2800);
    return () => clearInterval(id);
  }, [autoPlay, lastSpreadRaw, isMobile]);

  const toggleDrawer = (mode) => setDrawerMode((prev) => (prev === mode ? null : mode));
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
    <div className="flex-1 flex flex-col items-center justify-center px-2.5 sm:px-5 pt-1 pb-6 relative overflow-hidden">
      <BookPagesTemplate
        templateRef={templateRef}
        hasGhosts={hasGhosts}
        realPages={realPages}
        realCount={realCount}
        regulation={regulation}
        isMobile={isMobile}
      />

      {/* Main 3D Stage Row */}
      <div className="flex items-center justify-center gap-5 w-full max-w-[1240px] relative">
        <button
          type="button"
          onClick={flipPrev}
          disabled={atStart}
          aria-label="Halaman Sebelumnya"
          className="hidden md:inline-flex w-12 h-12 rounded-full border border-[#d4af63]/38 bg-[#1a120c] text-[#f4e2b8] items-center justify-center cursor-pointer shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-[#2a1c12] hover:border-[#d4af63] hover:scale-105 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed z-20"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="zoom-viewport" style={{ transform: `scale(${zoom})` }}>
          <div className="book-desk" ref={deskRef}>
            <div className="hardcover-board-rim" aria-hidden="true" />
            <div className="paper-stack-left" ref={stackLeftRef} aria-hidden="true" />
            <div className="paper-stack-right" ref={stackRightRef} aria-hidden="true" />
            <div className="closed-thickness-right" aria-hidden="true" />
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
          className="hidden md:inline-flex w-12 h-12 rounded-full border border-[#d4af63]/38 bg-[#1a120c] text-[#f4e2b8] items-center justify-center cursor-pointer shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-[#2a1c12] hover:border-[#d4af63] hover:scale-105 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed z-20"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Dedicated Touch-Friendly Mobile Prev / Next Controls */}
      <div className="md:hidden w-full max-w-[360px] mt-3 grid grid-cols-2 gap-2.5 px-1">
        <button
          type="button"
          onClick={flipPrev}
          disabled={atStart}
          className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#1c130d] border border-[#d4af63]/35 text-[#f4e2b8] text-sm font-semibold active:scale-95 transition-transform disabled:opacity-35"
        >
          <ChevronLeft className="w-4 h-4" />
          Sebelumnya
        </button>
        <button
          type="button"
          onClick={flipNext}
          disabled={atEnd}
          className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#e5c57a] to-[#cfa34e] text-[#1c1007] text-sm font-bold active:scale-95 transition-transform disabled:opacity-35"
        >
          Berikutnya
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Floating AnyFlip-Style Interactive Control Dock */}
      <div
        role="toolbar"
        aria-label="Kontrol Buku Interaktif"
        className="mt-3 md:mt-4 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-[#150f0b] border border-[#d4af63]/30 shadow-[0_12px_30px_rgba(0,0,0,0.5)] flex-wrap justify-center z-30 max-w-full"
      >
        <button
          type="button"
          onClick={() => jumpToUserPage(1)}
          disabled={atStart}
          title="Sampul Depan"
          aria-label="Sampul Depan"
          className="w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={flipPrev}
          disabled={atStart}
          title="Halaman Sebelumnya"
          aria-label="Halaman Sebelumnya"
          className="hidden md:inline-flex w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-amber-200/70 px-1">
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
            className="w-11 py-1 px-1.5 rounded-lg bg-[#0d0805] border border-[#d4af63]/35 text-[#f4e2b8] text-center font-mono text-xs focus:outline-none focus:border-[#d4af63]"
          />
          <span>/ {realCount}</span>
        </div>

        <button
          type="button"
          onClick={flipNext}
          disabled={atEnd}
          title="Halaman Berikutnya"
          aria-label="Halaman Berikutnya"
          className="hidden md:inline-flex w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => jumpToUserPage(realCount)}
          disabled={atEnd}
          title="Sampul Belakang"
          aria-label="Sampul Belakang"
          className="w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-[#d4af63]/22 mx-0.5 sm:mx-1" />

        <button
          type="button"
          onClick={() => toggleDrawer('toc')}
          title="Daftar Isi"
          aria-label="Daftar Isi"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
            drawerMode === 'toc'
              ? 'bg-[#d4af63]/25 text-[#f4e2b8] border border-[#d4af63]/55'
              : 'text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15'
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
              ? 'bg-[#d4af63]/25 text-[#f4e2b8] border border-[#d4af63]/55'
              : 'text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15'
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
              ? 'bg-[#d4af63]/25 text-[#f4e2b8] border border-[#d4af63]/55'
              : 'text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15'
          }`}
        >
          <Search className="w-4 h-4" />
        </button>

        <div className="hidden sm:block w-px h-5 bg-[#d4af63]/22 mx-1" />

        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
          title="Perkecil"
          aria-label="Perkecil"
          className="hidden sm:inline-flex w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 items-center justify-center cursor-pointer transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
          title="Perbesar"
          aria-label="Perbesar"
          className="hidden sm:inline-flex w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 items-center justify-center cursor-pointer transition-colors"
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
              ? 'bg-[#d4af63]/25 text-[#f4e2b8] border border-[#d4af63]/55'
              : 'text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15'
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
              ? 'bg-[#d4af63]/25 text-[#f4e2b8] border border-[#d4af63]/55'
              : 'text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          aria-label="Layar Penuh"
          className="hidden sm:inline-flex w-9 h-9 rounded-lg text-amber-100/75 hover:text-[#f4e2b8] hover:bg-[#d4af63]/15 items-center justify-center cursor-pointer transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      <p className="hidden md:block mt-2.5 text-xs text-amber-100/60 text-center">
        Tarik pojok halaman dengan mouse untuk membalik kertas, atau pakai tombol panah{' '}
        <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#1a120c] border border-[#d4af63]/30 text-[#f4e2b8]">
          ←
        </kbd>{' '}
        <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#1a120c] border border-[#d4af63]/30 text-[#f4e2b8]">
          →
        </kbd>
      </p>

      {/* Side Interactive Drawers */}
      <div
        className={`drawer-overlay ${drawerMode ? 'open' : ''}`}
        onClick={() => setDrawerMode(null)}
      />
      <aside className={`drawer-panel ${drawerMode ? 'open' : ''}`} aria-hidden={!drawerMode}>
        <div className="px-5 py-4 border-b border-[#d4af63]/20 flex items-center justify-between shrink-0">
          <h3 className="text-[15px] font-bold text-[#f4e2b8] truncate">
            {drawerMode === 'toc' && 'Daftar Isi — Rules Nusantara'}
            {drawerMode === 'thumbs' && 'Thumbnail Semua Halaman'}
            {drawerMode === 'search' && 'Cari Aturan di Buku'}
          </h3>
          <button
            type="button"
            onClick={() => setDrawerMode(null)}
            aria-label="Tutup Panel"
            className="w-8 h-8 rounded-lg text-amber-100/75 hover:text-white hover:bg-[#d4af63]/18 inline-flex items-center justify-center cursor-pointer"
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
                className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-[#d4af63]/20 bg-[#1d140e] hover:bg-[#d4af63]/18 hover:border-[#d4af63]/50 text-[13px] font-semibold text-amber-50 text-left cursor-pointer transition-colors"
              >
                <span className="truncate">Sampul Depan — RULES NUSANTARA</span>
                <span className="font-mono text-[11px] text-[#d4af63] shrink-0">Hal. 1</span>
              </button>
              {(regulation.toc || []).map((item, idx) => {
                const target = isMobile ? Math.max(2, item.page - 1) : item.page;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      jumpToUserPage(target);
                      setDrawerMode(null);
                    }}
                    className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-[#d4af63]/20 bg-[#1d140e] hover:bg-[#d4af63]/18 hover:border-[#d4af63]/50 text-[13px] font-semibold text-amber-50 text-left cursor-pointer transition-colors"
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="font-mono text-[11px] text-[#d4af63] shrink-0">
                      Hal. {target}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  jumpToUserPage(realCount);
                  setDrawerMode(null);
                }}
                className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-[#d4af63]/20 bg-[#1d140e] hover:bg-[#d4af63]/18 hover:border-[#d4af63]/50 text-[13px] font-semibold text-amber-50 text-left cursor-pointer transition-colors"
              >
                <span className="truncate">Sampul Belakang</span>
                <span className="font-mono text-[11px] text-[#d4af63] shrink-0">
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
                    className={`min-w-0 w-full overflow-hidden p-2 rounded-xl border bg-[#1d140e] hover:bg-[#291c13] hover:-translate-y-0.5 text-center cursor-pointer transition-all ${
                      isCurrent
                        ? 'border-[#d4af63] ring-1 ring-[#d4af63]'
                        : 'border-[#d4af63]/25 hover:border-[#d4af63]/65'
                    }`}
                  >
                    {(pg.kind === 'front-cover' || pg.kind === 'back-cover') && (
                      <div className="w-full h-[146px] rounded-[5px] mb-2 p-2 border border-[#d4af63]/65 flex flex-col items-center justify-center cover-theme-classic">
                        <div className="w-full h-full border border-[#d4af63]/45 rounded-[3px] p-1.5 flex flex-col items-center justify-between">
                          <img
                            src="/logo-nirr.jpg"
                            alt="NIRR"
                            className="w-8 h-8 rounded-lg object-cover border border-[#d4af63]/60 sepia-[.2]"
                          />
                          <div className="font-['Cormorant_Garamond',Georgia,serif] text-[11px] font-bold text-[#f4e2b8] leading-tight uppercase">
                            RULES NUSANTARA
                          </div>
                          <div className="font-mono text-[7px] text-[#d4af63] truncate w-full">
                            {pg.kind === 'front-cover' ? 'Sampul Depan' : 'Sampul Belakang'}
                          </div>
                        </div>
                      </div>
                    )}

                    {(pg.kind === 'endpaper-front' || pg.kind === 'endpaper-back') && (
                      <div className="w-full h-[146px] rounded-[5px] mb-2 p-2 bg-gradient-to-br from-[#2d180d] to-[#190d06] border border-[#d4af63]/35 flex flex-col items-center justify-center gap-2">
                        <img
                          src="/logo-nirr.jpg"
                          alt=""
                          className="w-8 h-8 rounded-lg object-cover opacity-30 sepia-[.4]"
                        />
                        <div className="font-['Cormorant_Garamond',Georgia,serif] text-[10px] text-[#d4af63]/80 uppercase tracking-wider">
                          Rules Nusantara
                        </div>
                      </div>
                    )}

                    {(pg.kind === 'muka-surat' || pg.kind === 'toc' || pg.kind === 'content') && (
                      <div className="w-full h-[146px] rounded-[5px] mb-2 p-2 bg-[#d9c79f] text-[#24160c] border border-[#5a4124]/30 flex flex-col text-left overflow-hidden">
                        <div className="font-serif text-[9.5px] font-bold text-[#6e2412] border-b border-[#5a4124]/25 pb-1 mb-1.5 text-center truncate">
                          {pg.title}
                        </div>
                        <div className="font-serif text-[8px] leading-[1.35] text-[#342214] break-words line-clamp-6">
                          {pg.searchStr.slice(0, 150)}
                        </div>
                      </div>
                    )}

                    <div className="font-mono text-[11px] font-semibold text-[#f4e2b8]">
                      Hal. {pg.pageNum}
                    </div>
                    <div className="text-[10.5px] text-amber-200/70 truncate mt-0.5">{pg.title}</div>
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
                placeholder="Ketik kata kunci: alt account, doxing, sanksi..."
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0805] border border-[#d4af63]/35 text-amber-50 text-sm mb-3.5 focus:outline-none focus:border-[#d4af63]"
              />
              {!bookSearch.trim() ? (
                <p className="text-[13px] text-amber-200/70">
                  Ketik kata kunci untuk mencari di seluruh {realCount} halaman Rules Nusantara.
                </p>
              ) : searchHits.length === 0 ? (
                <p className="text-[13px] text-amber-200/70">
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
                      className="w-full flex justify-between items-center gap-2 px-3 py-2.5 rounded-xl border border-[#d4af63]/20 bg-[#1d140e] hover:bg-[#d4af63]/18 hover:border-[#d4af63]/50 text-[13px] font-semibold text-amber-50 text-left cursor-pointer transition-colors"
                    >
                      <span className="truncate">{hit.title}</span>
                      <span className="font-mono text-[11px] text-[#d4af63] shrink-0">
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
