import { StyleItem, Look, LookConstraints, StyleCategory, FormalityLevel, StylingDirection, HairIntent } from '../src/types.js';
import { CATALOG } from './catalog.js';

export interface ComposeRequest {
  userImageUrl: string;
  intent: string;
}

export interface RefineRequest {
  currentLook: Look;
  instruction: string;
  explicitPreserveItemIds?: string[];
  explicitPreserveCategories?: StyleCategory[];
}

export interface ParsedIntent {
  raw: string;
  cleanText: string;
  targetFormality: FormalityLevel;
  primaryKeywords: string[];
  colorPaletteAffinity: 'warm' | 'cool' | 'monochrome' | 'bold' | 'neutral';
  detectedColors: string[];
  detectedGarments: string[];
  toneNarrative: string;
  wantsEyewear: boolean;
  wantsEarrings: boolean;
  wantsLipstick: boolean;
  wantsOuterwear: boolean;
  hasHairCues: boolean;
  hairIntent?: HairIntent;
  isHairOnlyRequest: boolean;
  hasBeautyCues: boolean;
  isMaleSubject: boolean;
  interpretiveNotes: string[];
}

export class StylrComposer {
  /**
   * Universal Semantic Intent Parser
   * Evaluates prompt intent, context, aesthetics, colors, categories, and subject identity.
   */
  public parseIntent(text: string, userImageUrl: string = ''): ParsedIntent {
    const raw = text || '';
    const cleanText = raw.trim().toLowerCase();
    const isMaleSubject =
      userImageUrl.toLowerCase().includes('marcus') ||
      cleanText.includes('men') ||
      cleanText.includes('male') ||
      cleanText.includes('him') ||
      cleanText.includes('his') ||
      cleanText.includes('gentleman');

    const words = cleanText.split(/[\s,.;:!?+_\-/]+/).filter((w) => w.length > 1);
    const hairIntent = this.extractHairIntent(cleanText);
    const isHairOnlyRequest = !!hairIntent && !this.hasNonHairStylingCue(cleanText);

    const interpretiveNotes: string[] = [];
    if (hairIntent) {
      interpretiveNotes.push(
        `Captured hairstyle request (${hairIntent.description}) for professional handoff; Apparel VTO does not alter hair.`
      );
    }

    // --- 1. Formality & Aesthetic Vibe Detection ---
    let targetFormality: FormalityLevel = 'smart';
    let toneNarrative = 'A balanced, elevated contemporary ensemble';

    // Avant-garde / Statement / Experimental / Festival / Cyberpunk / Alternative
    if (
      !isHairOnlyRequest &&
      (cleanText.includes('rainbow') ||
      cleanText.includes('braid') ||
      cleanText.includes('stranger') ||
      cleanText.includes('avant-garde') ||
      cleanText.includes('fashion week') ||
      cleanText.includes('runway') ||
      cleanText.includes('dramatic') ||
      cleanText.includes('sculptural') ||
      cleanText.includes('cyberpunk') ||
      cleanText.includes('goth') ||
      cleanText.includes('punk') ||
      cleanText.includes('festival') ||
      cleanText.includes('bold') ||
      cleanText.includes('edgy') ||
      cleanText.includes('eccentric') ||
      cleanText.includes('prismatic') ||
      cleanText.includes('deconstructed'))) {
      targetFormality = 'avant-garde';
      toneNarrative = 'An expressive, avant-garde composition with sculptural statement silhouettes and vibrant textural contrast';
      if (cleanText.includes('rainbow') || cleanText.includes('braid')) {
        interpretiveNotes.push('Harmonized expressive hairstyle & chromatic cues with bold avant-garde statement pieces');
      }
    }
    // High Editorial / Architectural / Evening / Gala / Nocturne / Red Carpet
    else if (
      cleanText.includes('architectural') ||
      cleanText.includes('editorial') ||
      cleanText.includes('evening') ||
      cleanText.includes('gala') ||
      cleanText.includes('nocturne') ||
      cleanText.includes('black tie') ||
      cleanText.includes('tuxedo') ||
      cleanText.includes('glamour') ||
      cleanText.includes('luxury') ||
      cleanText.includes('red carpet') ||
      cleanText.includes('couture') ||
      cleanText.includes('tailored')
    ) {
      targetFormality = 'editorial';
      toneNarrative = 'An architectural, high-editorial composition with structured proportions and refined nighttime sophistication';
    }
    // Casual / Streetwear / Tokyo / Minimalist / Relaxed / Everyday / Coffee Walk
    else if (
      cleanText.includes('tech') ||
      cleanText.includes('casual') ||
      cleanText.includes('coffee') ||
      cleanText.includes('minimalist') ||
      cleanText.includes('tokyo') ||
      cleanText.includes('streetwear') ||
      cleanText.includes('street') ||
      cleanText.includes('denim') ||
      cleanText.includes('relaxed') ||
      cleanText.includes('everyday') ||
      cleanText.includes('comfy') ||
      cleanText.includes('summer') ||
      cleanText.includes('breezy') ||
      cleanText.includes('boho') ||
      cleanText.includes('bohemian') ||
      cleanText.includes('sporty')
    ) {
      targetFormality = 'casual';
      toneNarrative = 'A clean, minimalist modernist look with relaxed utilitarian lines and effortless street elegance';
    }
    // Smart / Keynote / Corporate / Executive / Modern
    else if (
      cleanText.includes('keynote') ||
      cleanText.includes('business') ||
      cleanText.includes('corporate') ||
      cleanText.includes('smart') ||
      cleanText.includes('autumn') ||
      cleanText.includes('executive') ||
      cleanText.includes('presentation') ||
      cleanText.includes('academic') ||
      cleanText.includes('preppy') ||
      cleanText.includes('elevated')
    ) {
      targetFormality = 'smart';
      toneNarrative = 'A sharp, refined smart-casual ensemble tailored for high-profile executive presence';
    }

    // --- 2. Color & Palette Affinity Detection ---
    let colorPaletteAffinity: 'warm' | 'cool' | 'monochrome' | 'bold' | 'neutral' = 'neutral';
    const detectedColors: string[] = [];

    // Bold / Chromatic / Vibrant / Rainbow / Crimson / Emerald
    if (
      !isHairOnlyRequest &&
      (cleanText.includes('rainbow') ||
      cleanText.includes('colorful') ||
      cleanText.includes('multi-color') ||
      cleanText.includes('multicolor') ||
      cleanText.includes('vibrant') ||
      cleanText.includes('prismatic') ||
      cleanText.includes('neon') ||
      cleanText.includes('crimson') ||
      cleanText.includes('ruby') ||
      cleanText.includes('red') ||
      cleanText.includes('berry') ||
      cleanText.includes('magenta') ||
      cleanText.includes('fuchsia') ||
      cleanText.includes('electric') ||
      cleanText.includes('pink') ||
      cleanText.includes('purple') ||
      cleanText.includes('violet') ||
      cleanText.includes('statement'))) {
      colorPaletteAffinity = 'bold';
      if (cleanText.includes('rainbow')) detectedColors.push('rainbow');
      if (cleanText.includes('crimson') || cleanText.includes('red')) detectedColors.push('crimson');
      if (cleanText.includes('berry') || cleanText.includes('pink') || cleanText.includes('purple')) detectedColors.push('berry');
    }
    // Warm / Autumn / Earthy / Camel / Terracotta / Gold / Amber
    else if (
      cleanText.includes('autumn') ||
      cleanText.includes('warm') ||
      cleanText.includes('camel') ||
      cleanText.includes('cognac') ||
      cleanText.includes('terracotta') ||
      cleanText.includes('gold') ||
      cleanText.includes('amber') ||
      cleanText.includes('rust') ||
      cleanText.includes('bronze') ||
      cleanText.includes('sand') ||
      cleanText.includes('tan') ||
      cleanText.includes('brown') ||
      cleanText.includes('olive') ||
      cleanText.includes('honey')
    ) {
      colorPaletteAffinity = 'warm';
      if (cleanText.includes('camel')) detectedColors.push('camel');
      if (cleanText.includes('gold')) detectedColors.push('gold');
      if (cleanText.includes('amber') || cleanText.includes('cognac')) detectedColors.push('amber');
      if (cleanText.includes('terracotta')) detectedColors.push('terracotta');
    }
    // Monochrome / Obsidian / Charcoal / Noir / Black / Slate
    else if (
      cleanText.includes('black') ||
      cleanText.includes('monochrome') ||
      cleanText.includes('charcoal') ||
      cleanText.includes('obsidian') ||
      cleanText.includes('noir') ||
      cleanText.includes('dark') ||
      cleanText.includes('slate') ||
      cleanText.includes('carbon') ||
      cleanText.includes('gunmetal')
    ) {
      colorPaletteAffinity = 'monochrome';
      detectedColors.push('black', 'charcoal');
    }
    // Cool / Silver / Titanium / Platinum / Emerald / Blue / Indigo
    else if (
      cleanText.includes('silver') ||
      cleanText.includes('cool') ||
      cleanText.includes('emerald') ||
      cleanText.includes('green') ||
      cleanText.includes('blue') ||
      cleanText.includes('indigo') ||
      cleanText.includes('titanium') ||
      cleanText.includes('frost')
    ) {
      colorPaletteAffinity = 'cool';
      if (cleanText.includes('silver')) detectedColors.push('silver');
      if (cleanText.includes('emerald') || cleanText.includes('green')) detectedColors.push('emerald');
      if (cleanText.includes('indigo') || cleanText.includes('blue')) detectedColors.push('indigo');
    }
    // Neutral / Ivory / Silk / White / Cream
    else if (
      cleanText.includes('ivory') ||
      cleanText.includes('white') ||
      cleanText.includes('cream') ||
      cleanText.includes('silk') ||
      cleanText.includes('ecru') ||
      cleanText.includes('nude')
    ) {
      colorPaletteAffinity = 'neutral';
      detectedColors.push('ivory');
    }

    // --- 3. Domain & Category Intent Analysis ---
    const detectedGarments: string[] = [];
    if (cleanText.includes('trench')) detectedGarments.push('trench');
    if (cleanText.includes('blazer') || cleanText.includes('tuxedo')) detectedGarments.push('blazer');
    if (cleanText.includes('coat') || cleanText.includes('overcoat')) detectedGarments.push('coat');
    if (cleanText.includes('denim') || cleanText.includes('trucker')) detectedGarments.push('denim');
    if (cleanText.includes('blouse') || cleanText.includes('shirt') || cleanText.includes('top')) detectedGarments.push('blouse');
    if (cleanText.includes('shell') || cleanText.includes('tech jacket')) detectedGarments.push('tech shell');
    if (cleanText.includes('smoking jacket') || cleanText.includes('velvet')) detectedGarments.push('velvet jacket');

    // Hair / Hairstyle detection
    const hasHairCues = !!hairIntent;

    // Beauty / Cosmetics detection
    const hasBeautyCues =
      cleanText.includes('lip') ||
      cleanText.includes('lipstick') ||
      cleanText.includes('makeup') ||
      cleanText.includes('tint') ||
      cleanText.includes('rouge') ||
      cleanText.includes('gloss') ||
      cleanText.includes('balm') ||
      cleanText.includes('beauty');

    // Category Desirability
    const mentionsEyewear =
      cleanText.includes('glasses') ||
      cleanText.includes('sunglasses') ||
      cleanText.includes('frames') ||
      cleanText.includes('eyewear') ||
      cleanText.includes('optical') ||
      cleanText.includes('shades') ||
      cleanText.includes('aviator') ||
      cleanText.includes('cat-eye') ||
      cleanText.includes('specs');

    const mentionsEarrings =
      cleanText.includes('earring') ||
      cleanText.includes('earrings') ||
      cleanText.includes('jewelry') ||
      cleanText.includes('jewel') ||
      cleanText.includes('pearl') ||
      cleanText.includes('drops') ||
      cleanText.includes('hoops') ||
      cleanText.includes('studs') ||
      cleanText.includes('cuff');

    let wantsEyewear =
      mentionsEyewear ||
      cleanText.includes('keynote') ||
      cleanText.includes('tokyo') ||
      cleanText.includes('coffee') ||
      cleanText.includes('architectural') ||
      cleanText.includes('sun') ||
      cleanText.includes('festival') ||
      (!isHairOnlyRequest && cleanText.includes('rainbow')) ||
      cleanText.includes('street') ||
      cleanText.includes('minimalist');

    let wantsEarrings =
      mentionsEarrings ||
      (!isMaleSubject &&
        (cleanText.includes('gala') ||
          cleanText.includes('evening') ||
          cleanText.includes('glamour') ||
          cleanText.includes('nocturne') ||
          cleanText.includes('festival') ||
          (!isHairOnlyRequest && cleanText.includes('rainbow')) ||
          cleanText.includes('bold')));

    let wantsLipstick =
      hasBeautyCues ||
      (!isMaleSubject &&
        (cleanText.includes('gala') ||
          cleanText.includes('beauty') ||
          cleanText.includes('red carpet') ||
          cleanText.includes('evening') ||
          (!isHairOnlyRequest && cleanText.includes('rainbow'))));

    let wantsOuterwear = true;

    // Explicit Negations
    if (
      cleanText.includes('no glasses') ||
      cleanText.includes('remove glasses') ||
      cleanText.includes('without glasses') ||
      cleanText.includes('no sunglasses') ||
      cleanText.includes('take off glasses') ||
      cleanText.includes('no eyewear') ||
      cleanText.includes('drop glasses')
    ) {
      wantsEyewear = false;
      interpretiveNotes.push('Excluded eyewear per explicit instruction');
    }

    if (
      cleanText.includes('no earrings') ||
      cleanText.includes('no jewelry') ||
      cleanText.includes('remove jewelry') ||
      cleanText.includes('remove earrings') ||
      cleanText.includes('without jewelry') ||
      cleanText.includes('without earrings')
    ) {
      wantsEarrings = false;
      interpretiveNotes.push('Excluded jewelry per explicit instruction');
    }

    if (
      cleanText.includes('no makeup') ||
      cleanText.includes('no lipstick') ||
      cleanText.includes('remove lipstick') ||
      cleanText.includes('remove makeup') ||
      cleanText.includes('natural lips') ||
      isMaleSubject
    ) {
      wantsLipstick = false;
    }

    if (isMaleSubject && !mentionsEarrings) {
      wantsEarrings = false;
    }

    return {
      raw: text,
      cleanText,
      targetFormality,
      primaryKeywords: words,
      colorPaletteAffinity,
      detectedColors,
      detectedGarments,
      toneNarrative,
      wantsEyewear,
      wantsEarrings,
      wantsLipstick,
      wantsOuterwear,
      hasHairCues,
      hairIntent,
      isHairOnlyRequest,
      hasBeautyCues,
      isMaleSubject,
      interpretiveNotes,
    };
  }

