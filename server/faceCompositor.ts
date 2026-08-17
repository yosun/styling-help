import { StyleItem } from '../src/types.js';

export interface FaceOverlayAnchor {
  itemId: string;
  category: string;
  name: string;
  assetUrl: string;
  topPercent: number;
  leftPercent: number;
  widthPercent: number;
}

export class FaceCompositor {
  /**
   * Computes FaceStylr domain visual overlay anchors
   * to position eyewear, earrings, and makeup accents precisely over the base portrait.
   */
  getFaceAnchors(faceItems: StyleItem[]): FaceOverlayAnchor[] {
    const anchors: FaceOverlayAnchor[] = [];

    for (const item of faceItems) {
      if (item.attributes.anchor) {
        anchors.push({
          itemId: item.id,
          category: item.category,
          name: item.name,
          assetUrl: item.assetUrl,
          topPercent: item.attributes.anchor.topPercent,
          leftPercent: item.attributes.anchor.leftPercent,
          widthPercent: item.attributes.anchor.widthPercent,
        });
      }
    }

    return anchors;
  }
}
