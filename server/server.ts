import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

import { CATALOG, SAMPLE_MODELS } from './catalog.js';
import { StylrComposer } from './stylrComposer.js';
import { YouCamClient } from './youcamClient.js';
import { FaceCompositor } from './faceCompositor.js';
import { GeminiService } from './geminiService.js';
import { ProReviewStore } from './proReviewStore.js';
import { Look, LivingLook } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const projectRoot = fs.existsSync(path.join(__dirname, '..', 'public'))
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, '../..');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Ensure upload directory exists
const uploadDir = path.join(projectRoot, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve public static assets & uploads
app.use(express.static(path.join(projectRoot, 'public')));
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `portrait-${Date.now()}-${Math.random().toString(36).substring(2, 6)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const composer = new StylrComposer();
const youcam = new YouCamClient();
const faceCompositor = new FaceCompositor();
const gemini = new GeminiService();
const proStore = new ProReviewStore();

// --- REST API ENDPOINTS ---

// 1. Models & System Status
app.get('/api/models', (_req, res) => {
  res.json({ success: true, models: SAMPLE_MODELS });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ success: true, catalog: CATALOG });
});

app.get('/api/status', (_req, res) => {
  const geminiStatus = gemini.getApiKeyStatus();
  const youcamKey = process.env.YOUCAM_KEY || '';
  res.json({
    success: true,
    platform: 'STYLING.HELP (XPRIZE Entry)',
    cloudProvider: 'Google Cloud Run (us-central1)',
    gemini: {
      configured: geminiStatus.configured,
      model: geminiStatus.model,
      grounding: 'Google Search & Maps Grounding',
    },
    youcam: {
      configured: !!youcamKey,
      provider: 'YouCam Generative Apparel VTO (S2S v2.0)',
    },
  });
});

app.get('/api/youcam-status', (_req, res) => {
  const key = process.env.YOUCAM_KEY || '';
  res.json({
    configured: !!key,
    provider: 'YouCam Generative Apparel VTO',
  });
});

app.get('/api/image-proxy', async (req, res) => {
  try {
    const url = req.query.url as string;
    if (!url) {
      res.status(400).send('Missing url query parameter');
      return;
    }
    const response = await fetch(url);
    if (!response.ok) {
      res.status(response.status).send('Failed to fetch upstream image');
      return;
    }
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const buffer = Buffer.from(await response.arrayBuffer());
    res.send(buffer);
  } catch (err: any) {
    console.error('Image proxy error:', err);
    res.status(500).send(`Proxy error: ${err?.message}`);
  }
});

// 2. Custom Portrait Upload
app.post('/api/upload', upload.single('portrait'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, error: 'No file uploaded' });
    return;
  }
  const host = req.get('host') || `localhost:${PORT}`;
  const protocol = req.protocol || 'http';
  const fileUrl = `${protocol}://${host}/uploads/${req.file.filename}`;
  res.json({ success: true, imageUrl: fileUrl, filename: req.file.filename });
});

// =========================================================================
// 3. STYLING.HELP CORE AI-NATIVE ENDPOINTS (Gemini 3 + Search Grounding + Living Look)
// =========================================================================

