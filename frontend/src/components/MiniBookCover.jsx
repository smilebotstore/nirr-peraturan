import React from 'react';

export default function MiniBookCover({ title = 'RULES NUSANTARA' }) {
  return (
    <div className="mini-book cover-theme-classic">
      <div className="w-full h-full border border-[#d4af63]/55 rounded-[3px] px-1.5 py-2 flex flex-col items-center justify-between relative">
        <div className="w-7 h-7 rounded-md overflow-hidden border border-[#d4af63]/70 shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
          <img src="/logo-nirr.jpg" alt="NIRR" className="w-full h-full object-cover block" />
        </div>
        <div className="font-['Cormorant_Garamond',Georgia,serif] text-[10.5px] font-bold tracking-[0.06em] leading-[1.12] text-[#f3dfb0] uppercase text-center">
          {title}
        </div>
        <span className="font-mono text-[6px] tracking-[0.12em] text-[#d4af63]/85 uppercase">
          KOMUNITAS NIRR
        </span>
      </div>
    </div>
  );
}
