export type DomainType = 'facestylr' | 'apparel' | 'footwear' | 'accessory';

export type StyleCategory =
  | 'eyewear'
  | 'earrings'
  | 'lipstick'
  | 'outerwear'
  | 'top'
  | 'bottom'
  | 'dress'
  | 'footwear'
  | 'accessory';

export type FormalityLevel = 'casual' | 'smart' | 'editorial' | 'avant-garde' | 'black-tie';

export type Look = LivingLook;

export interface StyleItem {
  id: string;
  name: string;
  brand: string;
  category: StyleCategory;
  domain: DomainType;
  thumbnailUrl: string;
  assetUrl: string;
  garmentUrl?: string; // Public reference URL for YouCam VTO API
  garmentCategory?: 'upper_body' | 'lower_body' | 'dress' | 'overall';
  price: number;
  currency: string;
  attributes: {
    color: string;
    hexCode: string;
    formality: FormalityLevel;
    styleTags: string[];
    anchor?: {
      topPercent: number;
      leftPercent: number;
      widthPercent: number;
      rotateDeg?: number;
    };
  };
  provenanceUrl?: string;
  retailer?: string;
}

export type EpistemicCategory =
  | 'SOURCE_REFERENCE'     // Created by original creator/stylist
  | 'USER_INTENT'         // What user likes/dislikes about reference
  | 'AI_INTERPRETATION'   // Gemini inference about how references combine
  | 'AI_VISUALIZATION'    // YouCam generative VTO virtual representation
  | 'PROFESSIONAL_JUDGMENT'; // Real human professional feedback

export interface ProvenanceRecord {
  id: string;
  category: EpistemicCategory;
  title: string;
  creatorOrStylist?: string;
  sourceUrl?: string;
  sourcePlatform?: string;
  aspectRelevant: string;
  evidenceNotes?: string;
  timestamp: string;
}

export interface StylingReference {
  id: string;
  title: string;
  creatorOrStylist?: string;
  sourceUrl: string;
  sourcePlatform: string;
  imageUrl: string;
  aspectRelevant: string; // e.g. "Silhouette & unstructured lapel"
  userPreferenceNotes?: {
    likes?: string;
    rejects?: string;
  };
  groundingConfidence?: number;
}

export type ProductAvailability = 'in_stock' | 'limited' | 'unknown' | 'out_of_stock';

export interface CandidateProduct {
  id: string;
  productName: string;
  retailer: string;
  category: StyleCategory;
  observedPrice: number;
  currency: string;
  sourceUrl: string;
  imageUrl?: string;
  garmentUrl?: string; // High-res image suitable for YouCam VTO
  garmentCategory?: 'upper_body' | 'lower_body' | 'dress' | 'overall';
  observedAt: string;
  availabilityStatus: ProductAvailability;
  availabilityConfidence: number;
  aspectRationale: string;
  attributes: {
    color: string;
    hexCode: string;
    formality: FormalityLevel;
    styleTags: string[];
  };
}

export interface StylingDirection {
  id: string;
  directionNumber: string; // e.g. "01", "02", "03"
  title: string;
  aestheticHeadline: string;
  whyThisWorks: string;
  references: StylingReference[];
  candidateProducts: CandidateProduct[];
  approximateTotalCost: number;
  currency: string;
  primaryGarment: CandidateProduct;
  aestheticAxes: {
    formality: number; // 0 to 100
    expressiveness: number; // 0 to 100
    warmth: number; // 0 to 100
    tailoringFit: number; // 0 (relaxed) to 100 (architectural)
  };
}

export interface ConsultationUnknown {
  field: string;
  label: string;
  materialityReason: string; // Why Gemini needs this (e.g. "Season dictates fabric weight and breathability")
  suggestedAnswers: string[];
  assumedDefault?: string;
  status: 'ASSUMED' | 'USER_CONFIRMED';
  value?: string;
}

/**
 * A hairstyle preference the user explicitly requested. It is captured for
 * consultation and professional handoff, but is not rendered by Apparel VTO.
 */
export interface HairIntent {
  requested: boolean;
  description: string;
  color?: string;
  style?: string;
  length?: string;
  visualizationStatus: 'captured_not_visualized';
}

export interface ConsultationState {
  observedFromPhoto: string[];
  knownFromUser: {
    rawIntent: string;
    rawOccasion: string;
    userRole?: string;
  };
  hairIntent?: HairIntent;
  materialUnknowns: ConsultationUnknown[];
  explicitAssumptions: Array<{
    field: string;
    assumption: string;
    rationale: string;
    impactOnDirection: string;
  }>;
  status: 'initial' | 'clarified' | 'ready_for_research';
}

export interface LivingLookConstraints {
  preserveItemIds: string[];
  preserveCategories: StyleCategory[];
  negativeConstraints: string[]; // e.g. ['no black suiting', 'no synthetic shine']
  requestedChanges: string[];
  budgetLimit?: number;
  currency?: string;
  minimizeChanges?: boolean;
}

export type LookConstraints = LivingLookConstraints;

/**
 * Structured Semantic Mutation produced by Gemini (or explicit unit test fixture)
 * Evaluated by Gemini LLM and applied to the Living Look state.
 */