  /**
   * Universal 6-Dimensional Catalog Scorer
   * Evaluates each StyleItem against the parsed intent, constraints, and subject context.
   */
  public scoreItem(item: StyleItem, intent: ParsedIntent, excludedItemIds: Set<string>): number {
    if (excludedItemIds.has(item.id)) return -100;

    let score = 0;
    const itemNameLower = item.name.toLowerCase();
    const itemBrandLower = item.brand.toLowerCase();
    const itemColorLower = item.attributes.color.toLowerCase();

    // 1. Direct Item / Name / Brand / Color token match (Weight: +50 to +80)
    for (const keyword of intent.primaryKeywords) {
      if (keyword.length < 3) continue;
      if (itemNameLower.includes(keyword)) score += 35;
      if (itemBrandLower.includes(keyword)) score += 25;
      if (itemColorLower.includes(keyword)) score += 30;
    }

    // 2. Specific Garment / Category match (Weight: +40)
    for (const garment of intent.detectedGarments) {
      if (itemNameLower.includes(garment) || item.attributes.styleTags.includes(garment)) {
        score += 45;
      }
    }

    // 3. Style Tag Matching (Weight: +25 per match)
    for (const tag of item.attributes.styleTags) {
      if (intent.primaryKeywords.includes(tag)) {
        score += 25;
      }
      if (intent.cleanText.includes(tag)) {
        score += 15;
      }
    }

    // 4. Formality Level Match (Weight: +35)
    if (item.attributes.formality === intent.targetFormality) {
      score += 35;
    }

    // 5. Palette / Color Affinity Match (Weight: +30)
    if (intent.colorPaletteAffinity === 'bold') {
      if (['#E63946', '#8B1E2B', '#A01A7D', '#18453B', '#111215'].includes(item.attributes.hexCode)) {
        score += 30;
      }
      if (item.attributes.styleTags.includes('rainbow') || item.attributes.styleTags.includes('vibrant')) {
        score += 40;
      }
    } else if (intent.colorPaletteAffinity === 'warm') {
      if (['#C8A27A', '#8B5A2B', '#A0522D', '#D4AF37', '#C46247', '#C5A059', '#D2B48C'].includes(item.attributes.hexCode)) {
        score += 30;
      }
    } else if (intent.colorPaletteAffinity === 'monochrome') {
      if (['#111215', '#1A1A1A', '#2C3038', '#18191C', '#4A4E58'].includes(item.attributes.hexCode)) {
        score += 30;
      }
    } else if (intent.colorPaletteAffinity === 'cool') {
      if (['#B0B5BA', '#E5E4E2', '#18453B', '#2B4C7E'].includes(item.attributes.hexCode)) {
        score += 30;
      }
    } else if (intent.colorPaletteAffinity === 'neutral') {
      if (['#F8F6F0', '#BE8C74', '#D2B48C', '#B0B5BA'].includes(item.attributes.hexCode)) {
        score += 25;
      }
    }

    // 6. A hair-only request must not be silently substituted with chromatic or statement apparel/accessories.
    const isHairDrivenStatementItem =
      item.attributes.styleTags.includes('braids') ||
      item.attributes.styleTags.includes('rainbow') ||
      item.attributes.styleTags.includes('vibrant') ||
      item.attributes.styleTags.includes('statement') ||
      item.attributes.styleTags.includes('avant-garde');
    if (intent.isHairOnlyRequest && isHairDrivenStatementItem) {
      score -= 100;
    } else if (intent.hasHairCues && isHairDrivenStatementItem) {
      score += 35;
    }

    return score;
  }

