export type UserRole = 'user' | 'admin';

export type ScreenType =
  | 'beranda'
  | 'login'
  | 'register'
  | 'panduan-kuesioner'
  | 'hasil-survei'
  | 'panduan-metode'
  | 'panduan-kuesioner'
  | 'hasil-non-survei'
  | 'langkah-berikutnya'
  | 'daftar-proyek'
  | 'kalkulator-diketahui'
  | 'kalkulator-tidak-diketahui'
  | 'admin-dashboard';

export type TransitionType = 'push' | 'push_back' | 'none' | 'replace';

export interface AuthUser {
  isLoggedIn: boolean;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface IndicatorDraft {
  id: string;
  name: string;
  questions: string[];
  dimensionId: string | null;
}

export interface DimensionDraft {
  id: string;
  name: string;
}

export interface Variable {
  id: string;
  name: string;
  isDirect: boolean | null;

  directQuestions: string[];
  definition: string;

  answerType: 'binary' | 'likert' | null;
  binaryOptions: [string, string];
  likertEndLabels: [string, string];
  indirectQuestions: [string, string, string];

  dimensions: DimensionDraft[];

  indicators: IndicatorDraft[];
}

export interface GoalItem {
  id: string;
  text: string;
  variables: Variable[];
}

export interface NavigationContextType {
  currentScreen: ScreenType;
  transitionType: TransitionType;
  navigate: (to: ScreenType, transition?: TransitionType) => void;
  topic: string;
  setTopic: (topic: string) => void;
  objectives?: string[];
  setObjectives?: (objectives: string[]) => void;
  goals?: GoalItem[];
  setGoals?: (goals: GoalItem[]) => void;
  user: {
    isLoggedIn: boolean;
    name: string;
    email: string;
  } | null;
  setUser: (user: { isLoggedIn: boolean; name: string; email: string } | null) => void;
}
