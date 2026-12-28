import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  InstrumentQualityPage,
  InstrumentQualityData,
  INSTRUMENT_QUALITY_DATA,
  ToolkitTabId,
} from './InstrumentQualityPage';
import {
  createInitialAnalysisState,
  QuestionnaireAnalysisState,
} from './InstrumentCalculatorSection';
import { ProjectLaunchTarget, RiwayatProyekPage } from './RiwayatProyekPage';
import type { ProjectStatus, SurveyProject } from '../types/project';

export interface ToolkitProjectContext {
  projects: SurveyProject[];
  activeProjectId: string | null;
  activeProjectTitle: string | null;
  onOpenProject: (project: SurveyProject, target?: ProjectLaunchTarget) => void;
  onCreateProject: (payload: {
    title: string;
    topic: string;
    objective: string;
    status: ProjectStatus;
    notes: string;
  }) => SurveyProject;
  onSaveCurrentWorkspaceAsProject: () => void;
  onDuplicateProject: (projectId: string) => SurveyProject | null;
  onUpdateProjectMeta: (
    projectId: string,
    updates: { title: string; notes: string; status: ProjectStatus }
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onAddManualActivity: (projectId: string, title: string, description: string) => void;
  onResetDemoProjects: () => void;
  onRecordInstrumentActivity: (
    mode: 'cek-validitas' | 'cek-reliabilitas',
    summaryText: string,
    metadata?: Record<string, string | number>
  ) => void;
}

export interface ToolkitLayoutProps {
  children: (onSelectTab: (tab: ToolkitTabId) => void) => React.ReactNode;
  initialTab?: ToolkitTabId;
  instrumentQualityData?: {
    'cek-validitas': InstrumentQualityData;
    'cek-reliabilitas': InstrumentQualityData;
  };
  isAdmin?: boolean;
  onEditAsAdmin?: () => void;
  analysisState?: QuestionnaireAnalysisState;
  onChangeAnalysisState?: React.Dispatch<React.SetStateAction<QuestionnaireAnalysisState>>;
  projectContext?: ToolkitProjectContext;
}

interface SidebarItemDef {
  id: string;
  tabKey?: ToolkitTabId;
  label: string;
  isFunctional: boolean;
}

interface SidebarGroupDef {
  title: string;
  items: SidebarItemDef[];
}

const SIDEBAR_GROUPS: SidebarGroupDef[] = [
  {
    title: 'MANAJEMEN PROYEK',
    items: [
      {
        id: 'riwayat-proyek',
        tabKey: 'riwayat-proyek',
        label: 'Riwayat proyek',
        isFunctional: true,
      },
    ],
  },
  {
    title: 'PERANCANGAN & UJI INSTRUMEN',
    items: [
      {
        id: 'kalkulator-sampel',
        tabKey: 'kalkulator-sampel',
        label: 'Kalkulator sampel',
        isFunctional: true,
      },
      {
        id: 'cek-validitas',
        tabKey: 'cek-validitas',
        label: 'Cek validitas',
        isFunctional: true,
      },
      {
        id: 'cek-reliabilitas',
        tabKey: 'cek-reliabilitas',
        label: 'Cek reliabilitas',
        isFunctional: true,
      },
    ],
  },
];

export const ToolkitLayout: React.FC<ToolkitLayoutProps> = ({
  children,
  initialTab = 'kalkulator-sampel',
  instrumentQualityData,
  isAdmin = false,
  onEditAsAdmin,
  analysisState: externalAnalysisState,
  onChangeAnalysisState: externalOnChangeAnalysisState,
  projectContext,
}) => {
  const qualityStore = instrumentQualityData ?? INSTRUMENT_QUALITY_DATA;
  const getTabFromHash = useCallback((): ToolkitTabId | null => {
    if (typeof window === 'undefined') return null;
    const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (cleanHash === 'riwayat-proyek') return 'riwayat-proyek';
    if (cleanHash === 'cek-validitas') return 'cek-validitas';
    if (cleanHash === 'cek-reliabilitas') return 'cek-reliabilitas';
    if (cleanHash === 'kalkulator-sampel') return 'kalkulator-sampel';
    return null;
  }, []);

  const [activeTab, setActiveTab] = useState<ToolkitTabId>(() => {
    if (typeof window !== 'undefined') {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (cleanHash === 'riwayat-proyek') return 'riwayat-proyek';
      if (cleanHash === 'cek-validitas') return 'cek-validitas';
      if (cleanHash === 'cek-reliabilitas') return 'cek-reliabilitas';
      if (cleanHash === 'kalkulator-sampel') return 'kalkulator-sampel';
    }
    return initialTab;
  });
  const [internalAnalysisState, setInternalAnalysisState] = useState<QuestionnaireAnalysisState>(
    createInitialAnalysisState
  );
  const analysisState = externalAnalysisState ?? internalAnalysisState;
  const setAnalysisState = externalOnChangeAnalysisState ?? setInternalAnalysisState;
  const shouldReduceMotion = useReducedMotion();

  // Sync state from hash on mount and hash change
  useEffect(() => {
    const handleHashSync = () => {
      const tabFromHash = getTabFromHash();
      if (tabFromHash && tabFromHash !== activeTab) {
        setActiveTab(tabFromHash);
      }
    };

    // Check initial hash
    const initialFromHash = getTabFromHash();
    if (initialFromHash) {
      setActiveTab(initialFromHash);
    } else {
      // Set hash if none
      window.location.hash = `#/${activeTab}`;
    }

    window.addEventListener('hashchange', handleHashSync);
    window.addEventListener('popstate', handleHashSync);

    return () => {
      window.removeEventListener('hashchange', handleHashSync);
      window.removeEventListener('popstate', handleHashSync);
    };
  }, [getTabFromHash, activeTab]);

  const handleSelectTab = (tab: ToolkitTabId) => {
    setActiveTab(tab);
    window.location.hash = `#/${tab}`;
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'instant' : 'smooth' });
  };

  return (
    <div className="w-full bg-[#F4F6F8] text-[#12202B] min-h-screen flex flex-col font-sans">
      {/* Container below header */}
      <div className="pt-[72px] flex-1 flex flex-col min-[900px]:flex-row">
        {/* Mobile Horizontal Pill Bar (< 900px) */}
        <nav
          aria-label="Pilihan Alat Toolkit"
          className="min-[900px]:hidden w-full bg-white border-b border-[#DDE3E8] px-4 py-2.5 overflow-x-auto flex items-center gap-2 scrollbar-none sticky top-[72px] z-30 shadow-xs"
        >
          {SIDEBAR_GROUPS.flatMap((group) => group.items).map((item) => {
            const isActive = item.tabKey && activeTab === item.tabKey;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.isFunctional && item.tabKey) {
                    handleSelectTab(item.tabKey);
                  }
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`px-4 py-2 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap transition-all flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-1 ${
                  isActive
                    ? 'bg-[#E3F2F1] text-[#0B6E69] font-bold border border-[#0B6E69]/30 shadow-xs'
                    : item.isFunctional
                    ? 'bg-[#F4F6F8] text-[#5B6B78] hover:text-[#12202B] hover:bg-[#E3F2F1]/50 border border-[#DDE3E8] cursor-pointer'
                    : 'bg-[#F4F6F8]/60 text-[#5B6B78]/70 border border-[#DDE3E8]/60 cursor-default'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Left Sidebar (>= 900px, fixed 280px wide) */}
        <aside
          aria-label="Navigasi Menu Toolkit"
          className="hidden min-[900px]:block fixed top-[72px] left-0 bottom-0 w-[280px] bg-white border-r border-[#DDE3E8] pt-6 pb-20 px-4 overflow-y-auto z-20"
        >
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="mb-7 last:mb-2">
              <div className="px-3 mb-2 text-xs font-bold text-[#5B6B78] uppercase tracking-wider">
                {group.title}
              </div>
              <nav className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const isActive = item.tabKey && activeTab === item.tabKey;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.isFunctional && item.tabKey) {
                          handleSelectTab(item.tabKey);
                        }
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[44px] px-3.5 rounded-lg flex items-center text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2 ${
                        isActive
                          ? 'bg-[#E3F2F1] text-[#0B6E69] font-bold shadow-xs'
                          : item.isFunctional
                          ? 'text-[#12202B] font-medium hover:bg-[#F4F6F8] hover:text-[#0B6E69] cursor-pointer'
                          : 'text-[#5B6B78]/70 font-medium cursor-default hover:bg-transparent'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </aside>

        {/* Main Content Area (Swaps ONLY this area) */}
        <main className="flex-1 min-[900px]:ml-[280px] bg-[#F4F6F8] px-4 sm:px-6 md:px-8 pt-6 md:pt-8 pb-20 md:pb-24 min-w-0 min-h-[calc(100vh-72px)]">
          <AnimatePresence mode="wait">
            {activeTab === 'riwayat-proyek' && projectContext && (
              <RiwayatProyekPage
                key="riwayat-proyek"
                projects={projectContext.projects}
                activeProjectId={projectContext.activeProjectId}
                onOpenProject={(project, target) => {
                  projectContext.onOpenProject(project, target);
                  if (target?.type === 'toolkit') {
                    setActiveTab(target.tab);
                  }
                }}
                onCreateProject={projectContext.onCreateProject}
                onSaveCurrentWorkspaceAsProject={projectContext.onSaveCurrentWorkspaceAsProject}
                onDuplicateProject={projectContext.onDuplicateProject}
                onUpdateProjectMeta={projectContext.onUpdateProjectMeta}
                onDeleteProject={projectContext.onDeleteProject}
                onAddManualActivity={projectContext.onAddManualActivity}
                onResetDemoProjects={projectContext.onResetDemoProjects}
              />
            )}

            {activeTab === 'cek-validitas' && (
              <InstrumentQualityPage
                key="cek-validitas"
                data={qualityStore['cek-validitas']}
                onNavigateTab={handleSelectTab}
                isAdmin={isAdmin}
                onEditAsAdmin={onEditAsAdmin}
                analysisState={analysisState}
                onChangeAnalysisState={setAnalysisState}
                activeProjectTitle={projectContext?.activeProjectTitle}
                onRecordToProject={projectContext?.onRecordInstrumentActivity}
              />
            )}

            {activeTab === 'cek-reliabilitas' && (
              <InstrumentQualityPage
                key="cek-reliabilitas"
                data={qualityStore['cek-reliabilitas']}
                onNavigateTab={handleSelectTab}
                isAdmin={isAdmin}
                onEditAsAdmin={onEditAsAdmin}
                analysisState={analysisState}
                onChangeAnalysisState={setAnalysisState}
                activeProjectTitle={projectContext?.activeProjectTitle}
                onRecordToProject={projectContext?.onRecordInstrumentActivity}
              />
            )}

            {activeTab === 'kalkulator-sampel' && (
              <motion.div
                key="kalkulator-sampel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.001 : 0.18 }}
                className="w-full"
              >
                {children(handleSelectTab)}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
