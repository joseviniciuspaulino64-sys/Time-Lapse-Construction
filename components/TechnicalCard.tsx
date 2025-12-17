
import React from 'react';
import { TechnicalAnalysis } from '../types';

interface Props {
  analysis: TechnicalAnalysis;
}

const TechnicalCard: React.FC<Props> = ({ analysis }) => {
  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'user_selected': return 'Input do Usuário';
      case 'ai_inferred': return 'Inferido pela IA';
      case 'user_confirmed_after_conflict': return 'Confirmado após Conflito';
      default: return source;
    }
  };

  const getConfidenceColor = (confidence?: string) => {
    switch (confidence) {
      case 'alta': return 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10';
      case 'média': return 'text-amber-500 border-amber-500/30 bg-amber-500/10';
      case 'baixa': return 'text-red-500 border-red-500/30 bg-red-500/10';
      default: return 'text-slate-400 border-slate-700 bg-slate-800';
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      <div className="bg-slate-800/50 px-4 py-3 border-b border-slate-700 flex items-center gap-2 justify-between">
        <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>
            <h3 className="font-semibold text-sm">Análise Técnica do Projeto</h3>
        </div>
        <div className="flex gap-2">
            {analysis.confidence && (
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider transition-all ${getConfidenceColor(analysis.confidence)}`}>
                    Confiança {analysis.confidence}
                </span>
            )}
            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${analysis.construction_system_source.includes('user') ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                {getSourceLabel(analysis.construction_system_source)}
            </span>
        </div>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Sistema Estrutural</p>
          <div className="flex items-center gap-2">
            <p className="text-sm font-black text-white">{analysis.construction_system}</p>
            {analysis.confidence && (
              <div 
                className={`w-1.5 h-1.5 rounded-full ${analysis.confidence === 'alta' ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : analysis.confidence === 'média' ? 'bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}
                title={`Confiança na detecção: ${analysis.confidence}`}
              ></div>
            )}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Tipo de Obra</p>
          <p className="text-sm font-medium">{analysis.tipoObra}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Estágio Atual</p>
          <p className="text-sm font-medium">{analysis.estagioAtual}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Câmera e Ângulo</p>
          <p className="text-sm font-medium">{analysis.cameraInfo}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Elementos Fixos</p>
          <p className="text-sm font-medium text-slate-300">{analysis.elementosFixos}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Elementos Variáveis</p>
          <p className="text-sm font-medium text-slate-300">{analysis.elementosVariaveis}</p>
        </div>
      </div>
    </div>
  );
};

export default TechnicalCard;