  private pickBestItem(category: StyleCategory, intent: ParsedIntent, excludedIds: Set<string>): StyleItem {
    const candidates = CATALOG.filter((i) => i.category === category);
    if (candidates.length === 0) throw new Error(`No candidates in catalog for category: ${category}`);

    candidates.sort((a, b) => this.scoreItem(b, intent, excludedIds) - this.scoreItem(a, intent, excludedIds));
    return candidates[0];
  }

  /**
   * Compose a structured Look from a user portrait and initial styling intent.
   * Seamlessly synthesizes FaceStylr and YouCam Apparel items.
   */
  public composeLook(req: ComposeRequest): Look {
    const intent = this.parseIntent(req.intent, req.userImageUrl);
    const lookId = `look-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const excludedIds = new Set<string>();

    // Select primary apparel piece
    const outerwear = this.pickBestItem('outerwear', intent, excludedIds);

    // Intelligently select face items based on prompt intent & styling harmony
    const faceItems: StyleItem[] = [];

    if (intent.wantsEyewear) {
      faceItems.push(this.pickBestItem('eyewear', intent, excludedIds));
    }
    if (intent.wantsEarrings) {
      faceItems.push(this.pickBestItem('earrings', intent, excludedIds));
    }
    if (intent.wantsLipstick) {
      faceItems.push(this.pickBestItem('lipstick', intent, excludedIds));
    }

    const title = this.generateTitle(intent, outerwear);
    const faceDescription =
      faceItems.length > 0
        ? ` with 3D-anchored ${faceItems.map((i) => i.name).join(' and ')}`
        : '';
    const narrative = `${intent.toneNarrative}. Tailoring ${outerwear.name}${faceDescription} for generative apparel realization.`;

    const primaryProduct = {
      id: outerwear.id,
      productName: outerwear.name,
      retailer: outerwear.brand,
      category: outerwear.category,
      observedPrice: outerwear.price,
      currency: outerwear.currency,
      sourceUrl: 'https://styling.help/verified-products',
      garmentUrl: outerwear.garmentUrl || outerwear.assetUrl,
      garmentCategory: outerwear.garmentCategory || 'upper_body',
      observedAt: new Date().toISOString(),
      availabilityStatus: 'in_stock' as const,
      availabilityConfidence: 0.95,
      aspectRationale: narrative,
      attributes: outerwear.attributes,
    };

    const direction: StylingDirection = {
      id: 'dir-legacy',
      directionNumber: '01',
      title,
      aestheticHeadline: narrative,
      whyThisWorks: narrative,
      references: [],
      candidateProducts: [primaryProduct],
      approximateTotalCost: outerwear.price,
      currency: outerwear.currency,
      primaryGarment: primaryProduct,
      aestheticAxes: { formality: 70, expressiveness: 50, warmth: 50, tailoringFit: 70 },
    };

    return {
      id: lookId,
      title,
      narrative,
      intent: req.intent,
      userIntent: req.intent,
      occasion: req.intent,
      consultationState: {
        observedFromPhoto: [],
        knownFromUser: { rawIntent: req.intent, rawOccasion: req.intent },
        hairIntent: intent.hairIntent,
        materialUnknowns: [],
        explicitAssumptions: [],
        status: 'initial',
      },
      selectedDirection: direction,
      candidateDirections: [direction],
      faceItems,
      apparelItems: [outerwear],
      candidateProducts: [primaryProduct],
      references: [],
      provenance: [],
      originalImageUrl: req.userImageUrl,
      realizationProvider: 'youcam_vto',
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

  /**
   * Recompose an existing Look based on natural language refinement instructions
   * and structured preservation constraints.
   */
  public refineLook(req: RefineRequest): Look {
    const { currentLook, instruction } = req;
    const lowerInst = (instruction || '').toLowerCase();

    // Parse structured constraints from instruction & explicit parameters
    const preserveItemIds = new Set<string>(req.explicitPreserveItemIds || currentLook.constraints.preserveItemIds || []);
    const preserveCategories = new Set<StyleCategory>(req.explicitPreserveCategories || currentLook.constraints.preserveCategories || []);
    const requestedChanges: string[] = [];

    // 1. Explicit Removals / Negations
    let removeEyewear = false;
    let removeEarrings = false;
    let removeLipstick = false;

    if (
      lowerInst.includes('no glasses') ||
      lowerInst.includes('remove glasses') ||
      lowerInst.includes('without glasses') ||
      lowerInst.includes('take off glasses') ||
      lowerInst.includes('drop glasses') ||
      lowerInst.includes('no eyewear') ||
      lowerInst.includes('remove sunglasses')
    ) {
      removeEyewear = true;
      preserveCategories.delete('eyewear');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'eyewear') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Remove Eyewear');
    }

    if (
      lowerInst.includes('no earrings') ||
      lowerInst.includes('remove earrings') ||
      lowerInst.includes('no jewelry') ||
      lowerInst.includes('remove jewelry') ||
      lowerInst.includes('without earrings') ||
      lowerInst.includes('without jewelry')
    ) {
      removeEarrings = true;
      preserveCategories.delete('earrings');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'earrings') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Remove Earrings');
    }

    if (
      lowerInst.includes('no makeup') ||
      lowerInst.includes('no lipstick') ||
      lowerInst.includes('remove lipstick') ||
      lowerInst.includes('remove makeup')
    ) {
      removeLipstick = true;
      preserveCategories.delete('lipstick');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'lipstick') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Remove Lipstick');
    }

    // 2. Explicit Preservation Constraints
    if (
      lowerInst.includes('keep the jacket') ||
      lowerInst.includes('keep the coat') ||
      lowerInst.includes('keep the blazer') ||
      lowerInst.includes('keep outerwear') ||
      lowerInst.includes('keep jacket') ||
      lowerInst.includes('keep apparel')
    ) {
      preserveCategories.add('outerwear');
      currentLook.apparelItems.forEach((item) => {
        if (item.category === 'outerwear') preserveItemIds.add(item.id);
      });
      requestedChanges.push('Preserve Outerwear');
    }

    if (
      !removeEyewear &&
      (lowerInst.includes('keep the glasses') ||
        lowerInst.includes('keep the frames') ||
        lowerInst.includes('keep eyewear') ||
        lowerInst.includes('keep sunglasses'))
    ) {
      preserveCategories.add('eyewear');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'eyewear') preserveItemIds.add(item.id);
      });
      requestedChanges.push('Preserve Eyewear');
    }

    if (
      !removeEarrings &&
      (lowerInst.includes('keep the earrings') ||
        lowerInst.includes('keep the jewelry') ||
        lowerInst.includes('keep earrings'))
    ) {
      preserveCategories.add('earrings');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'earrings') preserveItemIds.add(item.id);
      });
      requestedChanges.push('Preserve Earrings');
    }

    if (
      !removeLipstick &&
      (lowerInst.includes('keep the lipstick') ||
        lowerInst.includes('keep the lip') ||
        lowerInst.includes('keep makeup'))
    ) {
      preserveCategories.add('lipstick');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'lipstick') preserveItemIds.add(item.id);
      });
      requestedChanges.push('Preserve Lipstick');
    }

    // 3. Explicit Swaps / Changes
    if (
      lowerInst.includes('change the jacket') ||
      lowerInst.includes('swap outerwear') ||
      lowerInst.includes('change coat') ||
      lowerInst.includes('different blazer') ||
      lowerInst.includes('different jacket')
    ) {
      preserveCategories.delete('outerwear');
      currentLook.apparelItems.forEach((item) => {
        if (item.category === 'outerwear') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Swap Outerwear');
    }

    if (
      lowerInst.includes('change the glasses') ||
      lowerInst.includes('swap eyewear') ||
      lowerInst.includes('change frames') ||
      lowerInst.includes('different glasses')
    ) {
      preserveCategories.delete('eyewear');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'eyewear') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Swap Eyewear');
    }

    if (
      lowerInst.includes('change the earrings') ||
      lowerInst.includes('swap jewelry') ||
      lowerInst.includes('different earrings')
    ) {
      preserveCategories.delete('earrings');
      currentLook.faceItems.forEach((item) => {
        if (item.category === 'earrings') preserveItemIds.delete(item.id);
      });
      requestedChanges.push('Swap Earrings');
    }

    // Synthesize combined intent from original goal + new refinement instruction
    const combinedIntentText = `${currentLook.intent}. Refinement: ${instruction}`;
    const parsed = this.parseIntent(combinedIntentText, currentLook.originalImageUrl);

    // Current items mapped by category
    const currentFaceByCat = new Map<StyleCategory, StyleItem>();
    currentLook.faceItems.forEach((i) => currentFaceByCat.set(i.category, i));

    const currentApparelByCat = new Map<StyleCategory, StyleItem>();
    currentLook.apparelItems.forEach((i) => currentApparelByCat.set(i.category, i));

    // Exclude previously worn items if explicitly asked to swap or when recomposing
    const excludedIds = new Set<string>();
    if (!preserveCategories.has('eyewear') && currentFaceByCat.has('eyewear')) {
      excludedIds.add(currentFaceByCat.get('eyewear')!.id);
    }
    if (!preserveCategories.has('outerwear') && currentApparelByCat.has('outerwear')) {
      excludedIds.add(currentApparelByCat.get('outerwear')!.id);
    }
    if (!preserveCategories.has('earrings') && currentFaceByCat.has('earrings')) {
      excludedIds.add(currentFaceByCat.get('earrings')!.id);
    }
    if (!preserveCategories.has('lipstick') && currentFaceByCat.has('lipstick')) {
      excludedIds.add(currentFaceByCat.get('lipstick')!.id);
    }

    // Recompose Face items with strict negation checks
    const newFaceItems: StyleItem[] = [];

    // Eyewear
    if (!removeEyewear) {
      if (preserveCategories.has('eyewear') && currentFaceByCat.has('eyewear')) {
        newFaceItems.push(currentFaceByCat.get('eyewear')!);
      } else if (parsed.wantsEyewear) {
        newFaceItems.push(this.pickBestItem('eyewear', parsed, excludedIds));
      }
    }

    // Earrings
    if (!removeEarrings) {
      if (preserveCategories.has('earrings') && currentFaceByCat.has('earrings')) {
        newFaceItems.push(currentFaceByCat.get('earrings')!);
      } else if (parsed.wantsEarrings) {
        newFaceItems.push(this.pickBestItem('earrings', parsed, excludedIds));
      }
    }

    // Lipstick
    if (!removeLipstick) {
      if (preserveCategories.has('lipstick') && currentFaceByCat.has('lipstick')) {
        newFaceItems.push(currentFaceByCat.get('lipstick')!);
      } else if (parsed.wantsLipstick) {
        newFaceItems.push(this.pickBestItem('lipstick', parsed, excludedIds));
      }
    }

    // Recompose Apparel items
    const newApparelItems: StyleItem[] = [];
    if (preserveCategories.has('outerwear') && currentApparelByCat.has('outerwear')) {
      newApparelItems.push(currentApparelByCat.get('outerwear')!);
    } else {
      newApparelItems.push(this.pickBestItem('outerwear', parsed, excludedIds));
    }

    const newLookId = `look-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newTitle = this.generateTitle(parsed, newApparelItems[0]);
    const preserveLabel =
      preserveCategories.size > 0
        ? `Preserving ${Array.from(preserveCategories).join(', ')}`
        : 'Recomposing full multi-zone silhouette';
    const newNarrative = `Recomposed for "${instruction}": ${parsed.toneNarrative}. ${preserveLabel}.`;

    const constraints: LookConstraints = {
      preserveItemIds: Array.from(preserveItemIds),
      preserveCategories: Array.from(preserveCategories),
      negativeConstraints: currentLook.constraints?.negativeConstraints || [],
      requestedChanges,
    };

    const newHistory = [
      ...currentLook.refinementHistory,
      {
        instruction,
        timestamp: new Date().toISOString(),
        previousLookId: currentLook.id,
        deltaSummary: newNarrative,
        constraintsAdded: requestedChanges,
        aestheticShift: [],
        modelUsed: 'StylrComposerLegacy',
      },
    ];

    const updatedDirection: StylingDirection = {
      ...currentLook.selectedDirection,
      title: newTitle,
      whyThisWorks: newNarrative,
    };

    return {
      id: newLookId,
      title: newTitle,
      narrative: newNarrative,
      intent: currentLook.intent || currentLook.userIntent,
      userIntent: currentLook.userIntent || currentLook.intent || '',
      occasion: currentLook.occasion || currentLook.intent || '',
      consultationState: parsed.hairIntent
        ? { ...currentLook.consultationState, hairIntent: parsed.hairIntent }
        : currentLook.consultationState,
      selectedDirection: updatedDirection,
      candidateDirections: currentLook.candidateDirections,
      faceItems: newFaceItems,
      apparelItems: newApparelItems,
      candidateProducts: currentLook.candidateProducts,
      references: currentLook.references,
      provenance: currentLook.provenance,
      originalImageUrl: currentLook.originalImageUrl,
      realizationProvider: 'youcam_vto',
      realizationStatus: 'idle',
      constraints,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      refinementHistory: newHistory,
      professionalQuestions: currentLook.professionalQuestions || [],
    };
  }

