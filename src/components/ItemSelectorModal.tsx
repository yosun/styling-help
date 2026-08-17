import React from 'react';
import { StyleItem, StyleCategory } from '../types.js';

interface ItemSelectorModalProps {
  category: StyleCategory | null;
  catalog: StyleItem[];
  onClose: () => void;
  onSelectItem: (item: StyleItem) => void;
}

export const ItemSelectorModal: React.FC<ItemSelectorModalProps> = ({
  category,
  catalog,
  onClose,
  onSelectItem,
}) => {
  if (!category) return null;

  const filteredItems = catalog.filter((i) => i.category === category);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Select {category.toUpperCase()} Piece</h3>
          <button className="close-btn" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="modal-grid">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="catalog-card"
              onClick={() => {
                onSelectItem(item);
                onClose();
              }}
            >
              <img src={item.thumbnailUrl} alt={item.name} />
              <div className="catalog-card-title">{item.name}</div>
              <div className="catalog-card-meta">
                {item.brand} • ${item.price}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
