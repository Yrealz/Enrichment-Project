import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  Lightbulb,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ScreenType, TransitionType } from '../types';
import { getGuidePage } from '../services/guideService';
import type { GuidePageResponse, PanduanTopicId } from '../types/panduan.types';
import { AccordionStepper, AvoidCard, ExampleCard, FlowStepper, ResponsiveTable,
} from './panduan/PanduanReusable';

import type { AccordionStepItem, AvoidCardItem, CfaTableGroup,
} from './panduan/PanduanReusable';

interface Topic1Data {
  title: string;
  intro: string;
  purposesTitle: string;
  purposes: {
    title: string;
    description: string;
    icon: 'message' | 'sparkles' | 'shield';
  }[];
  stepsTitle: string;
  steps: AccordionStepItem[];
  sourceTitle: string;
  source: string;
}

interface Topic2Data {
  title: string;
  intro: string;
  chips: { id: string; label: string }[];
  sectionA: {
    title: string;
    a1Title: string;
    a1Cards: { title: string; description: string }[];
    a2Title: string;
    a2Text: string;
    a2Example: string;
    a3Title: string;
    a3OpenClosedTitle: string;
    a3OpenClosedCards: { title: string; description: string }[];
    a3PosNegTitle: string;
    a3PosNegText: string;
    a3PosCard: { label: string; text: string };
    a3NegCard: { label: string; text: string };
    a3PosNegNote: string;
    a3AvoidTitle: string;
    a3AvoidCards: AvoidCardItem[];
    a3LengthTip: string;
    a4Title: string;
    a4Text: string;
    a5Title: string;
    a5Cards: { title: string; description: string }[];
  };
  sectionB: {
    title: string;
    intro: string;
    flowTitle: string;
    flowSteps: string[];
    principles: { number: number; title: string; text: string }[];
  };
  sectionC: {
    title: string;
    intro: string;
    chips: string[];
  };
  sourceTitle: string;
  source: string;
}

interface Topic3Data {
  title: string;
  badge: string;
  subtitle: string;
  intro: string;
  paragraph: string;
  diagramTitle: string;
  diagramLatentLabel: string;
  diagramLatentCaption: string;
  diagramIndicators: string[];
  diagramIndicatorsCaption: string;
  diagramNote: string;
  termsTitle: string;
  terms: { title: string; description: string }[];
  tableTitle: string;
  tableGroups: CfaTableGroup[];
  stepsTitle: string;
  steps: AccordionStepItem[];
  sourceTitle: string;
  sources: { text: string; href: string }[];
}



interface PanduanKuesionerScreenProps {
  navigate: (to: ScreenType, transition?: TransitionType) => void;
}

const getTopicFromHash = (): PanduanTopicId => {
  if (typeof window === 'undefined') return 'proses';
  const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (cleanHash === 'panduan-kuesioner/aturan') return 'aturan';
  if (cleanHash === 'panduan-kuesioner/cfa') return 'cfa';
  return 'proses';
};

