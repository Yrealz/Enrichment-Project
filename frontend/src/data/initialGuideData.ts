import guideDataJson from './initialGuideData.json';

import type {
  PanduanPageData,
} from '../types/panduanPage.types';

// Konversi tipe data JSON ke tipe data PanduanPageData.
const guideData = guideDataJson as unknown as PanduanPageData;

export const initialGuideData: PanduanPageData = guideData;
