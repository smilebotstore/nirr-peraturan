import React from 'react';

export default function MiniBookCover() {
  return (
    <div className="mini-book cover-theme-classic">
      <div className="w-full h-full border border-[#c9a55a]/55 rounded-[3px] px-1 py-1.5 flex flex-col items-center justify-between overflow-hidden">
        <div className="w-6 h-6 rounded-md overflow-hidden border border-[#c9a55a]/65 shrink-0">
          <img
            src="/logo-nirr.jpg"
            alt="NIRR"
            className="w-full h-full object-cover block sepia-[.15]"
          />
        </div>
        <div className="w-full overflow-hidden text-center px-0.5">
          <div className="font-serif text-[7.5px] font-bold tracking-[0.03em] leading-[1.15] text-[#edd8aa] uppercase">
            RULES
            <br />
            NUSANTARA
          </div>
        </div>
        <span className="font-mono text-[6px] tracking-[0.08em] text-[#cbb07a]/85 uppercase truncate w-full text-center">
          NIRR
        </span>
      </div>
    </div>
  );
}
