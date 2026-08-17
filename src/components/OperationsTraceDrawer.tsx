import React, { useState, useEffect } from 'react';
import { AIOperationLog } from '../types.js';
import { apiFetch } from '../utils/api.js';

interface OperationsTraceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OperationsTraceDrawer: React.FC<OperationsTraceDrawerProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<AIOperationLog[]>([]);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchTrace = async () => {
    try {
      const data = await apiFetch<{ success: boolean; logs?: AIOperationLog[] }>('/api/styling/trace');
      if (data.success && data.logs) {
        setLogs(data.logs);
      }
    } catch (err) {
      console.warn('Failed to fetch trace logs:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTrace();
      const interval = setInterval(fetchTrace, 2500);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    if (filterType === 'ALL') return true;
    return log.eventType === filterType || log.evidenceLevel === filterType;
  });

  const getEvidenceBadgeColor = (level: string) => {
    switch (level) {
      case 'EXTERNAL_VERIFIED':
        return { bg: 'rgba(16, 185, 129, 0.15)', border: '#10b981', text: '#10b981' };
      case 'EXTERNAL_RESPONSE':
        return { bg: 'rgba(59, 130, 246, 0.15)', border: '#3b82f6', text: '#60a5fa' };
      case 'INTERNAL_STATE':
        return { bg: 'rgba(200, 162, 122, 0.15)', border: 'var(--accent-camel)', text: 'var(--accent-camel)' };
      case 'USER_REPORTED':
        return { bg: 'rgba(245, 158, 11, 0.15)', border: '#f59e0b', text: '#fbbf24' };
      case 'TEST_FIXTURE':
        return { bg: 'rgba(239, 68, 68, 0.12)', border: '#ef4444', text: '#f87171' };
      default:
        return { bg: 'rgba(255, 255, 255, 0.08)', border: 'var(--border-subtle)', text: 'var(--text-secondary)' };
    }
  };

  return (
    <div className="trace-drawer-overlay">
      <div className="trace-drawer-content">
        {/* Drawer Header */}
        <div className="trace-drawer-header">
          <div className="trace-header-titles">
            <span className="section-label">XPRIZE Auditable Telemetry Engine</span>
            <h2 className="trace-main-title">Operations & Provenance Trace</h2>
            <span className="trace-sub-desc">
              Two-dimensional audit trail separating Event Type (who executed) from Evidence Level (epistemic proof).
            </span>
          </div>

          <button type="button" className="trace-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Filter Strip */}
        <div className="trace-filter-strip">
          {['ALL', 'MODEL', 'TOOL', 'APPLICATION', 'HUMAN', 'BUSINESS'].map((f) => (
            <button
              key={f}
              type="button"
              className={`trace-filter-chip ${filterType === f ? 'active' : ''}`}
              onClick={() => setFilterType(f)}
            >
              {f}
            </button>
          ))}
          <button type="button" className="trace-refresh-btn" onClick={fetchTrace}>
            ⟳ Refresh
          </button>
        </div>

        {/* Logs Timeline */}
        <div className="trace-logs-timeline">
          {filteredLogs.length === 0 ? (
            <div className="trace-empty" style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No trace events recorded yet.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              const evidenceColor = getEvidenceBadgeColor(log.evidenceLevel);

              return (
                <div key={log.id} className="trace-event-card">
                  <div className="trace-event-meta-row">
                    <span className="trace-time">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>

                    {/* Event Type Badge */}
                    <span className="trace-type-badge">
                      {log.eventType}
                    </span>

                    {/* Evidence Level Badge */}
                    <span
                      style={{
                        fontSize: '0.65rem',
                        fontFamily: 'var(--font-mono)',
                        padding: '0.1rem 0.4rem',
                        borderRadius: 'var(--radius-sm)',
                        background: evidenceColor.bg,
                        border: `1px solid ${evidenceColor.border}`,
                        color: evidenceColor.text,
                        fontWeight: 600,
                      }}
                    >
                      {log.evidenceLevel}
                    </span>

                    <span className="trace-model-badge">{log.model}</span>

                    {log.latencyMs !== undefined && (
                      <span className="trace-latency-tag">{log.latencyMs}ms</span>
                    )}
                  </div>

                  <p className="trace-summary-text">{log.summary}</p>

                  {/* Search Queries and Citations */}
                  {log.searchQueries && log.searchQueries.length > 0 && (
                    <div className="trace-queries-box">
                      <span className="mini-tag">Search Queries:</span>
                      {log.searchQueries.map((q, idx) => (
                        <div key={idx} style={{ fontSize: '0.74rem', color: 'var(--accent-camel)' }}>
                          &bull; &ldquo;{q}&rdquo;
                        </div>
                      ))}
                    </div>
                  )}

                  {log.sourceAttributions && log.sourceAttributions.length > 0 && (
                    <div className="trace-citations-box">
                      <span className="mini-tag">Grounding Sources ({log.sourceAttributions.length}):</span>
                      <div className="citations-list">
                        {log.sourceAttributions.map((s, idx) => (
                          <a
                            key={idx}
                            href={s.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="citation-pill"
                          >
                            ↗ {s.title || s.uri}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Toggle Raw Details */}
                  {log.details && (
                    <div className="trace-details-toggle-wrap">
                      <button
                        type="button"
                        className="trace-toggle-btn"
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      >
                        {isExpanded ? 'Hide Raw Details ▲' : 'Inspect Raw Payload ▼'}
                      </button>

                      {isExpanded && (
                        <pre className="trace-json-viewer">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
