
export type Orientation = 'landscape' | 'portrait';

export interface TechnicalAnalysis {
  tipoObra: string;
  sistemaConstrutivo: string;
  estagioAtual: string;
  elementosFixos: string;
  elementosVariaveis: string;
  cameraInfo: string;
  construction_system: string;
  construction_system_source: 'user_selected' | 'ai_inferred' | 'user_confirmed_after_conflict';
  confidence?: 'alta' | 'média' | 'baixa';
  conflict_detected?: boolean;
}

export interface ConstructionStep {
  etapa: number;
  nome: string;
  descricaoTecnica: string;
  promptGenerativo?: string;
  imageUrl?: string;
  isGenerating?: boolean;
  error?: string;
  history?: string[]; // URLs of previous versions
  version: number;
  stage_regenerated: boolean;
  regenerate_scope?: 'single_stage';
  regenerated_stage?: number;
  time_of_day?: string;
  lighting_condition?: string;
}

export interface AnalysisResponse {
  analiseTecnica: TechnicalAnalysis;
  etapas: ConstructionStep[];
  needsConfirmation?: boolean;
  confirmationMessage?: string;
}

export enum AppState {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  CONFIRMING = 'CONFIRMING',
  ANALYZING = 'ANALYZING',
  GENERATING_IMAGES = 'GENERATING_IMAGES',
  RESULT = 'RESULT',
  ERROR = 'ERROR'
}
