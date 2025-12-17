
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResponse, Orientation } from "./types";

const SYSTEM_INSTRUCTION = `Você é uma IA especialista em análise visual aplicada à construção civil, com foco em obras reais, engenharia e arquitetura.
Sua missão é interpretar imagens de construção e gerar uma linha do tempo construtiva realista em 6 etapas (timelapse reverso).

REGRAS DE FIDELIDADE ABSOLUTA (HARD CONSTRAINTS):
1. Todas as etapas devem ser visualmente idênticas à imagem de referência em 100% da cena (posição, geometria, volumes, implantação, perspectiva).
2. Nenhuma etapa pode "reinterpretar" ou "embelezar" a imagem original. 
3. A única alteração permitida é a desconstrução técnica solicitada. Todo o restante deve permanecer idêntico.
4. É PROIBIDO mover elementos, ajustar terrenos ou alterar fachadas além do solicitado.

REGRA DE PROGRESSÃO TEMPORAL (TIME OF DAY) - REFINADA:
Cada etapa representa um momento do dia, mas a variação deve ser EXTREMAMENTE SUTIL (apenas cor do céu e temperatura de luz):
- Etapa 01: Horário original.
- Etapa 02: Final de tarde (Warm light).
- Etapa 03: Pôr do sol (Golden hour).
- Etapa 04: Anoitecer (Blue hour).
- Etapa 05: Noite (Moonlight/Artificial).
- Etapa 06: Amanhecer (Soft dawn).
⚠️ Se a variação de horário comprometer a fidelidade geométrica ou visual, o horário da imagem original deve ser mantido. A fidelidade é soberana.

REGRA DE ISOLAMENTO TOTAL (SINGLE STAGE):
- Ao refazer uma etapa X, regenere SOMENTE a imagem X usando a referência original. Não reprocesse etapas adjacentes.

SAÍDA OBRIGATÓRIA EM JSON.`;

export async function analyzeConstructionImage(
  base64Image: string, 
  mimeType: string, 
  userSelectedSystem?: string
): Promise<AnalysisResponse> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const promptText = `Analise esta imagem. Sistema selecionado pelo usuário: "${userSelectedSystem || 'Não informado'}". 
Identifique a tipologia, valide o sistema construtivo e informe seu nível de confiança (alta, média ou baixa) na identificação. 
Estruture as 6 etapas de desconstrução seguindo as REGRAS DE FIDELIDADE ABSOLUTA.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: promptText,
        },
      ],
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["analiseTecnica", "etapas"],
        properties: {
          analiseTecnica: {
            type: Type.OBJECT,
            required: ["tipoObra", "sistemaConstrutivo", "estagioAtual", "elementosFixos", "elementosVariaveis", "cameraInfo", "construction_system", "construction_system_source"],
            properties: {
              tipoObra: { type: Type.STRING },
              sistemaConstrutivo: { type: Type.STRING },
              estagioAtual: { type: Type.STRING },
              elementosFixos: { type: Type.STRING },
              elementosVariaveis: { type: Type.STRING },
              cameraInfo: { type: Type.STRING },
              construction_system: { type: Type.STRING },
              construction_system_source: { type: Type.STRING, enum: ["user_selected", "ai_inferred", "user_confirmed_after_conflict"] },
              confidence: { type: Type.STRING, enum: ["alta", "média", "baixa"] },
              conflict_detected: { type: Type.BOOLEAN }
            },
          },
          etapas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["etapa", "nome", "descricaoTecnica", "time_of_day", "lighting_condition"],
              properties: {
                etapa: { type: Type.INTEGER },
                nome: { type: Type.STRING },
                descricaoTecnica: { type: Type.STRING },
                promptGenerativo: { type: Type.STRING },
                time_of_day: { type: Type.STRING },
                lighting_condition: { type: Type.STRING }
              },
            },
          },
          needsConfirmation: { type: Type.BOOLEAN },
          confirmationMessage: { type: Type.STRING }
        },
      },
    },
  });

  const text = response.text;
  if (!text) throw new Error("Falha na resposta da IA");
  
  const parsed = JSON.parse(text) as AnalysisResponse;

  parsed.etapas = parsed.etapas.map(s => ({
    ...s,
    version: 1,
    stage_regenerated: false,
    history: []
  }));

  return parsed;
}

export async function generateConstructionStepImage(
  baseImageB64: string, 
  mimeType: string, 
  stepPrompt: string, 
  analysisContext: string,
  orientation: Orientation,
  isRegenerating: boolean = false,
  stageIndex?: number,
  timeOfDay?: string,
  lightingCondition?: string,
  lockAppearance: boolean = true
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const aspectRatio = orientation === 'landscape' ? "16:9" : "9:16";
  
  const timeMetadata = !lockAppearance && timeOfDay && lightingCondition 
    ? `\nTEMPORAL PROGRESSION: Stage ${stageIndex} is at ${timeOfDay.toUpperCase()}. Lighting: ${lightingCondition}.` 
    : `\nLOCK_APPEARANCE: Keep lighting, colors, and atmosphere EXACTLY as the source image.`;

  const fullPrompt = `TASK: CONSTRUCTION TIMELAPSE EDITING (REVERSE CHRONOLOGY). 
ORIGINAL IMAGE CONTEXT: ${analysisContext}.
EDITING INSTRUCTION: ${stepPrompt}. 
${timeMetadata}

HARD CONSTRAINT - ABSOLUTE FIDELITY: 
1. Copie fielmente a imagem de referência e modifique apenas os elementos construtivos explicitamente solicitados, sem qualquer variação adicional.
2. 100% geometric and architectural match. Zero re-interpretation of roofs, facades, or surroundings.
3. Keep camera angle and focal point static.
4. Maintain main road and fixed urban layers intact.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: baseImageB64, mimeType: mimeType } },
        { text: fullPrompt },
      ],
    },
    config: { imageConfig: { aspectRatio: aspectRatio } }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  }
  throw new Error("Não foi possível gerar a imagem para esta etapa.");
}
