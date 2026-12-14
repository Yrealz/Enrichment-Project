import type {
  InstrumentQualityData,
  ToolkitTabId,
} from '../components/InstrumentQualityPage';

export interface CollectionMethod {
  id: string;
  title: string;
  icon: string;
  summary: string;
  keunggulan: string[];
  kelemahan: string[];
}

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

  instrumentQuality: {
    'cek-validitas': InstrumentQualityData;
    'cek-reliabilitas': InstrumentQualityData;
  };

  updatedAt: string | null;
}

export type ResearchMaterialsPayload = Pick<
  ResearchMaterialsData,
  'beranda' | 'instrumentQuality'
>;
export const RESEARCH_MATERIALS_STORAGE_KEY =
  'surveikit_research_materials_v1';

export const DEFAULT_BERANDA_MATERI: BerandaMateriData = {
  introBadge: '',
  introTitle: '',
  introDescription: '',

  populationTitle: '',
  populationDescription: '',

  methodsTitle: '',
  methodsSubtitle:'',

  collectionMethods: [],
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createEmptyInstrumentQualityData(
  id: ToolkitTabId
): InstrumentQualityData {
  return {
    id,
    title: '',
    breadcrumb: 'Toolkit / Kualitas instrumen',
    sections: [],
    emptyPlaceholder: {
      message: 'Materi belum tersedia. Silakan hubungi administrator.',
    },
    navigation:
      id === 'cek-validitas'
        ? {
            previous: {
              title: 'Kalkulator sampel',
              tab: 'kalkulator-sampel',
            },
            next: {
              title: 'Cek reliabilitas',
              tab: 'cek-reliabilitas',
            },
          }
        : {
            previous: {
              title: 'Cek validitas',
              tab: 'cek-validitas',
            },
          },
  };
}

export function createDefaultResearchMaterials(): ResearchMaterialsData {
  return {
    beranda: {
      ...DEFAULT_BERANDA_MATERI,
      collectionMethods: [],
    },

    instrumentQuality: {
      'cek-validitas': createEmptyInstrumentQualityData(
        'cek-validitas'
      ),

      'cek-reliabilitas': createEmptyInstrumentQualityData(
        'cek-reliabilitas'
      ),
    },

    updatedAt: null,
  };
}

export function loadResearchMaterials(): ResearchMaterialsData {
  const defaults = createDefaultResearchMaterials();

  if (typeof window === 'undefined') {
    return defaults;
  }

  try {
    const raw = localStorage.getItem(
      RESEARCH_MATERIALS_STORAGE_KEY
    );

    if (!raw) {
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<ResearchMaterialsData>;

    if (!parsed || typeof parsed !== 'object') {
      return defaults;
    }

    const parsedBeranda = parsed.beranda;
    const parsedInstrument = parsed.instrumentQuality;

    return {
      beranda: parsedBeranda
        ? {
            ...defaults.beranda,
            ...parsedBeranda,

            collectionMethods: Array.isArray(
              parsedBeranda.collectionMethods
            )
              ? parsedBeranda.collectionMethods
              : defaults.beranda.collectionMethods,
          }
        : defaults.beranda,

      instrumentQuality: {
        'cek-validitas':
          parsedInstrument?.['cek-validitas'] ??
          defaults.instrumentQuality['cek-validitas'],

        'cek-reliabilitas':
          parsedInstrument?.['cek-reliabilitas'] ??
          defaults.instrumentQuality['cek-reliabilitas'],
      },

      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : null,
    };
  } catch (error) {
    console.error(
      'Gagal membaca Research Materials dari localStorage:',
      error
    );

    return defaults;
  }
}

export function saveResearchMaterials(
  data: ResearchMaterialsData
): ResearchMaterialsData {
  const next: ResearchMaterialsData = {
    ...deepClone(data),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(
        RESEARCH_MATERIALS_STORAGE_KEY,
        JSON.stringify(next)
      );
    } catch (error) {
      console.error(
        'Gagal menyimpan Research Materials ke localStorage:',
        error
      );
    }
  }

  return next;
}

export function resetResearchMaterials(): ResearchMaterialsData {
  const defaults = createDefaultResearchMaterials();

  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(
        RESEARCH_MATERIALS_STORAGE_KEY
      );
    } catch (error) {
      console.error(
        'Gagal menghapus Research Materials dari localStorage:',
        error
      );
    }
  }

  return defaults;
}