export const PanduanKuesionerScreen: React.FC<PanduanKuesionerScreenProps> = ({
  navigate,
}) => {
  // State untuk data yang diterima dari Django API
  const [guideData, setGuideData] = useState<GuidePageResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // State dan ref tampilan yang sudah ada
  const [activeTopic, setActiveTopic] = useState<PanduanTopicId>(getTopicFromHash);
  const shouldReduceMotion = useReducedMotion();
  const topicHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const contentTopRef = useRef<HTMLDivElement | null>(null);
  const isFirstMount = useRef(true);

  // Mengambil data halaman panduan dari Django API
  const fetchGuideData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getGuidePage();
      setGuideData(data);
    } catch (err) {
      console.error('Gagal mengambil data Panduan Kuesioner:', err);
      setError('Materi panduan gagal dimuat. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGuideData();
  }, [fetchGuideData]);

  // Sync active topic when URL hash changes (direct navigation or browser back/forward)
  useEffect(() => {
    const handleHashChange = () => {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (cleanHash === 'panduan-kuesioner' || cleanHash === 'panduan-kuesioner/proses') {
        setActiveTopic('proses');
      } else if (cleanHash === 'panduan-kuesioner/aturan') {
        setActiveTopic('aturan');
      } else if (cleanHash === 'panduan-kuesioner/cfa') {
        setActiveTopic('cfa');
      }
    };

    if (
      window.location.hash === '' ||
      window.location.hash === '#/panduan-kuesioner' ||
      window.location.hash === '#panduan-kuesioner'
    ) {
      window.history.replaceState(null, '', '#/panduan-kuesioner/proses');
    }

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  // Move focus to the topic's H1 and scroll to the top of content after switching topics
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const focusAndScroll = () => {
      if (contentTopRef.current) {
        const yOffset = -88;
        const y =
          contentTopRef.current.getBoundingClientRect().top +
          window.scrollY +
          yOffset;
        window.scrollTo({
          top: Math.max(0, y),
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
        });
      }
      setTimeout(() => {
        topicHeadingRef.current?.focus({ preventScroll: true });
      }, shouldReduceMotion ? 0 : 120);
    };

    focusAndScroll();
  }, [activeTopic, shouldReduceMotion]);

  const handleSelectTopic = (topicId: PanduanTopicId) => {
    setActiveTopic(topicId);
    const targetHash = `#/panduan-kuesioner/${topicId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  // Ambil isi materi dari blok pertama masing-masing topik.
  // Backend saat ini menyimpan satu GuideBlock berisi satu objek materi per topik.

  // Menggabungkan seluruh konten GuideBlock dari database.
  const getTopicContent = (slug: PanduanTopicId) => {
    const topic = guideData?.topics?.find(
      (item) => item.slug === slug
    );

    if (!topic) return undefined;

    const sortedBlocks = [...(topic.blocks ?? [])].sort(
      (a, b) => a.position - b.position
    );

    const content = sortedBlocks.reduce<Record<string, any>>(
      (result, block) => {
        return {
          ...result,
          ...(block.content ?? {}),
        };
      },
      {}
    );

    // Pastikan topik memiliki materi di dalam blok.
    if (Object.keys(content).length === 0) {
      return undefined;
    }

    // Sumber berasal dari GuideSource, bukan GuideBlock.
    const sources = (topic.sources ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((source) => ({
        text: source.text,
        href: source.url ?? '',
      }));

    return {
      ...content,

      // Metadata berasal dari GuideTopic.
      title: topic.title,
      badge: topic.badge ?? '',
      subtitle: topic.subtitle,

      // Sumber berasal dari GuideSource.
      sourceTitle: 'Sumber',
      source: sources.map((item) => item.text).join('\n'),
      sources,
    };
  };

  const topic1 = getTopicContent('proses') as
    | Topic1Data
    | undefined;

  const topic2 = getTopicContent('aturan') as
    | Topic2Data
    | undefined;

  const topic3 = getTopicContent('cfa') as
    | Topic3Data
    | undefined;


  // Pastikan data API dan ketiga materi tersedia sebelum membentuk pageData.
  // Dengan urutan ini, TypeScript mengetahui bahwa topic1/topic2/topic3
  // bukan undefined saat JSX lama mengakses pageData.topic1, topic2, dan topic3.
  if (loading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-[#F4F6F8]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#DDE3E8] border-t-[#0B6E69] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#5B6B78]">Memuat materi panduan...</p>
        </div>
      </div>
    );
  }

  if (
    error ||
    !guideData ||
    !Array.isArray(guideData.topics) ||
    !topic1 ||
    !topic2 ||
    !topic3
  ) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-[#F4F6F8] p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE3E8] p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-[#12202B]">
            Materi belum tersedia
          </h2>

          <p className="text-sm text-[#5B6B78]">
            {error ||
              'Data panduan belum lengkap. Periksa materi dan blok di database.'}
          </p>

          <button
            type="button"
            onClick={() => void fetchGuideData()}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B6E69] text-white font-semibold hover:bg-[#095B57]"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  // Adapter pageData mempertahankan struktur yang dipakai JSX sebelumnya.
  // Seluruh materi diambil dari respons API; label navigasi tetap statis.
  const pageData = {
    breadcrumbHome: 'Beranda',
    breadcrumbCurrent: 'Panduan kuesioner',
    pageTitle: guideData.title,
    pageSubtitle: guideData.subtitle,
    sidebarHeading: 'TOPIK PANDUAN',
    footerNote:
      'Rangkuman ini disusun dari buku dan artikel pada bagian Sumber. Untuk keperluan akademik, rujuk sumber aslinya.',
    topics: guideData.topics.map((topic) => ({
      id: topic.slug,
      number: topic.number,
      title: topic.title,
      subtitle: topic.subtitle,
      badge: topic.badge ?? undefined,
    })),
    topic1,
    topic2,
    topic3,
  };

  const activeIndex = pageData.topics.findIndex(
    (topic) => topic.id === activeTopic
  );
  const prevTopic =
    activeIndex > 0 ? pageData.topics[activeIndex - 1] : null;
  const nextTopic =
    activeIndex >= 0 && activeIndex < pageData.topics.length - 1
      ? pageData.topics[activeIndex + 1]
      : null;

  const fadeTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.16 };

  return (
    <div className="w-full bg-[#F4F6F8] text-[#12202B] min-h-[calc(100vh-145px)]">
      <main className="w-full pt-[72px] pb-16">
        <div className="w-full max-w-[1220px] mx-auto px-4 md:px-8 py-8 space-y-8">
          {/* Page Header & Breadcrumb */}
          <div className="space-y-3 border-b border-[#DDE3E8] pb-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm text-[#5B6B78]"
            >
              <a
                href="#/beranda"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('beranda', 'push_back');
                }}
                className="min-h-[44px] inline-flex items-center font-medium hover:text-[#0B6E69] transition-colors motion-reduce:transition-none rounded-md px-1 -ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69]"
              >
                {pageData.breadcrumbHome}
              </a>
              <ChevronRight className="w-4 h-4 text-[#5B6B78]" aria-hidden="true" />
              <span className="font-semibold text-[#12202B]">
                {pageData.breadcrumbCurrent}
              </span>
            </nav>

            <h1 className="font-headline-xl text-[30px] sm:text-[36px] text-[#12202B] font-extrabold tracking-tight">
              {pageData.pageTitle}
            </h1>
            <p className="text-base sm:text-[17px] text-[#5B6B78] max-w-3xl leading-relaxed">
              {pageData.pageSubtitle}
            </p>
          </div>

          {/* Mobile Horizontal Pill Bar (< 900px) */}
          <nav
            aria-label="Topik Panduan Kuesioner"
            className="min-[900px]:hidden -mx-4 px-4 py-1 overflow-x-auto flex items-center gap-2.5"
          >
            {pageData.topics.map((topic) => {
              const isActive = activeTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-4 py-2.5 rounded-full text-xs sm:text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-2 border transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2 ${
                    isActive
                      ? 'bg-[#E3F2F1] border-[#0B6E69] text-[#0B6E69] font-bold'
                      : 'bg-white border-[#DDE3E8] text-[#12202B] hover:border-[#0B6E69]/50 font-medium'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#0B6E69] text-white'
                        : 'bg-[#F4F6F8] text-[#5B6B78]'
                    }`}
                  >
                    {topic.number}
                  </span>
                  <span>{topic.title}</span>
                  {topic.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0B6E69]/15 text-[#0B6E69]">
                      {topic.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Two Columns Layout: Sticky Sidebar (300px) + Main Content Area (max-width 860px) */}
          <div className="flex flex-col min-[900px]:flex-row items-start gap-8">
            {/* Desktop Sticky Sidebar (>= 900px) */}
            <aside
              aria-label="Daftar Topik Panduan"
              className="hidden min-[900px]:block w-[300px] shrink-0 sticky top-24 self-start bg-white rounded-[16px] border border-[#DDE3E8] p-4 space-y-3"
            >
              <div className="px-2 pt-1 text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                {pageData.sidebarHeading}
              </div>

              <nav className="flex flex-col gap-2">
                {pageData.topics.map((topic) => {
                  const isActive = activeTopic === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleSelectTopic(topic.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[44px] p-3.5 rounded-[14px] text-left flex items-start gap-3 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2 ${
                        isActive
                          ? 'bg-[#E3F2F1] border border-[#0B6E69]/25'
                          : 'bg-transparent border border-transparent hover:bg-[#F4F6F8]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isActive
                            ? 'bg-[#0B6E69] text-white'
                            : 'bg-[#F4F6F8] text-[#5B6B78] border border-[#DDE3E8]'
                        }`}
                      >
                        {topic.number}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-sm font-bold leading-snug ${
                              isActive ? 'text-[#0B6E69]' : 'text-[#12202B]'
                            }`}
                          >
                            {topic.title}
                          </span>
                          {topic.badge && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#0B6E69]/15 text-[#0B6E69]">
                              {topic.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5B6B78] leading-snug">
                          {topic.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Main Content Column (max-w-[860px]) */}
            <div
              ref={contentTopRef}
              className="flex-1 min-w-0 w-full max-w-[860px] space-y-8"
            >
              <AnimatePresence mode="wait">
                {activeTopic === 'proses' && (
                  <motion.section
                    key="topic-proses"
                    aria-labelledby="topic-heading-proses"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fadeTransition}
                    className="space-y-8"
                  >
                    <header className="space-y-4">
                      <h2
                        id="topic-heading-proses"
                        ref={topicHeadingRef}
                        tabIndex={-1}
                        className="text-[26px] sm:text-[32px] font-extrabold text-[#12202B] tracking-tight leading-tight focus:outline-none"
                      >
                        {pageData.topic1.title}
                      </h2>

                      <div className="bg-[#E3F2F1] border border-[#0B6E69]/20 rounded-[16px] p-5 sm:p-6">
                        <p className="text-[15px] sm:text-base text-[#12202B] leading-relaxed font-medium">
                          {pageData.topic1.intro}
                        </p>
                      </div>
                    </header>

                    {/* Tiga tujuan kuesioner */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic1.purposesTitle}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {pageData.topic1.purposes.map((item, idx) => (
                          <div
                            key={idx}
                            className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 space-y-2.5 flex flex-col"
                          >
                            <div className="w-10 h-10 rounded-[12px] bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center shrink-0">
                              {item.icon === 'message' && (
                                <MessageSquare className="w-5 h-5" aria-hidden="true" />
                              )}
                              {item.icon === 'sparkles' && (
                                <Sparkles className="w-5 h-5" aria-hidden="true" />
                              )}
                              {item.icon === 'shield' && (
                                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                              )}
                            </div>
                            <h4 className="text-[15px] font-bold text-[#12202B] leading-snug">
                              {item.title}
                            </h4>
                            <p className="text-sm text-[#5B6B78] leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 10 langkah mendesain kuesioner */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic1.stepsTitle}
                      </h3>
                      <AccordionStepper
                        idPrefix="topic1-step"
                        items={pageData.topic1.steps}
                      />
                    </div>

                    {/* Sumber Topic 1 */}
                    <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        {pageData.topic1.sourceTitle}
                      </h3>
                      <p className="text-sm text-[#5B6B78] leading-relaxed">
                        {pageData.topic1.source}
                      </p>
                    </div>
                  </motion.section>
                )}

                {activeTopic === 'aturan' && (
                  <motion.section
                    key="topic-aturan"
                    aria-labelledby="topic-heading-aturan"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fadeTransition}
                    className="space-y-8"
                  >
                    <header className="space-y-4">
                      <h2
                        id="topic-heading-aturan"
                        ref={topicHeadingRef}
                        tabIndex={-1}
                        className="text-[26px] sm:text-[32px] font-extrabold text-[#12202B] tracking-tight leading-tight focus:outline-none"
                      >
                        {pageData.topic2.title}
                      </h2>

                      <div className="bg-[#E3F2F1] border border-[#0B6E69]/20 rounded-[16px] p-5 sm:p-6">
                        <p className="text-[15px] sm:text-base text-[#12202B] leading-relaxed font-medium">
                          {pageData.topic2.intro}
                        </p>
                      </div>

                      {/* In-page section chips */}
                      <div className="flex flex-wrap gap-2">
                        {pageData.topic2.chips.map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => {
                              const target = document.getElementById(chip.id);
                              if (target) {
                                const y =
                                  target.getBoundingClientRect().top +
                                  window.scrollY -
                                  88;
                                window.scrollTo({
                                  top: Math.max(0, y),
                                  behavior: shouldReduceMotion ? 'auto' : 'smooth',
                                });
                              }
                            }}
                            className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#DDE3E8] hover:border-[#0B6E69] hover:bg-[#E3F2F1]/60 text-sm font-semibold text-[#12202B] hover:text-[#0B6E69] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </header>

                    {/* SECTION A */}
                    <section
                      id="section-penyusunan-kata"
                      className="space-y-6 pt-2"
                    >
                      <h3 className="text-xl sm:text-2xl font-bold text-[#12202B]">
                        {pageData.topic2.sectionA.title}
                      </h3>

                      {/* A1 */}
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                        <h4 className="text-base sm:text-lg font-bold text-[#12202B]">
                          {pageData.topic2.sectionA.a1Title}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {pageData.topic2.sectionA.a1Cards.map(
                            (card, idx) => (
                              <div
                                key={idx}
                                className="rounded-[14px] bg-[#F4F6F8] border border-[#DDE3E8] p-4 space-y-1.5"
                              >
                                <h5 className="text-sm font-bold text-[#0B6E69]">
                                  {card.title}
                                </h5>
                                <p className="text-sm text-[#12202B] leading-relaxed">
                                  {card.description}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      </div>

                      {/* A2 */}
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                        <h4 className="text-base sm:text-lg font-bold text-[#12202B]">
                          {pageData.topic2.sectionA.a2Title}
                        </h4>
                        <p className="text-[15px] text-[#12202B] leading-relaxed">
                          {pageData.topic2.sectionA.a2Text}
                        </p>
                        <ExampleCard
                          variant="teal"
                          label="Contoh"
                          text={pageData.topic2.sectionA.a2Example}
                        />
                      </div>

                      {/* A3 */}
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-6">
                        <h4 className="text-base sm:text-lg font-bold text-[#12202B]">
                          {pageData.topic2.sectionA.a3Title}
                        </h4>

                        {/* Terbuka vs tertutup */}
                        <div className="space-y-3">
                          <h5 className="text-sm font-bold text-[#12202B]">
                            {pageData.topic2.sectionA.a3OpenClosedTitle}
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {pageData.topic2.sectionA.a3OpenClosedCards.map(
                              (card, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-[14px] bg-[#F4F6F8] border border-[#DDE3E8] p-4 space-y-1.5"
                                >
                                  <h6 className="text-sm font-bold text-[#0B6E69]">
                                    {card.title}
                                  </h6>
                                  <p className="text-sm text-[#12202B] leading-relaxed">
                                    {card.description}
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        {/* Positif vs negatif */}
                        <div className="space-y-3 pt-2 border-t border-[#DDE3E8]/70">
                          <h5 className="text-sm font-bold text-[#12202B]">
                            {pageData.topic2.sectionA.a3PosNegTitle}
                          </h5>
                          <p className="text-sm text-[#5B6B78] leading-relaxed">
                            {pageData.topic2.sectionA.a3PosNegText}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <ExampleCard
                              variant="success"
                              label={pageData.topic2.sectionA.a3PosCard.label}
                              text={pageData.topic2.sectionA.a3PosCard.text}
                            />
                            <ExampleCard
                              variant="teal"
                              label={pageData.topic2.sectionA.a3NegCard.label}
                              text={pageData.topic2.sectionA.a3NegCard.text}
                            />
                          </div>
                          <p className="text-xs sm:text-sm text-[#5B6B78] font-medium">
                            {pageData.topic2.sectionA.a3PosNegNote}
                          </p>
                        </div>

                        {/* Jenis pertanyaan yang perlu dihindari */}
                        <div className="space-y-3 pt-2 border-t border-[#DDE3E8]/70">
                          <h5 className="text-sm font-bold text-[#12202B]">
                            {pageData.topic2.sectionA.a3AvoidTitle}
                          </h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {pageData.topic2.sectionA.a3AvoidCards.map(
                              (avoid, idx) => (
                                <AvoidCard key={idx} {...avoid} />
                              )
                            )}
                          </div>
                        </div>

                        {/* Tip card */}
                        <div className="bg-[#E3F2F1] border border-[#0B6E69]/25 rounded-[14px] p-4 flex items-start gap-3">
                          <Lightbulb
                            className="w-5 h-5 text-[#0B6E69] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <p className="text-sm font-semibold text-[#12202B] leading-relaxed">
                            {pageData.topic2.sectionA.a3LengthTip}
                          </p>
                        </div>
                      </div>

                      {/* A4 */}
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-2">
                        <h4 className="text-base sm:text-lg font-bold text-[#12202B]">
                          {pageData.topic2.sectionA.a4Title}
                        </h4>
                        <p className="text-[15px] text-[#12202B] leading-relaxed">
                          {pageData.topic2.sectionA.a4Text}
                        </p>
                      </div>

                      {/* A5 */}
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                        <h4 className="text-base sm:text-lg font-bold text-[#12202B]">
                          {pageData.topic2.sectionA.a5Title}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {pageData.topic2.sectionA.a5Cards.map(
                            (card, idx) => (
                              <div
                                key={idx}
                                className="rounded-[14px] bg-[#F4F6F8] border border-[#DDE3E8] p-4 space-y-1.5"
                              >
                                <h5 className="text-sm font-bold text-[#0B6E69]">
                                  {card.title}
                                </h5>
                                <p className="text-sm text-[#12202B] leading-relaxed">
                                  {card.description}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </section>

                    {/* SECTION B */}
                    <section
                      id="section-prinsip-pengukuran"
                      className="space-y-5 pt-2"
                    >
                      <div className="space-y-1">
                        <h3 className="text-xl sm:text-2xl font-bold text-[#12202B]">
                          {pageData.topic2.sectionB.title}
                        </h3>
                        <p className="text-sm sm:text-base text-[#5B6B78]">
                          {pageData.topic2.sectionB.intro}
                        </p>
                      </div>

                      <FlowStepper
                        title={pageData.topic2.sectionB.flowTitle}
                        steps={pageData.topic2.sectionB.flowSteps}
                      />

                      <div className="space-y-3">
                        {pageData.topic2.sectionB.principles.map(
                          (p) => (
                            <div
                              key={p.number}
                              className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 flex items-start gap-4"
                            >
                              <span className="w-8 h-8 rounded-full bg-[#0B6E69] text-white text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {p.number}
                              </span>
                              <div className="space-y-1">
                                <h4 className="text-[15px] sm:text-base font-bold text-[#12202B]">
                                  {p.title}
                                </h4>
                                <p className="text-sm sm:text-[15px] text-[#5B6B78] leading-relaxed">
                                  {p.text}
                                </p>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </section>

                    {/* SECTION C */}
                    <section
                      id="section-tampilan-kuesioner"
                      className="space-y-4 pt-2"
                    >
                      <h3 className="text-xl sm:text-2xl font-bold text-[#12202B]">
                        {pageData.topic2.sectionC.title}
                      </h3>
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                        <p className="text-sm sm:text-base font-semibold text-[#12202B]">
                          {pageData.topic2.sectionC.intro}
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                          {pageData.topic2.sectionC.chips.map(
                            (chip, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E3F2F1] text-[#0B6E69] text-sm font-semibold border border-[#0B6E69]/20"
                              >
                                <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{chip}</span>
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </section>

                    {/* Sumber Topic 2 */}
                    <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        {pageData.topic2.sourceTitle}
                      </h3>
                      <p className="text-sm text-[#5B6B78] leading-relaxed">
                        {pageData.topic2.source}
                      </p>
                    </div>
                  </motion.section>
                )}

                {activeTopic === 'cfa' && (
                  <motion.section
                    key="topic-cfa"
                    aria-labelledby="topic-heading-cfa"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fadeTransition}
                    className="space-y-8"
                  >
                    <header className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2
                            id="topic-heading-cfa"
                            ref={topicHeadingRef}
                            tabIndex={-1}
                            className="text-[26px] sm:text-[32px] font-extrabold text-[#12202B] tracking-tight leading-tight focus:outline-none"
                          >
                            {pageData.topic3.title}
                          </h2>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#E3F2F1] text-[#0B6E69] border border-[#0B6E69]/25">
                            {pageData.topic3.badge}
                          </span>
                        </div>
                        <p className="text-sm sm:text-[15px] text-[#5B6B78]">
                          {pageData.topic3.subtitle}
                        </p>
                      </div>

                      <div className="bg-[#E3F2F1] border border-[#0B6E69]/20 rounded-[16px] p-5 sm:p-6">
                        <p className="text-[15px] sm:text-base text-[#12202B] leading-relaxed font-medium">
                          {pageData.topic3.intro}
                        </p>
                      </div>

                      <p className="text-[15px] sm:text-base text-[#12202B] leading-relaxed">
                        {pageData.topic3.paragraph}
                      </p>
                    </header>

                    {/* Contoh model reflektif */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic3.diagramTitle}
                      </h3>
                      <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 sm:p-7 space-y-5">
                        {/* Responsive Diagram */}
                        <div className="flex flex-col items-center">
                          {/* Latent Construct Oval */}
                          <div className="flex flex-col items-center gap-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              {pageData.topic3.diagramLatentCaption}
                            </span>
                            <div className="px-7 py-4 rounded-full bg-[#E3F2F1] border-2 border-[#0B6E69] text-center">
                              <span className="text-sm sm:text-base font-bold text-[#0B6E69]">
                                {pageData.topic3.diagramLatentLabel}
                              </span>
                            </div>
                          </div>

                          {/* SVG Fanning Arrows (Desktop / Tablet) */}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 600 64"
                            className="hidden sm:block w-full max-w-[600px] h-16"
                          >
                            <defs>
                              <marker
                                id="cfa-arrow"
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="7"
                                markerHeight="7"
                                orient="auto-start-reverse"
                              >
                                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0B6E69" />
                              </marker>
                            </defs>
                            <line
                              x1="260"
                              y1="2"
                              x2="100"
                              y2="58"
                              stroke="#0B6E69"
                              strokeWidth="2"
                              markerEnd="url(#cfa-arrow)"
                            />
                            <line
                              x1="300"
                              y1="2"
                              x2="300"
                              y2="58"
                              stroke="#0B6E69"
                              strokeWidth="2"
                              markerEnd="url(#cfa-arrow)"
                            />
                            <line
                              x1="340"
                              y1="2"
                              x2="500"
                              y2="58"
                              stroke="#0B6E69"
                              strokeWidth="2"
                              markerEnd="url(#cfa-arrow)"
                            />
                          </svg>

                          {/* Mobile Vertical Connector */}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 36"
                            className="sm:hidden w-6 h-9"
                          >
                            <defs>
                              <marker
                                id="cfa-arrow-mobile"
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="6"
                                markerHeight="6"
                                orient="auto"
                              >
                                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0B6E69" />
                              </marker>
                            </defs>
                            <line
                              x1="12"
                              y1="2"
                              x2="12"
                              y2="30"
                              stroke="#0B6E69"
                              strokeWidth="2"
                              markerEnd="url(#cfa-arrow-mobile)"
                            />
                          </svg>

                          {/* Indicators Row */}
                          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {pageData.topic3.diagramIndicators.map(
                              (ind, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-[12px] bg-[#F4F6F8] border border-[#DDE3E8] px-4 py-3 text-center flex items-center justify-center"
                                >
                                  <span className="text-xs sm:text-sm font-semibold text-[#12202B] leading-snug">
                                    {ind}
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                          <span className="mt-2.5 text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                            {pageData.topic3.diagramIndicatorsCaption}
                          </span>
                        </div>

                        <p className="text-sm text-[#5B6B78] leading-relaxed pt-3 border-t border-[#DDE3E8]">
                          {pageData.topic3.diagramNote}
                        </p>
                      </div>
                    </div>

                    {/* Istilah penting */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic3.termsTitle}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {pageData.topic3.terms.map((term, idx) => (
                          <div
                            key={idx}
                            className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <FileText
                                className="w-4 h-4 text-[#0B6E69] shrink-0"
                                aria-hidden="true"
                              />
                              <h4 className="text-[15px] font-bold text-[#12202B]">
                                {term.title}
                              </h4>
                            </div>
                            <p className="text-sm text-[#5B6B78] leading-relaxed">
                              {term.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pemeriksaan yang umum dilakukan pada konstruk reflektif */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic3.tableTitle}
                      </h3>
                      <ResponsiveTable
                        groups={pageData.topic3.tableGroups}
                      />
                    </div>

                    {/* Tujuh tahap proses CFA */}
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-[#12202B]">
                        {pageData.topic3.stepsTitle}
                      </h3>
                      <AccordionStepper
                        idPrefix="topic3-step"
                        items={pageData.topic3.steps}
                      />
                    </div>

                    {/* Sumber Topic 3 */}
                    <div className="bg-white rounded-[16px] border border-[#DDE3E8] p-5 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        {pageData.topic3.sourceTitle}
                      </h3>
                      <ol className="space-y-2 list-decimal pl-5 text-xs sm:text-sm text-[#5B6B78] leading-relaxed">
                        {pageData.topic3.sources.map((src, idx) => (
                          <li key={idx}>
                            <a
                              href={src.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline hover:text-[#0B6E69] underline underline-offset-2 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] rounded"
                            >
                              <span>{src.text}</span>
                              <ExternalLink
                                className="w-3.5 h-3.5 inline-block ml-1 -mt-0.5"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* Bottom Navigation Cards: Sebelumnya / Berikutnya */}
              <nav
                aria-label="Navigasi Topik"
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
              >
                {prevTopic ? (
                  <button
                    type="button"
                    onClick={() => handleSelectTopic(prevTopic.id)}
                    className="min-h-[44px] bg-white rounded-[16px] border border-[#DDE3E8] hover:border-[#0B6E69] p-5 text-left flex items-center gap-3.5 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2 group"
                  >
                    <ArrowLeft
                      className="w-5 h-5 text-[#5B6B78] group-hover:text-[#0B6E69] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        Sebelumnya
                      </span>
                      <span className="block text-sm sm:text-base font-bold text-[#12202B] group-hover:text-[#0B6E69] truncate">
                        {prevTopic.title}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextTopic && (
                  <button
                    type="button"
                    onClick={() => handleSelectTopic(nextTopic.id)}
                    className="min-h-[44px] bg-white rounded-[16px] border border-[#DDE3E8] hover:border-[#0B6E69] p-5 text-right flex items-center justify-end gap-3.5 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2 group"
                  >
                    <div className="min-w-0">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        Berikutnya
                      </span>
                      <span className="block text-sm sm:text-base font-bold text-[#12202B] group-hover:text-[#0B6E69] truncate">
                        {nextTopic.title}
                      </span>
                    </div>
                    <ArrowRight
                      className="w-5 h-5 text-[#5B6B78] group-hover:text-[#0B6E69] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}
              </nav>

              {/* Page Footer Note */}
              <div className="pt-2 border-t border-[#DDE3E8] flex items-start gap-2 text-xs text-[#5B6B78]">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5B6B78]" aria-hidden="true" />
                <p className="leading-relaxed">{pageData.footerNote}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
