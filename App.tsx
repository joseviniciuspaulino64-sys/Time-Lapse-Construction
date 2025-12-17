
import React, { useState, useRef } from 'react';
import Header from './components/Header';
import TechnicalCard from './components/TechnicalCard';
import StepTimeline from './components/StepTimeline';
import { AppState, AnalysisResponse, ConstructionStep, Orientation } from './types';
import { analyzeConstructionImage, generateConstructionStepImage } from './geminiService';
import JSZip from 'jszip';

const CONSTRUCTION_SYSTEMS = [
  "Concreto armado moldado in loco",
  "Alvenaria estrutural",
  "Estrutura metálica",
  "Pré-moldado",
  "Madeira",
  "Não sei / Quero que a IA identifique"
];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [selectedSystem, setSelectedSystem] = useState<string>('');
  const [lockAppearance, setLockAppearance] = useState<boolean>(true);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setState(AppState.UPLOADING);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async (skipConfirmation = false) => {
    if (!imagePreview || !selectedSystem) return;
    
    setState(AppState.ANALYZING);
    setError(null);
    
    try {
      const base64Data = imagePreview.split(',')[1];
      const mimeType = imagePreview.split(';')[0].split(':')[1];
      
      const response = await analyzeConstructionImage(base64Data, mimeType, selectedSystem);
      
      if (response.needsConfirmation && !skipConfirmation) {
        setResult(response);
        setState(AppState.CONFIRMING);
        return;
      }

      const initialSteps = response.etapas.map((step, idx) => ({
        ...step,
        imageUrl: idx === 0 ? imagePreview : undefined,
        isGenerating: idx !== 0,
      }));
      
      setResult({ ...response, etapas: initialSteps });
      setState(AppState.GENERATING_IMAGES);
      setActiveStepIndex(0);
      
      generateAllStages(base64Data, mimeType, response, initialSteps, orientation, lockAppearance);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Ocorreu um erro durante a análise.");
      setState(AppState.ERROR);
    }
  };

  const confirmAndProceed = () => {
    if (!result || !imagePreview) return;
    
    const confirmedResult = { ...result };
    confirmedResult.analiseTecnica.construction_system_source = confirmedResult.analiseTecnica.conflict_detected 
        ? 'user_confirmed_after_conflict' 
        : 'ai_inferred';

    const base64Data = imagePreview.split(',')[1];
    const mimeType = imagePreview.split(';')[0].split(':')[1];
    
    const initialSteps = confirmedResult.etapas.map((step, idx) => ({
      ...step,
      imageUrl: idx === 0 ? imagePreview : undefined,
      isGenerating: idx !== 0,
    }));
    
    setResult({ ...confirmedResult, etapas: initialSteps });
    setState(AppState.GENERATING_IMAGES);
    generateAllStages(base64Data, mimeType, confirmedResult, initialSteps, orientation, lockAppearance);
  };

  const generateAllStages = async (
    baseB64: string, 
    mimeType: string, 
    fullAnalysis: AnalysisResponse,
    currentSteps: ConstructionStep[],
    chosenOrientation: Orientation,
    shouldLock: boolean
  ) => {
    const analysisContext = `${fullAnalysis.analiseTecnica.tipoObra} with ${fullAnalysis.analiseTecnica.construction_system} structure. Currently at ${fullAnalysis.analiseTecnica.estagioAtual}. Camera: ${fullAnalysis.analiseTecnica.cameraInfo}. MANDATORY: High geometric fidelity.`;
    
    for (let i = 1; i < currentSteps.length; i++) {
      const step = currentSteps[i];
      try {
        const generatedUrl = await generateConstructionStepImage(
          baseB64,
          mimeType,
          step.promptGenerativo || step.descricaoTecnica,
          analysisContext,
          chosenOrientation,
          false,
          step.etapa,
          step.time_of_day,
          step.lighting_condition,
          shouldLock
        );

        setResult(prev => {
          if (!prev) return prev;
          const updatedSteps = [...prev.etapas];
          updatedSteps[i] = { ...updatedSteps[i], imageUrl: generatedUrl, isGenerating: false };
          return { ...prev, etapas: updatedSteps };
        });
      } catch (err: any) {
        setResult(prev => {
          if (!prev) return prev;
          const updatedSteps = [...prev.etapas];
          updatedSteps[i] = { ...updatedSteps[i], isGenerating: false, error: err.message };
          return { ...prev, etapas: updatedSteps };
        });
      }
    }
    setState(AppState.RESULT);
  };

  const handleRegenerateStep = async (etapaNum: number) => {
    if (!result || !imagePreview) return;
    const etapaIndex = result.etapas.findIndex(s => s.etapa === etapaNum);
    if (etapaIndex === -1) return;

    const currentStep = result.etapas[etapaIndex];
    const base64Data = imagePreview.split(',')[1];
    const mimeType = imagePreview.split(';')[0].split(':')[1];
    const analysisContext = `${result.analiseTecnica.tipoObra} with ${result.analiseTecnica.construction_system} structure. Currently at ${result.analiseTecnica.estagioAtual}. Camera: ${result.analiseTecnica.cameraInfo}. MANDATORY: High geometric fidelity.`;

    setResult(prev => {
        if (!prev) return prev;
        const newSteps = [...prev.etapas];
        newSteps[etapaIndex] = { ...newSteps[etapaIndex], isGenerating: true, error: undefined };
        return { ...prev, etapas: newSteps };
    });

    try {
        const generatedUrl = await generateConstructionStepImage(
            base64Data,
            mimeType,
            currentStep.promptGenerativo || currentStep.descricaoTecnica,
            analysisContext,
            orientation,
            true,
            etapaNum,
            currentStep.time_of_day,
            currentStep.lighting_condition,
            lockAppearance
        );

        setResult(prev => {
            if (!prev) return prev;
            const newSteps = [...prev.etapas];
            const stepToUpdate = newSteps[etapaIndex];
            const history = stepToUpdate.imageUrl ? [...(stepToUpdate.history || []), stepToUpdate.imageUrl] : stepToUpdate.history;
            
            newSteps[etapaIndex] = { 
                ...stepToUpdate, 
                imageUrl: generatedUrl, 
                isGenerating: false, 
                version: stepToUpdate.version + 1,
                stage_regenerated: true,
                history: history,
                regenerate_scope: 'single_stage',
                regenerated_stage: etapaNum
            };
            return { ...prev, etapas: newSteps };
        });
    } catch (err: any) {
        setResult(prev => {
            if (!prev) return prev;
            const newSteps = [...prev.etapas];
            newSteps[etapaIndex] = { ...newSteps[etapaIndex], isGenerating: false, error: err.message };
            return { ...prev, etapas: newSteps };
        });
    }
  };

  const handleRestoreVersion = (etapaNum: number, imageUrl: string, histIdx: number) => {
    setResult(prev => {
        if (!prev) return prev;
        const etapaIndex = prev.etapas.findIndex(s => s.etapa === etapaNum);
        if (etapaIndex === -1) return prev;

        const newSteps = [...prev.etapas];
        const step = newSteps[etapaIndex];
        const newHistory = step.imageUrl ? [...(step.history || [])] : [];
        if (step.imageUrl) newHistory.push(step.imageUrl);
        const filteredHistory = newHistory.filter(url => url !== imageUrl);

        newSteps[etapaIndex] = {
            ...step,
            imageUrl: imageUrl,
            version: histIdx + 1,
            history: filteredHistory
        };
        return { ...prev, etapas: newSteps };
    });
  };

  const handleDownloadAll = async () => {
    if (!result) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("Timelapse_Construction_Stages");
      
      let metadata = `PROMPT MESTRE - RELATÓRIO TÉCNICO DE OBRA\n`;
      metadata += `==========================================\n\n`;
      metadata += `SYSTEM: ${result.analiseTecnica.construction_system}\n`;
      metadata += `SOURCE: ${result.analiseTecnica.construction_system_source}\n`;
      metadata += `CONFIDENCE: ${result.analiseTecnica.confidence || 'N/A'}\n`;
      metadata += `TIPO DE OBRA: ${result.analiseTecnica.tipoObra}\n`;
      metadata += `ESTÁGIO ATUAL: ${result.analiseTecnica.estagioAtual}\n`;
      metadata += `FIDELIDADE_EXTREMA: ${lockAppearance}\n`;
      metadata += `ORIENTAÇÃO: ${orientation}\n\n`;

      for (const step of result.etapas) {
        if (step.imageUrl) {
          const base64Data = step.imageUrl.split(',')[1];
          const fileName = `Etapa_${String(step.etapa).padStart(2, '0')}_${step.nome.replace(/\s+/g, '_')}_v${step.version}.png`;
          folder?.file(fileName, base64Data, { base64: true });
          
          metadata += `[${step.etapa}] ${step.nome} (v${step.version})\n`;
          metadata += `Time of Day: ${step.time_of_day}\n`;
          metadata += `Lighting: ${step.lighting_condition}\n`;
          metadata += `Stage Regenerated: ${step.stage_regenerated}\n`;
          if (step.regenerate_scope) {
              metadata += `Regeneration Scope: ${step.regenerate_scope}\n`;
              metadata += `Regenerated Stage ID: ${step.regenerated_stage}\n`;
          }
          metadata += `------------------------------------------\n`;
        }
      }
      folder?.file("metadata.txt", metadata);
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `Projeto_Obra_Timelapse.zip`;
      link.click();
    } catch (err) { console.error(err); } finally { setIsZipping(false); }
  };

  const reset = () => {
    setState(AppState.IDLE);
    setImagePreview(null);
    setSelectedSystem('');
    setResult(null);
    setError(null);
    setActiveStepIndex(0);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 pb-20 selection:bg-amber-500/30">
      <Header />
      <main className="max-w-6xl mx-auto px-4 pt-12">
        {state === AppState.IDLE && (
          <div className="text-center space-y-8 py-12">
            <h2 className="text-4xl md:text-5xl font-black text-white">
              Gere <span className="text-amber-500 underline decoration-amber-500/30 underline-offset-8">Etapas Reais</span> de Obra
            </h2>
            <div onClick={() => fileInputRef.current?.click()} className="max-w-xl mx-auto border-2 border-dashed border-slate-800 rounded-3xl p-12 bg-slate-900/30 hover:bg-slate-900/50 cursor-pointer shadow-2xl">
              <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" />
              <div className="space-y-4">
                <div className="bg-slate-800 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg></div>
                <p className="text-lg font-bold text-white uppercase tracking-tighter">Carregar Foto da Obra</p>
              </div>
            </div>
          </div>
        )}

        {state === AppState.CONFIRMING && result && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-amber-500/50 rounded-2xl p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex items-center gap-4 text-amber-500">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                <h3 className="text-xl font-bold uppercase tracking-tight">Validação Necessária</h3>
            </div>
            <p className="text-slate-300 text-lg leading-relaxed">{result.confirmationMessage}</p>
            <div className="flex gap-4">
                <button onClick={confirmAndProceed} className="flex-1 py-4 bg-amber-500 text-slate-900 font-black rounded-xl hover:bg-amber-400 transition-all uppercase text-xs tracking-widest">Confirmar Sistema</button>
                <button onClick={() => setState(AppState.UPLOADING)} className="flex-1 py-4 bg-slate-800 text-slate-200 font-bold rounded-xl hover:bg-slate-700 transition-all uppercase text-xs tracking-widest">Alterar Escolha</button>
            </div>
          </div>
        )}

        {(state === AppState.UPLOADING || state === AppState.ANALYZING) && (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-700">
            <div className="flex flex-col lg:flex-row gap-8">
                <div className={`relative flex-1 ${orientation === 'landscape' ? 'aspect-video' : 'aspect-[9/16] max-h-[500px]'} rounded-3xl overflow-hidden border border-slate-800 shadow-2xl transition-all duration-500 bg-slate-900`}>
                    <img src={imagePreview!} className="w-full h-full object-cover brightness-50" alt="Preview" />
                    {state === AppState.ANALYZING && (
                        <div className="absolute inset-0 flex items-center justify-center flex-col gap-6 bg-slate-950/40 backdrop-blur-sm">
                            <div className="w-16 h-16 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                            <p className="text-xl font-bold text-white uppercase tracking-widest animate-pulse">IA Analisando Engenharia...</p>
                        </div>
                    )}
                </div>

                {state === AppState.UPLOADING && (
                    <div className="w-full lg:w-80 space-y-6">
                        <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-700 backdrop-blur-md shadow-xl">
                            <p className="text-amber-500 text-[10px] font-black uppercase tracking-[0.2em] mb-4 border-b border-slate-800 pb-2">1. Orientação</p>
                            <div className="flex gap-4 mb-8">
                                <button onClick={() => setOrientation('landscape')} className={`flex-1 p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${orientation === 'landscape' ? 'border-amber-500 bg-amber-500/10 text-amber-500' : 'border-slate-800 bg-slate-950 text-slate-500'}`}>
                                    <span className="text-[10px] font-bold uppercase">Horizontal</span>
                                </button>
                                <button onClick={() => setOrientation('portrait')} className={`flex-1 p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${orientation === 'portrait' ? 'border-amber-500 bg-amber-500/10 text-amber-500' : 'border-slate-800 bg-slate-950 text-slate-500'}`}>
                                    <span className="text-[10px] font-bold uppercase">Vertical</span>
                                </button>
                            </div>

                            <p className="text-amber-500 text-[10px] font-black uppercase tracking-[0.2em] mb-4 border-b border-slate-800 pb-2">2. Sistema Construtivo</p>
                            <div className="space-y-4 mb-6">
                                <select value={selectedSystem} onChange={(e) => setSelectedSystem(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-amber-500/50 outline-none text-slate-200">
                                    <option value="" disabled>Selecione o sistema...</option>
                                    {CONSTRUCTION_SYSTEMS.map(sys => <option key={sys} value={sys}>{sys}</option>)}
                                </select>
                            </div>

                            <p className="text-amber-500 text-[10px] font-black uppercase tracking-[0.2em] mb-4 border-b border-slate-800 pb-2">3. Fidelidade Visual</p>
                            <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800 mb-6">
                                <span className="text-[11px] font-bold text-slate-300 uppercase">Travar Aparência</span>
                                <button 
                                  onClick={() => setLockAppearance(!lockAppearance)}
                                  className={`w-10 h-5 rounded-full relative transition-colors ${lockAppearance ? 'bg-amber-500' : 'bg-slate-800'}`}
                                >
                                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${lockAppearance ? 'left-6' : 'left-1'}`}></div>
                                </button>
                            </div>

                            {error && <p className="mt-4 text-xs font-bold text-red-500 uppercase flex items-center gap-2">{error}</p>}

                            <button onClick={() => startAnalysis()} disabled={!selectedSystem} className="w-full py-4 bg-amber-500 text-slate-900 font-black rounded-xl hover:bg-amber-400 transition-all uppercase tracking-widest disabled:opacity-30 text-xs shadow-lg">PROCESSAR TIMELAPSE</button>
                        </div>
                    </div>
                )}
            </div>
          </div>
        )}

        {(state === AppState.GENERATING_IMAGES || state === AppState.RESULT) && result && (
          <div className="space-y-12 animate-in fade-in duration-1000">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="w-full md:w-1/3 shrink-0 space-y-4">
                <div className={`relative ${orientation === 'landscape' ? 'aspect-video' : 'aspect-[9/16]'} rounded-2xl overflow-hidden border border-slate-800 shadow-xl`}><img src={imagePreview!} className="w-full h-full object-cover" alt="Ref" /></div>
                <div className="flex flex-col gap-2">
                  <button onClick={handleDownloadAll} disabled={isZipping || state === AppState.GENERATING_IMAGES} className="w-full py-4 bg-amber-500 text-slate-900 font-black rounded-xl hover:bg-amber-400 transition-all flex items-center justify-center gap-2 uppercase text-xs tracking-widest shadow-xl disabled:opacity-50">BAIXAR PROJETO (ZIP)</button>
                  <button onClick={reset} className="w-full py-3 border border-slate-800 text-slate-400 font-bold rounded-xl hover:bg-slate-900 transition-all uppercase text-xs tracking-widest">NOVO PROJETO</button>
                </div>
              </div>
              <div className="flex-1 w-full">
                <TechnicalCard analysis={result.analiseTecnica} />
                <div className="mt-4 p-4 bg-slate-900/50 border border-slate-800 rounded-xl">
                  <p className="text-[10px] text-amber-500 font-black uppercase tracking-widest mb-1">Status de Fidelidade</p>
                  <p className="text-xs text-slate-400 font-medium">
                    {lockAppearance 
                      ? "Aparência Original Travada: Iluminação e atmosfera serão idênticas à imagem de referência." 
                      : "Modo Progressivo: Horários do dia variam sutilmente entre as etapas."}
                  </p>
                </div>
              </div>
            </div>
            
            <StepTimeline 
                steps={result.etapas} 
                orientation={orientation} 
                activeStepIndex={activeStepIndex}
                setActiveStepIndex={setActiveStepIndex}
                onRegenerateStep={handleRegenerateStep}
                onRestoreVersion={handleRestoreVersion}
            />
          </div>
        )}

        {state === AppState.ERROR && (
          <div className="max-w-2xl mx-auto bg-red-500/10 border border-red-500/50 rounded-2xl p-8 text-center space-y-4">
            <h3 className="text-xl font-bold text-white">Falha Crítica</h3>
            <p className="text-red-200/70">{error}</p>
            <button onClick={reset} className="px-6 py-2 bg-red-500 text-white rounded-lg font-bold uppercase tracking-widest">Reiniciar</button>
          </div>
        )}
      </main>
      <footer className="mt-20 border-t border-slate-900 py-8 text-center opacity-30"><p className="text-[10px] font-bold uppercase tracking-[0.5em] text-slate-400">Fixed Camera Engine • Construction Vision AI</p></footer>
    </div>
  );
};

export default App;