export interface SemanticMutation {
  preserveCategories: StyleCategory[];
  preserveItemIds: string[];
  negativeConstraints: string[];
  aestheticAxisChanges: {
    formality?: number;      // Delta (-100 to +100) or absolute override
    expressiveness?: number; // Delta (-100 to +100)
    warmth?: number;         // Delta (-100 to +100)
    tailoringFit?: number;   // Delta (-100 to +100)
  };
  optimizationChanges: {
    minimizeNumberOfChanges?: boolean;
    budgetLimit?: number;
  };
  newlyInferredPreferences?: string[];
  unresolvedAmbiguities?: string[];
  userExplanation?: string;
}

export interface RefinementStep {
  instruction: string;
  timestamp: string;
  previousLookId: string;
  deltaSummary: string;
  constraintsAdded: string[];
  aestheticShift: {
    axis: string;
    from: number;
    to: number;
  }[];
  modelUsed: string;
  semanticMutation?: SemanticMutation;
}

export interface LivingLook {
  id: string;
  title?: string;
  narrative?: string;
  intent?: string;
  userIntent: string;
  occasion: string;
  consultationState: ConsultationState;
  selectedDirection: StylingDirection;
  candidateDirections: StylingDirection[];
  faceItems: StyleItem[];
  apparelItems: StyleItem[];
  candidateProducts: CandidateProduct[];
  references: StylingReference[];
  provenance: ProvenanceRecord[];
  originalImageUrl: string;
  realizedImageUrl?: string;
  realizationProvider?: 'youcam_vto' | 'local_preview_fallback';
  realizationStatus: 'idle' | 'running' | 'success' | 'failed';
  vtoTaskId?: string;
  constraints: LivingLookConstraints;
  createdAt: string;
  updatedAt: string;
  refinementHistory: RefinementStep[];
  professionalQuestions: string[];
}

export interface ProfessionalBrief {
  id: string;
  lookId: string;
  generatedAt: string;
  occasion: string;
  userRole: string;
  intentSummary: string;
  context: {
    location: string;
    seasonDate: string;
    dressCode: string;
    budgetFormatted: string;
  };
  keepInvariants: string[];
  avoidConstraints: string[];
  selectedReferences: Array<{
    title: string;
    creatorOrStylist?: string;
    sourceUrl: string;
    sourcePlatform: string;
    userLikes: string;
    userRejects: string;
  }>;
  candidateProducts: Array<{
    name: string;
    brandOrRetailer: string;
    priceFormatted: string;
    sourceUrl: string;
    category: string;
    availability: string;
  }>;
  visualization: {
    imageUrl: string;
    label: string; // "AI / Virtual Try-On Visualization"
    disclaimer: string;
  };
  questionsForProfessional: string[];
  boundaryRationale: string;
}

export type PaymentStatus =
  | 'NOT_STARTED'
  | 'CHECKOUT_CREATED'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED';

export type ReviewStatus =
  | 'NOT_REQUESTED'
  | 'QUEUED'
  | 'IN_REVIEW'
  | 'COMPLETED';

export interface ProReviewOrder {
  id: string;
  briefId: string;
  createdAt: string;
  tier: 'express_review' | 'bespoke_consultation';
  price: number;
  currency: string;
  paymentStatus: PaymentStatus;
  reviewStatus: ReviewStatus;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  assignedStylist?: {
    name: string;
    title: string;
    credentials?: string;
    avatarUrl?: string;
  };
  userNotes?: string;
  stylistFeedback?: {
    submittedAt: string;
    answersToQuestions: Record<string, string>;
    overallVerdict: string;
    alterationRecommendations: string[];
    stylingNotes: string;
    signOffName: string;
  };
}

/**
 * Two-dimensional telemetry taxonomy:
 * eventType: Who/what executed
 * evidenceLevel: Epistemic level of proof
 */
export type EventType = 'MODEL' | 'TOOL' | 'APPLICATION' | 'HUMAN' | 'BUSINESS';

export type EvidenceLevel =
  | 'EXTERNAL_VERIFIED' // Cryptographically verified external proof (e.g. signed Stripe webhook, verified live task)
  | 'EXTERNAL_RESPONSE' // Raw external API HTTP response (Gemini, Google Search, YouCam)
  | 'INTERNAL_STATE'    // Application state mutation, in-memory store
  | 'USER_REPORTED'     // User input, answers, interactions
  | 'TEST_FIXTURE';     // Explicit offline fixture data for automated unit tests

export interface AIOperationLog {
  id: string;
  timestamp: string;
  eventType: EventType;
  evidenceLevel: EvidenceLevel;
  type?: string; // Backward compatibility tag
  model: string;
  summary: string;
  details?: Record<string, any>;
  latencyMs?: number;
  promptTokens?: number;
  candidatesTokens?: number;
  searchQueries?: string[];
  groundingChunkCount?: number;
  sourceAttributions?: Array<{ uri: string; title: string }>;
}

export interface SampleModel {
  id: string;
  name: string;
  imageUrl: string;
  description: string;
  faceAnchors?: {
    eyewear: { topPercent: number; leftPercent: number; widthPercent: number; rotateDeg?: number };
    earrings: { topPercent: number; leftPercent: number; widthPercent: number; rotateDeg?: number };
  };
}
