import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import type {
  AuthUser,
  GoalItem,
  Variable,
  ScreenType,
  TransitionType,
} from './types/index';

import { createEmptyVariable } from './components/HasilSurveiScreen';

import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BerandaScreen } from './components/BerandaScreen';
import { HasilSurveiScreen } from './components/HasilSurveiScreen';
import { HasilNonSurveiScreen } from './components/HasilNonSurveiScreen';
import { LangkahBerikutnyaScreen } from './components/LangkahBerikutnyaScreen';
import { KalkulatorDiketahuiScreen } from './components/KalkulatorDiketahuiScreen';
import { KalkulatorTidakDiketahuiScreen } from './components/KalkulatorTidakDiketahuiScreen';
import { LoginScreen } from './components/LoginScreen';
import { RegisterScreen } from './components/RegisterScreen';
import { PanduanKuesionerScreen } from './components/PanduanKuesionerScreen';
import { AdminDashboardScreen } from './components/AdminDashboardScreen';
import { guideToLegacyData, legacyDataToGuide } from './services/guideAdapter';
import { initialGuideData } from './data/initialGuideData';
import { createQuestionnaireProject } from './services/questionnaireProjectService';
import {
  getResearchMaterials,
  saveResearchMaterials,
} from './services/researchMaterialService';
import { mapGoalsToQuestionnaireProject } from './utils/questionnaireProjectMapper';
import { ProjectListScreen } from './components/ProjectListScreen';

import {
  createDefaultResearchMaterials,
  type ResearchMaterialsData,
} from './data/researchMaterials';
import type { PanduanPageData  } from './types/panduanPage.types';
import {
  createInitialAnalysisState,
} from './components/InstrumentCalculatorSection';

import type {
  QuestionnaireAnalysisState,
  SampleCalculatorConfig,
} from './types/project';

// import type { QuestionnaireProjectInput, QuestionInput, ResponseOptionInput, ResponseScaleInput } from './types/questionnaireProject';

import {
  getAdminGuide, 
  saveGuide, 
} from './services/guideService';

import type {
  GuidePageResponse,
} from './types/panduan.types';

import type {
  SurveyProject,
  ProjectStatus,
  ProjectWorkspaceContext,
} from './types/project';

const AUTH_STORAGE_KEY = 'surveikit_user';

const DEFAULT_RESEARCH_MATERIALS =
  createDefaultResearchMaterials();

const TOOLKIT_SCREENS: ScreenType[] = [
  'kalkulator-diketahui',
  'kalkulator-tidak-diketahui',
];

const TOOLKIT_HASHES = [
  'cek-validitas',
  'cek-reliabilitas',
  'kalkulator-sampel',
  'riwayat-proyek',
];

const TOOLKIT_AUTH_NOTICE =
  'Silakan masuk atau buat akun terlebih dahulu untuk mengakses fitur Toolkit survei.';

function readStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<AuthUser>;

    if (
      parsed &&
      parsed.isLoggedIn &&
      typeof parsed.email === 'string'
    ) {
      return {
        isLoggedIn: true,
        name:
          typeof parsed.name === 'string' && parsed.name
            ? parsed.name
            : 'Peneliti',
        email: parsed.email,
        role: parsed.role === 'admin' ? 'admin' : 'user',
      };
    }
  } catch {
    // Ignore storage read errors
  }

  return null;
}

const QUESTIONNAIRE_DRAFT_KEY =
  'surveikit_questionnaire_draft_v1';

interface QuestionnaireDraft {
  topic: string;
  projectDescription: string;
  objectives: string[];
  goals: GoalItem[];
}

function readQuestionnaireDraft(): Partial<QuestionnaireDraft> {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = localStorage.getItem(
      QUESTIONNAIRE_DRAFT_KEY
    );

    if (!raw) {
      return {};
    }

    return JSON.parse(raw) as Partial<QuestionnaireDraft>;
  } catch (error) {
    console.error('Gagal membaca draft proyek:', error);
    return {};
  }
}

