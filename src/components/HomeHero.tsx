import React, { useState, useEffect } from 'react';
import { SampleModel } from '../types.js';

interface HomeHeroProps {
  onStartConsultation: (params: {
    intent: string;
    occasion: string;
    imageUrl: string;
  }) => void;
  models: SampleModel[];
  selectedModel: SampleModel | null;
  onSelectModel: (model: SampleModel) => void;
  customImageUrl: string | null;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isLoading: boolean;
}

const ROTATING_EXAMPLES = [
  { intent: 'good', occasion: "my daughter's wedding", label: 'Wedding • Father of the Bride' },
  { intent: 'confident and sharp', occasion: 'my first venture investor pitch in London', label: 'Business • Investor Pitch' },
  { intent: 'like myself but expensive', occasion: 'an autumn technology conference', label: 'Tech Keynote • Elevated' },
  { intent: 'younger but not like I’m trying to look younger', occasion: 'my 20-year college reunion', label: 'Social • Class Reunion' },
  { intent: 'dignified and respectful', occasion: 'a high court legal appearance', label: 'Formal • Court Appearance' },
  { intent: 'memorable without being loud', occasion: 'an evening art gallery vernissage', label: 'Editorial • Gallery Opening' },
];

export const HomeHero: React.FC<HomeHeroProps> = ({
  onStartConsultation,
  models,
  selectedModel,
  onSelectModel,
  customImageUrl,
  onFileUpload,
  isLoading,
}) => {
  const [intent, setIntent] = useState<string>('good');
  const [occasion, setOccasion] = useState<string>("my daughter's wedding");
  const [activeExampleIndex, setActiveExampleIndex] = useState<number>(0);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const activeImageUrl = customImageUrl || selectedModel?.imageUrl || '/models/model_marcus_front.jpg';

  // Automatically cycle example suggestions gently
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveExampleIndex((prev) => (prev + 1) % ROTATING_EXAMPLES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handleApplyExample = (ex: (typeof ROTATING_EXAMPLES)[0]) => {
    setIntent(ex.intent);
    setOccasion(ex.occasion);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent.trim() || !occasion.trim()) return;
    onStartConsultation({
      intent: intent.trim(),
      occasion: occasion.trim(),
      imageUrl: activeImageUrl,
    });
  };

  return (
    <div className="home-hero-container">
      {/* Brand Header */}
      <div className="hero-brand-block">
        <div className="hero-logo-row">
          <span className="hero-logo">styling.help</span>
          <span className="hero-badge">XPRIZE Entry · Professional Services Access</span>
        </div>
        <p className="hero-thesis">
          Search engines find what you ask for. <em>We help when you don’t know what to ask for.</em>
        </p>
      </div>

      {/* Radical Simplicity Hero Card */}
      <div className="hero-card">
        <form onSubmit={handleSubmit} className="hero-form">
          <div className="hero-sentence-row">
            <span className="hero-lead-text">I want to look</span>
            <input
              type="text"
              className="hero-input hero-input-intent"
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder="e.g. good, confident, like myself but expensive"
              required
              disabled={isLoading}
            />
          </div>

          <div className="hero-sentence-row">
            <span className="hero-lead-text">for</span>
            <input
              type="text"
              className="hero-input hero-input-occasion"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="e.g. my daughter's wedding, a keynote, a job interview"
              required
              disabled={isLoading}
            />
          </div>

          {/* Photo Selector Section */}
          <div className="hero-photo-row">
            <div className="hero-photo-preview-wrap">
              <img src={activeImageUrl} alt="Subject Portrait" className="hero-active-portrait" />
              <div className="hero-photo-meta">
                <span className="hero-photo-label">Subject Portrait</span>
                <span className="hero-photo-sub">
                  {customImageUrl ? 'Custom Upload' : selectedModel?.name || 'Marcus'}
                </span>
              </div>
            </div>

            {/* Quick Model Selector Pills */}
            <div className="hero-model-pills">
              {models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`hero-model-pill ${
                    selectedModel?.id === m.id && !customImageUrl ? 'active' : ''
                  }`}
                  onClick={() => onSelectModel(m)}
                >
                  <img src={m.imageUrl} alt={m.name} />
                  <span>{m.name.split(' ')[0]}</span>
                </button>
              ))}

              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept="image/*"
                onChange={onFileUpload}
              />
              <button
                type="button"
                className={`hero-model-pill upload ${customImageUrl ? 'active' : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <span>+ Custom Photo</span>
              </button>
            </div>

            {/* Primary Action */}
            <button type="submit" className="hero-submit-btn" disabled={isLoading || !intent || !occasion}>
              {isLoading ? (
                <span className="hero-btn-loading">
                  <span className="spinner-mini" /> Gemini Consulting...
                </span>
              ) : (
                <span>Help me &rarr;</span>
              )}
            </button>
          </div>
        </form>

        {/* Natural Language Example Suggestions */}
        <div className="hero-examples-strip">
          <span className="hero-examples-label">Try natural intent:</span>
          <div className="hero-examples-list">
            {ROTATING_EXAMPLES.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                className={`hero-example-chip ${idx === activeExampleIndex ? 'highlight' : ''}`}
                onClick={() => handleApplyExample(ex)}
                disabled={isLoading}
              >
                &ldquo;{ex.intent}&rdquo; for &ldquo;{ex.occasion}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Epistemic Trust Banner */}
      <div className="hero-trust-footer">
        <div className="trust-col">
          <strong>1. Radical Underspecification</strong>
          <span>Accepts non-fashion-literate input. Gemini structures what is needed.</span>
        </div>
        <div className="trust-col">
          <strong>2. Live Grounded Research</strong>
          <span>Google Search Grounding finds real editorial inspiration & purchasable items.</span>
        </div>
        <div className="trust-col">
          <strong>3. YouCam Virtual Try-On</strong>
          <span>Generative apparel realization clearly labeled as virtual visualization.</span>
        </div>
        <div className="trust-col">
          <strong>4. Professional Handoff</strong>
          <span>Serializes a Living Style Brief with questions only a real stylist can answer.</span>
        </div>
      </div>
    </div>
  );
};
