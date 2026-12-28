import type { GoalItem } from '../types';
import type { QuestionnaireAnalysisState } from '../components/InstrumentCalculatorSection';

export type ProjectStatus = 'draf' | 'uji-instrumen' | 'selesai';

export type ActivityCategory =
  | 'created'
  | 'edited'
  | 'questionnaire'
  | 'sample'
  | 'validity'
  | 'reliability'
  | 'status'
  | 'duplicated';

export interface ProjectActivityLogEntry {
  id: string;
  timestamp: string; // ISO 8601 string
  category: ActivityCategory;
  title: string;
  description: string;
  actor: string;
  metadata?: Record<string, string | number>;
}

export interface SampleCalculatorConfig {
  populationKnown: boolean;
  populasiN: number;
  confidence: '90' | '95' | '99';
  moe: number;
  proporsi: number;
  nonrespons: number;
  recommendedSampleN: number;
  bufferedSampleN: number;
}

export interface ProjectProgressSummary {
  goalCount: number;
  variableCount: number;
  questionCount: number;
  sampleSizeN: number | null;
  sampleWithBufferN: number | null;
  validityTested: boolean;
  validItemCount: number;
  totalItemCount: number;
  reliabilityTested: boolean;
  reliabilityValue: number | null;
  reliabilityMethodLabel: string;
  reliabilityStatusLabel: string;
}

export interface SurveyProject {
  id: string;
  schemaVersion: string;
  ownerEmail: string;
  title: string;
  notes: string;
  status: ProjectStatus;
  createdAt: string; // ISO 8601 string
  updatedAt: string; // ISO 8601 string
  topic: string;
  objectives: string[];
  goals: GoalItem[];
  sampleConfig: SampleCalculatorConfig;
  analysisState: QuestionnaireAnalysisState;
  summary: ProjectProgressSummary;
  activities: ProjectActivityLogEntry[];
}

export type ProjectSortOption = 'newest' | 'oldest' | 'name-asc';
export type ProjectFilterStatus = 'semua' | ProjectStatus;
