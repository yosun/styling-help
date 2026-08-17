import React, { useState } from 'react';
import { LivingLook, StyleCategory, SampleModel } from '../types.js';
import { Viewport } from './Viewport.js';

interface LivingLookStudioProps {
  look: LivingLook;
  selectedModel?: SampleModel | null;
  onRefine: (instruction: string) => void;
  onTogglePreserveCategory: (category: StyleCategory) => void;
  onOpenBriefModal: () => void;
  onOpenReviewModal: () => void;
  onBackToDirections: () => void;
  isLoading: boolean;
  loadingMessage?: string;
}

const REFINEMENT_PRESETS = [
  'Less traditional. Keep the jacket.',
  'Make it stranger and more distinctive.',
  'Budget is £300 now.',
  'Nothing shiny or high-sheen.',
  'Try something warmer with autumn tones.',
  'Remove optical glasses.',
];

export const LivingLookStudio: React.FC<LivingLookStudioProps> = ({
  look,
  selectedModel,
  onRefine,
  onTogglePreserveCategory,
  onOpenBriefModal,
  onOpenReviewModal,
  onBackToDirections,
  isLoading,
  loadingMessage = 'Updating Living Look...',
}) => {
  const [instruction, setInstruction] = useState<string>('');
  const hairIntent = look.consultationState.hairIntent;

  const handleSubmitRefine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || isLoading) return;
    onRefine(instruction.trim());
    setInstruction('');
  };

  const handlePresetClick = (preset: string) => {
    if (isLoading) return;
    onRefine(preset);
  };

  const activeGarment = look.selectedDirection.primaryGarment;
  const isOuterwearPinned = look.constraints.preserveCategories.includes('outerwear') ||
    look.constraints.preserveItemIds.includes(activeGarment?.id || '');
  const isEyewearPinned = look.constraints.preserveCategories.includes('eyewear');
  const isFootwearPinned = look.constraints.preserveCategories.includes('footwear');

  const hasAnyConstraint =
    look.constraints.preserveCategories.length > 0 ||
    look.constraints.preserveItemIds.length > 0 ||
    look.constraints.negativeConstraints.length > 0;

  return (
    <div className="living-studio-layout">
      {/* Studio Header Bar */}
      <div className="studio-top-bar">
        <button
          type="button"
          className="back-nav-btn"
          onClick={onBackToDirections}
          disabled={isLoading}
        >
          &larr; All Strategic Directions
        </button>

        <div className="studio-title-badge">
          <span className="selected-dir-tag">Selected Direction:</span>
          <strong>{look.selectedDirection.title}</strong>
        </div>

        <div className="studio-top-actions">
          <button
            type="button"
            className="pro-action-btn brief"
            onClick={onOpenBriefModal}
            title="Generate concise professional-ready Living Style Brief"
          >
            <span>📄 Share with My Stylist</span>
          </button>

          <button
            type="button"
            className="pro-action-btn review"
            onClick={onOpenReviewModal}
            title="Get expert sign-off from a real participating professional stylist"
          >
            <span>👔 Get Professional Review · £25</span>
          </button>
        </div>
      </div>

      {/* Main Studio Grid: Viewport + Refinement Workspace */}
      <div className="living-studio-grid">
        {/* Left Column: Viewport Canvas */}
        <div className="studio-viewport-col">
          <Viewport
            look={look as any}
            baseImageUrl={look.originalImageUrl}
            selectedModel={selectedModel}
            isLoading={isLoading}
            loadingMessage={loadingMessage}
          />

          {/* Explicit AI Visualization Disclaimer Banner */}
          <div className="vto-disclaimer-banner">
            <span className="disclaimer-pill">AI VISUALIZATION & TRY-ON</span>
            <p className="disclaimer-text">
              Interactive styling simulation and virtual silhouette rendering. Intended to illustrate color harmony, cut, and accessories; not a physical tailoring guarantee.
            </p>
          </div>

          {hairIntent?.requested && (
            <div className="hair-visualization-notice" role="status">
              <span className="disclaimer-pill">HAIR REQUEST CAPTURED</span>
              <p className="disclaimer-text">
                <strong>{hairIntent.description}</strong> is recorded for your stylist. This visualization uses Apparel VTO, which keeps the original hair unchanged; it has not been represented by the outfit, accessories, or makeup.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Invariant Constraints & Refinement Console */}
        <div className="studio-controls-col">
          {/* Active Living Look Summary Card */}
          <div className="living-look-summary-card">
            <div className="summary-card-header">
              <span className="section-label">Living Look Representation</span>
              <span className="version-tag">Iteration #{look.refinementHistory.length + 1}</span>
            </div>
            <h3 className="living-direction-title">{look.selectedDirection.title}</h3>
            <p className="living-direction-rationale">{look.selectedDirection.whyThisWorks}</p>

            {/* Pinned Invariants Bar ($C$) */}
            <div className="invariants-management-section">
              <div className="invariants-header">
                <span className="box-mini-label">Persistent Invariant Constraints (L_(t+1) = F(L_t, ΔI, C))</span>
                {hasAnyConstraint && <span className="active-constraints-indicator">Active Invariants</span>}
              </div>

              <div className="pinned-items-strip">
                {/* Outerwear Invariant Toggle */}
                <div className={`pinned-chip ${isOuterwearPinned ? 'locked' : ''}`}>
                  <span className="chip-icon">{isOuterwearPinned ? '🔒' : '🔓'}</span>
                  <span className="chip-text">
                    Jacket ({activeGarment?.retailer || 'Outerwear'})
                  </span>
                  <button
                    type="button"
                    className="chip-toggle-btn"
                    onClick={() => onTogglePreserveCategory('outerwear')}
                  >
                    {isOuterwearPinned ? 'Pinned' : 'Pin'}
                  </button>
                </div>

                {/* Eyewear Invariant Toggle */}
                <div className={`pinned-chip ${isEyewearPinned ? 'locked' : ''}`}>
                  <span className="chip-icon">{isEyewearPinned ? '🔒' : '🔓'}</span>
                  <span className="chip-text">Eyewear Frame</span>
                  <button
                    type="button"
                    className="chip-toggle-btn"
                    onClick={() => onTogglePreserveCategory('eyewear')}
                  >
                    {isEyewearPinned ? 'Pinned' : 'Pin'}
                  </button>
                </div>

                {/* Footwear Invariant Toggle */}
                <div className={`pinned-chip ${isFootwearPinned ? 'locked' : ''}`}>
                  <span className="chip-icon">{isFootwearPinned ? '🔒' : '🔓'}</span>
                  <span className="chip-text">Existing Shoes</span>
                  <button
                    type="button"
                    className="chip-toggle-btn"
                    onClick={() => onTogglePreserveCategory('footwear')}
                  >
                    {isFootwearPinned ? 'Pinned' : 'Pin'}
                  </button>
                </div>
              </div>

              {/* Negative Constraints List */}
              {look.constraints.negativeConstraints.length > 0 && (
                <div className="negative-constraints-list">
                  <span className="negative-label">Negative Constraints:</span>
                  {look.constraints.negativeConstraints.map((neg, nIdx) => (
                    <span key={nIdx} className="negative-pill">
                      ✕ {neg}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Constraint-Aware Refinement Console */}
          <div className="refinement-console-card">
            <div className="refinement-console-header">
              <span className="section-label">Constraint-Aware Refinement</span>
              <span className="gemini-badge">Gemini Stateful Reasoning</span>
            </div>

            <form onSubmit={handleSubmitRefine} className="refinement-form">
              <div className="refine-input-row">
                <input
                  type="text"
                  className="refine-text-input"
                  placeholder='e.g. "Less traditional. Keep the jacket.", "Budget is £300", "Nothing shiny"'
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  className="refine-submit-btn"
                  disabled={!instruction.trim() || isLoading}
                >
                  {isLoading ? 'Recomposing...' : 'Refine \u2192'}
                </button>
              </div>
            </form>

            {/* Quick Refinement Presets */}
            <div className="refine-presets-strip">
              {REFINEMENT_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="refine-preset-btn"
                  onClick={() => handlePresetClick(preset)}
                  disabled={isLoading}
                >
                  &ldquo;{preset}&rdquo;
                </button>
              ))}
            </div>

            {/* Refinement History Trajectory */}
            {look.refinementHistory.length > 0 && (
              <div className="refinement-trajectory-box">
                <span className="trajectory-label">Refinement Trajectory (Audit Diff)</span>
                <div className="trajectory-steps">
                  {look.refinementHistory.map((step, sIdx) => (
                    <div key={sIdx} className="trajectory-step-item">
                      <div className="step-num">0{sIdx + 1}</div>
                      <div className="step-content">
                        <span className="step-instruction">&ldquo;{step.instruction}&rdquo;</span>
                        <span className="step-delta">{step.deltaSummary}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
