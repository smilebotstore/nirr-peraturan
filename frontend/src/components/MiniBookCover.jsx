import React from 'react';

export default function MiniBookCover({ gradient, ribbonText = 'NIRR', numberText }) {
  return (
    <div
      className="mini-book"
      style={{
        background: gradient || 'linear-gradient(155deg, #102e5c 0%, #091c38 54%, #050f22 100%)'
      }}
    >
      <div className="w-full h-full border border-[#e2b857]/45 rounded-[3px] px-1 py-1.5 flex flex-col items-center justify-between">
        <div className="w-6 h-6 rounded-md overflow-hidden border border-[#e2b857]/60 shrink-0">
          <img src="/logo-nirr.jpg" alt="NIRR" className="w-full h-full object-cover block" />
        </div>
        <span className="font-mono text-[6.5px] font-bold tracking-wider text-[#061121] bg-[#e2b857] px-1.5 py-[1px] rounded-full uppercase">
          {ribbonText}
        </span>
        <div className="font-serif text-[9px] font-bold leading-[1.12] text-slate-50 line-clamp-2">
          {numberText}
        </div>
        <span className="font-mono text-[6.5px] text-sky-300/85">REPUBLIK NIRR</span>
      </div>
    </div>
  );
}
