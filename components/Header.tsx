
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-2 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-900"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">PROMPT <span className="text-amber-500">MESTRE</span></h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-[0.2em] uppercase -mt-1">IA Engenharia Civil</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-4">
          <span className="text-xs text-slate-400 bg-slate-800/50 px-3 py-1 rounded-full border border-slate-700">Versão 3.0 Experimental</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
