
import React, { useState } from 'react';
import { ConstructionStep, Orientation } from '../types';

interface Props {
  steps: ConstructionStep[];
  orientation: Orientation;
  activeStepIndex: number;
  setActiveStepIndex: (index: number) => void;
  onRegenerateStep: (etapa: number) => void;
  onRestoreVersion: (etapa: number, imageUrl: string, index: number) => void;
}

const StepTimeline: React.FC<Props> = ({ 
    steps, 
    orientation, 
    activeStepIndex, 
    setActiveStepIndex, 
    onRegenerateStep, 
    onRestoreVersion 
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  const activeStep = steps[activeStepIndex];

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleDownloadActive = async () => {
    if (!activeStep?.imageUrl) return;
    setIsDownloading(true);
    
    // Simulate progress
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const link = document.createElement('a');
    link.href = activeStep.imageUrl;
    link.download = `Etapa_${activeStep.etapa}_${activeStep.nome.replace(/\s+/g, '_')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setIsDownloading(false);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2000);
  };

  const getTimeLabel = (time?: string) => {
      if (!time) return null;
      switch(time.toLowerCase()) {
          case 'late_afternoon': return 'Final de Tarde';
          case 'sunset': return 'Pôr do Sol';
          case 'dusk': return 'Anoitecer';
          case 'night': return 'Noite Avançada';
          case 'dawn': return 'Amanhecer';
          default: return time;
      }
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4 mb-2">
        <h2 className="text-xl font-bold uppercase tracking-widest text-white">Stage Explorer</h2>
        <div className="h-px flex-1 bg-slate-800"></div>
      </div>

      {/* VIEWER CENTRAL */}
      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col items-center">
        <div className="w-full relative bg-slate-950 flex items-center justify-center min-h-[400px] md:min-h-[500px] lg:min-h-[600px] p-4 lg:p-8">
            
            {/* Format Chip Overlay */}
            <div className="absolute top-8 left-8 z-30">
                <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-3 shadow-2xl">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">
                        Formato: {orientation === 'landscape' ? 'Horizontal | 16:9' : 'Vertical | 9:16'}
                    </span>
                </div>
            </div>

            {/* Main Stage Image */}
            <div className={`relative ${orientation === 'landscape' ? 'w-full max-w-4xl aspect-video' : 'h-full max-h-[70vh] aspect-[9/16]'} shadow-2xl rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center`}>
                {activeStep.imageUrl ? (
                    <img 
                        src={activeStep.imageUrl} 
                        className="w-full h-full object-contain animate-in fade-in zoom-in duration-700" 
                        alt={activeStep.nome} 
                    />
                ) : activeStep.isGenerating ? (
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 border-amber-500/10 border-t-amber-500 rounded-full animate-spin"></div>
                        <p className="text-xs font-black text-amber-500 uppercase tracking-widest animate-pulse">Processando Asset Realista...</p>
                    </div>
                ) : activeStep.error ? (
                    <div className="p-8 text-center space-y-4">
                        <p className="text-red-500 font-bold uppercase tracking-widest">Erro na Geração</p>
                        <p className="text-sm text-slate-500">{activeStep.error}</p>
                        <button onClick={() => onRegenerateStep(activeStep.etapa)} className="px-6 py-2 bg-slate-800 rounded-lg text-xs font-bold uppercase">Tentar Novamente</button>
                    </div>
                ) : (
                    <p className="text-slate-600 font-bold uppercase tracking-widest opacity-30 italic">Aguardando Fila de Processamento...</p>
                )}
            </div>

            {/* Step Label Overlay */}
            <div className="absolute bottom-8 left-8 z-30">
                <div className="bg-black/60 backdrop-blur-md p-6 rounded-3xl border border-white/10 shadow-2xl max-w-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="bg-amber-500 text-slate-900 text-xs font-black px-2 py-0.5 rounded">ETAPA {String(activeStep.etapa).padStart(2, '0')}</span>
                        {activeStep.time_of_day && <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">{getTimeLabel(activeStep.time_of_day)}</span>}
                    </div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">{activeStep.nome}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed font-medium line-clamp-3">{activeStep.descricaoTecnica}</p>
                </div>
            </div>
        </div>

        {/* Action Bar */}
        <div className="w-full bg-slate-800/30 border-t border-slate-700/50 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
                {activeStepIndex > 0 && !activeStep.isGenerating && (
                    <button 
                        onClick={() => onRegenerateStep(activeStep.etapa)}
                        className="flex items-center gap-2 text-[11px] font-black text-blue-400 uppercase border border-blue-400/30 px-6 py-3 rounded-2xl hover:bg-blue-400 hover:text-slate-900 transition-all shadow-lg"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                        Refazer Etapa
                    </button>
                )}
                {activeStep.history && activeStep.history.length > 0 && (
                    <div className="flex gap-2 bg-slate-950 p-2 rounded-2xl border border-slate-700/50">
                        {activeStep.history.map((h, i) => (
                            <button 
                                key={i} 
                                onClick={() => onRestoreVersion(activeStep.etapa, h, i)}
                                className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-[10px] font-black hover:text-amber-500 transition-colors"
                            >
                                v{i+1}
                            </button>
                        ))}
                        <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-900 flex items-center justify-center text-[10px] font-black">v{activeStep.version}</div>
                    </div>
                )}
            </div>

            <div className="flex gap-4">
                 <button 
                    disabled={!activeStep.imageUrl || isDownloading}
                    onClick={handleDownloadActive}
                    className={`relative flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all shadow-xl overflow-hidden ${
                        downloadSuccess 
                        ? 'bg-emerald-500 text-white' 
                        : 'bg-amber-500 text-slate-900 hover:bg-amber-400'
                    } disabled:opacity-30`}
                >
                    {isDownloading ? (
                        <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                    ) : downloadSuccess ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                    )}
                    {isDownloading ? 'Baixando...' : downloadSuccess ? 'Sucesso!' : 'Download desta etapa'}
                </button>
            </div>
        </div>
      </div>

      {/* THUMBNAIL GALLERY */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
        {steps.map((step, index) => (
          <button
            key={step.etapa}
            onClick={() => setActiveStepIndex(index)}
            className={`group relative rounded-2xl overflow-hidden border-2 transition-all shadow-lg ${
              activeStepIndex === index 
              ? 'border-amber-500 scale-105 shadow-[0_0_20px_rgba(245,158,11,0.3)] z-10' 
              : 'border-slate-800 hover:border-slate-600 grayscale hover:grayscale-0 opacity-60 hover:opacity-100'
            }`}
          >
            <div className={`aspect-square md:aspect-video bg-slate-900 flex items-center justify-center`}>
                {step.imageUrl ? (
                    <img src={step.imageUrl} className="w-full h-full object-cover" alt={step.nome} />
                ) : step.isGenerating ? (
                    <div className="w-4 h-4 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                ) : (
                    <span className="text-[10px] font-black text-slate-700">WAIT</span>
                )}
            </div>
            
            {/* Status indicators */}
            <div className="absolute top-1 left-1 bg-black/70 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-black text-white uppercase border border-white/10">
                E{step.etapa}
            </div>
            {step.stage_regenerated && (
                <div className="absolute top-1 right-1 bg-blue-500 px-1 rounded-full w-2 h-2" title="Versão Alterada"></div>
            )}
            
            {/* Selection Highlight */}
            {activeStepIndex === index && (
                <div className="absolute inset-0 border-2 border-amber-500 rounded-2xl pointer-events-none"></div>
            )}
          </button>
        ))}
      </div>

      {/* BOTTOM INFO PANEL */}
      <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem] space-y-4">
            <h4 className="text-amber-500 text-[10px] font-black uppercase tracking-[0.2em]">Contexto da Etapa</h4>
            <p className="text-slate-300 text-sm leading-relaxed font-medium">{activeStep.descricaoTecnica}</p>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem] space-y-4">
             <div className="flex items-center justify-between">
                <h4 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Prompt Generativo</h4>
                <button 
                  onClick={() => handleCopy(activeStep.promptGenerativo || activeStep.descricaoTecnica, activeStepIndex)}
                  className={`p-2 rounded-xl transition-all ${
                    copiedIndex === activeStepIndex 
                    ? 'text-green-400 bg-green-500/10' 
                    : 'text-slate-400 hover:text-amber-500 bg-slate-800/50'
                  }`}
                >
                  {copiedIndex === activeStepIndex ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                  )}
                </button>
             </div>
             <code className="block text-[10px] text-slate-500 mono bg-slate-950/80 p-4 rounded-2xl border border-slate-800 min-h-[80px] break-words">
                {activeStep.promptGenerativo || "Prompt técnico não disponível para etapa original."}
             </code>
          </div>
      </div>
    </div>
  );
};

export default StepTimeline;
