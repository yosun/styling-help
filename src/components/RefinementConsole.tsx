import React, { useState } from 'react';
import { Look } from '../types.js';

interface RefinementConsoleProps {
  look: Look;
  onRefine: (instruction: string) => void;
  isLoading: boolean;
}

const REFINEMENT_PRESETS = [
  'Chromatic avant-garde statement',
  'Remove glasses, keep jacket',
  'Classic washed indigo denim',
  'Make it stranger, less corporate',
  'Nocturne emerald evening gala',
  'Tokyo minimalist coffee walk',
];

export const RefinementConsole: React.FC<RefinementConsoleProps> = ({
  look,
  onRefine,
  isLoading,
}) => {
  const [instruction, setInstruction] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || isLoading) return;
    onRefine(instruction.trim());
    setInstruction('');
  };

  const handlePresetClick = (preset: string) => {
    if (isLoading) return;
    onRefine(preset);
  };

  const hasConstraints =
    look.constraints.preserveItemIds.length > 0 ||
    look.constraints.preserveCategories.length > 0;

  return (
    <div className="refine-card">
      <div className="refine-header">
        <span className="section-label">Constraint-Aware Refinement Loop</span>
        {hasConstraints && (
          <div className="constraints-banner">
            <span>🔒 Preserving:</span>
            <span>
              {look.constraints.preserveCategories.join(', ') ||
                `${look.constraints.preserveItemIds.length} item(s)`}
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="refine-input-group">
        <input
          type="text"
          className="refine-input"
          placeholder='e.g. "Remove glasses", "Swap to denim jacket", "Make it stranger", "Keep coat"'
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          disabled={isLoading}
        />
        <button
          type="submit"
          className="refine-btn"
          disabled={!instruction.trim() || isLoading}
        >
          {isLoading ? 'Recomposing...' : 'Refine Look'}
        </button>
      </form>

      <div className="preset-chips">
        {REFINEMENT_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="preset-chip"
            onClick={() => handlePresetClick(preset)}
            disabled={isLoading}
          >
            &ldquo;{preset}&rdquo;
          </button>
        ))}
      </div>

      {look.refinementHistory.length > 0 && (
        <div className="history-trail">
          <span className="section-label">Refinement Trajectory</span>
          {look.refinementHistory.map((step: any, idx: number) => (
            <div key={idx} className="history-item">
              <span>
                {idx + 1}. &ldquo;{step.instruction}&rdquo;
              </span>
              <span>
                {step.constraints?.preserveCategories?.length > 0
                  ? `[Locked: ${step.constraints.preserveCategories.join(', ')}]`
                  : '[Adaptive]'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
