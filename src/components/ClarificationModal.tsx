import React, { useState } from 'react';
import { ConsultationState, ConsultationUnknown } from '../types.js';

interface ClarificationModalProps {
  consultationState: ConsultationState;
  onProceedToResearch: (answers: Record<string, string>) => void;
  onLetGeminiDecide: () => void;
  isLoading: boolean;
}

export const ClarificationModal: React.FC<ClarificationModalProps> = ({
  consultationState,
  onProceedToResearch,
  onLetGeminiDecide,
  isLoading,
}) => {
  // Initialize answers with assumed defaults or empty
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    consultationState.materialUnknowns.forEach((u) => {
      initial[u.field] = u.assumedDefault || '';
    });
    return initial;
  });

  const handleSelectOption = (field: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [field]: val }));
  };

  const handleCustomChange = (field: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onProceedToResearch(answers);
  };

  return (
    <div className="modal-backdrop">
      <div className="clarification-modal-card">
        {/* Header */}
        <div className="clarification-header">
          <div className="clarification-title-group">
            <span className="section-label">Gemini Consultation Operator</span>
            <h2 className="clarification-title">Consultation State & Material Gaps</h2>
          </div>
          <div className="clarification-badge">
            <span>Dynamic Ambiguity Resolution</span>
          </div>
        </div>

        {/* 1. What Gemini Knows & Observes */}
        <div className="consultation-summary-grid">
          <div className="summary-box">
            <span className="summary-box-label">Observed from Portrait</span>
            <ul className="summary-list">
              {consultationState.observedFromPhoto.map((obs, i) => (
                <li key={i}>{obs}</li>
              ))}
            </ul>
          </div>

          <div className="summary-box">
            <span className="summary-box-label">Known from Intent</span>
            <div className="summary-known-item">
              <strong>Intent:</strong> &ldquo;{consultationState.knownFromUser.rawIntent}&rdquo;
            </div>
            <div className="summary-known-item">
              <strong>Occasion:</strong> &ldquo;{consultationState.knownFromUser.rawOccasion}&rdquo;
            </div>
            <div className="summary-known-item">
              <strong>Role:</strong> {consultationState.knownFromUser.userRole || 'Key Participant'}
            </div>
          </div>
        </div>

        {consultationState.hairIntent?.requested && (
          <div className="hair-visualization-notice" role="status">
            <span className="disclaimer-pill">HAIR REQUEST CAPTURED</span>
            <p className="disclaimer-text">
              <strong>{consultationState.hairIntent.description}</strong> is saved for the consultation. Apparel VTO cannot change hair, so the preview will keep the portrait's original hair.
            </p>
          </div>
        )}

        {/* 2. Explicit Assumptions Section */}
        {consultationState.explicitAssumptions.length > 0 && (
          <div className="assumptions-banner">
            <div className="assumptions-header">
              <strong>💡 Baseline Assumptions (If not specified):</strong>
            </div>
            {consultationState.explicitAssumptions.map((item, idx) => (
              <div key={idx} className="assumption-row">
                <span className="assumption-tag">ASSUMED</span>
                <span className="assumption-text">
                  <strong>{item.assumption}:</strong> {item.rationale} &rarr; <em>{item.impactOnDirection}</em>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 3. Adaptive High-Information Questions Form */}
        <form onSubmit={handleSubmit} className="clarification-form">
          <div className="questions-intro">
            <span className="section-label">Material Information Needed</span>
            <p className="questions-subtext">
              To avoid generic results, Gemini identified these key unknowns. Answer in a few clicks or let Gemini proceed with verified assumptions:
            </p>
          </div>

          <div className="unknowns-list">
            {consultationState.materialUnknowns.map((unknown: ConsultationUnknown) => {
              const currentVal = answers[unknown.field] || '';
              return (
                <div key={unknown.field} className="unknown-item-card">
                  <div className="unknown-label-row">
                    <span className="unknown-question-label">{unknown.label}</span>
                    <span className="materiality-badge" title={unknown.materialityReason}>
                      Why we ask: {unknown.materialityReason}
                    </span>
                  </div>

                  {/* Suggested Answer Pills */}
                  <div className="quick-answers-strip">
                    {unknown.suggestedAnswers.map((opt, optIdx) => (
                      <button
                        key={optIdx}
                        type="button"
                        className={`answer-pill ${currentVal === opt ? 'selected' : ''}`}
                        onClick={() => handleSelectOption(unknown.field, opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {/* Custom Write-in */}
                  <input
                    type="text"
                    className="custom-answer-input"
                    placeholder={`Or type custom ${unknown.field.replace('_', ' ')}...`}
                    value={currentVal}
                    onChange={(e) => handleCustomChange(unknown.field, e.target.value)}
                  />
                </div>
              );
            })}
          </div>

          {/* Modal Actions */}
          <div className="clarification-actions-row">
            <button
              type="button"
              className="skip-btn"
              onClick={onLetGeminiDecide}
              disabled={isLoading}
            >
              Let Gemini decide based on best practices &rarr;
            </button>

            <button
              type="submit"
              className="proceed-research-btn"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="btn-spinner-wrap">
                  <span className="spinner-mini" /> Grounded Web Research...
                </span>
              ) : (
                <span>Continue to Live Grounded Research &rarr;</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
