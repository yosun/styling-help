import React from 'react';
import { Look, StyleCategory } from '../types.js';

interface LookInspectorProps {
  look: Look;
  onTogglePreserveItem: (itemId: string, category: StyleCategory) => void;
  onOpenSwapModal: (category: StyleCategory) => void;
}

export const LookInspector: React.FC<LookInspectorProps> = ({
  look,
  onTogglePreserveItem,
  onOpenSwapModal,
}) => {
  const isItemPinned = (id: string, category: StyleCategory) => {
    return (
      look.constraints.preserveItemIds.includes(id) ||
      look.constraints.preserveCategories.includes(category)
    );
  };

  return (
    <div className="look-card">
      <div className="look-meta">
        <span className="section-label">Current Structured Look</span>
        <h2 className="look-title">{look.selectedDirection?.title || (look as any).title || 'Structured Look'}</h2>
        <p className="look-narrative">{look.selectedDirection?.whyThisWorks || (look as any).narrative || ''}</p>
      </div>

      {/* 1. FACESTYLR DOMAIN (Face-Specific Accents) */}
      <div className="domain-section">
        <div className="domain-header">
          <div className="domain-title">
            <span>✨ FaceStylr Domain</span>
          </div>
          <span className="domain-tag">3D Head & Face Anchors</span>
        </div>

        {look.faceItems.length > 0 ? (
          <div className="items-list">
            {look.faceItems.map((item: any) => {
              const pinned = isItemPinned(item.id, item.category);
              return (
                <div key={item.id} className={`item-row ${pinned ? 'pinned' : ''}`}>
                  <div className="item-info">
                    <img src={item.thumbnailUrl} alt={item.name} className="item-thumb" />
                    <div className="item-details">
                      <span className="item-name">{item.name}</span>
                      <span className="item-brand">
                        {item.brand} • {item.attributes?.color || ''}
                      </span>
                    </div>
                  </div>

                  <div className="item-actions">
                    <button
                      className={`pin-btn ${pinned ? 'active' : ''}`}
                      title={pinned ? 'Item pinned (will be preserved during refinements)' : 'Pin item to preserve across refinements'}
                      onClick={() => onTogglePreserveItem(item.id, item.category)}
                    >
                      {pinned ? '🔒 Pinned' : '📌 Pin'}
                    </button>
                    <button
                      className="swap-btn"
                      onClick={() => onOpenSwapModal(item.category)}
                    >
                      Swap
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)' }}>
            No face items active • Natural bare portrait with 3D landmark tracking ready
          </div>
        )}
      </div>

      {/* 2. APPAREL DOMAIN (Generative Apparel VTO) */}
      <div className="domain-section">
        <div className="domain-header">
          <div className="domain-title">
            <span>🧥 Apparel Domain</span>
          </div>
          <span className="domain-tag">YouCam Generative Apparel VTO</span>
        </div>

        <div className="items-list">
          {look.apparelItems.map((item: any) => {
            const pinned = isItemPinned(item.id, item.category);
            return (
              <div key={item.id} className={`item-row ${pinned ? 'pinned' : ''}`}>
                <div className="item-info">
                  <img src={item.thumbnailUrl} alt={item.name} className="item-thumb" />
                  <div className="item-details">
                    <span className="item-name">{item.name}</span>
                    <span className="item-brand">
                      {item.brand} • {item.attributes?.color || ''}
                    </span>
                  </div>
                </div>

                <div className="item-actions">
                  <button
                    className={`pin-btn ${pinned ? 'active' : ''}`}
                    title={pinned ? 'Item pinned (will be preserved during refinements)' : 'Pin item to preserve across refinements'}
                    onClick={() => onTogglePreserveItem(item.id, item.category)}
                  >
                    {pinned ? '🔒 Pinned' : '📌 Pin'}
                  </button>
                  <button
                    className="swap-btn"
                    onClick={() => onOpenSwapModal(item.category)}
                  >
                    Swap
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
