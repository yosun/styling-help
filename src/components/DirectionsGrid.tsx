import React from 'react';
import { LivingLook, StylingDirection } from '../types.js';

interface DirectionsGridProps {
  look: LivingLook;
  onSelectDirection: (direction: StylingDirection) => void;
  isLoading: boolean;
}

export const DirectionsGrid: React.FC<DirectionsGridProps> = ({
  look,
  onSelectDirection,
  isLoading,
}) => {
  const directions = look.candidateDirections || [look.selectedDirection];

  return (
    <div className="directions-container">
      {/* Context Banner */}
      <div className="directions-context-header">
        <div className="directions-title-block">
          <span className="section-label">Grounded Web Research & Intelligence</span>
          <h2 className="directions-main-title">Strategic Styling Directions</h2>
          <p className="directions-subtitle">
            Gemini synthesized {directions.length} distinct styling directions grounded in verified editorial lookbooks, live purchasable garments, and your occasion context.
          </p>
        </div>

        <div className="directions-context-pills">
          <span className="context-pill">
            <strong>Intent:</strong> &ldquo;{look.userIntent}&rdquo;
          </span>
          <span className="context-pill">
            <strong>Occasion:</strong> {look.occasion}
          </span>
          <span className="context-pill">
            <strong>Budget:</strong> £{look.constraints.budgetLimit || 400}
          </span>
        </div>
      </div>

      {/* Grid of Distinct Strategic Directions */}
      <div className="directions-grid">
        {directions.map((dir, idx) => {
          const isCurrentSelected = look.selectedDirection.id === dir.id;
          const primaryProduct = dir.primaryGarment || dir.candidateProducts[0];

          return (
            <div
              key={dir.id || idx}
              className={`direction-card ${isCurrentSelected ? 'selected-highlight' : ''}`}
            >
              {/* Direction Header */}
              <div className="direction-card-header">
                <div className="direction-number-badge">{dir.directionNumber || `0${idx + 1}`}</div>
                <div className="direction-titles">
                  <h3 className="direction-card-title">{dir.title}</h3>
                  <span className="direction-headline">{dir.aestheticHeadline}</span>
                </div>
              </div>

              {/* Visual Reference & Garment Preview */}
              <div className="direction-visual-preview">
                <img
                  src={primaryProduct?.garmentUrl || primaryProduct?.imageUrl || '/garments/garment_blazer_charcoal.jpg'}
                  alt={primaryProduct?.productName || dir.title}
                  className="direction-garment-img"
                />
                <div className="direction-provenance-tag">
                  <span>Verified Retailer SKU: {primaryProduct?.retailer || 'Studio Tailoring'}</span>
                </div>
              </div>

              {/* Rationale Narrative */}
              <div className="direction-narrative-box">
                <span className="box-mini-label">Why This Works</span>
                <p className="direction-narrative-text">{dir.whyThisWorks}</p>
              </div>

              {/* Grounded Professional References */}
              <div className="direction-section">
                <span className="box-mini-label">Sourced Editorial References</span>
                <div className="references-list">
                  {dir.references.slice(0, 2).map((ref, rIdx) => (
                    <div key={rIdx} className="reference-item-pill">
                      <span className="ref-platform">{ref.sourcePlatform || 'Editorial'}:</span>
                      <a
                        href={ref.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ref-link"
                        title={ref.aspectRelevant}
                      >
                        {ref.title} &nearr;
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Candidate Real Products Breakdown */}
              <div className="direction-section">
                <span className="box-mini-label">Candidate Purchasable Piece</span>
                <div className="candidate-product-row">
                  <div className="candidate-prod-info">
                    <span className="candidate-prod-name">{primaryProduct?.productName}</span>
                    <span className="candidate-prod-retailer">
                      {primaryProduct?.retailer} · {primaryProduct?.attributes.color}
                    </span>
                  </div>
                  <div className="candidate-prod-price">
                    £{primaryProduct?.observedPrice}
                  </div>
                </div>
              </div>

              {/* Aesthetic Axes Mini Radar */}
              <div className="direction-axes-row">
                <div className="axis-item">
                  <span>Formality</span>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{ width: `${dir.aestheticAxes.formality}%` }} />
                  </div>
                </div>
                <div className="axis-item">
                  <span>Expressiveness</span>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{ width: `${dir.aestheticAxes.expressiveness}%` }} />
                  </div>
                </div>
                <div className="axis-item">
                  <span>Warmth</span>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{ width: `${dir.aestheticAxes.warmth}%` }} />
                  </div>
                </div>
              </div>

              {/* Total Cost & Selection CTA */}
              <div className="direction-card-footer">
                <div className="approx-cost-block">
                  <span className="approx-label">Approx Total</span>
                  <span className="approx-amount">£{dir.approximateTotalCost}</span>
                </div>

                <button
                  type="button"
                  className="select-direction-btn"
                  onClick={() => onSelectDirection(dir)}
                  disabled={isLoading}
                >
                  {isLoading ? 'Realizing...' : 'Select & Visualize on Me \u2192'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
