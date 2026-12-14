
import api from "../api/axios";
import type { GuidePageResponse } from "../types/panduan.types";

export type {
  GuidePageResponse,
  GuideTopic,
  GuideBlock,
  GuideSource,
  PanduanTopicId,
} from '../types/panduan.types';

export async function getGuide(): Promise<GuidePageResponse> {
  const response = await api.get<GuidePageResponse>('guides/');
  return response.data;
}

export async function getAdminGuide(): Promise<GuidePageResponse> {
  const response = await api.get<GuidePageResponse>('guides/admin/');
  return response.data;
}

export async function saveGuide(
  guide: GuidePageResponse
): Promise<GuidePageResponse> {
  const response = await api.put<GuidePageResponse>(
    'guides/admin/',
    guide
  );

  return response.data;
}
