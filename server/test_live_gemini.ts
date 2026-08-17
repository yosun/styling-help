import { GeminiService } from './geminiService.js';

const gemini = new GeminiService();

async function runLiveAdversarialValidation() {
  console.log('\n================================================================');
  console.log('⚡ STYLING.HELP: LIVE GEMINI 3 & ADVERSARIAL SEMANTIC GATE');
  console.log('================================================================\n');

  const status = gemini.getApiKeyStatus();
  if (!status.configured) {
    console.error('❌ GEMINI_API_KEY is not configured in .env.');
    console.error('   Please configure GEMINI_API_KEY to run live semantic validation.\n');
    process.exit(1);
  }

  console.log(`[Gemini] Key present. Active Model: ${status.model}`);

  // Test 1: Radical Underspecification + Dynamic Ambiguity Structuring
  console.log('\n--- 1. Live Dynamic Ambiguity Structuring ---');
  console.log('Input: "good" for "my daughter\'s wedding" on Marcus');
  const consultState = await gemini.clarifyIntent({
    userImageUrl: '/models/model_marcus_front.jpg',
    intent: 'good',
    occasion: "my daughter's wedding",
    isTestFixture: false,
  });

  console.log(`✓ Surfaced ${consultState.materialUnknowns.length} material unknowns:`);
  consultState.materialUnknowns.forEach((u) => console.log(`   • [${u.field}]: ${u.label} (${u.materialityReason})`));
  console.log(`✓ Baseline Assumption: "${consultState.explicitAssumptions[0]?.assumption || 'None'}"`);

  // Test 2: Live Google Search Grounding for Inspiration & Real Options
  console.log('\n--- 2. Live Google Search Grounding & Directions Composition ---');
  const liveLook = await gemini.researchAndCompose({
    consultationState: consultState,
    confirmedAnswers: {
      location_and_season: 'Manchester, September (Autumn)',
      dress_code: 'Semi-formal contemporary tailored',
      budget_limit: '£400',
    },
    userImageUrl: '/models/model_marcus_front.jpg',
    isTestFixture: false,
  });

  console.log(`✓ Composed ${liveLook.candidateDirections.length} distinct directions:`);
  liveLook.candidateDirections.forEach((d) => {
    console.log(`   [${d.directionNumber}] ${d.title} — "${d.aestheticHeadline}"`);
    console.log(`       Primary Garment: ${d.primaryGarment.productName} (${d.primaryGarment.retailer} · £${d.primaryGarment.observedPrice} · ${d.primaryGarment.availabilityStatus})`);
    console.log(`       Source URL: ${d.primaryGarment.sourceUrl}`);
  });

  console.log(`✓ Grounding Provenance Citations (${liveLook.provenance.length}):`);
  liveLook.provenance.slice(0, 3).forEach((p) => console.log(`   ↗ ${p.title}: ${p.sourceUrl}`));

  // Test 3: Adversarial Semantic Prompt A ("cosplaying somebody's accountant")
  console.log('\n--- 3. Adversarial Semantic Prompt A ---');
  const promptA = "This feels like I'm cosplaying somebody's accountant. Keep the coat, though.";
  console.log(`Instruction: "${promptA}"`);
  const refinedA = await gemini.refineLivingLook({
    currentLook: liveLook,
    instruction: promptA,
    isTestFixture: false,
  });

  const coatPreserved = refinedA.constraints.preserveCategories.includes('outerwear') ||
    refinedA.constraints.preserveItemIds.length > 0;
  const expressivenessIncreased = refinedA.selectedDirection.aestheticAxes.expressiveness > liveLook.selectedDirection.aestheticAxes.expressiveness;

  console.log(`   • Outerwear / Coat Preserved: ${coatPreserved ? '✅ YES' : '❌ NO'} (${refinedA.constraints.preserveCategories.join(', ')})`);
  console.log(`   • Expressiveness Shift: ${liveLook.selectedDirection.aestheticAxes.expressiveness} -> ${refinedA.selectedDirection.aestheticAxes.expressiveness} (${expressivenessIncreased ? '✅ INCREASED' : '❌ NO SHIFT'})`);
  console.log(`   • Formality Shift: ${liveLook.selectedDirection.aestheticAxes.formality} -> ${refinedA.selectedDirection.aestheticAxes.formality}`);
  console.log(`   • Semantic Diff: "${refinedA.refinementHistory.slice(-1)[0]?.deltaSummary}"`);

  // Test 4: Adversarial Semantic Prompt B ("Dad hates shopping. Change as little as possible.")
  console.log('\n--- 4. Adversarial Semantic Prompt B ---');
  const promptB = 'Dad hates shopping. Change as little as possible.';
  console.log(`Instruction: "${promptB}"`);
  const refinedB = await gemini.refineLivingLook({
    currentLook: liveLook,
    instruction: promptB,
    isTestFixture: false,
  });

  console.log(`   • Change Minimization Invariant: ${refinedB.constraints.minimizeChanges ? '✅ TRUE' : '❌ FALSE'}`);
  console.log(`   • Semantic Diff: "${refinedB.refinementHistory.slice(-1)[0]?.deltaSummary}"`);

  console.log('\n================================================================');
  console.log('🏁 LIVE GEMINI 3 & SEARCH GROUNDING GATE COMPLETE');
  console.log('================================================================\n');
}

runLiveAdversarialValidation().catch((err) => {
  console.error('Live validation error:', err);
  process.exit(1);
});
