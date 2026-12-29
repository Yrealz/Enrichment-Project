import React, { useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { InstrumentCalculatorSection } from './InstrumentCalculatorSection';

import type { QuestionnaireAnalysisState } from './InstrumentCalculatorSection';

export type ToolkitTabId = 'kalkulator-sampel' | 'cek-validitas' | 'cek-reliabilitas' | 'riwayat-proyek';

export interface QualityBenefitList {
  title: string;
  items: string[];
}

export interface QualitySection {
  id: string;
  letterLabel: string;
  paragraphs: string[];
  highlightFirstParagraph?: boolean;
  benefitsList?: QualityBenefitList;
}

export interface InstrumentQualityData {
  id: ToolkitTabId;
  title: string;
  breadcrumb: string;
  sections: QualitySection[];
  emptyPlaceholder?: {
    message: string;
  };
  navigation: {
    previous?: {
      title: string;
      tab: ToolkitTabId;
    };
    next?: {
      title: string;
      tab: ToolkitTabId;
    };
  };
}

interface InstrumentQualityPageProps {
  data: InstrumentQualityData;
  onNavigateTab: (tab: ToolkitTabId) => void;
  isAdmin?: boolean;
  onEditAsAdmin?: () => void;
  analysisState?: QuestionnaireAnalysisState;
  onChangeAnalysisState?: React.Dispatch<React.SetStateAction<QuestionnaireAnalysisState>>;
  activeProjectTitle?: string | null;

  onRecordToProject?: (
    mode: 'cek-validitas' | 'cek-reliabilitas',
    summaryText: string,
    metadata?: Record<string, string | number>
  ) => void;
}

export const InstrumentQualityPage: React.FC<InstrumentQualityPageProps> = ({
  data,
  onNavigateTab,
  isAdmin = false,
  onEditAsAdmin,
  analysisState,
  onChangeAnalysisState,
  activeProjectTitle,
  onRecordToProject,
}) => {
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Move focus to the page H1 after switching for accessibility
  useEffect(() => {
    const timer = setTimeout(() => {
      h1Ref.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [data.id]);
  const isValidity = data.id === 'cek-validitas';
  const isReliability = data.id === 'cek-reliabilitas';
  const isCalculatorPage = isValidity || isReliability;

  // Kalkulator hanya tersedia pada halaman validitas/reliabilitas
  // dan ketika state beserta setter-nya diberikan oleh parent.
  const canUseCalculator =
    isCalculatorPage && Boolean(analysisState && onChangeAnalysisState);

  // Jangan menganggap semua halaman non-validitas sebagai reliabilitas.
  // Halaman kalkulator sampel tidak memiliki konfigurasi kalkulator instrumen.
  const calculatorConfig = isValidity
    ? {
        title: 'Praktik Uji Validitas',
        subtitle: 'Evaluasi ketepatan setiap butir pertanyaan dalam instrumen penelitian.',
        description:
          'Masukkan data jawaban responden untuk memeriksa hubungan skor setiap butir dengan skor total. Hasil pengujian membantu mengidentifikasi butir yang valid dan butir yang perlu ditinjau kembali.',
        buttonLabel: 'Mulai Uji Validitas',
        calculatorTitle: 'Kalkulator Uji Validitas',
        icon: 'fact_check',
      }
    : isReliability
    ? {
        title: 'Praktik Uji Reliabilitas',
        subtitle: 'Evaluasi konsistensi instrumen penelitian.',
        description:
          'Gunakan data jawaban responden yang sama untuk mengevaluasi konsistensi internal instrumen. Hasil pengujian membantu menilai apakah butir-butir pertanyaan memberikan hasil yang konsisten.',
        buttonLabel: 'Mulai Uji Reliabilitas',
        calculatorTitle: 'Kalkulator Uji Reliabilitas',
        icon: 'verified',
      }
    : null;
      
  return (
    <motion.article
      key={data.id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.001 : 0.18 }}
      className="w-full"
    >
      <div className="w-full min-w-0 max-w-none mx-auto pb-12 sm:pb-16">
        {/* Breadcrumb: "Toolkit / Kualitas instrumen" */}
        <nav
          aria-label="Navigasi Jejak"
          className="flex items-center gap-1.5 mb-3 text-xs md:text-sm text-[#5B6B78] font-medium"
        >
          <span>Toolkit</span>
          <span className="material-symbols-outlined text-[16px] text-[#5B6B78]/70">
            chevron_right
          </span>
          <span className="text-[#0B6E69] font-bold">Kualitas instrumen</span>
        </nav>

        {/* H1 Heading (34px, extra-bold) with focus management */}
        <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7 sm:mb-8">
          <h1
            ref={h1Ref}
            tabIndex={-1}
            className="text-[34px] font-extrabold text-[#12202B] leading-tight outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2 rounded-md"
          >
            {data.title}
          </h1>
          <div className="w-full sm:w-auto sm:ml-auto flex flex-col min-[480px]:flex-row sm:flex-wrap items-stretch min-[480px]:items-center justify-start sm:justify-end gap-2">
            {canUseCalculator && calculatorConfig && (
              <button
                type="button"
                aria-controls="kalkulator-instrumen-anchor"
                onClick={() => {
                  const target = document.getElementById('kalkulator-instrumen-anchor');
                  if (!target) return;

                  target.scrollIntoView({
                    behavior: shouldReduceMotion ? 'auto' : 'smooth',
                    block: 'start',
                  });
                  target.focus({ preventScroll: true });
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#095955] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {calculatorConfig.icon}
                </span>
                <span>{calculatorConfig.buttonLabel}</span>
              </button>
            )}
            {isAdmin && onEditAsAdmin && (
              <button
                type="button"
                onClick={onEditAsAdmin}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E3F2F1] hover:bg-[#d4e3e2] border border-[#0B6E69]/30 text-[#0B6E69] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">edit_note</span>
                <span>Edit materi ini</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        {data.sections.length === 0 && data.emptyPlaceholder ? (
          /* Empty Placeholder Muted Card */
          <div className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-2xl p-6 sm:p-8 flex items-start sm:items-center gap-4 text-[#5B6B78] mb-12 shadow-xs">
            <div className="w-10 h-10 rounded-full bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">info</span>
            </div>
            <p className="text-[16px] md:text-[17px] text-[#12202B] font-medium leading-[1.7]">
              {data.emptyPlaceholder.message}
            </p>
          </div>
        ) : (
          /* Sections List */
          <div className="space-y-10">
            {data.sections.map((section) => (
              <section key={section.id} className="space-y-4">
                {/* H2 heading with letter label (e.g. "A. Pengertian Validitas") */}
                <h2 className="text-[22px] md:text-[24px] font-bold text-[#12202B] tracking-tight">
                  {section.letterLabel}
                </h2>

                {/* Section Paragraphs */}
                <div className="space-y-4">
                  {section.paragraphs.map((para, index) => {
                    if (index === 0 && section.highlightFirstParagraph) {
                      /* Highlighted Card for 1st paragraph (light teal #E3F2F1, 16px radius, 24px padding) */
                      return (
                        <div
                          key={index}
                          className="bg-[#E3F2F1] border border-[#0B6E69]/15 rounded-[16px] p-6 shadow-xs"
                        >
                          <p className="text-[16px] md:text-[17px] text-[#12202B] leading-[1.7] font-medium">
                            {para}
                          </p>
                        </div>
                      );
                    }
                    return (
                      <p
                        key={index}
                        className="text-[16px] md:text-[17px] text-[#12202B] leading-[1.7]"
                      >
                        {para}
                      </p>
                    );
                  })}
                </div>

                {/* Benefits List (if present): Green card (#E6F4EA, text #1B5E34) */}
                {section.benefitsList && (
                  <div className="bg-[#E6F4EA] border border-[#1B5E34]/15 rounded-[16px] p-6 mt-6 shadow-xs">
                    <h3 className="text-[17px] font-bold text-[#1B5E34] mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">
                        verified
                      </span>
                      <span>{section.benefitsList.title}</span>
                    </h3>
                    <ul className="space-y-3">
                      {section.benefitsList.items.map((item, itemIdx) => (
                        <li
                          key={itemIdx}
                          className="flex items-start gap-3 text-[16px] md:text-[17px] text-[#1B5E34] leading-[1.6]"
                        >
                          <span className="material-symbols-outlined text-[20px] text-[#1B5E34] shrink-0 mt-0.5">
                            check_circle
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            ))}
          </div>
        )}

        {/* Intro kalkulator dibedakan berdasarkan jenis pengujian */}
        {canUseCalculator && calculatorConfig && (
          <section
            className="w-full min-w-0 mt-8 sm:mt-10"
            aria-labelledby="heading-praktik-kualitas-instrumen"
          >
            <div className="rounded-2xl border border-[#0B6E69]/20 bg-[#E3F2F1]/60 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#0B6E69]/15 text-[#0B6E69] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">
                    {calculatorConfig.icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E69]">
                    {calculatorConfig.subtitle}
                  </p>
                  <h2
                    id="heading-praktik-kualitas-instrumen"
                    className="mt-1 text-xl sm:text-2xl font-extrabold text-[#12202B]"
                  >
                    {calculatorConfig.title}
                  </h2>
                  <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#40515E]">
                    {calculatorConfig.description}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Kalkulator interaktif: state tetap dikelola oleh parent/ToolkitLayout */}
        {canUseCalculator &&
          calculatorConfig &&
          analysisState &&
          onChangeAnalysisState && (
            <InstrumentCalculatorSection
              pageMode={data.id as 'cek-validitas' | 'cek-reliabilitas'}
              state={analysisState}
              onChangeState={onChangeAnalysisState}
              onNavigateTab={onNavigateTab}
              activeProjectTitle={activeProjectTitle}
              onRecordToProject={onRecordToProject}
            />
          )}

        {/* Bottom Navigation Cards ("Sebelumnya" / "Berikutnya") */}
        <div className="mt-14 pt-8 border-t border-[#DDE3E8]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Sebelumnya Card */}
            {data.navigation.previous ? (
              <button
                type="button"
                onClick={() => onNavigateTab(data.navigation.previous!.tab)}
                className="group p-5 rounded-xl bg-white border border-[#DDE3E8] hover:border-[#0B6E69] hover:bg-[#E3F2F1]/30 transition-all text-left flex items-center gap-4 shadow-xs hover:shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F4F6F8] group-hover:bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center shrink-0 transition-colors">
                  <span className="material-symbols-outlined text-[22px] group-hover:-translate-x-0.5 transition-transform">
                    arrow_back
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-xs uppercase tracking-wider text-[#5B6B78] font-bold mb-0.5">
                    Sebelumnya
                  </span>
                  <span className="block text-base font-bold text-[#12202B] group-hover:text-[#0B6E69] transition-colors truncate">
                    {data.navigation.previous.title}
                  </span>
                </div>
              </button>
            ) : (
              <div />
            )}

            {/* Berikutnya Card */}
            {data.navigation.next ? (
              <button
                type="button"
                onClick={() => onNavigateTab(data.navigation.next!.tab)}
                className="group p-5 rounded-xl bg-white border border-[#DDE3E8] hover:border-[#0B6E69] hover:bg-[#E3F2F1]/30 transition-all text-right flex items-center justify-end gap-4 shadow-xs hover:shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2 ml-auto w-full"
              >
                <div className="min-w-0">
                  <span className="block text-xs uppercase tracking-wider text-[#5B6B78] font-bold mb-0.5">
                    Berikutnya
                  </span>
                  <span className="block text-base font-bold text-[#12202B] group-hover:text-[#0B6E69] transition-colors truncate">
                    {data.navigation.next.title}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#F4F6F8] group-hover:bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center shrink-0 transition-colors">
                  <span className="material-symbols-outlined text-[22px] group-hover:translate-x-0.5 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
