import { StringList } from "@google/genai";

export type PanduanTopicId = 'proses' | 'aturan' | 'cfa';

export interface GuideBlock {
  block_id?: number;
  block_type: string;
  title: string;
  content: Record<string, any>;
  position: number;
  is_published?: boolean;
}

export interface GuideSource {
  source_id?: number;
  text: string;
  url: string | null;
  position: number;
}

export interface GuideTopic {
  topic_id?: number;
  slug: PanduanTopicId;
  number: number;
  title: string;
  subtitle: string;
  badge: string | null;
  position: number;
  is_published?: boolean;
  blocks: GuideBlock[];
  sources: GuideSource[];
}

export interface GuidePageResponse {
  page_id?: number;
  title: string;
  subtitle: string;

  display_settings: GuideDisplaySettings;

  is_published?: boolean;
  topics: GuideTopic[];
}

export interface GuideDisplaySettings {
  breadcrumbHome: string;
  breadcrumbCurrent: string;
  sidebarHeading: string;
  footerNote: string;
}