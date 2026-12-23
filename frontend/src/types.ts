import { GoalItem, Variable } from './types/index';

export type ScreenType =
  | 'beranda'
  | 'hasil-survei'
  | 'hasil-non-survei'
  | 'langkah-berikutnya'
  | 'kalkulator-diketahui'
  | 'kalkulator-tidak-diketahui'
  | 'panduan-kuesioner'
  | 'login'
  | 'register'
  | 'admin-dashboard';

export type TransitionType = 'push' | 'push_back' | 'none';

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
