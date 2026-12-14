
import api from '../api/axios';

import {
  createDefaultResearchMaterials,
  type ResearchMaterialsData,
  type ResearchMaterialsPayload,
} from '../data/researchMaterials';

export interface ResearchMaterialsResponse {
  id: number;
  data: ResearchMaterialsPayload;
  updated_at: string;
}

function normalizeResearchMaterials(
  response: ResearchMaterialsResponse
): ResearchMaterialsData {
  const defaults = createDefaultResearchMaterials();

  const serverData = response?.data;

  const serverBeranda = serverData?.beranda;
  const serverInstrument = serverData?.instrumentQuality;

  return {
    beranda: {
      ...defaults.beranda,
      ...serverBeranda,

      collectionMethods: Array.isArray(
        serverBeranda?.collectionMethods
      )
        ? serverBeranda.collectionMethods
        : [],
    },

    instrumentQuality: {
      'cek-validitas':
        serverInstrument?.['cek-validitas'] ??
        defaults.instrumentQuality['cek-validitas'],

      'cek-reliabilitas':
        serverInstrument?.['cek-reliabilitas'] ??
        defaults.instrumentQuality['cek-reliabilitas'],
    },

    updatedAt: response?.updated_at ?? null,
  };
}

export async function getResearchMaterials(): Promise<ResearchMaterialsData> {
  const response = await api.get<ResearchMaterialsResponse>(
    'guides/research-materials/'
  );

  return normalizeResearchMaterials(response.data);
}

export async function saveResearchMaterials(
  materials: ResearchMaterialsData
): Promise<ResearchMaterialsData> {
  const payload: ResearchMaterialsPayload = {
    beranda: materials.beranda,
    instrumentQuality: materials.instrumentQuality,
  };

  const response = await api.put<ResearchMaterialsResponse>(
    'guides/research-materials/',
    {
      data: payload,
    }
  );

  return normalizeResearchMaterials(response.data);
}
