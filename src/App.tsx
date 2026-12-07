/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AuthUser, GoalItem, ScreenType, TransitionType, UserRole } from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BerandaScreen } from './components/BerandaScreen';
import { HasilSurveiScreen, createEmptyVariable } from './components/HasilSurveiScreen';
import { LangkahBerikutnyaScreen } from './components/LangkahBerikutnyaScreen';
import { KalkulatorDiketahuiScreen } from './components/KalkulatorDiketahuiScreen';
import { KalkulatorTidakDiketahuiScreen } from './components/KalkulatorTidakDiketahuiScreen';
import { LoginScreen } from './components/LoginScreen';
import { RegisterScreen } from './components/RegisterScreen';
import { PanduanKuesionerScreen, PanduanTopicId } from './components/PanduanKuesionerScreen';
import { AdminDashboardScreen, AdminEditorTab } from './components/AdminDashboardScreen';
import {
  ResearchMaterialsData,
  loadResearchMaterials,
  resetResearchMaterials,
  saveResearchMaterials,
} from './data/researchMaterials';

const AUTH_STORAGE_KEY = 'surveikit_user';
const TOOLKIT_SCREENS: ScreenType[] = ['kalkulator-diketahui', 'kalkulator-tidak-diketahui'];
const TOOLKIT_HASHES = ['cek-validitas', 'cek-reliabilitas', 'kalkulator-sampel'];
const ADMIN_HASHES = ['admin', 'admin-dashboard'];
const TOOLKIT_AUTH_NOTICE =
  'Silakan masuk atau buat akun terlebih dahulu untuk mengakses fitur Toolkit survei.';
const ADMIN_AUTH_NOTICE =
  'Silakan masuk menggunakan akun dengan peran Admin untuk membuka Panel Admin Materi.';

function readStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (parsed && parsed.isLoggedIn && typeof parsed.email === 'string') {
      return {
        isLoggedIn: true,
        name: typeof parsed.name === 'string' && parsed.name ? parsed.name : 'Peneliti',
        email: parsed.email,
        role: parsed.role === 'admin' ? 'admin' : 'user',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [materials, setMaterials] = useState<ResearchMaterialsData>(() => loadResearchMaterials());
  const [adminEditorTab, setAdminEditorTab] = useState<AdminEditorTab>('beranda');

  const initialHash =
    typeof window !== 'undefined' ? window.location.hash.replace(/^#\/?/, '').trim() : '';
  const initialHashIsToolkit = TOOLKIT_HASHES.includes(initialHash);
  const initialHashIsAdmin = ADMIN_HASHES.includes(initialHash);

  const [pendingToolkitRedirect, setPendingToolkitRedirect] = useState<{
    screen: ScreenType;
    hash?: string;
  } | null>(() => {
    const stored = readStoredUser();
    if (stored?.isLoggedIn) return null;
    if (initialHashIsAdmin) {
      return { screen: 'admin-dashboard', hash: '#/admin' };
    }
    if (initialHashIsToolkit) {
      return { screen: 'kalkulator-diketahui', hash: `#/${initialHash}` };
    }
    return null;
  });

  const [authNotice, setAuthNotice] = useState<string | null>(() => {
    const stored = readStoredUser();
    if (stored?.isLoggedIn) return null;
    if (initialHashIsAdmin) return ADMIN_AUTH_NOTICE;
    if (initialHashIsToolkit) return TOOLKIT_AUTH_NOTICE;
    return null;
  });

  const [loginDefaultRole, setLoginDefaultRole] = useState<UserRole>(() =>
    initialHashIsAdmin ? 'admin' : 'user'
  );

  const getInitialScreen = (): ScreenType => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (ADMIN_HASHES.includes(hash)) {
        return readStoredUser()?.isLoggedIn ? 'admin-dashboard' : 'login';
      }
      if (TOOLKIT_HASHES.includes(hash)) {
        return readStoredUser()?.isLoggedIn ? 'kalkulator-diketahui' : 'login';
      }
      if (hash === 'panduan-kuesioner' || hash.startsWith('panduan-kuesioner/')) {
        return 'panduan-kuesioner';
      }
    }
    return 'beranda';
  };

  const [currentScreen, setCurrentScreen] = useState<ScreenType>(getInitialScreen);
  const [transitionType, setTransitionType] = useState<TransitionType>('none');
  const [topic, setTopic] = useState<string>(
    'Pengaruh penggunaan media sosial terhadap prestasi belajar mahasiswa di Jakarta'
  );
  const [objectives, setObjectives] = useState<string[]>([
    'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
  ]);
  const [goals, setGoals] = useState<GoalItem[]>(() => [
    {
      id: 'goal-0',
      text: 'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
      variables: [createEmptyVariable('0-0')],
    },
  ]);

  useEffect(() => {
    if ((initialHashIsToolkit || initialHashIsAdmin) && !user?.isLoggedIn && typeof window !== 'undefined') {
      window.location.hash = '#/login';
    }
  }, []);

  useEffect(() => {
    const valid = objectives.map((o) => o.trim()).filter(Boolean);
    const effective =
      valid.length > 0
        ? valid
        : [
            'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
          ];

    setGoals((prev) =>
      effective.map((text, idx) => {
        const existing = prev[idx];
        if (existing) {
          return { ...existing, text };
        }
        return {
          id: `goal-${idx}`,
          text,
          variables: [createEmptyVariable(`${idx}-0`)],
        };
      })
    );
  }, [objectives]);

  const requireAuth = (
    targetScreen: ScreenType,
    targetHash?: string,
    notice: string = TOOLKIT_AUTH_NOTICE,
    preferredRole: UserRole = 'user'
  ) => {
    setPendingToolkitRedirect({ screen: targetScreen, hash: targetHash });
    setAuthNotice(notice);
    setLoginDefaultRole(preferredRole);
    setTransitionType('push');
    setCurrentScreen('login');
    if (typeof window !== 'undefined') {
      window.location.hash = '#/login';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const navigate = (to: ScreenType, transition: TransitionType = 'none') => {
    if (TOOLKIT_SCREENS.includes(to) && !user?.isLoggedIn) {
      requireAuth(to, undefined, TOOLKIT_AUTH_NOTICE, 'user');
      return;
    }

    if (to === 'admin-dashboard' && !user?.isLoggedIn) {
      requireAuth('admin-dashboard', '#/admin', ADMIN_AUTH_NOTICE, 'admin');
      return;
    }

    if (to !== 'login' && to !== 'register') {
      setPendingToolkitRedirect(null);
      setAuthNotice(null);
      setLoginDefaultRole('user');
    }

    setTransitionType(transition);
    setCurrentScreen(to);
    if (to === 'admin-dashboard') {
      window.location.hash = '#/admin';
    } else if (to === 'panduan-kuesioner') {
      const currentHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (!currentHash.startsWith('panduan-kuesioner')) {
        window.location.hash = '#/panduan-kuesioner/proses';
      }
    } else if (to !== 'kalkulator-diketahui' && to !== 'kalkulator-tidak-diketahui') {
      const currentHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (
        currentHash.startsWith('panduan-kuesioner') ||
        TOOLKIT_HASHES.includes(currentHash) ||
        ADMIN_HASHES.includes(currentHash) ||
        currentHash === 'login' ||
        currentHash === 'register'
      ) {
        window.location.hash = `#/${to}`;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenToolkitWithHash = (hash: string) => {
    if (!user?.isLoggedIn) {
      requireAuth('kalkulator-diketahui', hash, TOOLKIT_AUTH_NOTICE, 'user');
      return;
    }
    window.location.hash = hash;
    navigate('kalkulator-diketahui', 'push');
  };

  const handleSaveMaterials = (next: ResearchMaterialsData) => {
    const saved = saveResearchMaterials(next);
    setMaterials(saved);
  };

  const handleResetMaterials = (): ResearchMaterialsData => {
    const defaults = resetResearchMaterials();
    setMaterials(defaults);
    return defaults;
  };

  const openAdminEditor = (tab: AdminEditorTab) => {
    setAdminEditorTab(tab);
    navigate('admin-dashboard', 'push');
  };

  const mapPanduanTopicToAdminTab = (topicId: PanduanTopicId): AdminEditorTab => {
    if (topicId === 'proses') return 'panduan-proses';
    if (topicId === 'aturan') return 'panduan-aturan';
    return 'panduan-cfa';
  };

  const handleAuthSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(loggedInUser));
    } catch {
      // Ignore storage write errors
    }

    const destination =
      pendingToolkitRedirect ??
      (loggedInUser.role === 'admin'
        ? { screen: 'admin-dashboard' as ScreenType, hash: '#/admin' }
        : { screen: 'kalkulator-diketahui' as ScreenType, hash: '#/kalkulator-sampel' });
    setPendingToolkitRedirect(null);
    setAuthNotice(null);
    setLoginDefaultRole('user');
    setTransitionType('push');
    setCurrentScreen(destination.screen);
    if (typeof window !== 'undefined') {
      window.location.hash = destination.hash || '#/kalkulator-sampel';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleLogout = () => {
    setUser(null);
    setPendingToolkitRedirect(null);
    setAuthNotice(null);
    setLoginDefaultRole('user');
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
    if (TOOLKIT_SCREENS.includes(currentScreen) || currentScreen === 'admin-dashboard') {
      setTransitionType('push_back');
      setCurrentScreen('beranda');
      if (typeof window !== 'undefined') {
        window.location.hash = '#/beranda';
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  };

  React.useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (ADMIN_HASHES.includes(hash)) {
        if (!user?.isLoggedIn) {
          requireAuth('admin-dashboard', '#/admin', ADMIN_AUTH_NOTICE, 'admin');
          return;
        }
        if (currentScreen !== 'admin-dashboard') {
          setCurrentScreen('admin-dashboard');
        }
      } else if (TOOLKIT_HASHES.includes(hash)) {
        if (!user?.isLoggedIn) {
          requireAuth('kalkulator-diketahui', `#/${hash}`, TOOLKIT_AUTH_NOTICE, 'user');
          return;
        }
        if (currentScreen !== 'kalkulator-diketahui' && currentScreen !== 'kalkulator-tidak-diketahui') {
          setCurrentScreen('kalkulator-diketahui');
        }
      } else if (hash === 'panduan-kuesioner' || hash.startsWith('panduan-kuesioner/')) {
        if (currentScreen !== 'panduan-kuesioner') {
          setCurrentScreen('panduan-kuesioner');
        }
      } else if (hash === 'login') {
        if (currentScreen !== 'login') {
          setCurrentScreen('login');
        }
      } else if (hash === 'register') {
        if (currentScreen !== 'register') {
          setCurrentScreen('register');
        }
      } else if (hash === 'beranda') {
        if (currentScreen !== 'beranda') {
          setCurrentScreen('beranda');
        }
      } else if (hash === '') {
        if (
          currentScreen === 'panduan-kuesioner' ||
          currentScreen === 'login' ||
          currentScreen === 'register' ||
          currentScreen === 'admin-dashboard'
        ) {
          setCurrentScreen('beranda');
        }
      }
    };
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('popstate', handleHash);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('popstate', handleHash);
    };
  }, [currentScreen, user]);

  const effectiveScreen: ScreenType =
    (TOOLKIT_SCREENS.includes(currentScreen) || currentScreen === 'admin-dashboard') && !user?.isLoggedIn
      ? 'login'
      : currentScreen;

  const isAdmin = Boolean(user?.isLoggedIn && user.role === 'admin');
  const isMinimalHeader = effectiveScreen === 'login' || effectiveScreen === 'register';

  const variants = {
    enter: (trans: TransitionType) => {
      if (trans === 'none') {
        return { opacity: 1, x: 0 };
      }
      return {
        opacity: 0,
        x: trans === 'push' ? 30 : -30,
      };
    },
    center: {
      opacity: 1,
      x: 0,
      transition: {
        duration: transitionType === 'none' ? 0.001 : 0.22,
        ease: 'easeOut' as const,
      },
    },
    exit: (trans: TransitionType) => {
      if (trans === 'none') {
        return { opacity: 0, transition: { duration: 0.001 } };
      }
      return {
        opacity: 0,
        x: trans === 'push' ? -30 : 30,
        transition: { duration: 0.16, ease: 'easeIn' as const },
      };
    },
  };

  return (
    <div className="min-h-screen bg-[#f6f9ff] text-[#0f1d28] flex flex-col font-sans selection:bg-[#0b6e69]/20 selection:text-[#005450]">
      {/* Universal or Minimal Header */}
      <Header
        currentScreen={effectiveScreen}
        navigate={navigate}
        user={user}
        onLogout={handleLogout}
        minimal={isMinimalHeader}
      />

      {/* Screen Container with Transitions */}
      <div className="flex-1 flex flex-col relative w-full overflow-x-clip">
        <AnimatePresence mode="wait" custom={transitionType}>
          <motion.div
            key={effectiveScreen}
            custom={transitionType}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            className="flex-1 flex flex-col w-full"
          >
            {effectiveScreen === 'beranda' && (
              <BerandaScreen
                navigate={navigate}
                topic={topic}
                setTopic={setTopic}
                objectives={objectives}
                setObjectives={setObjectives}
                isLoggedIn={Boolean(user?.isLoggedIn)}
                onOpenToolkit={handleOpenToolkitWithHash}
                berandaMateri={materials.beranda}
                isAdmin={isAdmin}
                onEditAsAdmin={() => openAdminEditor('beranda')}
              />
            )}

            {effectiveScreen === 'hasil-survei' && (
              <HasilSurveiScreen
                navigate={navigate}
                topic={topic}
                goals={goals}
                setGoals={setGoals}
                isLoggedIn={Boolean(user?.isLoggedIn)}
              />
            )}

            {effectiveScreen === 'langkah-berikutnya' && (
              <LangkahBerikutnyaScreen
                navigate={navigate}
                topic={topic}
                goals={goals}
              />
            )}

            {effectiveScreen === 'kalkulator-diketahui' && user?.isLoggedIn && (
              <KalkulatorDiketahuiScreen
                navigate={navigate}
                topic={topic}
                instrumentQualityData={materials.instrumentQuality}
                isAdmin={isAdmin}
                onEditAsAdmin={() => openAdminEditor('instrumen')}
              />
            )}

            {effectiveScreen === 'kalkulator-tidak-diketahui' && user?.isLoggedIn && (
              <KalkulatorTidakDiketahuiScreen
                navigate={navigate}
                topic={topic}
                instrumentQualityData={materials.instrumentQuality}
                isAdmin={isAdmin}
                onEditAsAdmin={() => openAdminEditor('instrumen')}
              />
            )}

            {effectiveScreen === 'panduan-kuesioner' && (
              <PanduanKuesionerScreen
                navigate={navigate}
                data={materials.panduan}
                isAdmin={isAdmin}
                onEditAsAdmin={(topicId) => openAdminEditor(mapPanduanTopicToAdminTab(topicId))}
              />
            )}

            {effectiveScreen === 'admin-dashboard' && user?.isLoggedIn && (
              <AdminDashboardScreen
                navigate={navigate}
                user={user}
                materials={materials}
                onSaveMaterials={handleSaveMaterials}
                onResetMaterials={handleResetMaterials}
                initialTab={adminEditorTab}
              />
            )}

            {effectiveScreen === 'login' && (
              <LoginScreen
                navigate={navigate}
                setUser={setUser}
                onAuthSuccess={handleAuthSuccess}
                authNotice={authNotice}
                defaultRole={loginDefaultRole}
              />
            )}

            {effectiveScreen === 'register' && (
              <RegisterScreen
                navigate={navigate}
                setUser={setUser}
                onAuthSuccess={handleAuthSuccess}
                authNotice={authNotice}
                defaultRole={loginDefaultRole}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
