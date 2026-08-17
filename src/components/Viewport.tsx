import React, { useState, useRef, useEffect } from 'react';
import { Look, SampleModel } from '../types.js';
import { detectFaceLandmarks, DynamicFaceAnchors } from '../services/faceLandmarks.js';

interface ViewportProps {
  look: Look | null;
  baseImageUrl: string;
  selectedModel?: SampleModel | null;
  isLoading: boolean;
  loadingMessage?: string;
}

export const Viewport: React.FC<ViewportProps> = ({
  look,
  baseImageUrl,
  selectedModel,
  isLoading,
  loadingMessage = 'Composing Look & Synthesizing Try-On...',
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(50); // percentage 0-100
  const [isSplitMode, setIsSplitMode] = useState<boolean>(true);
  const [showFaceOverlays, setShowFaceOverlays] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [detectedAnchors, setDetectedAnchors] = useState<DynamicFaceAnchors | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Automatically enable overlays whenever a look with face items is active
  useEffect(() => {
    if (look && look.faceItems && look.faceItems.length > 0) {
      setShowFaceOverlays(true);
    }
  }, [look?.id]);

  // If there's no realized image yet, default to base image
  const displayImage = look?.realizedImageUrl || baseImageUrl;

  const handlePointerDown = () => setIsDragging(true);

  // Automatic real-time 3D Face Landmark Tracking via MediaPipe
  useEffect(() => {
    let isMounted = true;
    if (!displayImage) return;

    detectFaceLandmarks(displayImage)
      .then((anchors) => {
        if (isMounted && anchors) {
          setDetectedAnchors(anchors);
        }
      })
      .catch((err) => {
        console.warn('[Viewport] Face landmark detection fallback:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [displayImage]);

  useEffect(() => {
    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const offsetX = clientX - rect.left;
      const clampedPercent = Math.max(0, Math.min(100, (offsetX / rect.width) * 100));
      setSliderPosition(clampedPercent);
    };

    const handlePointerUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handlePointerMove);
      window.addEventListener('mouseup', handlePointerUp);
      window.addEventListener('touchmove', handlePointerMove);
      window.addEventListener('touchend', handlePointerUp);
    }

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isDragging]);

  const eyewearItem = look?.faceItems?.find((i: any) => i.category === 'eyewear');
  const earringsItem = look?.faceItems?.find((i: any) => i.category === 'earrings');

  // Dynamic 3D face landmark tracking with calibrated model fallback
  const eyewearAnchor =
    detectedAnchors?.eyewear ||
    selectedModel?.faceAnchors?.eyewear ||
    eyewearItem?.attributes.anchor || {
      topPercent: 29.8,
      leftPercent: 50.0,
      widthPercent: 23.5,
      rotateDeg: 0.0,
    };

  const earringsAnchor =
    detectedAnchors?.earrings ||
    selectedModel?.faceAnchors?.earrings ||
    earringsItem?.attributes.anchor || {
      topPercent: 32.5,
      leftPercent: 34.0,
      widthPercent: 3.8,
      rotateDeg: 0.0,
    };

  return (
    <div className="viewport-card">
      <div className="viewport-header">
        <div className="viewport-provider-badge">
          {look?.realizedImageUrl ? (
            look.realizationProvider === 'youcam_vto' ? (
              <span
                className="provider-pill youcam"
                title={`AI Virtual Try-On Realized (Task: ${look.vtoTaskId || 'Active'})`}
              >
                ✨ AI Try-On Realized
              </span>
            ) : (
              <span
                className="provider-pill fallback"
                title="Studio silhouette composition with verified garment preview"
              >
                ✨ Studio Composition
              </span>
            )
          ) : (
            <span className="provider-pill">Ready for Composition</span>
          )}

          {detectedAnchors?.faceDetected && (
            <span
              className="tracking-pill"
              title="MediaPipe 3D face mesh active for eyewear and jewelry alignment"
            >
              📍 3D Head Tracking
            </span>
          )}
        </div>

        <div className="viewport-actions">
          {look && (eyewearItem || earringsItem) && (
            <button
              type="button"
              className={`slider-mode-toggle ${showFaceOverlays ? 'active' : ''}`}
              onClick={() => setShowFaceOverlays(!showFaceOverlays)}
              title="Toggle Eyewear & Jewelry Overlays"
            >
              <span>{showFaceOverlays ? '✨ Face Overlays: ON' : '✨ Face Overlays: OFF'}</span>
            </button>
          )}

          {look?.realizedImageUrl && (
            <button
              type="button"
              className="slider-mode-toggle"
              onClick={() => setIsSplitMode(!isSplitMode)}
              title="Toggle Split Comparison View"
            >
              <span>{isSplitMode ? '↔ Split View' : '👁 Full Look'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="viewport-canvas" ref={containerRef}>
        {/* Loading Overlay */}
        {isLoading && (
          <div className="loading-overlay">
            <div className="spinner" />
            <div className="loading-text">{loadingMessage}</div>
            <div className="loading-subtext">Stylr Intelligence Engine • Virtual Try-On</div>
          </div>
        )}

        {isSplitMode && look?.realizedImageUrl ? (
          <div className="split-slider-container">
            {/* Base/Original Image (Left / Behind) */}
            <img
              src={baseImageUrl}
              alt="Original Portrait"
              className="canvas-image"
            />
            <div className="split-label before">ORIGINAL</div>

            {/* Realized Image with Clip Path (Right) */}
            <div
              className="split-after-clip"
              style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
            >
              <img
                src={displayImage}
                alt="Stylr Realized Look"
                className="canvas-image"
              />

              {/* FaceStylr Anchored Overlays on the Realized Half */}
              {showFaceOverlays && (
                <div className="face-overlay-layer">
                  {eyewearItem && (
                    <img
                      src={eyewearItem.assetUrl}
                      alt={eyewearItem.name}
                      className="facestylr-anchor facestylr-eyewear"
                      style={{
                        top: `${eyewearAnchor.topPercent}%`,
                        left: `${eyewearAnchor.leftPercent}%`,
                        width: `${eyewearAnchor.widthPercent}%`,
                        transform: `translate(-50%, -50%) rotate(${eyewearAnchor.rotateDeg || 0}deg)`,
                      }}
                    />
                  )}
                  {earringsItem && (
                    <img
                      src={earringsItem.assetUrl}
                      alt={earringsItem.name}
                      className="facestylr-anchor facestylr-earring"
                      style={{
                        top: `${earringsAnchor.topPercent}%`,
                        left: `${earringsAnchor.leftPercent}%`,
                        width: `${earringsAnchor.widthPercent}%`,
                        transform: `translate(-50%, 0%) rotate(${earringsAnchor.rotateDeg || 0}deg)`,
                        transformOrigin: 'top center',
                      }}
                    />
                  )}
                </div>
              )}

              <div className="split-label after">AI REALIZED</div>
            </div>

            {/* Draggable Divider Handle */}
            <div
              className="split-divider"
              style={{ left: `${sliderPosition}%` }}
              onMouseDown={handlePointerDown}
              onTouchStart={handlePointerDown}
            >
              <div className="split-handle">↔</div>
            </div>
          </div>
        ) : (
          /* Full View Mode */
          <div className="full-view-container">
            <img
              src={displayImage}
              alt="Stylr Look Viewport"
              className="canvas-image"
            />

            {/* FaceStylr Anchored Visual Overlays */}
            {look && showFaceOverlays && (
              <div className="face-overlay-layer">
                {eyewearItem && (
                  <img
                    src={eyewearItem.assetUrl}
                    alt={eyewearItem.name}
                    className="facestylr-anchor facestylr-eyewear"
                    style={{
                      top: `${eyewearAnchor.topPercent}%`,
                      left: `${eyewearAnchor.leftPercent}%`,
                      width: `${eyewearAnchor.widthPercent}%`,
                      transform: `translate(-50%, -50%) rotate(${eyewearAnchor.rotateDeg || 0}deg)`,
                    }}
                  />
                )}
                {earringsItem && (
                  <img
                    src={earringsItem.assetUrl}
                    alt={earringsItem.name}
                    className="facestylr-anchor facestylr-earring"
                    style={{
                      top: `${earringsAnchor.topPercent}%`,
                      left: `${earringsAnchor.leftPercent}%`,
                      width: `${earringsAnchor.widthPercent}%`,
                      transform: `translate(-50%, 0%) rotate(${earringsAnchor.rotateDeg || 0}deg)`,
                      transformOrigin: 'top center',
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
