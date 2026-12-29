import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  InstrumentQualityPage,
  ToolkitTabId,
} from './InstrumentQualityPage';

import { createInitialAnalysisState } from './InstrumentCalculatorSection';
import { ResearchMaterialsData } from '../data/researchMaterials';

import type { ProjectWorkspaceContext } from '../types/project';
import type { QuestionnaireAnalysisState } from '../types/project';

export interface ToolkitLayoutProps {
  children: (onSelectTab: (tab: ToolkitTabId) => void) => React.ReactNode;
  initialTab?: ToolkitTabId;
  instrumentQuality: ResearchMaterialsData['instrumentQuality'];
  projectContext?: ProjectWorkspaceContext;
  analysisState?: QuestionnaireAnalysisState;

  onChangeAnalysisState?: React.Dispatch<
    React.SetStateAction<QuestionnaireAnalysisState>
  >;

  activeProjectTitle?: string | null;

  onRecordToProject?: (
    mode: 'cek-validitas' | 'cek-reliabilitas',
    summaryText: string,
    metadata?: Record<string, string | number>
  ) => void;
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
    title: 'PERANCANGAN & UJI INSTRUMEN',
    items: [
      {
        id: 'kalkulator-sampel',
        tabKey: 'kalkulator-sampel',
        label: 'Kalkulator Sampel',
        isFunctional: true,
      },
      {
        id: 'cek-validitas',
        tabKey: 'cek-validitas',
        label: 'Cek Validitas',
        isFunctional: true,
      },
      {
        id: 'cek-reliabilitas',
        tabKey: 'cek-reliabilitas',
        label: 'Cek Reliabilitas',
        isFunctional: true,
      },
    ],
  },
];

export const ToolkitLayout: React.FC<ToolkitLayoutProps> = ({
  children,
  initialTab = 'kalkulator-sampel',
  instrumentQuality,
  analysisState,
  onChangeAnalysisState,
  activeProjectTitle,
  onRecordToProject,
}) => {
  const getTabFromHash = useCallback((): ToolkitTabId | null => {
    if (typeof window === 'undefined') return null;
    const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (cleanHash === 'cek-validitas') return 'cek-validitas';
    if (cleanHash === 'cek-reliabilitas') return 'cek-reliabilitas';
    if (cleanHash === 'kalkulator-sampel') return 'kalkulator-sampel';
    return null;
  }, []);

  const [activeTab, setActiveTab] = useState<ToolkitTabId>(() => {
    if (typeof window !== 'undefined') {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (cleanHash === 'cek-validitas') return 'cek-validitas';
      if (cleanHash === 'cek-reliabilitas') return 'cek-reliabilitas';
      if (cleanHash === 'kalkulator-sampel') return 'kalkulator-sampel';
    }
    return initialTab;
  });
  const [internalAnalysisState, setInternalAnalysisState] =
    useState<QuestionnaireAnalysisState>(
      createInitialAnalysisState
    );

  const currentAnalysisState =
    analysisState ?? internalAnalysisState;

  const updateAnalysisState =
    onChangeAnalysisState ?? setInternalAnalysisState;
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
          className="min-[900px]:hidden w-full bg-white border-b border-[#DDE3E8] px-4 py-2.5 overflow-x-auto flex items-center gap-2 scrollbar-none sticky top-16 z-30 shadow-xs"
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

        {/* Desktop Left Sidebar (>= 900px, 280px wide) */}
        <aside
          aria-label="Navigasi Menu Toolkit"
          className="hidden min-[900px]:block fixed top-[72px] left-0 bottom-0 w-[280px] bg-white border-r border-[#DDE3E8] py-6 px-4 overflow-y-auto z-20"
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
        {/* Main Content Area */}
        <main className="w-full min-w-0 flex-1 min-[900px]:ml-[280px] bg-[#F4F6F8] p-4 sm:p-5 lg:p-8">

          <AnimatePresence mode="wait" initial={false}>

            {/* Cek Validitas */}
            {activeTab === 'cek-validitas' && (
              <motion.div
                key="cek-validitas"
                initial={shouldReduceMotion ? false : {
                  opacity: 0,
                  y: 8,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={shouldReduceMotion ? undefined : {
                  opacity: 0,
                  y: -4,
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.28,
                  ease: 'easeOut',
                }}
                className="w-full min-w-0"
              >
                <InstrumentQualityPage
                  data={instrumentQuality['cek-validitas']}
                  onNavigateTab={handleSelectTab}
                  analysisState={currentAnalysisState}
                  onChangeAnalysisState={updateAnalysisState}
                  activeProjectTitle={activeProjectTitle}
                  onRecordToProject={onRecordToProject}
                />
              </motion.div>
            )}

            {/* Cek Reliabilitas */}
            {activeTab === 'cek-reliabilitas' && (
              <motion.div
                key="cek-reliabilitas"
                initial={shouldReduceMotion ? false : {
                  opacity: 0,
                  y: 8,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={shouldReduceMotion ? undefined : {
                  opacity: 0,
                  y: -4,
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.28,
                  ease: 'easeOut',
                }}
                className="w-full min-w-0"
              >
                <InstrumentQualityPage
                  data={instrumentQuality['cek-reliabilitas']}
                  onNavigateTab={handleSelectTab}
                  analysisState={currentAnalysisState}
                  onChangeAnalysisState={updateAnalysisState}
                  activeProjectTitle={activeProjectTitle}
                  onRecordToProject={onRecordToProject}
                />
              </motion.div>
            )}

            {/* Kalkulator Sampel */}
            {activeTab === 'kalkulator-sampel' && (
              <motion.div
                key="kalkulator-sampel"
                initial={shouldReduceMotion ? false : {
                  opacity: 0,
                  y: 8,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={shouldReduceMotion ? undefined : {
                  opacity: 0,
                  y: -4,
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.28,
                  ease: 'easeOut',
                }}
                className="w-full min-w-0"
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