// Step A: Dynamic Ambiguity Resolution & Consultation State
app.post('/api/styling/clarify', async (req, res) => {
  try {
    const { userImageUrl, intent, occasion, userRole } = req.body;
    if (!intent || !occasion) {
      res.status(400).json({ success: false, error: 'intent and occasion are required' });
      return;
    }

    const isTestFixture = req.headers['x-test-fixture'] === 'true' || req.body.isTestFixture === true;
    const consultationState = await gemini.clarifyIntent({
      userImageUrl: userImageUrl || '/models/model_marcus_front.jpg',
      intent,
      occasion,
      userRole,
      isTestFixture,
    });

    res.json({ success: true, consultationState });
  } catch (err: any) {
    console.error('Error in /api/styling/clarify:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Step B: Live Grounded Web Research & Diverse Directions Composition
app.post('/api/styling/research-and-compose', async (req, res) => {
  try {
    const { consultationState, confirmedAnswers, userImageUrl } = req.body;
    if (!consultationState || !confirmedAnswers) {
      res.status(400).json({ success: false, error: 'consultationState and confirmedAnswers are required' });
      return;
    }

    const isTestFixture = req.headers['x-test-fixture'] === 'true' || req.body.isTestFixture === true;
    const look = await gemini.researchAndCompose({
      consultationState,
      confirmedAnswers,
      userImageUrl: userImageUrl || '/models/model_marcus_front.jpg',
      isTestFixture,
    });

    res.json({ success: true, look });
  } catch (err: any) {
    console.error('Error in /api/styling/research-and-compose:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Step C: YouCam Generative Apparel VTO Realization
app.post('/api/styling/realize', async (req, res) => {
  try {
    const { look, garmentImageUrl, garmentCategory } = req.body as {
      look: LivingLook;
      garmentImageUrl?: string;
      garmentCategory?: 'upper_body' | 'lower_body' | 'dress' | 'overall';
    };

    if (!look || !look.originalImageUrl) {
      res.status(400).json({ success: false, error: 'Valid living look object is required' });
      return;
    }

    const targetGarmentUrl =
      garmentImageUrl ||
      look.selectedDirection.primaryGarment.garmentUrl ||
      look.selectedDirection.primaryGarment.imageUrl ||
      look.apparelItems[0]?.garmentUrl ||
      look.apparelItems[0]?.assetUrl;

    if (!targetGarmentUrl) {
      res.json({
        success: true,
        look: {
          ...look,
          realizedImageUrl: look.originalImageUrl,
          realizationProvider: 'local_preview_fallback',
          realizationStatus: 'success',
        },
      });
      return;
    }

    const startTime = Date.now();
    gemini.addLog({
      eventType: 'TOOL',
      evidenceLevel: 'INTERNAL_STATE',
      model: 'YouCam S2S v2.0 Apparel VTO',
      summary: `Submitting apparel realization for "${look.selectedDirection.primaryGarment.productName}" on subject portrait`,
      details: { garment: targetGarmentUrl, category: garmentCategory || 'upper_body' },
    });

    const vtoResult = await youcam.tryOnApparel({
      userImageUrl: look.originalImageUrl,
      garmentImageUrl: targetGarmentUrl,
      garmentCategory: garmentCategory || 'upper_body',
    });

    gemini.addLog({
      eventType: 'TOOL',
      evidenceLevel: vtoResult.success ? 'EXTERNAL_RESPONSE' : 'INTERNAL_STATE',
      model: 'YouCam S2S v2.0 Apparel VTO',
      summary: vtoResult.success
        ? `Apparel VTO completed in ${vtoResult.processingTimeMs}ms (Task: ${vtoResult.taskId})`
        : `Apparel VTO returned fallback: ${vtoResult.error}`,
      latencyMs: Date.now() - startTime,
      details: { vtoResult },
    });

    const updatedLook: LivingLook = {
      ...look,
      realizedImageUrl: vtoResult.imageUrl,
      realizationProvider: vtoResult.provider,
      realizationStatus: vtoResult.success ? 'success' : 'failed',
      vtoTaskId: vtoResult.taskId,
      updatedAt: new Date().toISOString(),
    };

    res.json({
      success: true,
      look: updatedLook,
      vtoResult,
    });
  } catch (err: any) {
    console.error('Error in /api/styling/realize:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Step D: Constraint-Aware Refinement Loop (Lt+1 = F(Lt, ΔI, C))
app.post('/api/styling/refine', async (req, res) => {
  try {
    const { currentLook, instruction, explicitMutation } = req.body;
    if (!currentLook) {
      res.status(400).json({ success: false, error: 'currentLook is required' });
      return;
    }

    const isTestFixture = req.headers['x-test-fixture'] === 'true' || req.body.isTestFixture === true;
    const refinedLook = await gemini.refineLivingLook({
      currentLook,
      instruction,
      explicitMutation,
      isTestFixture,
    });

    res.json({ success: true, look: refinedLook });
  } catch (err: any) {
    console.error('Error in /api/styling/refine:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Step E: Living Style Brief Generation (Professional Handoff)
app.post('/api/styling/brief', (req, res) => {
  try {
    const { look } = req.body as { look: LivingLook };
    if (!look) {
      res.status(400).json({ success: false, error: 'Valid living look object is required' });
      return;
    }

    const brief = gemini.generateStyleBrief(look);
    proStore.saveBrief(brief);

    res.json({ success: true, brief });
  } catch (err: any) {
    console.error('Error in /api/styling/brief:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Step F: Real-time AI Operations Trace (XPRIZE Auditable Log)
app.get('/api/styling/trace', (_req, res) => {
  const logs = gemini.getTraceLogs();
  res.json({ success: true, logs, total: logs.length });
});

// =========================================================================
// 4. PROFESSIONAL PARTICIPATION & TRANSACTION PROTOCOL (Business Viability)
// =========================================================================

// Customer requests professional review and initializes checkout
app.post('/api/pro/checkout', (req, res) => {
  try {
    const { briefId, tier, userNotes } = req.body;
    if (!briefId) {
      res.status(400).json({ success: false, error: 'briefId is required' });
      return;
    }

    const order = proStore.createOrder({
      briefId,
      tier: tier || 'express_review',
      userNotes,
    });

    gemini.addLog({
      eventType: 'BUSINESS',
      evidenceLevel: 'INTERNAL_STATE',
      model: 'Review Checkout Protocol',
      summary: `Initiated review request order [${order.id}] (${tier === 'bespoke_consultation' ? '£75 Bespoke' : '£25 Express'}). Payment Status: ${order.paymentStatus}`,
      details: { orderId: order.id, briefId, tier, price: order.price },
    });

    res.json({ success: true, order });
  } catch (err: any) {
    console.error('Error in /api/pro/checkout:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Stylist Portal: View queued reviews
app.get('/api/pro/reviews', (_req, res) => {
  const orders = proStore.getOrders();
  res.json({ success: true, orders });
});

// Stylist Portal: Submit expert feedback & sign off
app.post('/api/pro/review/:id/submit', (req, res) => {
  try {
    const orderId = req.params.id;
    const { answersToQuestions, overallVerdict, alterationRecommendations, stylingNotes, signOffName } = req.body;

    const updatedOrder = proStore.submitStylistFeedback({
      orderId,
      answersToQuestions,
      overallVerdict,
      alterationRecommendations,
      stylingNotes,
      signOffName: signOffName || 'Verified Professional Reviewer',
    });

    gemini.addLog({
      eventType: 'HUMAN',
      evidenceLevel: 'USER_REPORTED',
      model: 'Stylist Portal Interface',
      summary: `Stylist "${signOffName}" submitted expert review for order [${orderId}]. Status: COMPLETED.`,
      details: { orderId, signOffName, verdict: overallVerdict },
    });

    res.json({ success: true, order: updatedOrder });
  } catch (err: any) {
    console.error('Error in /api/pro/review/submit:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 5. BACKWARD-COMPATIBLE ADAPTERS (For legacy catalog/look endpoints)
// =========================================================================

app.post('/api/look/compose', (req, res) => {
  try {
    const { userImageUrl, intent } = req.body;
    if (!userImageUrl || !intent) {
      res.status(400).json({ success: false, error: 'userImageUrl and intent are required' });
      return;
    }
    const look = composer.composeLook({ userImageUrl, intent });
    res.json({ success: true, look });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/look/realize', async (req, res) => {
  try {
    const { look } = req.body as { look: Look };
    if (!look || !look.originalImageUrl) {
      res.status(400).json({ success: false, error: 'Valid look object is required' });
      return;
    }
    const primaryApparel = look.apparelItems[0];
    const garmentImageUrl = primaryApparel?.garmentUrl || primaryApparel?.assetUrl;

    if (!garmentImageUrl) {
      res.json({
        success: true,
        look: {
          ...look,
          realizedImageUrl: look.originalImageUrl,
          realizationProvider: 'local_preview_fallback',
          realizationStatus: 'success',
        },
      });
      return;
    }

    const vtoResult = await youcam.tryOnApparel({
      userImageUrl: look.originalImageUrl,
      garmentImageUrl,
      garmentCategory: primaryApparel.garmentCategory || 'upper_body',
    });

    res.json({
      success: true,
      look: {
        ...look,
        realizedImageUrl: vtoResult.imageUrl,
        realizationProvider: vtoResult.provider,
        realizationStatus: vtoResult.success ? 'success' : 'failed',
        vtoTaskId: vtoResult.taskId,
      },
      vtoResult,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/look/refine', (req, res) => {
  try {
    const { currentLook, instruction, explicitPreserveItemIds, explicitPreserveCategories } = req.body;
    if (!currentLook || !instruction) {
      res.status(400).json({ success: false, error: 'currentLook and instruction are required' });
      return;
    }
    const newLook = composer.refineLook({
      currentLook,
      instruction,
      explicitPreserveItemIds,
      explicitPreserveCategories,
    });
    res.json({ success: true, look: newLook });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/look/swap-item', (req, res) => {
  try {
    const { currentLook, newItemId } = req.body;
    const item = CATALOG.find((i) => i.id === newItemId);
    if (!currentLook || !item) {
      res.status(400).json({ success: false, error: 'currentLook and valid newItemId are required' });
      return;
    }
    let newFace = [...currentLook.faceItems];
    let newApparel = [...currentLook.apparelItems];
    if (item.domain === 'facestylr') {
      newFace = newFace.filter((i) => i.category !== item.category);
      newFace.push(item);
    } else {
      newApparel = newApparel.filter((i) => i.category !== item.category);
      newApparel.push(item);
    }
    res.json({
      success: true,
      look: {
        ...currentLook,
        id: `look-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        faceItems: newFace,
        apparelItems: newApparel,
        realizationStatus: 'idle',
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- VITE DEV OR STATIC PRODUCTION SERVING ---
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
      root: projectRoot,
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(projectRoot, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(projectRoot, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`✨ STYLING.HELP Studio (XPRIZE Entry) running on port ${PORT}`);
    console.log(`   - Cloud Deployment: Google Cloud Run (stylr-app on us-central1)`);
    console.log(`   - Intelligence: Gemini 3 (${gemini.getApiKeyStatus().model}) + Search Grounding`);
    console.log(`   - Visualization: YouCam S2S v2.0 Generative Apparel VTO`);
    console.log(`   - Professional Services: Living Style Brief + Stylist Portal`);
    console.log(`======================================================\n`);
  });
}

startServer();
