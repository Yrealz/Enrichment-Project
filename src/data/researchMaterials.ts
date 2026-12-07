import { COLLECTION_METHODS, CollectionMethod } from '../components/BerandaScreen';
import {
  INSTRUMENT_QUALITY_DATA,
  InstrumentQualityData,
} from '../components/InstrumentQualityPage';
import {
  PANDUAN_KUESIONER_DATA,
  PanduanPageData,
} from '../components/PanduanKuesionerScreen';

export interface BerandaMateriData {
  introBadge: string;
  introTitle: string;
  introDescription: string;
  populationTitle: string;
  populationDescription: string;
  methodsTitle: string;
  methodsSubtitle: string;
  collectionMethods: CollectionMethod[];
}

export interface ResearchMaterialsData {
  beranda: BerandaMateriData;
  panduan: PanduanPageData;
  instrumentQuality: {
    'cek-validitas': InstrumentQualityData;
    'cek-reliabilitas': InstrumentQualityData;
  };
  updatedAt: string | null;
}

export const RESEARCH_MATERIALS_STORAGE_KEY = 'surveikit_research_materials_v1';

export const DEFAULT_BERANDA_MATERI: BerandaMateriData = {
  introBadge: 'Mengenal survey',
  introTitle: 'Apa itu survey?',
  introDescription:
    'Survey adalah metode penelitian ilmiah untuk menyusun deskripsi berbasis data guna menjawab permasalahan yang berkaitan dengan keadaan suatu populasi atau jumlah subjek yang besar.',
  populationTitle: 'Populasi dan sample',
  populationDescription:
    'Sample sebagai perwakilan diambil dari populasi, lalu data dari sample tersebut digeneralisasi untuk menggambarkan keadaan seluruh populasi.',
  methodsTitle: 'Metode pengumpulan data survey',
  methodsSubtitle:
    'Data survey dapat dikumpulkan dengan beberapa metode berikut. Klik salah satu metode untuk melihat keunggulan dan kelemahannya.',
  collectionMethods: COLLECTION_METHODS,
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createDefaultResearchMaterials(): ResearchMaterialsData {
  return {
    beranda: deepClone(DEFAULT_BERANDA_MATERI),
    panduan: deepClone(PANDUAN_KUESIONER_DATA),
    instrumentQuality: {
      'cek-validitas': deepClone(INSTRUMENT_QUALITY_DATA['cek-validitas']),
      'cek-reliabilitas': deepClone(INSTRUMENT_QUALITY_DATA['cek-reliabilitas']),
    },
    updatedAt: null,
  };
}

export function loadResearchMaterials(): ResearchMaterialsData {
  const defaults = createDefaultResearchMaterials();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = localStorage.getItem(RESEARCH_MATERIALS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ResearchMaterialsData>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    return {
      beranda: parsed.beranda
        ? {
            ...defaults.beranda,
            ...parsed.beranda,
            collectionMethods: Array.isArray(parsed.beranda.collectionMethods)
              ? parsed.beranda.collectionMethods
              : defaults.beranda.collectionMethods,
          }
        : defaults.beranda,
      panduan: parsed.panduan
        ? {
            ...defaults.panduan,
            ...parsed.panduan,
            topics: Array.isArray(parsed.panduan.topics)
              ? parsed.panduan.topics
              : defaults.panduan.topics,
            topic1: parsed.panduan.topic1
              ? { ...defaults.panduan.topic1, ...parsed.panduan.topic1 }
              : defaults.panduan.topic1,
            topic2: parsed.panduan.topic2
              ? { ...defaults.panduan.topic2, ...parsed.panduan.topic2 }
              : defaults.panduan.topic2,
            topic3: parsed.panduan.topic3
              ? { ...defaults.panduan.topic3, ...parsed.panduan.topic3 }
              : defaults.panduan.topic3,
          }
        : defaults.panduan,
      instrumentQuality: {
        'cek-validitas':
          parsed.instrumentQuality?.['cek-validitas'] ??
          defaults.instrumentQuality['cek-validitas'],
        'cek-reliabilitas':
          parsed.instrumentQuality?.['cek-reliabilitas'] ??
          defaults.instrumentQuality['cek-reliabilitas'],
      },
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return defaults;
  }
}

export function saveResearchMaterials(data: ResearchMaterialsData): ResearchMaterialsData {
  const next: ResearchMaterialsData = {
    ...deepClone(data),
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RESEARCH_MATERIALS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function resetResearchMaterials(): ResearchMaterialsData {
  const defaults = createDefaultResearchMaterials();
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(RESEARCH_MATERIALS_STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
  }
  return defaults;
}
