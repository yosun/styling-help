import React, { useState } from 'react';
import { ProfessionalBrief } from '../types.js';

interface LivingStyleBriefModalProps {
  brief: ProfessionalBrief;
  onClose: () => void;
  onRequestReview: () => void;
}

export const LivingStyleBriefModal: React.FC<LivingStyleBriefModalProps> = ({
  brief,
  onClose,
  onRequestReview,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop">
      <div className="brief-modal-card">
        {/* Modal Top Action Bar */}
        <div className="brief-modal-header">
          <div className="brief-brand-tag">
            <span className="brief-logo">STYLING.HELP BRIEF</span>
            <span className="brief-id">{brief.id}</span>
          </div>

          <div className="brief-header-actions">
            <button type="button" className="brief-action-btn" onClick={handleCopyLink}>
              {copied ? '✓ Copied Link' : '🔗 Copy Link'}
            </button>
            <button type="button" className="brief-action-btn" onClick={handlePrint}>
              🖨️ Print / PDF
            </button>
            <button type="button" className="brief-close-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {/* Printable Style Brief Document Content */}
        <div className="brief-document-body">
          {/* Document Header */}
          <div className="brief-doc-title-row">
            <div>
              <h1 className="brief-doc-title">Professional Living Style Brief</h1>
              <span className="brief-doc-date">Generated on {new Date(brief.generatedAt).toLocaleDateString()} via Gemini 3 Grounded Engine</span>
            </div>
            <div className="brief-occasion-badge">
              <span>{brief.occasion}</span>
            </div>
          </div>

          {/* Core Consultation Matrix */}
          <div className="brief-matrix-grid">
            <div className="matrix-col">
              <span className="matrix-label">CLIENT INTENT</span>
              <p className="matrix-value">{brief.intentSummary}</p>
            </div>

            <div className="matrix-col">
              <span className="matrix-label">OCCASION & ROLE</span>
              <p className="matrix-value">{brief.userRole} &bull; {brief.occasion}</p>
            </div>

            <div className="matrix-col">
              <span className="matrix-label">CONTEXT & BUDGET</span>
              <p className="matrix-value">
                {brief.context.location} &bull; {brief.context.dressCode} &bull; Budget: <strong>{brief.context.budgetFormatted}</strong>
              </p>
            </div>
          </div>

          {/* KEEP / AVOID Constraints Matrix */}
          <div className="brief-constraints-grid">
            <div className="constraints-box keep">
              <span className="constraints-header keep">✓ KEEP (INVARIANTS TO PRESERVE)</span>
              <ul className="constraints-list">
                {brief.keepInvariants.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="constraints-box avoid">
              <span className="constraints-header avoid">✕ AVOID (NEGATIVE CONSTRAINTS)</span>
              <ul className="constraints-list">
                {brief.avoidConstraints.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Selected Sourced References with Provenance */}
          <div className="brief-section">
            <div className="brief-section-header">
              <span className="section-label">SELECTED REFERENCES & PROVENANCE</span>
              <span className="provenance-seal">Verified Sources</span>
            </div>

            <div className="brief-references-grid">
              {brief.selectedReferences.map((ref, idx) => (
                <div key={idx} className="brief-ref-card">
                  <div className="ref-card-header">
                    <strong>{ref.title}</strong>
                    <span className="ref-creator">{ref.creatorOrStylist}</span>
                  </div>
                  <a href={ref.sourceUrl} target="_blank" rel="noopener noreferrer" className="ref-external-url">
                    {ref.sourceUrl} &nearr;
                  </a>
                  <div className="ref-user-notes">
                    <span className="likes-tag">✓ Client likes: {ref.userLikes}</span>
                    <span className="rejects-tag">✕ Client rejects: {ref.userRejects}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Candidate Real Products */}
          <div className="brief-section">
            <div className="brief-section-header">
              <span className="section-label">CANDIDATE REAL PURCHASABLE GARMENTS</span>
              <span className="provenance-seal">Sourced Off-The-Rack</span>
            </div>

            <div className="brief-products-table">
              <div className="table-header-row">
                <span>Garment</span>
                <span>Retailer / Brand</span>
                <span>Observed Price</span>
                <span>Stock Status</span>
                <span>Source</span>
              </div>
              {brief.candidateProducts.map((prod, idx) => (
                <div key={idx} className="table-data-row">
                  <span className="prod-name-cell"><strong>{prod.name}</strong></span>
                  <span>{prod.brandOrRetailer}</span>
                  <span className="prod-price-cell">{prod.priceFormatted}</span>
                  <span className="prod-stock-cell">{prod.availability}</span>
                  <span>
                    <a href={prod.sourceUrl} target="_blank" rel="noopener noreferrer" className="table-link">
                      View SKU &nearr;
                    </a>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Virtual Visualization Surface */}
          <div className="brief-section">
            <div className="brief-section-header">
              <span className="section-label">AI / VIRTUAL TRY-ON VISUALIZATION</span>
              <span className="visualization-tag">{brief.visualization.label}</span>
            </div>

            <div className="brief-vto-preview-box">
              <img
                src={brief.visualization.imageUrl}
                alt="AI Virtual Visualization"
                className="brief-vto-img"
              />
              <div className="brief-vto-disclaimer">
                <strong>Epistemic Notice:</strong> {brief.visualization.disclaimer}
              </div>
            </div>
          </div>

          {/* CRITICAL: Questions For The Human Professional Stylist */}
          <div className="brief-section highlight-pro-boundary">
            <div className="brief-section-header">
              <span className="section-label pro-boundary">CRITICAL: QUESTIONS FOR THE PROFESSIONAL</span>
              <span className="pro-boundary-badge">Requires Human Expert Judgment</span>
            </div>

            <p className="boundary-explainer">{brief.boundaryRationale}</p>

            <div className="pro-questions-list">
              {brief.questionsForProfessional.map((q, idx) => (
                <div key={idx} className="pro-question-card">
                  <span className="question-text">{q}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer CTA: Connect with Real Stylist */}
        <div className="brief-modal-footer">
          <div className="pro-review-cta-block">
            <div>
              <strong>Ready for human tailoring & expert sign-off?</strong>
              <p>Submit this Living Brief directly to a verified participating stylist.</p>
            </div>
            <button
              type="button"
              className="pro-checkout-btn"
              onClick={() => {
                onClose();
                onRequestReview();
              }}
            >
              Get Professional Look Review · £25 &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
