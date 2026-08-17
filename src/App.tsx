import React, { useState, useEffect } from 'react';
import {
  SampleModel,
  ConsultationState,
  LivingLook,
  StylingDirection,
  StyleCategory,
  ProfessionalBrief,
  ProReviewOrder,
} from './types.js';
import { HomeHero } from './components/HomeHero.js';
import { ClarificationModal } from './components/ClarificationModal.js';
import { DirectionsGrid } from './components/DirectionsGrid.js';
import { LivingLookStudio } from './components/LivingLookStudio.js';
import { LivingStyleBriefModal } from './components/LivingStyleBriefModal.js';
import { ProfessionalReviewModal } from './components/ProfessionalReviewModal.js';
import { StylistPortalView } from './components/StylistPortalView.js';
import { OperationsTraceDrawer } from './components/OperationsTraceDrawer.js';
import { apiFetch } from './utils/api.js';

export const App: React.FC = () => {
  // Top-level Navigation & View Mode
  const [viewMode, setViewMode] = useState<'client' | 'stylist'>('client');
  const [consultationStage, setConsultationStage] = useState<'home' | 'directions' | 'living_studio'>('home');

  // Modals & Drawers
  const [isClarifying, setIsClarifying] = useState<boolean>(false);
  const [isBriefOpen, setIsBriefOpen] = useState<boolean>(false);
  const [isReviewOpen, setIsReviewOpen] = useState<boolean>(false);
  const [isTraceOpen, setIsTraceOpen] = useState<boolean>(false);

  // Models & Portrait Image State
  const [models, setModels] = useState<SampleModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<SampleModel | null>(null);
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);

  // Consultation & Living Look State
  const [consultationState, setConsultationState] = useState<ConsultationState | null>(null);
  const [livingLook, setLivingLook] = useState<LivingLook | null>(null);
  const [activeBrief, setActiveBrief] = useState<ProfessionalBrief | null>(null);
  const [activeOrder, setActiveOrder] = useState<ProReviewOrder | null>(null);

  // Loading States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');

  // Initial Data Fetch
  useEffect(() => {
    apiFetch<{ success: boolean; models: SampleModel[] }>('/api/models')
      .then((data) => {
        if (data.models && data.models.length > 0) {
          setModels(data.models);
          setSelectedModel(data.models[1] || data.models[0]); // Default to Marcus
        }
      })
      .catch((err) => console.warn('Failed to fetch sample models:', err));
  }, []);

  const activeImageUrl = customImageUrl || selectedModel?.imageUrl || '/models/model_marcus_front.jpg';

  // 1. Initial Submit & Clarification Trigger
  const handleStartConsultation = async (params: {
    intent: string;
    occasion: string;
    imageUrl: string;
  }) => {
    try {
      setIsLoading(true);
      setLoadingMessage('Gemini analyzing intent & structuring consultation state...');

      const data = await apiFetch<{ success: boolean; consultationState?: ConsultationState; error?: string }>(
        '/api/styling/clarify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userImageUrl: params.imageUrl,
            intent: params.intent,
            occasion: params.occasion,
          }),
        }
      );

      if (!data.success || !data.consultationState) {
        throw new Error(data.error || 'Failed to clarify intent');
      }

      setConsultationState(data.consultationState);
      setIsClarifying(true);
    } catch (err: any) {
      console.error('Error in handleStartConsultation:', err);
      alert(`Consultation error: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  // 2. Proceed to Live Grounded Web Research
  const handleProceedToResearch = async (answers: Record<string, string>) => {
    if (!consultationState) return;

    try {
      setIsLoading(true);
      setIsClarifying(false);
      setLoadingMessage('Conducting Google Search Grounding for inspiration & purchasable items...');

      const data = await apiFetch<{ success: boolean; look?: LivingLook; error?: string }>(
        '/api/styling/research-and-compose',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            consultationState,
            confirmedAnswers: answers,
            userImageUrl: activeImageUrl,
          }),
        }
      );

      if (!data.success || !data.look) {
        throw new Error(data.error || 'Failed to compose styling directions');
      }

      setLivingLook(data.look);
      setConsultationStage('directions');
    } catch (err: any) {
      console.error('Error in handleProceedToResearch:', err);
      alert(`Grounded research error: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  // 3. Let Gemini Decide via Assumptions
  const handleLetGeminiDecide = () => {
    if (!consultationState) return;
    const defaultAnswers: Record<string, string> = {};
    consultationState.materialUnknowns.forEach((u) => {
      defaultAnswers[u.field] = u.assumedDefault || '';
    });
    handleProceedToResearch(defaultAnswers);
  };

  // 4. Select Strategic Direction & Realize via YouCam VTO
  const handleSelectDirection = async (direction: StylingDirection) => {
    if (!livingLook) return;

    const updatedLook: LivingLook = {
      ...livingLook,
      selectedDirection: direction,
      apparelItems: [
        {
          id: direction.primaryGarment.id,
          name: direction.primaryGarment.productName,
          brand: direction.primaryGarment.retailer,
          category: 'outerwear',
          domain: 'apparel',
          thumbnailUrl: direction.primaryGarment.garmentUrl || direction.primaryGarment.imageUrl || '/garments/garment_blazer_charcoal.jpg',
          assetUrl: direction.primaryGarment.garmentUrl || direction.primaryGarment.imageUrl || '/garments/garment_blazer_charcoal.jpg',
          garmentUrl: direction.primaryGarment.garmentUrl,
          garmentCategory: 'upper_body',
          price: direction.primaryGarment.observedPrice,
          currency: direction.primaryGarment.currency,
          attributes: direction.primaryGarment.attributes,
        },
      ],
      realizationStatus: 'idle',
    };

    setLivingLook(updatedLook);
    setConsultationStage('living_studio');

    // Trigger live YouCam Apparel VTO realization
    try {
      setIsLoading(true);
      setLoadingMessage(`Realizing "${direction.primaryGarment.productName}" via YouCam VTO...`);

      const realizeData = await apiFetch<{ success: boolean; look?: LivingLook }>(
        '/api/styling/realize',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ look: updatedLook }),
        }
      );

      if (realizeData.success && realizeData.look) {
        setLivingLook(realizeData.look);
      }
    } catch (err) {
      console.warn('VTO realization fallback notice:', err);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  // 5. Stateful Refinement Loop (Lt+1 = F(Lt, ΔI, C))
  const handleRefine = async (instruction: string) => {
    if (!livingLook || !instruction.trim()) return;

    try {
      setIsLoading(true);
      setLoadingMessage(`Evaluating refinement: "${instruction}"...`);

      const data = await apiFetch<{ success: boolean; look?: LivingLook; error?: string }>(
        '/api/styling/refine',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentLook: livingLook,
            instruction,
            explicitPreserveItemIds: livingLook.constraints.preserveItemIds,
            explicitPreserveCategories: livingLook.constraints.preserveCategories,
          }),
        }
      );

      if (!data.success || !data.look) {
        throw new Error(data.error || 'Failed to refine look');
      }

      const refinedLook: LivingLook = data.look;
      setLivingLook(refinedLook);

      // Re-run YouCam if garment changed
      if (refinedLook.selectedDirection.primaryGarment.id !== livingLook.selectedDirection.primaryGarment.id) {
        setLoadingMessage('Re-rendering garment drape via YouCam VTO...');
        const realizeData = await apiFetch<{ success: boolean; look?: LivingLook }>(
          '/api/styling/realize',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ look: refinedLook }),
          }
        );
        if (realizeData.success && realizeData.look) {
          setLivingLook(realizeData.look);
        }
      }
    } catch (err: any) {
      console.error('Error in handleRefine:', err);
      alert(`Refinement error: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  // 6. Toggle Invariant Constraint
  const handleTogglePreserveCategory = (category: StyleCategory) => {
    if (!livingLook) return;

    const currentCats = new Set(livingLook.constraints.preserveCategories);
    if (currentCats.has(category)) {
      currentCats.delete(category);
    } else {
      currentCats.add(category);
    }

    setLivingLook({
      ...livingLook,
      constraints: {
        ...livingLook.constraints,
        preserveCategories: Array.from(currentCats),
      },
    });
  };

  // 7. Generate Living Style Brief (Professional Handoff)
  const handleOpenBriefModal = async () => {
    if (!livingLook) return;

    try {
      setIsLoading(true);
      setLoadingMessage('Serializing Living Style Brief for professional handoff...');

      const data = await apiFetch<{ success: boolean; brief?: ProfessionalBrief; error?: string }>(
        '/api/styling/brief',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ look: livingLook }),
        }
      );

      if (data.success && data.brief) {
        setActiveBrief(data.brief);
        setIsBriefOpen(true);
      }
    } catch (err: any) {
      console.error('Failed to generate brief:', err);
      alert(`Error generating brief: ${err.message || err}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  // 8. Custom File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('portrait', file);

    try {
      setIsLoading(true);
      setLoadingMessage('Uploading portrait photograph...');
      const data = await apiFetch<{ success: boolean; imageUrl?: string; error?: string }>(
        '/api/upload',
        {
          method: 'POST',
          body: formData,
        }
      );
      if (data.success && data.imageUrl) {
        setCustomImageUrl(data.imageUrl);
        setSelectedModel(null);
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      alert(`Upload failed: ${err.message || err}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  return (
    <div className="app-root">
      {/* Global Top Header */}
      <header className="global-header">
        <div className="header-left">
          <div className="brand-badge-row">
            <span className="brand-name" onClick={() => setConsultationStage('home')}>
              styling.help
            </span>
            <span className="platform-tag">XPRIZE Entry · Professional Services</span>
          </div>
        </div>

        <div className="header-center">
          <div className="view-mode-toggle">
            <button
              type="button"
              className={`mode-tab ${viewMode === 'client' ? 'active' : ''}`}
              onClick={() => setViewMode('client')}
            >
              Consumer Studio
            </button>
            <button
              type="button"
              className={`mode-tab ${viewMode === 'stylist' ? 'active' : ''}`}
              onClick={() => setViewMode('stylist')}
            >
              Stylist Portal
            </button>
          </div>
        </div>

        <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {activeOrder && (
            <button
              type="button"
              className="trace-trigger-btn"
              style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              onClick={() => setIsReviewOpen(true)}
              title="View your active stylist review order"
            >
              <span>👔 Review {activeOrder.id} ({activeOrder.paymentStatus})</span>
            </button>
          )}

          <button
            type="button"
            className="trace-trigger-btn"
            onClick={() => setIsTraceOpen(true)}
            title="Inspect authentic real-time Gemini, search grounding, and VTO operation logs"
          >
            <span className="trace-pulse-dot" />
            <span>AI Operations Trace</span>
          </button>
        </div>
      </header>

      {/* Main View Router */}
      <main className="main-content-container">
        {viewMode === 'stylist' ? (
          /* Professional Stylist Portal */
          <StylistPortalView onBackToClientApp={() => setViewMode('client')} />
        ) : (
          /* Client Experience Stages */
          <>
            {consultationStage === 'home' && (
              <HomeHero
                onStartConsultation={handleStartConsultation}
                models={models}
                selectedModel={selectedModel}
                onSelectModel={(m) => {
                  setSelectedModel(m);
                  setCustomImageUrl(null);
                }}
                customImageUrl={customImageUrl}
                onFileUpload={handleFileUpload}
                isLoading={isLoading}
              />
            )}

            {consultationStage === 'directions' && livingLook && (
              <DirectionsGrid
                look={livingLook}
                onSelectDirection={handleSelectDirection}
                isLoading={isLoading}
              />
            )}

            {consultationStage === 'living_studio' && livingLook && (
              <LivingLookStudio
                look={livingLook}
                selectedModel={selectedModel}
                onRefine={handleRefine}
                onTogglePreserveCategory={handleTogglePreserveCategory}
                onOpenBriefModal={handleOpenBriefModal}
                onOpenReviewModal={() => {
                  if (activeBrief) setIsReviewOpen(true);
                  else handleOpenBriefModal().then(() => setIsReviewOpen(true));
                }}
                onBackToDirections={() => setConsultationStage('directions')}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
              />
            )}
          </>
        )}
      </main>

      {/* Dynamic Clarification Modal (Consultation State) */}
      {isClarifying && consultationState && (
        <ClarificationModal
          consultationState={consultationState}
          onProceedToResearch={handleProceedToResearch}
          onLetGeminiDecide={handleLetGeminiDecide}
          isLoading={isLoading}
        />
      )}

      {/* Living Style Brief Modal (Professional Handoff) */}
      {isBriefOpen && activeBrief && (
        <LivingStyleBriefModal
          brief={activeBrief}
          onClose={() => setIsBriefOpen(false)}
          onRequestReview={() => setIsReviewOpen(true)}
        />
      )}

      {/* Professional Look Review Checkout Modal (£25 Review) */}
      {isReviewOpen && activeBrief && (
        <ProfessionalReviewModal
          brief={activeBrief}
          onClose={() => setIsReviewOpen(false)}
          onOrderCompleted={(order) => {
            setActiveOrder(order);
          }}
        />
      )}

      {/* Inspectable AI Operations Trace Drawer (XPRIZE Engine) */}
      <OperationsTraceDrawer
        isOpen={isTraceOpen}
        onClose={() => setIsTraceOpen(false)}
      />
    </div>
  );
};