function normalizeGoals(value: unknown): GoalItem[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (goal) =>
        goal !== null &&
        typeof goal === 'object'
    )
    .map((goal, goalIndex) => {
      const rawGoal = goal as Partial<GoalItem>;

      const rawVariables = Array.isArray(rawGoal.variables)
        ? rawGoal.variables
        : [];

      const variables: Variable[] = rawVariables
        .filter(
          (variable) =>
            variable !== null &&
            typeof variable === 'object'
        )
        .map((item, variableIndex) => {
          const raw = item as Partial<Variable>;
          const defaults = createEmptyVariable(
            `${goalIndex}-${variableIndex}`
          );

          const dimensions = Array.isArray(raw.dimensions)
            ? raw.dimensions
                .filter(
                  (dimension) =>
                    dimension !== null &&
                    typeof dimension === 'object'
                )
                .map((dimension, index) => ({
                  id:
                    typeof dimension.id === 'string'
                      ? dimension.id
                      : `dimension-${goalIndex}-${variableIndex}-${index}`,
                  name:
                    typeof dimension.name === 'string'
                      ? dimension.name
                      : '',
                }))
            : [];

          const indicators = Array.isArray(raw.indicators)
            ? raw.indicators
                .filter(
                  (indicator) =>
                    indicator !== null &&
                    typeof indicator === 'object'
                )
                .map((indicator, index) => ({
                  id:
                    typeof indicator.id === 'string'
                      ? indicator.id
                      : `indicator-${goalIndex}-${variableIndex}-${index}`,
                  name:
                    typeof indicator.name === 'string'
                      ? indicator.name
                      : '',
                  dimensionId:
                    typeof indicator.dimensionId === 'string'
                      ? indicator.dimensionId
                      : null,
                  questions: Array.isArray(indicator.questions)
                    ? indicator.questions.filter(
                        (question): question is string =>
                          typeof question === 'string'
                      )
                    : [''],
                }))
            : [];

          const binaryOptions =
            Array.isArray(raw.binaryOptions) &&
            typeof raw.binaryOptions[0] === 'string' &&
            typeof raw.binaryOptions[1] === 'string'
              ? [raw.binaryOptions[0], raw.binaryOptions[1]] as [string, string]
              : defaults.binaryOptions;

          const likertEndLabels =
            Array.isArray(raw.likertEndLabels) &&
            typeof raw.likertEndLabels[0] === 'string' &&
            typeof raw.likertEndLabels[1] === 'string'
              ? [raw.likertEndLabels[0], raw.likertEndLabels[1]] as [string, string]
              : defaults.likertEndLabels;

          const indirectQuestions =
            Array.isArray(raw.indirectQuestions) &&
            raw.indirectQuestions.length === 3 &&
            raw.indirectQuestions.every(
              (question) => typeof question === 'string'
            )
              ? raw.indirectQuestions as [string, string, string]
              : defaults.indirectQuestions;

          return {
            ...defaults,
            ...raw,

            id:
              typeof raw.id === 'string'
                ? raw.id
                : defaults.id,

            name:
              typeof raw.name === 'string'
                ? raw.name
                : '',

            isDirect:
              typeof raw.isDirect === 'boolean'
                ? raw.isDirect
                : null,

            definition:
              typeof raw.definition === 'string'
                ? raw.definition
                : '',

            answerType:
              raw.answerType === 'binary' ||
              raw.answerType === 'likert'
                ? raw.answerType
                : null,

            directQuestions:
              Array.isArray(raw.directQuestions)
                ? raw.directQuestions.filter(
                    (question): question is string =>
                      typeof question === 'string'
                  )
                : defaults.directQuestions,

            binaryOptions,
            likertEndLabels,
            indirectQuestions,
            dimensions,
            indicators,
          };
        });

      return {
        id:
          typeof rawGoal.id === 'string'
            ? rawGoal.id
            : `goal-${goalIndex}`,

        text:
          typeof rawGoal.text === 'string'
            ? rawGoal.text
            : '',

        variables:
          variables.length > 0
            ? variables
            : [createEmptyVariable(`${goalIndex}-0`)],
      };
    });
}

