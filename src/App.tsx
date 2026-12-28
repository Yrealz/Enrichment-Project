/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  createInitialAnalysisState,
  QuestionnaireAnalysisState,
} from './components/InstrumentCalculatorSection';
import type { ToolkitProjectContext } from './components/ToolkitLayout';
import type { ProjectLaunchTarget } from './components/RiwayatProyekPage';
import {
  ResearchMaterialsData,
  loadResearchMaterials,
  resetResearchMaterials,
  saveResearchMaterials,
} from './data/researchMaterials';
import {
  buildActivityEntry,
  calculateCochranSample,
  computeProjectSummary,
  createDummyProjects,
  createNewProjectRecord,
  duplicateProjectRecord,
  loadActiveProjectId,
  loadUserProjects,
  saveActiveProjectId,
  saveUserProjects,
} from './data/projectHistoryStore';
import type {
  ProjectStatus,
  SampleCalculatorConfig,
  SurveyProject,
} from './types/project';

const AUTH_STORAGE_KEY = 'surveikit_user';
const TOOLKIT_SCREENS: ScreenType[] = [
  'kalkulator-diketahui',
  'kalkulator-tidak-diketahui',
  'riwayat-proyek',
];
const TOOLKIT_HASHES = [
  'cek-validitas',
  'cek-reliabilitas',
  'kalkulator-sampel',
  'riwayat-proyek',
];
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
      return {
        screen: initialHash === 'riwayat-proyek' ? 'riwayat-proyek' : 'kalkulator-diketahui',
        hash: `#/${initialHash}`,
      };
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
      if (hash === 'riwayat-proyek') {
        return readStoredUser()?.isLoggedIn ? 'riwayat-proyek' : 'login';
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

  const [projects, setProjects] = useState<SurveyProject[]>(() =>
    loadUserProjects(user?.email, user?.name || 'Peneliti')
  );
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => {
    const savedId = loadActiveProjectId(user?.email);
    const initialList = loadUserProjects(user?.email, user?.name || 'Peneliti');
    if (savedId && initialList.some((p) => p.id === savedId)) {
      return savedId;
    }
    return initialList[0]?.id ?? null;
  });

  const initialActiveProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    []
  );

  const [topic, setTopic] = useState<string>(
    () =>
      initialActiveProject?.topic ??
      'Pengaruh penggunaan media sosial terhadap prestasi belajar mahasiswa di Jakarta'
  );
  const [objectives, setObjectives] = useState<string[]>(
    () =>
      initialActiveProject?.objectives ?? [
        'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
      ]
  );
  const [goals, setGoals] = useState<GoalItem[]>(
    () =>
      initialActiveProject?.goals ?? [
        {
          id: 'goal-0',
          text: 'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
          variables: [createEmptyVariable('0-0')],
        },
      ]
  );
  const [sampleConfig, setSampleConfig] = useState<SampleCalculatorConfig>(
    () =>
      initialActiveProject?.sampleConfig ??
      calculateCochranSample({
        populationKnown: true,
        populasiN: 12000,
        confidence: '95',
        moe: 5,
        proporsi: 50,
        nonrespons: 10,
      })
  );
  const [analysisState, setAnalysisState] = useState<QuestionnaireAnalysisState>(
    () => initialActiveProject?.analysisState ?? createInitialAnalysisState()
  );

  useEffect(() => {
    if ((initialHashIsToolkit || initialHashIsAdmin) && !user?.isLoggedIn && typeof window !== 'undefined') {
      window.location.hash = '#/login';
    }
  }, []);

  useEffect(() => {
    saveUserProjects(user?.email, projects);
  }, [projects, user?.email]);

  useEffect(() => {
    saveActiveProjectId(user?.email, activeProjectId);
  }, [activeProjectId, user?.email]);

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

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const actorName = user?.name || 'Peneliti';
  const ownerEmail = user?.email || 'guest';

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
      requireAuth(
        to,
        to === 'riwayat-proyek' ? '#/riwayat-proyek' : undefined,
        TOOLKIT_AUTH_NOTICE,
        'user'
      );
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
    } else if (to === 'riwayat-proyek') {
      window.location.hash = '#/riwayat-proyek';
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
    const clean = hash.replace(/^#\/?/, '').trim();
    const targetScreen: ScreenType =
      clean === 'riwayat-proyek' ? 'riwayat-proyek' : 'kalkulator-diketahui';
    if (!user?.isLoggedIn) {
      requireAuth(targetScreen, hash, TOOLKIT_AUTH_NOTICE, 'user');
      return;
    }
    window.location.hash = hash;
    navigate(targetScreen, 'push');
  };

  const loadProjectIntoWorkspace = useCallback((project: SurveyProject) => {
    setActiveProjectId(project.id);
    setTopic(project.topic);
    const derivedObjectives =
      project.goals.length > 0 ? project.goals.map((g) => g.text) : project.objectives;
    setObjectives(derivedObjectives);
    setGoals(project.goals);
    setSampleConfig(project.sampleConfig);
    setAnalysisState(project.analysisState);
  }, []);

  const handleOpenProject = useCallback(
    (project: SurveyProject, target?: ProjectLaunchTarget) => {
      loadProjectIntoWorkspace(project);
      if (!target) return;
      if (target.type === 'screen') {
        navigate(target.screen, 'push');
        return;
      }
      if (target.tab === 'kalkulator-sampel') {
        window.location.hash = '#/kalkulator-sampel';
        navigate(
          project.sampleConfig.populationKnown
            ? 'kalkulator-diketahui'
            : 'kalkulator-tidak-diketahui',
          'push'
        );
      } else {
        window.location.hash = `#/${target.tab}`;
        navigate(
          target.tab === 'riwayat-proyek' ? 'riwayat-proyek' : 'kalkulator-diketahui',
          'push'
        );
      }
    },
    [loadProjectIntoWorkspace]
  );

  const handleCreateProject = useCallback(
    (payload: {
      title: string;
      topic: string;
      objective: string;
      status: ProjectStatus;
      notes: string;
    }) => {
      const objText = payload.objective.trim() || `Mengukur variabel terkait ${payload.topic}`;
      const newProj = createNewProjectRecord({
        ownerEmail,
        actorName,
        title: payload.title,
        topic: payload.topic,
        objectives: [objText],
        goals: [
          {
            id: `goal-${Date.now()}-0`,
            text: objText,
            variables: [createEmptyVariable('0-0')],
          },
        ],
        status: payload.status,
        notes: payload.notes,
      });
      setProjects((prev) => [newProj, ...prev]);
      loadProjectIntoWorkspace(newProj);
      return newProj;
    },
    [ownerEmail, actorName, loadProjectIntoWorkspace]
  );

  const handleSaveCurrentWorkspaceAsProject = useCallback(
    (customTitle?: string, activityTitle?: string, activityDesc?: string) => {
      const now = new Date().toISOString();
      const summary = computeProjectSummary(goals, sampleConfig, analysisState);

      if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== activeProjectId) return p;
            const entry = buildActivityEntry(
              'questionnaire',
              activityTitle ?? 'Memperbarui rancangan variabel & kuesioner',
              activityDesc ??
                `Menyimpan ${summary.goalCount} tujuan, ${summary.variableCount} variabel, dan ${summary.questionCount} draf butir pertanyaan.`,
              actorName,
              {
                variabel: summary.variableCount,
                butir: summary.questionCount,
              }
            );
            return {
              ...p,
              topic,
              objectives,
              goals,
              sampleConfig,
              analysisState,
              summary,
              updatedAt: now,
              activities: [entry, ...p.activities],
            };
          })
        );
      } else {
        const created = createNewProjectRecord({
          ownerEmail,
          actorName,
          title: customTitle || topic.slice(0, 65) || 'Proyek Survei Baru',
          topic,
          objectives,
          goals,
          sampleConfig,
          analysisState,
          status: summary.validityTested ? 'uji-instrumen' : 'draf',
        });
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
      }
    },
    [
      activeProjectId,
      projects,
      goals,
      sampleConfig,
      analysisState,
      topic,
      objectives,
      actorName,
      ownerEmail,
    ]
  );

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      const source = projects.find((p) => p.id === projectId);
      if (!source) return null;
      const copy = duplicateProjectRecord(source, actorName);
      setProjects((prev) => [copy, ...prev]);
      return copy;
    },
    [projects, actorName]
  );

  const handleUpdateProjectMeta = useCallback(
    (
      projectId: string,
      updates: { title: string; notes: string; status: ProjectStatus }
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const statusChanged = p.status !== updates.status;
          const statusLabelMap: Record<ProjectStatus, string> = {
            draf: 'Draf',
            'uji-instrumen': 'Uji Instrumen',
            selesai: 'Selesai',
          };
          const logEntry = buildActivityEntry(
            statusChanged ? 'status' : 'edited',
            statusChanged
              ? `Status proyek diubah ke ${statusLabelMap[updates.status]}`
              : 'Nama atau catatan proyek diperbarui',
            statusChanged
              ? `Status diperbarui menjadi ${statusLabelMap[updates.status]} pada proyek "${updates.title}".`
              : `Memperbarui nama/catatan proyek "${updates.title}".`,
            actorName
          );
          return {
            ...p,
            title: updates.title,
            notes: updates.notes,
            status: updates.status,
            updatedAt: now,
            activities: [logEntry, ...p.activities],
          };
        })
      );
    },
    [actorName]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== projectId);
        if (activeProjectId === projectId) {
          const fallback = next[0] ?? null;
          setActiveProjectId(fallback?.id ?? null);
          if (fallback) {
            setTopic(fallback.topic);
            setObjectives(fallback.objectives);
            setGoals(fallback.goals);
            setSampleConfig(fallback.sampleConfig);
            setAnalysisState(fallback.analysisState);
          }
        }
        return next;
      });
    },
    [activeProjectId]
  );

  const handleAddManualActivity = useCallback(
    (projectId: string, title: string, description: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const entry = buildActivityEntry('edited', title, description, actorName);
          return {
            ...p,
            updatedAt: now,
            activities: [entry, ...p.activities],
          };
        })
      );
    },
    [actorName]
  );

  const handleResetDemoProjects = useCallback(() => {
    const demo = createDummyProjects(ownerEmail, actorName);
    setProjects(demo);
    if (demo[0]) {
      loadProjectIntoWorkspace(demo[0]);
    }
  }, [ownerEmail, actorName, loadProjectIntoWorkspace]);

  const handleRecordSampleActivity = useCallback(
    (config: SampleCalculatorConfig) => {
      const now = new Date().toISOString();
      const desc = config.populationKnown
        ? `Rumus Cochran (N = ${config.populasiN.toLocaleString('id-ID')}, e = ${config.moe}%, Z ${config.confidence}%) → ${config.recommendedSampleN} responden (${config.bufferedSampleN} dengan cadangan ${config.nonrespons}%).`
        : `Rumus Cochran populasi tidak diketahui (e = ${config.moe}%, Z ${config.confidence}%) → ${config.recommendedSampleN} responden (${config.bufferedSampleN} dengan cadangan ${config.nonrespons}%).`;

      if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== activeProjectId) return p;
            const summary = computeProjectSummary(p.goals, config, p.analysisState);
            const entry = buildActivityEntry(
              'sample',
              'Menyimpan hasil kalkulator ukuran sampel',
              desc,
              actorName,
              { n: config.recommendedSampleN, bufferN: config.bufferedSampleN }
            );
            return {
              ...p,
              sampleConfig: config,
              summary,
              updatedAt: now,
              activities: [entry, ...p.activities],
            };
          })
        );
      } else {
        const created = createNewProjectRecord({
          ownerEmail,
          actorName,
          title: topic.slice(0, 65) || 'Proyek Survei Baru',
          topic,
          objectives,
          goals,
          sampleConfig: config,
          analysisState,
        });
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
      }
    },
    [
      activeProjectId,
      projects,
      actorName,
      ownerEmail,
      topic,
      objectives,
      goals,
      analysisState,
    ]
  );

  const handleRecordInstrumentActivity = useCallback(
    (
      mode: 'cek-validitas' | 'cek-reliabilitas',
      summaryText: string,
      metadata?: Record<string, string | number>
    ) => {
      const now = new Date().toISOString();
      const category = mode === 'cek-validitas' ? 'validity' : 'reliability';
      const title =
        mode === 'cek-validitas'
          ? 'Hasil uji validitas dicatat'
          : 'Hasil uji reliabilitas dicatat';

      if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== activeProjectId) return p;
            const summary = computeProjectSummary(p.goals, p.sampleConfig, analysisState);
            const entry = buildActivityEntry(
              category,
              title,
              summaryText,
              actorName,
              metadata
            );
            return {
              ...p,
              status: p.status === 'draf' ? 'uji-instrumen' : p.status,
              analysisState,
              summary,
              updatedAt: now,
              activities: [entry, ...p.activities],
            };
          })
        );
      } else {
        const created = createNewProjectRecord({
          ownerEmail,
          actorName,
          title: topic.slice(0, 65) || 'Proyek Uji Instrumen',
          topic,
          objectives,
          goals,
          sampleConfig,
          analysisState,
          status: 'uji-instrumen',
        });
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
      }
    },
    [
      activeProjectId,
      projects,
      analysisState,
      actorName,
      ownerEmail,
      topic,
      objectives,
      goals,
      sampleConfig,
    ]
  );

  const projectContext: ToolkitProjectContext = useMemo(
    () => ({
      projects,
      activeProjectId,
      activeProjectTitle: activeProject?.title ?? null,
      onOpenProject: handleOpenProject,
      onCreateProject: handleCreateProject,
      onSaveCurrentWorkspaceAsProject: () => handleSaveCurrentWorkspaceAsProject(),
      onDuplicateProject: handleDuplicateProject,
      onUpdateProjectMeta: handleUpdateProjectMeta,
      onDeleteProject: handleDeleteProject,
      onAddManualActivity: handleAddManualActivity,
      onResetDemoProjects: handleResetDemoProjects,
      onRecordInstrumentActivity: handleRecordInstrumentActivity,
    }),
    [
      projects,
      activeProjectId,
      activeProject?.title,
      handleOpenProject,
      handleCreateProject,
      handleSaveCurrentWorkspaceAsProject,
      handleDuplicateProject,
      handleUpdateProjectMeta,
      handleDeleteProject,
      handleAddManualActivity,
      handleResetDemoProjects,
      handleRecordInstrumentActivity,
    ]
  );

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

    const userProjects = loadUserProjects(loggedInUser.email, loggedInUser.name);
    setProjects(userProjects);
    const savedActive = loadActiveProjectId(loggedInUser.email);
    const resolvedProject =
      userProjects.find((p) => p.id === savedActive) ?? userProjects[0] ?? null;
    if (resolvedProject) {
      loadProjectIntoWorkspace(resolvedProject);
    }

    const destination =
      pendingToolkitRedirect ??
      (loggedInUser.role === 'admin'
        ? { screen: 'admin-dashboard' as ScreenType, hash: '#/admin' }
        : { screen: 'riwayat-proyek' as ScreenType, hash: '#/riwayat-proyek' });
    setPendingToolkitRedirect(null);
    setAuthNotice(null);
    setLoginDefaultRole('user');
    setTransitionType('push');
    setCurrentScreen(destination.screen);
    if (typeof window !== 'undefined') {
      window.location.hash = destination.hash || '#/riwayat-proyek';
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
    const guestProjects = loadUserProjects(null, 'Peneliti');
    setProjects(guestProjects);
    if (guestProjects[0]) {
      loadProjectIntoWorkspace(guestProjects[0]);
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
      } else if (hash === 'riwayat-proyek') {
        if (!user?.isLoggedIn) {
          requireAuth('riwayat-proyek', '#/riwayat-proyek', TOOLKIT_AUTH_NOTICE, 'user');
          return;
        }
        if (currentScreen !== 'riwayat-proyek') {
          setCurrentScreen('riwayat-proyek');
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
            key={effectiveScreen === 'riwayat-proyek' ? 'kalkulator-diketahui' : effectiveScreen}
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
                activeProjectTitle={activeProject?.title ?? null}
                onSaveToProject={() => handleSaveCurrentWorkspaceAsProject()}
                onOpenProjects={() => handleOpenToolkitWithHash('#/riwayat-proyek')}
              />
            )}

            {effectiveScreen === 'langkah-berikutnya' && (
              <LangkahBerikutnyaScreen
                navigate={navigate}
                topic={topic}
                goals={goals}
                activeProjectTitle={activeProject?.title ?? null}
                onSaveToProject={() => handleSaveCurrentWorkspaceAsProject()}
                onOpenProjects={() => handleOpenToolkitWithHash('#/riwayat-proyek')}
              />
            )}

            {(effectiveScreen === 'kalkulator-diketahui' ||
              effectiveScreen === 'riwayat-proyek') &&
              user?.isLoggedIn && (
                <KalkulatorDiketahuiScreen
                  navigate={navigate}
                  topic={topic}
                  instrumentQualityData={materials.instrumentQuality}
                  isAdmin={isAdmin}
                  onEditAsAdmin={() => openAdminEditor('instrumen')}
                  analysisState={analysisState}
                  onChangeAnalysisState={setAnalysisState}
                  projectContext={projectContext}
                  sampleConfig={sampleConfig}
                  onChangeSampleConfig={setSampleConfig}
                  onRecordSampleActivity={handleRecordSampleActivity}
                  initialTab={
                    effectiveScreen === 'riwayat-proyek' ? 'riwayat-proyek' : 'kalkulator-sampel'
                  }
                />
              )}

            {effectiveScreen === 'kalkulator-tidak-diketahui' && user?.isLoggedIn && (
              <KalkulatorTidakDiketahuiScreen
                navigate={navigate}
                topic={topic}
                instrumentQualityData={materials.instrumentQuality}
                isAdmin={isAdmin}
                onEditAsAdmin={() => openAdminEditor('instrumen')}
                analysisState={analysisState}
                onChangeAnalysisState={setAnalysisState}
                projectContext={projectContext}
                sampleConfig={sampleConfig}
                onChangeSampleConfig={setSampleConfig}
                onRecordSampleActivity={handleRecordSampleActivity}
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
