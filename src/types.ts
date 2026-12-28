export type ScreenType =
  | 'beranda'
  | 'hasil-survei'
  | 'langkah-berikutnya'
  | 'kalkulator-diketahui'
  | 'kalkulator-tidak-diketahui'
  | 'riwayat-proyek'
  | 'panduan-kuesioner'
  | 'admin-dashboard'
  | 'login'
  | 'register';

export type TransitionType = 'push' | 'push_back' | 'none';

export type UserRole = 'user' | 'admin';

export interface AuthUser {
  isLoggedIn: boolean;
  name: string;
  email: string;
  role: UserRole;
}

export interface Variable {
  id: string;
  name: string;
  isDirect: boolean | null; // true = Ya, false = Tidak, null = not answered
  directQuestions: string[]; // used when isDirect === true
  definition: string; // used when isDirect === false
  answerType: 'binary' | 'likert' | null; // used when isDirect === false
  binaryOptions: [string, string]; // used when isDirect === false && answerType === 'binary'
  likertEndLabels: [string, string]; // used when isDirect === false && answerType === 'likert'
  indirectQuestions: [string, string, string]; // used when isDirect === false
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
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
}
