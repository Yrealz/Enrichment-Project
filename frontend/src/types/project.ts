import type { GoalItem } from './index';

import type {
  QuestionnaireDataset,
  ScaleMode,
  SignificanceAlpha,
  ValidityCriterion,
  LikertCorrelationType,
  DichotomousReliabilityMethod,
} from '../utils/psychometrics';

export type ProjectStatus =
  | 'draf'
  | 'uji-instrumen'
  | 'selesai';

export type ActivityCategory =
  | 'created'
  | 'edited'
  | 'questionnaire'
  | 'sample'
  | 'validity'
  | 'reliability'
  | 'status'
  | 'duplicated';

export interface QuestionnaireAnalysisState {
  dataset: QuestionnaireDataset;
  scaleMode: ScaleMode;
  alpha: SignificanceAlpha;
  validityCriterion: ValidityCriterion;
  likertCorrelationType: LikertCorrelationType;
  dichotomousReliabilityMethod: DichotomousReliabilityMethod;
  likertReliabilityCutoff: 0.6 | 0.7;
  sourceNote?: string;
}

export interface ProjectActivityLogEntry {
  id: string;
  timestamp: string;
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

  createdAt: string;
  updatedAt: string;

  topic: string;
  objectives: string[];
  goals: GoalItem[];

  sampleConfig: SampleCalculatorConfig;
  analysisState: QuestionnaireAnalysisState;

  summary: ProjectProgressSummary;
  activities: ProjectActivityLogEntry[];
}

export type ProjectSortOption =
  | 'newest'
  | 'oldest'
  | 'name-asc';

export type ProjectFilterStatus =
  | 'semua'
  | ProjectStatus;


export interface ProjectWorkspaceContext {
  projects: SurveyProject[];

  activeProjectId: string | null;
  activeProjectTitle: string | null;

  onOpenProject: (
    project: SurveyProject,
    target?: {
      type: 'toolkit' | 'questionnaire';
      tab?: 'kalkulator-sampel' | 'cek-validitas' | 'cek-reliabilitas' | 'riwayat-proyek';
    }
  ) => void;

  onCreateProject: (payload: {
    title: string;
    topic: string;
    objective: string;
    status: ProjectStatus;
    notes: string;
  }) => SurveyProject;

  onSaveCurrentWorkspaceAsProject: () => void;

  onDuplicateProject: (
    projectId: string
  ) => SurveyProject | null;

  onUpdateProjectMeta: (
    projectId: string,
    updates: {
      title: string;
      notes: string;
      status: ProjectStatus;
    }
  ) => void;

  onDeleteProject: (
    projectId: string
  ) => void;

  onAddManualActivity: (
    projectId: string,
    title: string,
    description: string
  ) => void;

  onResetDemoProjects: () => void;

  onRecordInstrumentActivity: (
    mode: 'cek-validitas' | 'cek-reliabilitas',
    summaryText: string,
    metadata?: Record<string, string | number>
  ) => void;
}
