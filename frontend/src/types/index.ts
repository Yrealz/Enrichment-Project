export type UserRole = 'user' | 'admin';

export type ScreenType =
  | 'beranda'
  | 'login'
  | 'register'
  | 'panduan-kuesioner'
  | 'hasil-survei'
  | 'hasil-non-survei'
  | 'langkah-berikutnya'
  | 'daftar-proyek'
  | 'kalkulator-diketahui'
  | 'kalkulator-tidak-diketahui'
  | 'admin-dashboard';

export type TransitionType =
  | 'push'
  | 'push_back'
  | 'none'
  | 'replace';

export interface AuthUser {
  isLoggedIn: boolean;
  name: string;
  email: string;
  role: UserRole;
}

export interface DimensionDraft {
  id: string;
  name: string;
}

export interface IndicatorDraft {
  id: string;
  name: string;
  questions: string[];
  dimensionId: string | null;
}

export interface Variable {
  id: string;
  name: string;
  isDirect: boolean | null;

  // Variabel langsung
  directQuestions: string[];

  // Variabel tidak langsung
  definition: string;
  answerType: 'binary' | 'likert' | null;
  binaryOptions: [string, string];
  likertEndLabels: [string, string];
  indirectQuestions: [string, string, string];

  // Struktur indikator dan dimensi proyek utama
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

  navigate: (
    to: ScreenType,
    transition?: TransitionType
  ) => void;

  topic: string;
  setTopic: (topic: string) => void;

  objectives?: string[];
  setObjectives?: (objectives: string[]) => void;

  goals?: GoalItem[];
  setGoals?: (goals: GoalItem[]) => void;

  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
}
