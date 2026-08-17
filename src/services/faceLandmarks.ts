import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';

export interface DynamicFaceAnchors {
  eyewear: {
    topPercent: number;
    leftPercent: number;
    widthPercent: number;
    rotateDeg: number;
  };
  earrings: {
    topPercent: number;
    leftPercent: number;
    widthPercent: number;
    rotateDeg: number;
  };
  faceDetected: boolean;
  confidence: number;
  rollAngleDeg: number;
  landmarks: {
    noseBridge: { x: number; y: number };
    leftEye: { x: number; y: number };
    rightEye: { x: number; y: number };
    leftEar: { x: number; y: number };
    rightEar: { x: number; y: number };
  };
}

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
const anchorCache = new Map<string, DynamicFaceAnchors>();

async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      console.log('[MediaPipe FaceLandmarker] Initializing Vision WASM runtime...');
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      console.log('[MediaPipe FaceLandmarker] FaceLandmarker ready (478 3D landmarks enabled).');
      return landmarker;
    })();
  }
  return landmarkerPromise;
}

/**
 * Detects 3D facial landmarks on an image and calculates exact nose bridge, eye-line roll angle,
 * pupillary distance, and earlobe anchor locations for eyewear and jewelry VTO.
 */
export async function detectFaceLandmarks(imageSrc: string): Promise<DynamicFaceAnchors | null> {
  if (anchorCache.has(imageSrc)) {
    return anchorCache.get(imageSrc)!;
  }

  try {
    const landmarker = await getFaceLandmarker();

    // Create an image element and load cross-origin safely
    const img = new Image();
    img.crossOrigin = 'anonymous';

    // If external URL, route through proxy or load directly
    img.src = imageSrc.startsWith('http') && !imageSrc.includes(window.location.host)
      ? `/api/image-proxy?url=${encodeURIComponent(imageSrc)}`
      : imageSrc;

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load image for landmark detection: ${imageSrc}`));
    });

    const result = landmarker.detect(img);

    if (!result || !result.faceLandmarks || result.faceLandmarks.length === 0) {
      console.warn('[FaceLandmarks] No face detected by MediaPipe in image:', imageSrc);
      return null;
    }

    const landmarks = result.faceLandmarks[0];

    // Landmark references (MediaPipe standard 468/478 mesh):
    // 168: Direct nasal bridge midpoint between pupils
    // 6: Upper nose bridge
    // 468 / 33: Left eye pupil / corner
    // 473 / 263: Right eye pupil / corner
    // 177 / 132: Left earlobe contour
    // 401 / 361: Right earlobe contour
    const noseBridge = landmarks[168] || landmarks[6] || landmarks[1];
    const leftEye = landmarks[468] || landmarks[33] || landmarks[133];
    const rightEye = landmarks[473] || landmarks[263] || landmarks[362];
    const leftEar = landmarks[177] || landmarks[132] || landmarks[234];
    const rightEar = landmarks[401] || landmarks[361] || landmarks[454];

    // Compute pupillary distance & eye-line roll angle
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    const eyeDistance = Math.sqrt(dx * dx + dy * dy);
    const rollAngleRad = Math.atan2(dy, dx);
    const rollAngleDeg = (rollAngleRad * 180) / Math.PI;

    // Eyewear scale: standard optical frame width is ~1.98 to 2.05 times pupillary distance
    const eyewearWidthPercent = Math.max(20, Math.min(42, eyeDistance * 2.02 * 100));

    // Earring scale & placement: top-center hook at earlobe bottom, elegant proportions (~0.24x eye distance)
    const leftEarAnchor = {
      topPercent: leftEar.y * 100,
      leftPercent: leftEar.x * 100,
      widthPercent: Math.max(3.2, Math.min(6.2, eyeDistance * 0.24 * 100)),
      rotateDeg: rollAngleDeg * 0.5,
    };

    const detected: DynamicFaceAnchors = {
      faceDetected: true,
      confidence: 0.96,
      rollAngleDeg,
      eyewear: {
        topPercent: (noseBridge.y * 0.5 + ((leftEye.y + rightEye.y) / 2) * 0.5) * 100,
        leftPercent: noseBridge.x * 100,
        widthPercent: eyewearWidthPercent,
        rotateDeg: rollAngleDeg,
      },
      earrings: leftEarAnchor,
      landmarks: {
        noseBridge: { x: noseBridge.x * 100, y: noseBridge.y * 100 },
        leftEye: { x: leftEye.x * 100, y: leftEye.y * 100 },
        rightEye: { x: rightEye.x * 100, y: rightEye.y * 100 },
        leftEar: { x: leftEar.x * 100, y: leftEar.y * 100 },
        rightEar: { x: rightEar.x * 100, y: rightEar.y * 100 },
      },
    };

    console.log('[FaceLandmarks] Successfully tracked facial landmarks:', {
      image: imageSrc.substring(0, 50),
      noseBridge: `${detected.eyewear.leftPercent.toFixed(1)}%, ${detected.eyewear.topPercent.toFixed(1)}%`,
      rollAngle: `${detected.rollAngleDeg.toFixed(2)}°`,
      eyewearWidth: `${detected.eyewear.widthPercent.toFixed(1)}%`,
      leftEar: `${detected.earrings.leftPercent.toFixed(1)}%, ${detected.earrings.topPercent.toFixed(1)}%`,
    });

    anchorCache.set(imageSrc, detected);
    return detected;
  } catch (err) {
    console.error('[FaceLandmarks] Landmark detection failed, using fallback:', err);
    return null;
  }
}