  private extractHairIntent(text: string): HairIntent | undefined {
    const hasHairCue = /\b(hair|braids?|curls?|curly|afro|bob|blonde|brunette|redhead|pixie|bangs|ponytail|updo|dreads?|dreadlocks|waves)\b/.test(text);
    if (!hasHairCue) return undefined;

    const style = [
      ['braids?', 'braids'],
      ['curls?|curly', 'curls'],
      ['afro', 'afro'],
      ['bob', 'bob'],
      ['pixie', 'pixie'],
      ['bangs', 'bangs'],
      ['ponytail', 'ponytail'],
      ['updo', 'updo'],
      ['dreads?|dreadlocks', 'dreadlocks'],
      ['waves', 'waves'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(text))?.[1];
    const color = [
      ['rainbow', 'rainbow'],
      ['blonde', 'blonde'],
      ['brunette', 'brunette'],
      ['redhead|red hair', 'red'],
      ['pink', 'pink'],
      ['purple|violet', 'purple'],
      ['blue', 'blue'],
      ['green', 'green'],
      ['silver|grey|gray', 'silver'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(text))?.[1];
    const length = [
      ['long', 'long'],
      ['short', 'short'],
      ['shoulder-length|shoulder length', 'shoulder-length'],
      ['medium', 'medium-length'],
    ].find(([pattern]) => new RegExp(`\\b(?:${pattern})\\b`).test(text))?.[1];
    const description = [length, color, style].filter(Boolean).join(' ') || 'requested hair change';

    return {
      requested: true,
      description,
      color,
      style,
      length,
      visualizationStatus: 'captured_not_visualized',
    };
  }

  private hasNonHairStylingCue(text: string): boolean {
    return /\b(jacket|blazer|coat|trench|denim|shirt|top|dress|suit|outfit|look|wear|glasses|sunglasses|frames|eyewear|earrings?|jewelry|lipstick|makeup|shoes?|footwear)\b/.test(text);
  }

  private generateTitle(intent: ParsedIntent, outerwear: StyleItem): string {
    if (!intent.isHairOnlyRequest && (intent.cleanText.includes('rainbow') || intent.cleanText.includes('braid'))) {
      return `Chromatic Avant-Garde Statement Look`;
    }
    if (intent.targetFormality === 'avant-garde') {
      return `The Deconstructed Statement Ensemble`;
    }
    if (intent.targetFormality === 'editorial') {
      return `Architectural High-Editorial Look`;
    }
    if (intent.targetFormality === 'casual') {
      if (intent.cleanText.includes('denim')) return `Classic Relaxed Indigo Ensemble`;
      return `Tokyo Minimalist Modern Look`;
    }
    return `The Keynote Editorial Ensemble`;
  }
}
