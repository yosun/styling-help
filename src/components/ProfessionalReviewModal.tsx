import React, { useState } from 'react';
import { ProfessionalBrief, ProReviewOrder } from '../types.js';
import { apiFetch } from '../utils/api.js';

interface ProfessionalReviewModalProps {
  brief: ProfessionalBrief;
  onClose: () => void;
  onOrderCompleted: (order: ProReviewOrder) => void;
}

export const ProfessionalReviewModal: React.FC<ProfessionalReviewModalProps> = ({
  brief,
  onClose,
  onOrderCompleted,
}) => {
  const [selectedTier, setSelectedTier] = useState<'express_review' | 'bespoke_consultation'>('express_review');
  const [userNotes, setUserNotes] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [completedOrder, setCompletedOrder] = useState<ProReviewOrder | null>(null);

  const price = selectedTier === 'bespoke_consultation' ? 75 : 25;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsProcessing(true);

      const data = await apiFetch<{ success: boolean; order?: ProReviewOrder; error?: string }>(
        '/api/pro/checkout',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefId: brief.id,
            tier: selectedTier,
            userNotes,
          }),
        }
      );

      if (data.success && data.order) {
        setCompletedOrder(data.order);
        onOrderCompleted(data.order);
      } else {
        alert('Checkout error: ' + (data.error || 'Failed to create order'));
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      alert(`Payment processing error: ${err.message || err}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="pro-modal-card">
        {/* Header */}
        <div className="pro-modal-header">
          <div className="pro-header-title">
            <span className="section-label">Professional Services Access</span>
            <h2>Book Professional Stylist Look Review</h2>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {completedOrder ? (
          /* Order Confirmation View */
          <div className="pro-confirmation-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1rem 0' }}>
            <div className="confirmation-badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid #10b981', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', width: 'fit-content', fontWeight: 600, fontSize: '0.82rem' }}>
              ✓ Review Request Queued
            </div>
            <h3 className="conf-title" style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem' }}>
              Living Brief Successfully Dispatched
            </h3>
            <p className="conf-desc" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Your order <code>[{completedOrder.id}]</code> for £{completedOrder.price} has been registered with payment status <strong>{completedOrder.paymentStatus}</strong>.
              Your brief has been forwarded to the Stylist Review Queue with the 4 essential tailoring questions.
            </p>

            <div style={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)', padding: '1rem', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong>Handoff Details:</strong>
              <div style={{ marginTop: '0.35rem' }}>Brief ID: {completedOrder.briefId}</div>
              <div>Tier: {completedOrder.tier === 'bespoke_consultation' ? 'Bespoke Consultation (£75)' : 'Express Review (£25)'}</div>
              <div>Review Status: {completedOrder.reviewStatus}</div>
            </div>

            <div className="conf-actions-row">
              <button
                type="button"
                className="pro-pay-btn"
                onClick={onClose}
              >
                Return to Living Look Studio
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Request Form */
          <form onSubmit={handleCheckout} className="pro-checkout-form" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <p className="pro-intro-text" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Delegate physical garment evaluation, chest/sleeve tapering, fabric drape, and bridal party color harmony to a participating professional stylist.
            </p>

            {/* Service Tiers */}
            <div className="pro-tiers-grid">
              <div
                className={`pro-tier-card ${selectedTier === 'express_review' ? 'selected' : ''}`}
                onClick={() => setSelectedTier('express_review')}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Rapid Look Review</strong>
                  <span className="tier-price">£25</span>
                </div>
                <p className="tier-desc">
                  Written answers to the 4 brief questions + specific tailoring alteration measurements.
                </p>
                <ul className="tier-perks">
                  <li>24-hour turnaround</li>
                  <li>Sleeve & waist taper specs</li>
                  <li>Photographic palette validation</li>
                </ul>
              </div>

              <div
                className={`pro-tier-card ${selectedTier === 'bespoke_consultation' ? 'selected' : ''}`}
                onClick={() => setSelectedTier('bespoke_consultation')}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Bespoke Consultation</strong>
                  <span className="tier-price">£75</span>
                </div>
                <p className="tier-desc">
                  Full styling review + personalized fabric sourcing and local tailor coordination.
                </p>
                <ul className="tier-perks">
                  <li>Senior Occasion Stylist review</li>
                  <li>Fabric mill & weight assessment</li>
                  <li>Dedicated tailor handoff notes</li>
                </ul>
              </div>
            </div>

            {/* Notes for Stylist */}
            <div className="user-notes-section" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Specific Notes or Body Fit Questions for the Stylist (Optional)
              </label>
              <textarea
                className="pro-notes-input"
                rows={3}
                placeholder="e.g. Broad athletic shoulders, prefer relaxed collar, outdoor venue might be windy..."
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
              />
            </div>

            {/* Payment Protocol Notice */}
            <div className="payment-gateway-strip" style={{ background: 'rgba(200, 162, 122, 0.08)', border: '1px solid var(--border-active)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.78rem' }}>
              <div>
                <strong>Payment Protocol:</strong> GBP Gateway (£{price})
              </div>
              <span style={{ color: 'var(--text-muted)' }}>Initializes Review Order</span>
            </div>

            <button
              type="submit"
              className="pro-pay-btn"
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing Checkout...' : `Request Review · £${price}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
