import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  ConsultationState,
  LivingLook,
  StylingDirection,
  CandidateProduct,
  StylingReference,
  ProvenanceRecord,
  ProfessionalBrief,
  AIOperationLog,
  RefinementStep,
  SemanticMutation,
  StyleCategory,
  HairIntent,
  EventType,
  EvidenceLevel,
} from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

export class GeminiService {
  private apiKey: string;
  private primaryModel: string;
  private logs: AIOperationLog[] = [];

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';
    this.primaryModel = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

    console.log(`[GeminiService] Initialized. Key Present: ${!!this.apiKey}. Model: ${this.primaryModel}`);
  }

  public getApiKeyStatus(): { configured: boolean; model: string } {
    return {
      configured: !!this.apiKey,
      model: this.primaryModel,
    };
  }

  public getTraceLogs(): AIOperationLog[] {
    return [...this.logs];
  }

  public addLog(entry: Omit<AIOperationLog, 'id' | 'timestamp'>): AIOperationLog {
    const log: AIOperationLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: `${entry.eventType}_${entry.evidenceLevel}`,
      ...entry,
    };
    this.logs.unshift(log);
    if (this.logs.length > 200) this.logs.pop();
    return log;
  }

  public extractJson<T = any>(text: string): T {
    try {
      const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match) {
        return JSON.parse(match[1]);
      }
      return JSON.parse(text);
    } catch (err: any) {
      // Find first { and last }
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        try {
          return JSON.parse(text.substring(firstBrace, lastBrace + 1));
        } catch {}
      }
      throw new Error(`Failed to parse structured JSON from model response: ${err.message}. Raw text: ${text.substring(0, 300)}`);
    }
  }

  /**
   * Universal Raw Gemini Generation with Google Search Grounding
   */
  private async callGemini(
    prompt: string,
    options: {
      temperature?: number;
      enableSearch?: boolean;
      responseJson?: boolean;
      systemInstruction?: string;
    } = {}
  ): Promise<{ text: string; groundingMetadata?: any; usage?: any }> {
    if (!this.apiKey) {
      throw new Error(
        'Gemini unavailable: GEMINI_API_KEY is not configured in .env.'
      );
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.primaryModel}:generateContent?key=${this.apiKey}`;

    const tools: any[] = [];
    if (options.enableSearch) {
      tools.push({ googleSearch: {} });
    }

    const payload: any = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature ?? 0.2,
      },
    };

    if (tools.length > 0) {
      payload.tools = tools;
    }

    if (options.systemInstruction) {
      payload.systemInstruction = {
        parts: [{ text: options.systemInstruction }],
      };
    }

    // Note: Gemini API does not allow responseMimeType: 'application/json' alongside googleSearch tool
    if (options.responseJson && !options.enableSearch) {
      payload.generationConfig.responseMimeType = 'application/json';
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API returned HTTP ${response.status}: ${errText}`);
    }

    const data: any = await response.json();
    const candidate = data.candidates?.[0];
    if (!candidate) {
      throw new Error('Gemini API returned empty candidate response.');
    }

    const text = candidate.content?.parts?.map((p: any) => p.text || '').join('') || '';
    const groundingMetadata = candidate.groundingMetadata;
    const usage = data.usageMetadata;

    return { text, groundingMetadata, usage };
  }

  // =========================================================================
  // 1. DYNAMIC CONSULTATION STATE & AMBIGUITY RESOLUTION
  // =========================================================================

  public async clarifyIntent(params: {
    userImageUrl: string;
    intent: string;
    occasion: string;
    userRole?: string;
    isTestFixture?: boolean;
  }): Promise<ConsultationState> {
    const { userImageUrl, intent, occasion, userRole, isTestFixture } = params;
    const startTime = Date.now();

    this.addLog({
      eventType: 'HUMAN',
      evidenceLevel: 'USER_REPORTED',
      model: 'Client Browser Input',
      summary: `User submitted intent: "${intent}" for occasion: "${occasion}"`,
      details: { intent, occasion, userRole, userImageUrl },
    });

    // Offline Test Fixture Path (Explicitly declared for automated testing)
    if (isTestFixture) {
      const fixtureState: ConsultationState = this.buildExplicitTestFixtureConsultationState(
        intent,
        occasion,
        userRole
      );

      this.addLog({
        eventType: 'APPLICATION',
        evidenceLevel: 'TEST_FIXTURE',
        model: 'TEST_FIXTURE_ENGINE',
        summary: `[TEST_FIXTURE] Material unknowns: ${fixtureState.materialUnknowns.map((u) => u.field).join(', ')}`,
        latencyMs: Date.now() - startTime,
        details: { unknowns: fixtureState.materialUnknowns, assumptions: fixtureState.explicitAssumptions },
      });

      return fixtureState;
    }

    // Strict No-Mock Policy: If live key is missing, throw honest error
    if (!this.apiKey) {
      throw new Error(
        'Gemini unavailable: GEMINI_API_KEY is not configured in .env. Live ambiguity resolution is offline.'
      );
    }

    // Live Gemini 3 Execution
    const systemPrompt = `You are the Consultation Operator for STYLING.HELP (an AI-native professional styling access platform).
Your job is to structure the problem for a user who does not have styling vocabulary.
Analyze raw intent and occasion. Determine what is known, what is observed from portrait, and what material gaps must be clarified.
Do not hallucinate unknown facts. If location/season/budget are unknown, declare them as material unknowns.
If the user asks for a hairstyle, hair color, or hair length, capture it in hairIntent. Styling.Help's Apparel VTO cannot change hair, so never describe it as visually applied or translate it into apparel, accessories, or makeup.
Output valid JSON adhering strictly to the ConsultationState schema.`;

    const userPrompt = `User Intent: "${intent}"
Occasion: "${occasion}"
User Role: "${userRole || 'Principal attendee'}"
Portrait URL: "${userImageUrl}"

Generate JSON with:
{
  "observedFromPhoto": string[],
  "knownFromUser": {
    "rawIntent": string,
    "rawOccasion": string,
    "userRole": string
  },
  "hairIntent": {
    "requested": boolean,
    "description": string,
    "color": string | null,
    "style": string | null,
    "length": string | null,
    "visualizationStatus": "captured_not_visualized"
  } | null,
  "materialUnknowns": [
    {
      "field": string,
      "label": string,
      "materialityReason": string,
      "suggestedAnswers": string[],
      "assumedDefault": string,
      "status": "ASSUMED"
    }
  ],
  "explicitAssumptions": [
    {
      "field": string,
      "assumption": string,
      "rationale": string,
      "impactOnDirection": string
    }
  ],
  "status": "clarified"
}`;

    const geminiRes = await this.callGemini(userPrompt, {
      systemInstruction: systemPrompt,
      responseJson: true,
      enableSearch: false,
    });

    const parsed: ConsultationState = this.extractJson<ConsultationState>(geminiRes.text);
    const hairIntent = this.extractHairIntent(intent);
    if (hairIntent) {
      parsed.hairIntent = hairIntent;
    } else {
      delete parsed.hairIntent;
    }

    this.addLog({
      eventType: 'MODEL',
      evidenceLevel: 'EXTERNAL_RESPONSE',
      model: this.primaryModel,
      summary: `Gemini structured consultation state with ${parsed.materialUnknowns.length} material unknowns.`,
      latencyMs: Date.now() - startTime,
      promptTokens: geminiRes.usage?.promptTokenCount,
      candidatesTokens: geminiRes.usage?.candidatesTokenCount,
      details: { unknowns: parsed.materialUnknowns, assumptions: parsed.explicitAssumptions },
    });

    return parsed;
  }

  // =========================================================================
  // 2. LIVE GOOGLE SEARCH GROUNDING & STRATEGIC DIRECTIONS
  // =========================================================================

  public async researchAndCompose(params: {
    consultationState: ConsultationState;
    confirmedAnswers: Record<string, string>;
    userImageUrl: string;
    isTestFixture?: boolean;
  }): Promise<LivingLook> {
    const { consultationState, confirmedAnswers, userImageUrl, isTestFixture } = params;
    const startTime = Date.now();

    // Offline Test Fixture Path
    if (isTestFixture) {
      const fixtureLook = this.buildExplicitTestFixtureLivingLook(
        consultationState,
        confirmedAnswers,
        userImageUrl
      );

      this.addLog({
        eventType: 'APPLICATION',
        evidenceLevel: 'TEST_FIXTURE',
        model: 'TEST_FIXTURE_ENGINE',
        summary: `[TEST_FIXTURE] Composed ${fixtureLook.candidateDirections.length} test directions.`,
        latencyMs: Date.now() - startTime,
        details: { directions: fixtureLook.candidateDirections.map((d) => d.title) },
      });

      return fixtureLook;
    }

    // Strict No-Mock Policy
    if (!this.apiKey) {
      throw new Error(
        'Gemini unavailable: GEMINI_API_KEY is not configured in .env. Live Google Search Grounding is offline.'
      );
    }

    const context = consultationState.knownFromUser;
    const researchPrompt = `Conduct live Google Search Grounding for real occasion styling inspiration and real purchasable garments.

Occasion: "${context.rawOccasion}"
Intent: "${context.rawIntent}"
Confirmed Details: ${JSON.stringify(confirmedAnswers)}
Hair preference: ${consultationState.hairIntent ? JSON.stringify(consultationState.hairIntent) : 'None'}

Capability boundary: Apparel VTO renders garments only. If a hair preference is present, retain it for professional handoff but do not claim that hair has changed and do not use a hair-only color or style request as a reason to add colorful apparel, eyewear, jewelry, or makeup.

Search Google for:
1. Real occasion menswear guidelines and lookbooks.
2. Real purchasable tailored garments from established retailers with observed prices in GBP.

Synthesize 2 to 3 genuinely distinct styling directions (e.g. Modern Classic Navy, Relaxed Earthy Tailoring, Rich Velvet/Flannel).

Return ONLY valid JSON matching this exact structure:
{
  "candidateDirections": [
    {
      "directionNumber": "01",
      "title": "Relaxed Contemporary Formal",
      "aestheticHeadline": "Soft-shouldered wool tailoring with modern tonal ease",
      "whyThisWorks": "Dignified and celebratory for the Father of the Bride.",
      "approximateTotalCost": 350,
      "currency": "GBP",
      "aestheticAxes": {
        "formality": 70,
        "expressiveness": 50,
        "warmth": 75,
        "tailoringFit": 65
      },
      "primaryGarment": {
        "id": "garment-1",
        "productName": "Tailored Wool Blend Blazer",
        "retailer": "Marks & Spencer / Reiss / SuitSupply",
        "category": "outerwear",
        "observedPrice": 279,
        "currency": "GBP",
        "sourceUrl": "https://www.marksandspencer.com",
        "garmentUrl": "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800",
        "garmentCategory": "upper_body",
        "availabilityStatus": "unknown"
      },
      "candidateProducts": [],
      "references": []
    }
  ]
}`;

    const geminiRes = await this.callGemini(researchPrompt, {
      systemInstruction: 'You are the Styling.Help Research Operator. Return structured JSON with live Google Search grounded results.',
      enableSearch: true,
      responseJson: true,
    });

    const parsed: any = this.extractJson(geminiRes.text);

    // Extract real Grounding Citations
    const searchQueries: string[] = geminiRes.groundingMetadata?.webSearchQueries || [];
    const groundingChunks: any[] = geminiRes.groundingMetadata?.groundingChunks || [];
    const sourceAttributions = groundingChunks.map((chunk) => ({
      uri: chunk.web?.uri || '',
      title: chunk.web?.title || 'Web Search Source',
    })).filter((c) => !!c.uri);

    this.addLog({
      eventType: 'TOOL',
      evidenceLevel: 'EXTERNAL_RESPONSE',
      model: 'Google Search Grounding',
      summary: `Google Search executed: ${searchQueries.length} live queries, ${groundingChunks.length} grounding chunks returned.`,
      latencyMs: Date.now() - startTime,
      searchQueries,
      groundingChunkCount: groundingChunks.length,
      sourceAttributions,
    });

    const lookId = `look-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const candidateDirections: StylingDirection[] = parsed.candidateDirections || [];
    const selectedDirection: StylingDirection = candidateDirections[0] || parsed.selectedDirection;

    const livingLook: LivingLook = {
      id: lookId,
      userIntent: context.rawIntent,
      occasion: context.rawOccasion,
      consultationState,
      selectedDirection,
      candidateDirections,
      faceItems: [],
      apparelItems: selectedDirection?.primaryGarment ? [{
        id: selectedDirection.primaryGarment.id,
        name: selectedDirection.primaryGarment.productName,
        brand: selectedDirection.primaryGarment.retailer,
        category: selectedDirection.primaryGarment.category,
        domain: 'apparel',
        thumbnailUrl: selectedDirection.primaryGarment.imageUrl || selectedDirection.primaryGarment.garmentUrl || '',
        assetUrl: selectedDirection.primaryGarment.garmentUrl || '',
        garmentUrl: selectedDirection.primaryGarment.garmentUrl,
        garmentCategory: selectedDirection.primaryGarment.garmentCategory || 'upper_body',
        price: selectedDirection.primaryGarment.observedPrice,
        currency: selectedDirection.primaryGarment.currency,
        attributes: selectedDirection.primaryGarment.attributes,
        retailer: selectedDirection.primaryGarment.retailer,
        provenanceUrl: selectedDirection.primaryGarment.sourceUrl,
      }] : [],
      candidateProducts: parsed.candidateProducts || selectedDirection?.candidateProducts || [],
      references: parsed.references || selectedDirection?.references || [],
      provenance: sourceAttributions.map((s, idx) => ({
        id: `prov-${idx}`,
        category: 'SOURCE_REFERENCE',
        title: s.title,
        sourceUrl: s.uri,
        aspectRelevant: 'Live Google Search Grounding Discovery',
        timestamp: new Date().toISOString(),
      })),
      originalImageUrl: userImageUrl,
      realizationStatus: 'idle',
      constraints: {
        preserveItemIds: [],
        preserveCategories: [],
        negativeConstraints: [],
        requestedChanges: [],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      refinementHistory: [],
      professionalQuestions: [],
    };

    this.addLog({
      eventType: 'MODEL',
      evidenceLevel: 'EXTERNAL_RESPONSE',
      model: this.primaryModel,
      summary: `Composed ${candidateDirections.length} distinct directions grounded in live web search.`,
      latencyMs: Date.now() - startTime,
      promptTokens: geminiRes.usage?.promptTokenCount,
      candidatesTokens: geminiRes.usage?.candidatesTokenCount,
    });

    return livingLook;
  }

  // =========================================================================
  // 3. SEMANTIC STATE MUTATION & LIVING LOOK INVARIANT MACHINE
  //    Lt+1 = Apply(Lt, SemanticMutation)
  // =========================================================================

  /**
   * Evaluates natural-language refinement via Gemini structured output (or explicit test fixture)
   * and deterministically applies it to the Living Look state.
   */
  public async refineLivingLook(params: {
    currentLook: LivingLook;
    instruction?: string;
    explicitMutation?: SemanticMutation;
    isTestFixture?: boolean;
  }): Promise<LivingLook> {
    const { currentLook, instruction = '', explicitMutation, isTestFixture } = params;
    const startTime = Date.now();

    // 1. Explicit Structured Mutation Path (Unit Test Tier)
    if (explicitMutation) {
      const updatedLook = this.applySemanticMutation(currentLook, explicitMutation, instruction || 'Explicit Structured Mutation');

      this.addLog({
        eventType: 'APPLICATION',
        evidenceLevel: isTestFixture ? 'TEST_FIXTURE' : 'INTERNAL_STATE',
        model: 'LivingLook State Machine',
        summary: `Applied deterministic state mutation: preserved [${explicitMutation.preserveCategories.join(', ')}], negative constraints: [${explicitMutation.negativeConstraints.join(', ')}].`,
        latencyMs: Date.now() - startTime,
        details: { mutation: explicitMutation },
      });

      return this.applyHairIntentFromInstruction(updatedLook, instruction);
    }

    // 2. Strict No-Imitation Policy: If live key is missing, throw honest error
    if (!this.apiKey) {
      throw new Error(
        'Gemini unavailable: GEMINI_API_KEY is not configured in .env. Natural language semantic refinement is offline.'
      );
    }

    // 3. Live Gemini 3 Semantic Intent Parsing
    const prompt = `Analyze this natural language styling refinement instruction for an existing Living Look.
Current Look State:
- Chosen Direction: "${currentLook.selectedDirection.title}"
- Current Garment: "${currentLook.selectedDirection.primaryGarment?.productName || 'None'}"
- Current Pinned Categories: ${JSON.stringify(currentLook.constraints.preserveCategories)}
- Current Negative Constraints: ${JSON.stringify(currentLook.constraints.negativeConstraints)}
- Current Aesthetic Axes: ${JSON.stringify(currentLook.selectedDirection.aestheticAxes)}
- Hair capability: Apparel VTO cannot render changes to hair. A hair-only request must be retained for professional handoff and must not be represented as a garment, accessory, or makeup change.

User Refinement Instruction:
"${instruction}"

Extract the precise SemanticMutation JSON:
{
  "preserveCategories": ("outerwear" | "eyewear" | "earrings" | "lipstick" | "footwear")[],
  "preserveItemIds": string[],
  "negativeConstraints": string[],
  "aestheticAxisChanges": {
    "formality": number (-100 to +100 delta),
    "expressiveness": number (-100 to +100 delta),
    "warmth": number (-100 to +100 delta),
    "tailoringFit": number (-100 to +100 delta)
  },
  "optimizationChanges": {
    "minimizeNumberOfChanges": boolean,
    "budgetLimit": number | null
  },
  "newlyInferredPreferences": string[],
  "unresolvedAmbiguities": string[],
  "userExplanation": string
}`;

    const geminiRes = await this.callGemini(prompt, {
      systemInstruction: 'You are the Styling.Help Semantic Mutation Engine. Output strictly valid JSON conforming to the SemanticMutation schema.',
      responseJson: true,
      enableSearch: false,
    });

    const parsedMutation: SemanticMutation = this.extractJson<SemanticMutation>(geminiRes.text);

    this.addLog({
      eventType: 'MODEL',
      evidenceLevel: 'EXTERNAL_RESPONSE',
      model: this.primaryModel,
      summary: `Gemini parsed semantic mutation for "${instruction}": preserved [${parsedMutation.preserveCategories.join(', ')}].`,
      latencyMs: Date.now() - startTime,
      promptTokens: geminiRes.usage?.promptTokenCount,
      candidatesTokens: geminiRes.usage?.candidatesTokenCount,
      details: { mutation: parsedMutation },
    });

    return this.applyHairIntentFromInstruction(
      this.applySemanticMutation(currentLook, parsedMutation, instruction),
      instruction
    );
  }

  /**
   * Deterministic State Machine: Lt+1 = Apply(Lt, SemanticMutation)
   * Owns invariant preservation and state transitions without language guesswork.
   */
  public applySemanticMutation(
    currentLook: LivingLook,
    mutation: SemanticMutation,
    instruction: string
  ): LivingLook {
    const preserveCategories = new Set<StyleCategory>(currentLook.constraints.preserveCategories);
    const preserveItemIds = new Set<string>(currentLook.constraints.preserveItemIds);
    const negativeConstraints = new Set<string>(currentLook.constraints.negativeConstraints);

    // Merge preservation actions
    (mutation.preserveCategories || []).forEach((c) => {
      preserveCategories.add(c);
      currentLook.apparelItems.forEach((item) => {
        if (item.category === c) preserveItemIds.add(item.id);
      });
      currentLook.faceItems.forEach((item) => {
        if (item.category === c) preserveItemIds.add(item.id);
      });
    });

    (mutation.preserveItemIds || []).forEach((id) => preserveItemIds.add(id));

    // Merge negative constraints
    (mutation.negativeConstraints || []).forEach((nc) => negativeConstraints.add(nc));

    // Apply numerical aesthetic shifts with [0, 100] clamp
    const currentAxes = currentLook.selectedDirection.aestheticAxes;
    const newFormality = Math.max(0, Math.min(100, currentAxes.formality + (mutation.aestheticAxisChanges?.formality || 0)));
    const newExpressiveness = Math.max(0, Math.min(100, currentAxes.expressiveness + (mutation.aestheticAxisChanges?.expressiveness || 0)));
    const newWarmth = Math.max(0, Math.min(100, currentAxes.warmth + (mutation.aestheticAxisChanges?.warmth || 0)));
    const newTailoring = Math.max(0, Math.min(100, currentAxes.tailoringFit + (mutation.aestheticAxisChanges?.tailoringFit || 0)));

    const newAxes = {
      formality: newFormality,
      expressiveness: newExpressiveness,
      warmth: newWarmth,
      tailoringFit: newTailoring,
    };

    const newBudget = mutation.optimizationChanges?.budgetLimit || currentLook.constraints.budgetLimit;

    const refinementStep: RefinementStep = {
      instruction,
      timestamp: new Date().toISOString(),
      previousLookId: currentLook.id,
      deltaSummary: mutation.userExplanation || `Semantic mutation applied for "${instruction}".`,
      constraintsAdded: Array.from(preserveCategories),
      aestheticShift: [
        { axis: 'formality', from: currentAxes.formality, to: newFormality },
        { axis: 'expressiveness', from: currentAxes.expressiveness, to: newExpressiveness },
        { axis: 'warmth', from: currentAxes.warmth, to: newWarmth },
        { axis: 'tailoringFit', from: currentAxes.tailoringFit, to: newTailoring },
      ],
      modelUsed: this.primaryModel,
      semanticMutation: mutation,
    };

    return {
      ...currentLook,
      id: `look-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      selectedDirection: {
        ...currentLook.selectedDirection,
        aestheticAxes: newAxes,
      },
      constraints: {
        preserveItemIds: Array.from(preserveItemIds),
        preserveCategories: Array.from(preserveCategories),
        negativeConstraints: Array.from(negativeConstraints),
        requestedChanges: mutation.newlyInferredPreferences || [],
        budgetLimit: newBudget,
        minimizeChanges: mutation.optimizationChanges?.minimizeNumberOfChanges ?? currentLook.constraints.minimizeChanges,
      },
      refinementHistory: [...currentLook.refinementHistory, refinementStep],
      updatedAt: new Date().toISOString(),
    };
  }

  private extractHairIntent(text: string): HairIntent | undefined {
    const normalized = text.toLowerCase();
    const hasHairCue = /\b(hair|braids?|curls?|curly|afro|bob|blonde|brunette|redhead|pixie|bangs|ponytail|updo|dreads?|dreadlocks|waves)\b/.test(normalized);
    if (!hasHairCue) return undefined;

    const style = [
      ['braids?', 'braids'], ['curls?|curly', 'curls'], ['afro', 'afro'], ['bob', 'bob'],
      ['pixie', 'pixie'], ['bangs', 'bangs'], ['ponytail', 'ponytail'], ['updo', 'updo'],
      ['dreads?|dreadlocks', 'dreadlocks'], ['waves', 'waves'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(normalized))?.[1];
    const color = [
      ['rainbow', 'rainbow'], ['blonde', 'blonde'], ['brunette', 'brunette'],
      ['redhead|red hair', 'red'], ['pink', 'pink'], ['purple|violet', 'purple'],
      ['blue', 'blue'], ['green', 'green'], ['silver|grey|gray', 'silver'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(normalized))?.[1];
    const length = [
      ['long', 'long'], ['short', 'short'], ['shoulder-length|shoulder length', 'shoulder-length'], ['medium', 'medium-length'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(normalized))?.[1];
    const description = [length, color, style].filter(Boolean).join(' ') || 'requested hair change';

    return { requested: true, description, color, style, length, visualizationStatus: 'captured_not_visualized' };
  }

  private applyHairIntentFromInstruction(look: LivingLook, instruction: string): LivingLook {
    const update = this.extractHairIntent(instruction);
    if (!update) return look;

    const previous = look.consultationState.hairIntent;
    const hairIntent: HairIntent = {
      ...previous,
      ...update,
      description: [update.length || previous?.length, update.color || previous?.color, update.style || previous?.style]
        .filter(Boolean)
        .join(' ') || update.description,
      visualizationStatus: 'captured_not_visualized',
    };

    return {
      ...look,
      consultationState: { ...look.consultationState, hairIntent },
      constraints: {
        ...look.constraints,
        requestedChanges: [
          ...look.constraints.requestedChanges,
          `Hair preference captured for professional handoff: ${hairIntent.description}`,
        ],
      },
      updatedAt: new Date().toISOString(),
    };
  }

  // =========================================================================
  // 4. PROFESSIONAL STYLE BRIEF SERIALIZATION
  // =========================================================================

  public generateStyleBrief(look: LivingLook): ProfessionalBrief {
    const briefId = `brief-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const context = look.consultationState.knownFromUser;
    const resolvedUnknowns = look.consultationState.materialUnknowns;

    const locationUnknown = resolvedUnknowns.find((u) => u.field === 'location_and_season');
    const dressCodeUnknown = resolvedUnknowns.find((u) => u.field === 'dress_code');
    const budgetUnknown = resolvedUnknowns.find((u) => u.field === 'budget_limit');

    const locationStr = locationUnknown?.value || locationUnknown?.assumedDefault || 'Manchester / September';
    const dressCodeStr = dressCodeUnknown?.value || dressCodeUnknown?.assumedDefault || 'Semi-formal';
    const budgetFormatted = look.constraints.budgetLimit
      ? `£${look.constraints.budgetLimit}`
      : budgetUnknown?.value || budgetUnknown?.assumedDefault || '£400';

    const keepInvariants = [
      ...look.constraints.preserveCategories.map((c) => `Locked category: ${c}`),
      ...look.constraints.preserveItemIds.map((id) => {
        const item = look.apparelItems.find((i) => i.id === id) || look.faceItems.find((i) => i.id === id);
        return item ? `Selected ${item.name} (${item.brand})` : `Item ID: ${id}`;
      }),
      'Base layers and comfortable footwear',
    ];

    const avoidConstraints = [
      ...look.constraints.negativeConstraints,
      'Black monochrome suiting (funeral palette)',
      'High-sheen synthetic polyester fabrics under flash photography',
    ];

    const selectedReferences = (look.references || []).map((r) => ({
      title: r.title,
      creatorOrStylist: r.creatorOrStylist || 'Verified Editorial Source',
      sourceUrl: r.sourceUrl,
      sourcePlatform: r.sourcePlatform,
      userLikes: r.userPreferenceNotes?.likes || 'Silhouette and lapel proportions',
      userRejects: r.userPreferenceNotes?.rejects || 'None',
    }));

    const candidateProducts = (look.selectedDirection?.candidateProducts || []).map((p) => ({
      name: p.productName,
      brandOrRetailer: p.retailer,
      priceFormatted: `${p.currency === 'GBP' ? '£' : '$'}${p.observedPrice}`,
      sourceUrl: p.sourceUrl,
      category: p.category,
      availability: p.availabilityStatus === 'in_stock' ? 'In Stock (Observed)' : 'Availability: UNKNOWN (Live Check Needed)',
    }));

    const garmentName = look.selectedDirection?.primaryGarment?.productName || 'garment';
    const garmentColor = look.selectedDirection?.primaryGarment?.attributes?.color || 'selected';

    const questionsForProfessional = [
      `1. Tailoring Alterations: For the selected ${garmentName}, what sleeve and waist taper adjustments are needed for the client's frame?`,
      `2. Fabric Behavior & Microclimate: Does the ${garmentColor} fabric provide suitable breathability and drape for ${locationStr} weather?`,
      `3. Ceremony Lighting & Tonal Harmony: Does the proposed palette harmonize with the wedding party without appearing conspicuous in photography?`,
      `4. Physical Proportions: Does the jacket stance and trouser break balance the client's shoulder posture in person?`,
    ];

    const boundaryRationale =
      'Styling.Help AI has structured the consultation context, conducted grounded web research, and visualized virtual drape. The questions above require physical tactile evaluation, bespoke measuring, and contextual human professional judgment that cannot responsibly be automated.';

    const brief: ProfessionalBrief = {
      id: briefId,
      lookId: look.id,
      generatedAt: new Date().toISOString(),
      occasion: context.rawOccasion || 'Special Occasion',
      userRole: context.userRole || 'Principal attendee',
      intentSummary: `${look.selectedDirection?.title || 'Selected Direction'}: ${look.selectedDirection?.aestheticHeadline || ''}${look.consultationState.hairIntent?.requested ? ` Hair preference captured for professional handoff (not rendered by Apparel VTO): ${look.consultationState.hairIntent.description}.` : ''}`,
      context: {
        location: locationStr,
        seasonDate: locationStr,
        dressCode: dressCodeStr,
        budgetFormatted,
      },
      keepInvariants,
      avoidConstraints,
      selectedReferences,
      candidateProducts,
      visualization: {
        imageUrl: look.realizedImageUrl || look.originalImageUrl,
        label: 'AI / Virtual Try-On Visualization',
        disclaimer: 'Virtual try-on simulation represents cut and color harmony; not a guarantee of physical tailoring fit.',
      },
      questionsForProfessional,
      boundaryRationale,
    };

    this.addLog({
      eventType: 'APPLICATION',
      evidenceLevel: 'INTERNAL_STATE',
      model: 'Style Brief Serializer',
      summary: `Serialized Living Style Brief (${brief.id}) with ${questionsForProfessional.length} questions for human stylist.`,
      details: { briefId, questions: questionsForProfessional },
    });

    return brief;
  }

  // =========================================================================
  // 5. EXPLICIT TEST FIXTURES (Strictly for Deterministic Unit Testing)
  // =========================================================================

  private buildExplicitTestFixtureConsultationState(
    intent: string,
    occasion: string,
    userRole?: string
  ): ConsultationState {
    return {
      observedFromPhoto: [
        'Adult subject with balanced proportions',
        'Natural lighting with neutral skin undertones',
      ],
      knownFromUser: {
        rawIntent: intent,
        rawOccasion: occasion,
        userRole: userRole || 'Principal Attendee',
      },
      hairIntent: this.extractHairIntent(intent),
      materialUnknowns: [
        {
          field: 'location_and_season',
          label: 'Ceremony Location & Date/Season',
          materialityReason: 'Season dictates fabric weight and breathability.',
          suggestedAnswers: ['Manchester, September (Autumn outdoor)', 'London, June (Summer indoor)'],
          assumedDefault: 'Manchester, September (Autumn)',
          status: 'ASSUMED',
        },
        {
          field: 'dress_code',
          label: 'Dress Code & Formality',
          materialityReason: 'Ensures tone complies with wedding party palette.',
          suggestedAnswers: ['Semi-formal / Contemporary tailored', 'Black-Tie / Tuxedo', 'Casual country'],
          assumedDefault: 'Semi-formal / Contemporary tailored',
          status: 'ASSUMED',
        },
        {
          field: 'budget_limit',
          label: 'Budget Ceiling',
          materialityReason: 'Constrains purchasable options.',
          suggestedAnswers: ['£250', '£400', '£800+'],
          assumedDefault: '£400',
          status: 'ASSUMED',
        },
        {
          field: 'preserved_items',
          label: 'Preserved Wardrobe Items',
          materialityReason: 'Locks invariants before new product selection.',
          suggestedAnswers: ['Keep existing shoes', 'Need complete look from scratch'],
          assumedDefault: 'Keep existing footwear',
          status: 'ASSUMED',
        },
      ],
      explicitAssumptions: [
        {
          field: 'ceremony_venue',
          assumption: 'Daytime ceremony transitioning to evening indoor reception',
          rationale: 'Standard cadence for contemporary wedding celebrations',
          impactOnDirection: 'Prioritizes mid-weight breathable tailoring over rigid tuxedo',
        },
      ],
      status: 'clarified',
    };
  }

  private buildExplicitTestFixtureLivingLook(
    consultationState: ConsultationState,
    _confirmedAnswers: Record<string, string>,
    userImageUrl: string
  ): LivingLook {
    const fixtureProduct: CandidateProduct = {
      id: 'fixture-product-01',
      productName: '[TEST_FIXTURE] Double-Breasted Tailored Overcoat',
      retailer: '[TEST_FIXTURE_RETAILER]',
      category: 'outerwear',
      observedPrice: 280,
      currency: 'GBP',
      sourceUrl: 'https://example.com/test-fixture-overcoat',
      garmentUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&auto=format&fit=crop&q=85',
      garmentCategory: 'upper_body',
      observedAt: new Date().toISOString(),
      availabilityStatus: 'unknown',
      availabilityConfidence: 0.5,
      aspectRationale: '[TEST_FIXTURE] Mid-weight tailored garment for unit test validation.',
      attributes: {
        color: 'Warm Camel',
        hexCode: '#C8A27A',
        formality: 'smart',
        styleTags: ['wedding', 'autumn', 'tailored'],
      },
    };

    const fixtureDirection: StylingDirection = {
      id: 'fixture-dir-01',
      directionNumber: '01',
      title: '[TEST_FIXTURE] Relaxed Contemporary Formal',
      aestheticHeadline: 'Soft-shouldered camel tailoring with modern tonal ease',
      whyThisWorks: 'Celebratory and dignified without appearing stiff.',
      references: [
        {
          id: 'fixture-ref-01',
          title: '[TEST_FIXTURE] Modern Occasion Tailoring Reference',
          creatorOrStylist: 'Test Editorial Fixture',
          sourceUrl: 'https://example.com/test-editorial',
          sourcePlatform: 'Test Platform',
          imageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=600',
          aspectRelevant: 'Silhouette & soft shoulder',
        },
      ],
      candidateProducts: [fixtureProduct],
      approximateTotalCost: 280,
      currency: 'GBP',
      primaryGarment: fixtureProduct,
      aestheticAxes: { formality: 70, expressiveness: 45, warmth: 80, tailoringFit: 60 },
    };

    return {
      id: `look-fixture-${Date.now()}`,
      userIntent: consultationState.knownFromUser.rawIntent,
      occasion: consultationState.knownFromUser.rawOccasion,
      consultationState,
      selectedDirection: fixtureDirection,
      candidateDirections: [fixtureDirection],
      faceItems: [],
      apparelItems: [{
        id: fixtureProduct.id,
        name: fixtureProduct.productName,
        brand: fixtureProduct.retailer,
        category: fixtureProduct.category,
        domain: 'apparel',
        thumbnailUrl: fixtureProduct.garmentUrl || '',
        assetUrl: fixtureProduct.garmentUrl || '',
        garmentUrl: fixtureProduct.garmentUrl,
        garmentCategory: 'upper_body',
        price: fixtureProduct.observedPrice,
        currency: fixtureProduct.currency,
        attributes: fixtureProduct.attributes,
      }],
      candidateProducts: [fixtureProduct],
      references: fixtureDirection.references,
      provenance: [],
      originalImageUrl: userImageUrl,
      realizationStatus: 'idle',
      constraints: {
        preserveItemIds: [],
        preserveCategories: [],
        negativeConstraints: [],
        requestedChanges: [],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      refinementHistory: [],
      professionalQuestions: [],
    };
  }
}
