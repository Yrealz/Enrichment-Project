export type UserRole = 'user' | 'admin';

export interface AuthUser {
  isLoggedIn: boolean;
  name: string;
  email: string;
  role: UserRole;
}

export type ScreenType =
  | 'login'
  | 'register'
  | 'admin-dashboard'
  | 'kalkulator-diketahui';

export type TransitionType = 'push' | 'none' | 'replace';