const pageVariants = {
  initial: {
    opacity: 0,
    y: 8,
  },

  animate: {
    opacity: 1,
    y: 0,
  },

  exit: {
    opacity: 0,
    y: -4,
  },
};

function getInitialScreen(): ScreenType {
  if (typeof window === 'undefined') {
    return 'beranda';
  }

  const hash = window.location.hash
    .replace(/^#\/?/, '')
    .trim();

  const storedUser = readStoredUser();

  if (TOOLKIT_HASHES.includes(hash)) {
    return storedUser?.isLoggedIn
      ? 'kalkulator-diketahui'
      : 'login';
  }

  if (
    hash === 'panduan-kuesioner' ||
    hash.startsWith('panduan-kuesioner/')
  ) {
    return 'panduan-kuesioner';
  }

  if (hash === 'admin-dashboard') {
    return storedUser?.role === 'admin'
      ? 'admin-dashboard'
      : 'beranda';
  }

  const validScreens: ScreenType[] = [
    'beranda',
    'login',
    'register',
    'hasil-survei',
    'hasil-non-survei',
    'langkah-berikutnya',
    'daftar-proyek',
    'kalkulator-diketahui',
    'kalkulator-tidak-diketahui',
    'panduan-kuesioner',
    'admin-dashboard',
  ];

  if (validScreens.includes(hash as ScreenType)) {
    return hash as ScreenType;
  }

  return 'beranda';
}

export default function App() {
  const shouldReduceMotion = useReducedMotion();
  const [analysisState, setAnalysisState] =
    useState<QuestionnaireAnalysisState>(
      createInitialAnalysisState
    );

  const [sampleConfig, setSampleConfig] =
    useState<SampleCalculatorConfig>({
      populationKnown: true,
      populasiN: 12000,
      confidence: '95',
      moe: 5,
      proporsi: 50,
      nonrespons: 10,
      recommendedSampleN: 0,
      bufferedSampleN: 0,
    });
  const [user, setUser] = useState<AuthUser | null>(
    () => readStoredUser()
  );

  const [initialDraft] = useState<QuestionnaireDraft>(
    () => {
      const draft = readQuestionnaireDraft();

      return {
        topic:
          typeof draft.topic === 'string'
            ? draft.topic
            : 'Pengaruh penggunaan media sosial terhadap prestasi belajar mahasiswa di Jakarta',

        projectDescription:
          typeof draft.projectDescription === 'string'
            ? draft.projectDescription
            : '',

        objectives:
          Array.isArray(draft.objectives) &&
          draft.objectives.every(
            (objective) => typeof objective === 'string'
          )
            ? draft.objectives
            : [
                'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
              ],

        goals: (() => {
          const normalizedGoals = normalizeGoals(draft.goals);

          return normalizedGoals.length > 0
            ? normalizedGoals
            : [
                {
                  id: 'goal-0',
                  text: 'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
                  variables: [createEmptyVariable('0-0')],
                },
              ];
        })(),
      };
    }
  );
  
  const [guide, setGuide] =
  useState<GuidePageResponse | null>(null);

  const [initialGuide, setInitialGuide] =
    useState<GuidePageResponse | null>(null);

  const [guideLoading, setGuideLoading] =
    useState(false);

  const [guideError, setGuideError] =
    useState<string | null>(null);

  const initialHash =
    typeof window !== 'undefined'
      ? window.location.hash.replace(/^#\/?/, '').trim()
      : '';

  const initialHashIsToolkit =
    TOOLKIT_HASHES.includes(initialHash);

  const [pendingToolkitRedirect, setPendingToolkitRedirect] =
    useState<{
      screen: ScreenType;
      hash?: string;
    } | null>(() =>
      initialHashIsToolkit && !readStoredUser()
        ? {
            screen: 'kalkulator-diketahui',
            hash: `#/${initialHash}`,
          }
        : null
    );

  const [authNotice, setAuthNotice] = useState<string | null>(
    () =>
      initialHashIsToolkit && !readStoredUser()
        ? TOOLKIT_AUTH_NOTICE
        : null
  );

  const [currentScreen, setCurrentScreen] =
    useState<ScreenType>(getInitialScreen);

  const [transitionType, setTransitionType] =
    useState<TransitionType>('none');

  const [topic, setTopic] = useState<string>(
    initialDraft.topic
  );

  const [projectDescription, setProjectDescription] =
  useState<string>(initialDraft.projectDescription);

  const [objectives, setObjectives] = useState<string[]>(
    initialDraft.objectives
  );

  const [goals, setGoals] = useState<GoalItem[]>(
    initialDraft.goals
  );

  useEffect(() => {
    const draft: QuestionnaireDraft = {
      topic,
      projectDescription,
      objectives,
      goals,
    };

    try {
      localStorage.setItem(
        QUESTIONNAIRE_DRAFT_KEY,
        JSON.stringify(draft)
      );
    } catch (error) {
      console.error(
        'Gagal menyimpan draft proyek sementara:',
        error
      );
    }
  }, [
    topic,
    projectDescription,
    objectives,
    goals,
  ]);

  const [isSavingProject, setIsSavingProject] =
  useState(false);

  const [projectSaveError, setProjectSaveError] =
  useState<string | null>(null);

  // const [savedProjectId, setSavedProjectId] = 
  // useState<number | null>(null);

const handleSaveQuestionnaireProject =
  async (): Promise<number> => {
    try {
      setIsSavingProject(true);
      setProjectSaveError(null);

      if (!user?.isLoggedIn) {
        throw new Error(
          'Silakan login terlebih dahulu untuk menyimpan proyek.'
        );
      }

      if (!topic.trim()) {
        throw new Error('Judul proyek wajib diisi.');
      }

      const payload = mapGoalsToQuestionnaireProject(
        topic,
        projectDescription,
        goals
      );

      const savedProject =
        await createQuestionnaireProject(payload);

      return savedProject.project_id;

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan proyek kuesioner.';

      setProjectSaveError(message);

      throw error;

    } finally {
      setIsSavingProject(false);
    }
  };

  const [materials, setMaterials] =
    useState<ResearchMaterialsData | null>(null);

  const [initialMaterials, setInitialMaterials] =
    useState<ResearchMaterialsData | null>(null);

  const [materialsLoading, setMaterialsLoading] =
    useState(true);

  const [materialsError, setMaterialsError] =
    useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== 'admin') {
      setGuide(null);
      setInitialGuide(null);
      setGuideError(null);
      setGuideLoading(false);
      return;
    }

    let cancelled = false;

    const loadGuide = async () => {
      try {
        setGuideLoading(true);
        setGuideError(null);

        const data = await getAdminGuide();

        if (!cancelled) {
          setGuide(data);
          setInitialGuide(data);
        }
      } catch (error) {
          const apiError = error as {
            response?: {
              status?: number;
              data?: {
                detail?: string;
              };
            };
            message?: string;
          };

          console.error('Gagal mengambil data panduan admin:', {
            status: apiError.response?.status,
            response: apiError.response?.data,
            message: apiError.message,
          });

          if (!cancelled) {
            setGuideError(
              apiError.response?.data?.detail ||
              `Gagal mengambil Panduan Kuesioner. HTTP ${
                apiError.response?.status ?? 'tidak diketahui'
              }.`
            );
          }
        } finally {
        if (!cancelled) {
          setGuideLoading(false);
        }
      }
    };

    void loadGuide();

    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  useEffect(() => {
    let cancelled = false;

    const loadMaterials = async () => {
      try {
        setMaterialsLoading(true);
        setMaterialsError(null);

        const data = await getResearchMaterials();

        if (!cancelled) {
          setMaterials(data);
          setInitialMaterials(data);
        }
      } catch (error) {
        console.error(
          'Gagal mengambil Research Materials:',
          error
        );

        if (!cancelled) {
          setMaterialsError(
            'Gagal mengambil data Beranda dan Instrumen dari server.'
          );
        }
      } finally {
        if (!cancelled) {
          setMaterialsLoading(false);
        }
      }
    };

    void loadMaterials();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const valid = objectives
      .filter((objective) => typeof objective === 'string')
      .map((objective) => objective.trim())
      .filter(Boolean);

      const effective =
        valid.length > 0
          ? valid
          : [
              'Mengetahui apakah terdapat hubungan yang signifikan antara intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
            ];

      setGoals((previousGoals) =>
        effective.map((text, index) => {
          const existing = previousGoals[index];

          if (existing) {
            const existingVariables = Array.isArray(existing.variables)
              ? existing.variables.filter(Boolean)
              : [];

            return {
              ...existing,
              text,
              variables:
                existingVariables.length > 0
                  ? existingVariables
                  : [createEmptyVariable(`${index}-0`)],
            };
          }

          return {
            id: `goal-${index}`,
            text,
            variables: [
              createEmptyVariable(`${index}-0`),
            ],
          };
        })
      );
    }, [objectives]);

  const requireToolkitAuth = (
    targetScreen: ScreenType,
    targetHash?: string
  ) => {
    setPendingToolkitRedirect({
      screen: targetScreen,
      hash: targetHash,
    });

    setAuthNotice(TOOLKIT_AUTH_NOTICE);
    setTransitionType('push');
    setCurrentScreen('login');

    if (typeof window !== 'undefined') {
      window.location.hash = '#/login';

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  };

  const navigate = (
    to: ScreenType,
    transition: TransitionType = 'none'
  ) => {
    // Protect admin dashboard
    if (
      to === 'admin-dashboard' &&
      user?.role !== 'admin'
    ) {
      setCurrentScreen('beranda');

      if (typeof window !== 'undefined') {
        window.location.hash = '#/beranda';
      }

      return;
    }

    if (
      TOOLKIT_SCREENS.includes(to) &&
      !user?.isLoggedIn
    ) {
      requireToolkitAuth(to);
      return;
    }

    if (to !== 'login' && to !== 'register') {
      setPendingToolkitRedirect(null);
      setAuthNotice(null);
    }

    setTransitionType(transition);
    setCurrentScreen(to);

    const hashMap: Partial<Record<ScreenType, string>> = {
      beranda: '#/beranda',
      login: '#/login',
      register: '#/register',
      'admin-dashboard': '#/admin-dashboard',
      'panduan-kuesioner': '#/panduan-kuesioner/proses',
      'kalkulator-diketahui': '#/kalkulator-sampel',
      'kalkulator-tidak-diketahui': '#/kalkulator-sampel',
      'daftar-proyek': '#/daftar-proyek',
      'hasil-survei': '#/hasil-survei',
      'hasil-non-survei': '#/hasil-non-survei',
      'langkah-berikutnya': '#/langkah-berikutnya',
    };

    const targetUrl = hashMap[to];

    if (
      targetUrl !== undefined &&
      typeof window !== 'undefined'
    ) {
      window.history.pushState({}, '', targetUrl);
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  };

  const handleOpenToolkitWithHash = (hash: string) => {
    if (!user?.isLoggedIn) {
      requireToolkitAuth(
        'kalkulator-diketahui',
        hash
      );

      return;
    }

    window.location.hash = hash;

    navigate('kalkulator-diketahui', 'push');
  };

  const handleAuthSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);

    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify(loggedInUser)
      );
    } catch {
      // Ignore storage errors
    }

    const destination: ScreenType =
      pendingToolkitRedirect?.screen ??
      (loggedInUser.role === 'admin'
        ? 'admin-dashboard'
        : 'beranda');

    const destinationHash =
      pendingToolkitRedirect?.hash ??
      (loggedInUser.role === 'admin'
        ? '#/admin-dashboard'
        : '#/beranda');

    setPendingToolkitRedirect(null);
    setAuthNotice(null);

    setTransitionType('push');
    setCurrentScreen(destination);

    if (typeof window !== 'undefined') {
      window.location.hash = destinationHash;

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  };

  const handleSaveMaterials = async (
    data: ResearchMaterialsData
  ): Promise<void> => {
    try {
      const savedData = await saveResearchMaterials(data);

      setMaterials(savedData);
      setInitialMaterials(savedData);
    } catch (error) {
      console.error(
        'Gagal menyimpan materi penelitian:',
        error
      );

      throw error;
    }
  };

  const handleSaveGuide = async (
    data: PanduanPageData
  ): Promise<void> => {
    if (!guide) {
      throw new Error(
        'Data Panduan Kuesioner belum tersedia.'
      );
    }

    try {
      // Konversi data editor ke format backend.
      const payload = legacyDataToGuide(data, guide);

      // Simpan ke backend.
      const savedGuide = await saveGuide(payload);

      // Perbarui state setelah berhasil disimpan.
      setGuide(savedGuide);
      setInitialGuide(savedGuide);
    } catch (error) {
      console.error(
        'Gagal menyimpan Panduan Kuesioner:',
        error
      );

      throw error;
    }
  };

  const handleResetGuide = (): PanduanPageData => {
    if (!initialGuide) {
      throw new Error(
        'Data awal Panduan Kuesioner belum tersedia.'
      );
    }

    return guideToLegacyData(
      initialGuide,
      initialGuideData
    );
  };

  const handleResetMaterials = (): ResearchMaterialsData => {
    if (!initialMaterials) {
      throw new Error(
        'Data awal materi penelitian belum tersedia.'
      );
    }

    return initialMaterials;
  };


  const handleLogout = () => {
    setUser(null);
    setGuide(null);
    setInitialGuide(null);
    setGuideError(null);
    setPendingToolkitRedirect(null);
    setAuthNotice(null);

    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }

    setTransitionType('push_back');
    setCurrentScreen('beranda');

    if (typeof window !== 'undefined') {
      window.location.hash = '#/beranda';

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  };

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash
        .replace(/^#\/?/, '')
        .trim();

      if (TOOLKIT_HASHES.includes(hash)) {
        if (!user?.isLoggedIn) {
          requireToolkitAuth(
            'kalkulator-diketahui',
            `#/${hash}`
          );

          return;
        }

        if (
          currentScreen !== 'kalkulator-diketahui' &&
          currentScreen !== 'kalkulator-tidak-diketahui'
        ) {
          setCurrentScreen('kalkulator-diketahui');
        }

        return;
      }

      if (
        hash === 'panduan-kuesioner' ||
        hash.startsWith('panduan-kuesioner/')
      ) {
        setCurrentScreen('panduan-kuesioner');
        return;
      }

      if (hash === 'admin-dashboard') {
        if (user?.role === 'admin') {
          setCurrentScreen('admin-dashboard');
        } else {
          setCurrentScreen('beranda');
          window.location.hash = '#/beranda';
        }

        return;
      }

      if (hash === 'login') {
        setCurrentScreen('login');
        return;
      }

      if (hash === 'register') {
        setCurrentScreen('register');
        return;
      }

      if (
        hash === 'beranda' ||
        hash === ''
      ) {
        setCurrentScreen('beranda');
        return;
      }

      if (hash === 'hasil-survei') {
        setCurrentScreen('hasil-survei');
        return;
      }

      if (hash === 'hasil-non-survei') {
        setCurrentScreen('hasil-non-survei');
        return;
      }

      if (hash === 'langkah-berikutnya') {
        setCurrentScreen('langkah-berikutnya');
      }

      if (hash === 'daftar-proyek'){
        setCurrentScreen('daftar-proyek');
        return;
      }
    };

    window.addEventListener(
      'hashchange',
      handleHash
    );

    window.addEventListener(
      'popstate',
      handleHash
    );

    return () => {
      window.removeEventListener(
        'hashchange',
        handleHash
      );

      window.removeEventListener(
        'popstate',
        handleHash
      );
    };
  }, [currentScreen, user]);

  useEffect(() => {
    if (
      initialHashIsToolkit &&
      !user?.isLoggedIn &&
      typeof window !== 'undefined'
    ) {
      window.location.hash = '#/login';
    }
  }, []);

  const effectiveScreen: ScreenType =
    TOOLKIT_SCREENS.includes(currentScreen) &&
    !user?.isLoggedIn
      ? 'login'
      : currentScreen === 'admin-dashboard' &&
          user?.role !== 'admin'
        ? 'beranda'
        : currentScreen;

  const isMinimalHeader =
    effectiveScreen === 'login' ||
    effectiveScreen === 'register';

  // const variants = {
  //   enter: (trans: TransitionType) => {
  //     if (trans === 'none') {
  //       return {
  //         opacity: 1,
  //         x: 0,
  //       };
  //     }

  //     return {
  //       opacity: 0,
  //       x: trans === 'push' ? 30 : -30,
  //     };
  //   },

  //   center: {
  //     opacity: 1,
  //     x: 0,
  //     transition: {
  //       duration:
  //         transitionType === 'none' ? 0.001 : 0.22,
  //       ease: 'easeOut' as const,
  //     },
  //   },

  //   exit: (trans: TransitionType) => {
  //     if (trans === 'none') {
  //       return {
  //         opacity: 0,
  //         transition: {
  //           duration: 0.001,
  //         },
  //       };
  //     }

  //     return {
  //       opacity: 0,
  //       x: trans === 'push' ? -30 : 30,
  //       transition: {
  //         duration: 0.16,
  //         ease: 'easeIn' as const,
  //       },
  //     };
  //   },
  // };

  return (
    <div className="min-h-screen bg-[#f6f9ff] text-[#0f1d28] flex flex-col font-sans selection:bg-[#0b6e69]/20 selection:text-[#005450]">

      <Header
        currentScreen={effectiveScreen}
        navigate={navigate}
        user={user}
        onLogout={handleLogout}
        minimal={isMinimalHeader}
      />


      <div className="flex-1 flex flex-col relative w-full overflow-x-clip">

        <AnimatePresence
          mode="wait"
          custom={transitionType}
        >
          <motion.div
            key={effectiveScreen}
            variants={pageVariants}
            initial={shouldReduceMotion ? false : 'initial'}
            animate="animate"
            exit={shouldReduceMotion ? undefined : 'exit'}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              ease: 'easeOut',
            }}
            className="flex-1 flex flex-col w-full"
          >

          {effectiveScreen === 'beranda' && (
            <BerandaScreen
              navigate={navigate}
              topic={topic}
              setTopic={setTopic}
              projectDescription={projectDescription}
              setProjectDescription={setProjectDescription}
              objectives={objectives}
              setObjectives={setObjectives}
              isLoggedIn={Boolean(user?.isLoggedIn)}
              onOpenToolkit={handleOpenToolkitWithHash}
              materials={
                materials?.beranda ??
                DEFAULT_RESEARCH_MATERIALS.beranda
              }
            />
          )}

            {effectiveScreen === 'hasil-survei' && (
              <HasilSurveiScreen
                navigate={navigate}
                topic={topic}
                projectDescription={projectDescription}
                goals={goals}
                setGoals={setGoals}
                isLoggedIn={Boolean(user?.isLoggedIn)}
                onSaveProject={handleSaveQuestionnaireProject}
                isSavingProject={isSavingProject}
                projectSaveError={projectSaveError}
              />
            )}

            {effectiveScreen === 'langkah-berikutnya' && (
              <LangkahBerikutnyaScreen
                navigate={navigate}
                topic={topic}
                projectDescription={projectDescription}
                goals={goals}
              />
            )}

            {effectiveScreen === 'daftar-proyek' && (
              user?.isLoggedIn ? (
                <ProjectListScreen
                  navigate={navigate}
                />
              ) : (
                <LoginScreen
                  navigate={navigate}
                  setUser={setUser}
                  onAuthSuccess={handleAuthSuccess}
                  authNotice="Silakan login terlebih dahulu untuk melihat proyek penelitian Anda."
                />
              )
            )}
            
            {effectiveScreen === 'hasil-non-survei' && (
              <HasilNonSurveiScreen
                navigate={navigate}
                topic={topic}
                setTopic={setTopic}
                objectives={objectives}
              />
            )}

            {effectiveScreen === 'kalkulator-diketahui' &&
              user?.isLoggedIn && 
              materials && (
                <KalkulatorDiketahuiScreen
                  navigate={navigate}
                  topic={topic}
                  instrumentQuality={materials.instrumentQuality}
                  analysisState={analysisState}
                  onChangeAnalysisState={setAnalysisState}
                  sampleConfig={sampleConfig}
                  onChangeSampleConfig={setSampleConfig}
                />
              )}

            {effectiveScreen === 'kalkulator-tidak-diketahui' &&
              user?.isLoggedIn && 
              materials && (
                <KalkulatorTidakDiketahuiScreen
                  navigate={navigate}
                  topic={topic}
                  instrumentQuality={materials.instrumentQuality}
                  analysisState={analysisState}
                  onChangeAnalysisState={setAnalysisState}
                  sampleConfig={sampleConfig}
                  onChangeSampleConfig={setSampleConfig}
                />
              )}

            {effectiveScreen === 'panduan-kuesioner' && (
              <PanduanKuesionerScreen
                navigate={navigate}
                user={user}
              />
            )}

            {effectiveScreen === 'login' && (
              <LoginScreen
                navigate={navigate}
                setUser={setUser}
                onAuthSuccess={handleAuthSuccess}
                authNotice={authNotice}
              />
            )}

            {effectiveScreen === 'register' && (
              <RegisterScreen
                navigate={navigate}
                setUser={setUser}
                onAuthSuccess={handleAuthSuccess}
                authNotice={authNotice}
              />
            )}

            {effectiveScreen === "admin-dashboard" &&
              user?.role === "admin" && (
                <>
                  {(materialsLoading || guideLoading) && (
                    <div className="flex-1 flex items-center justify-center p-8">
                      <p className="text-gray-600">
                        Memuat data dashboard...
                      </p>
                    </div>
                  )}

                  {(materialsError || guideError) && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
                      <p className="text-red-600 text-center">
                        {materialsError || guideError}
                      </p>

                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 rounded-lg bg-[#0B6E69] text-white"
                      >
                        Muat Ulang
                      </button>
                    </div>
                  )}

                  {!materialsLoading &&
                    !guideLoading &&
                    !materialsError &&
                    !guideError &&
                    materials !== null &&
                    guide !== null && (
                      <AdminDashboardScreen
                        navigate={navigate}
                        user={user}
                        materials={materials}
                        guide={guide}
                        guideLoading={guideLoading}
                        guideError={guideError}
                        onSaveMaterials={handleSaveMaterials}
                        onResetMaterials={handleResetMaterials}
                        onSaveGuide={handleSaveGuide}
                        onResetGuide={handleResetGuide}
                      />
                    )}

                  {!materialsLoading &&
                    !guideLoading &&
                    !materialsError &&
                    !guideError &&
                    (!materials || !guide) && (
                      <div className="flex-1 flex items-center justify-center p-8">
                        <p className="text-gray-600">
                          Data dashboard belum tersedia.
                        </p>
                      </div>
                    )}
                </>
              )}
          </motion.div>
        </AnimatePresence>
      </div>


      <Footer />
    </div>
  );
}
