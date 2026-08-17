import React, { useState, useEffect } from 'react';
import { ProReviewOrder } from '../types.js';
import { apiFetch } from '../utils/api.js';

interface StylistPortalViewProps {
  onBackToClientApp: () => void;
}

export const StylistPortalView: React.FC<StylistPortalViewProps> = ({ onBackToClientApp }) => {
  const [orders, setOrders] = useState<ProReviewOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ProReviewOrder | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Form state for stylist review feedback
  const answers: Record<string, string> = {};
  const [verdict, setVerdict] = useState<string>('');
  const [alterations, setAlterations] = useState<string>('');
  const [stylingNotes, setStylingNotes] = useState<string>('');
  const [signOffName, setSignOffName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const data = await apiFetch<{ success: boolean; orders?: ProReviewOrder[] }>('/api/pro/reviews');
      if (data.success && data.orders) {
        setOrders(data.orders);
        if (data.orders.length > 0 && !selectedOrder) {
          setSelectedOrder(data.orders[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    try {
      setIsSubmitting(true);
      const data = await apiFetch<{ success: boolean; order?: ProReviewOrder; error?: string }>(
        `/api/pro/review/${selectedOrder.id}/submit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            answersToQuestions: answers,
            overallVerdict: verdict,
            alterationRecommendations: alterations.split('\n').filter((l) => l.trim()),
            stylingNotes,
            signOffName: signOffName || 'Professional Occasion Stylist',
          }),
        }
      );

      if (data.success && data.order) {
        setSubmitSuccess(true);
        setSelectedOrder(data.order);
        fetchOrders();
        setTimeout(() => setSubmitSuccess(false), 3000);
      }
    } catch (err: any) {
      console.error('Failed to submit review:', err);
      alert(`Error submitting feedback: ${err.message || err}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="stylist-portal-container">
      {/* Top Bar */}
      <div className="stylist-top-nav">
        <div className="stylist-brand-group">
          <span className="stylist-logo">STYLING.HELP · Professional Stylist Portal</span>
          <span className="stylist-guild-badge">Stylist Interface</span>
        </div>

        <button type="button" className="switch-client-btn" onClick={onBackToClientApp}>
          &larr; Switch to Consumer App
        </button>
      </div>

      {/* Main Grid */}
      <div className="stylist-dashboard-grid">
        {/* Left: Orders Queue */}
        <div className="stylist-orders-panel">
          <div className="orders-panel-header">
            <span className="section-label">Review Queue ({orders.length})</span>
          </div>

          {isLoading ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading queue...
            </div>
          ) : orders.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No briefs currently awaiting review.<br />
              <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', display: 'block' }}>
                When a client generates a brief and requests review, it will appear here.
              </span>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    className={`order-item-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedOrder(order)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.85rem' }}>{order.id}</strong>
                      <span className={`order-status-badge ${order.reviewStatus.toLowerCase()}`}>
                        {order.reviewStatus}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Tier: {order.tier === 'bespoke_consultation' ? '£75 Bespoke' : '£25 Express'} · Payment: {order.paymentStatus}
                    </div>

                    {order.userNotes && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '0.2rem' }}>
                        &ldquo;{order.userNotes}&rdquo;
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Review Workspace */}
        <div className="stylist-review-workspace">
          {selectedOrder ? (
            <div className="review-workspace-card">
              <div className="workspace-header">
                <div>
                  <span className="section-label">Reviewing Brief: {selectedOrder.briefId}</span>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', marginTop: '0.25rem' }}>
                    Occasion Review & Tailoring Assessment
                  </h2>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--accent-camel)' }}>
                    {selectedOrder.id}
                  </span>
                </div>
              </div>

              {submitSuccess && (
                <div style={{ padding: '0.85rem 1rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', borderRadius: 'var(--radius-md)', color: '#10b981', fontSize: '0.85rem' }}>
                  ✓ Feedback submitted successfully and attached to client brief.
                </div>
              )}

              <form onSubmit={handleSubmitFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="direction-section">
                  <span className="section-label">1. Tailoring & Fit Adjustments</span>
                  <textarea
                    className="question-textarea"
                    rows={3}
                    placeholder="e.g. Sleeve taper: -1.2cm, trouser hem: quarter-break..."
                    value={alterations}
                    onChange={(e) => setAlterations(e.target.value)}
                  />
                </div>

                <div className="direction-section">
                  <span className="section-label">2. Overall Verdict & Guidance</span>
                  <textarea
                    className="question-textarea"
                    rows={3}
                    placeholder="Provide your professional verdict on color harmony, occasion appropriateness, and fit..."
                    value={verdict}
                    onChange={(e) => setVerdict(e.target.value)}
                  />
                </div>

                <div className="direction-section">
                  <span className="section-label">3. Styling & Accessories Advice</span>
                  <textarea
                    className="question-textarea"
                    rows={2}
                    placeholder="Specific footwear, button choices, lapel roll, or pocket square advice..."
                    value={stylingNotes}
                    onChange={(e) => setStylingNotes(e.target.value)}
                  />
                </div>

                <div className="sign-off-row">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1 }}>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Reviewer Sign-Off Name</label>
                    <input
                      type="text"
                      className="sign-off-input"
                      placeholder="e.g. Sarah Jenkins, Senior Occasion Consultant"
                      value={signOffName}
                      onChange={(e) => setSignOffName(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="submit-review-btn"
                    disabled={isSubmitting || !verdict.trim()}
                  >
                    {isSubmitting ? 'Submitting...' : 'Sign Off & Send to Client'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div style={{ padding: '4rem 2rem', textAlign: 'center', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', color: 'var(--text-muted)' }}>
              Select a brief from the queue to conduct a professional review.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
