import { StylrComposer } from './stylrComposer.js';

const composer = new StylrComposer();

const testCases = [
  {
    name: '1. Hair request is captured without an accessory substitute: "long rainbow braids"',
    prompt: 'long rainbow braids',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      const hairIntent = look.consultationState?.hairIntent;
      return hairIntent?.requested === true &&
        hairIntent?.length === 'long' &&
        hairIntent?.color === 'rainbow' &&
        hairIntent?.style === 'braids' &&
        hairIntent?.visualizationStatus === 'captured_not_visualized' &&
        look.faceItems.length === 0 &&
        !look.apparelItems.some((i: any) => i.id === 'apparel-vibrant-statement-jacket');
    },
  },
  {
    name: '2. Direct Garment Request: "washed indigo denim jacket"',
    prompt: 'washed indigo denim jacket',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      return look.apparelItems.some((i: any) => i.id === 'apparel-indigo-denim-trucker');
    },
  },
  {
    name: '3. Direct Eyewear Request: "matte black aviators and minimalist style"',
    prompt: 'matte black aviators and minimalist style',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      return look.faceItems.some((i: any) => i.id === 'eyewear-zenni-matte-black-101016');
    },
  },
  {
    name: '4. Direct Jewelry Request: "pearl cascade earrings and velvet evening jacket"',
    prompt: 'pearl cascade earrings and velvet evening jacket',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      const hasEarrings = look.faceItems.some((i: any) => i.id === 'earrings-cinna-pampilles');
      const hasApparel = look.apparelItems.some((i: any) => i.id === 'apparel-emerald-smoking-jacket');
      return hasEarrings && hasApparel;
    },
  },
  {
    name: '5. Evening Gala Request: "Nocturne evening gala red carpet glam"',
    prompt: 'Nocturne evening gala red carpet glam',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      return look.faceItems.some((i: any) => i.category === 'lipstick') &&
             look.faceItems.some((i: any) => i.category === 'earrings');
    },
  },
  {
    name: '6. Male Subject Context: "Keynote presentation with smart glasses" on Marcus',
    prompt: 'Keynote presentation with smart glasses',
    userImage: '/models/model_marcus_front.jpg',
    verify: (look: any) => {
      const hasLipstick = look.faceItems.some((i: any) => i.category === 'lipstick');
      const hasGlasses = look.faceItems.some((i: any) => i.category === 'eyewear');
      return !hasLipstick && hasGlasses;
    },
  },
  {
    name: '7. Edge Case: Emojis and minimal text: "✨🧥🕶️"',
    prompt: '✨🧥🕶️',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      return !!look.id && look.apparelItems.length > 0;
    },
  },
  {
    name: '8. Edge Case: Empty string',
    prompt: '',
    userImage: '/models/model_elena_front.jpg',
    verify: (look: any) => {
      return !!look.id && look.apparelItems.length > 0;
    },
  },
];

console.log('================================================================');
console.log('RUNNING COMPREHENSIVE PROMPT COMPOSITION TEST SUITE');
console.log('================================================================\n');

let passedCount = 0;

for (const tc of testCases) {
  const look = composer.composeLook({ intent: tc.prompt, userImageUrl: tc.userImage });
  const passed = tc.verify(look);
  if (passed) {
    passedCount++;
    console.log(`✅ [PASS] ${tc.name}`);
    console.log(`   Title: "${look.title || look.selectedDirection?.title}"`);
    console.log(`   Apparel: ${look.apparelItems.map((i: any) => i.name).join(', ')}`);
    console.log(`   Face: ${look.faceItems.map((i: any) => i.name).join(', ') || 'None (Bare face)'}`);
    console.log(`   Narrative: ${(look.narrative || look.selectedDirection?.whyThisWorks || '').substring(0, 90)}...\n`);
  } else {
    console.error(`❌ [FAIL] ${tc.name}`);
    console.error(`   Output Look:`, JSON.stringify(look, null, 2));
  }
}

console.log('================================================================');
console.log('RUNNING REFINEMENT & NEGATION TEST SUITE');
console.log('================================================================\n');

// Build initial look with glasses + earrings + coat
const initialLook = composer.composeLook({
  intent: 'Autumn Tech Keynote in New York — smart casual, elevated, modern',
  userImageUrl: '/models/model_elena_front.jpg',
});

console.log(`Initial Look face items: ${initialLook.faceItems.map((i: any) => i.name).join(', ')}`);
console.log(`Initial Look apparel: ${initialLook.apparelItems.map((i: any) => i.name).join(', ')}\n`);

// Refinement Test 1: Remove Glasses
const refined1 = composer.refineLook({
  currentLook: initialLook,
  instruction: 'remove glasses, keep the jacket',
});
const passRefine1 = !refined1.faceItems.some((i: any) => i.category === 'eyewear') &&
  refined1.apparelItems.some((i: any) => i.id === initialLook.apparelItems[0].id);
console.log(`${passRefine1 ? '✅ [PASS]' : '❌ [FAIL]'} Refine Test 1: "remove glasses, keep the jacket"`);
console.log(`   Remaining face items: ${refined1.faceItems.map((i: any) => i.name).join(', ') || 'None'}`);
console.log(`   Apparel preserved: ${refined1.apparelItems[0]?.name}\n`);

// Refinement Test 2: Remove Jewelry & Makeup
const refined2 = composer.refineLook({
  currentLook: initialLook,
  instruction: 'no jewelry, no makeup',
});
const passRefine2 = !refined2.faceItems.some((i: any) => i.category === 'earrings' || i.category === 'lipstick');
console.log(`${passRefine2 ? '✅ [PASS]' : '❌ [FAIL]'} Refine Test 2: "no jewelry, no makeup"`);
console.log(`   Remaining face items: ${refined2.faceItems.map((i: any) => i.name).join(', ') || 'None'}\n`);

// Refinement Test 3: Swap to Denim
const refined3 = composer.refineLook({
  currentLook: initialLook,
  instruction: 'swap jacket to washed indigo denim',
});
const passRefine3 = refined3.apparelItems.some((i: any) => i.id === 'apparel-indigo-denim-trucker');
console.log(`${passRefine3 ? '✅ [PASS]' : '❌ [FAIL]'} Refine Test 3: "swap jacket to washed indigo denim"`);
console.log(`   New Apparel: ${refined3.apparelItems[0]?.name}\n`);

if (passedCount === testCases.length && passRefine1 && passRefine2 && passRefine3) {
  console.log('🎉 ALL PROMPT EVALUATION & REFINEMENT TESTS PASSED 100%!');
} else {
  console.error('⚠️ SOME TESTS FAILED.');
}
