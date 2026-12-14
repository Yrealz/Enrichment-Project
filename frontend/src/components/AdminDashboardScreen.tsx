import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { initialGuideData } from '../data/initialGuideData';

import type { AuthUser, ScreenType, TransitionType } from '../types/index';
import type { ResearchMaterialsData } from '../data/researchMaterials';
import type { GuidePageResponse } from '../types/panduan.types';
import type { PanduanPageData } from '../types/panduanPage.types';
import { guideToLegacyData } from '../services/guideAdapter';


function getApiErrorMessage(error: unknown): string {
  const apiError = error as {
    response?: {
      status?: number;
      data?: unknown;
    };
    message?: string;
  };

  const status = apiError.response?.status;
  const responseData = apiError.response?.data;

  if (responseData && typeof responseData === "object") {
    const data = responseData as Record<string, unknown>;

    if (typeof data.detail === "string") {
      return `HTTP ${status}: ${data.detail}`;
    }

    if (data.non_field_errors) {
      return `HTTP ${status}: ${JSON.stringify(
        data.non_field_errors
      )}`;
    }

    return `HTTP ${status}: ${JSON.stringify(data)}`;
  }

  if (typeof responseData === "string") {
    return `HTTP ${status}: ${responseData}`;
  }

  return apiError.message || "Terjadi kesalahan yang tidak diketahui.";
}

export type AdminEditorTab =
  | 'beranda'
  | 'instrumen'
  | 'panduan-proses'
  | 'panduan-aturan'
  | 'panduan-cfa';

type AdminDashboardDraft = ResearchMaterialsData & {
  panduan: PanduanPageData;
};

export interface AdminDashboardScreenProps {
  materials: ResearchMaterialsData;
  guide: GuidePageResponse | null;

  guideLoading: boolean;
  guideError: string | null;

  onSaveMaterials: (data: ResearchMaterialsData) => Promise<void>;
  onResetMaterials: () => ResearchMaterialsData | Promise<ResearchMaterialsData>;

  onSaveGuide: (data: PanduanPageData) => Promise<void>;
  onResetGuide: () => PanduanPageData | Promise<PanduanPageData>;

  initialTab?: AdminEditorTab;
  navigate: (screen: ScreenType, transition?: TransitionType) => void;
  user: AuthUser | null;
}

const TAB_OPTIONS: { id: AdminEditorTab; label: string; shortLabel: string }[] = [
  { id: 'beranda', label: 'Beranda & Metode Survei', shortLabel: 'Beranda' },
  { id: 'instrumen', label: 'Validitas & Reliabilitas', shortLabel: 'Instrumen' },
  { id: 'panduan-proses', label: 'Panduan 1: Proses Desain', shortLabel: 'Proses' },
  { id: 'panduan-aturan', label: 'Panduan 2: Aturan Pertanyaan', shortLabel: 'Aturan' },
  { id: 'panduan-cfa', label: 'Panduan 3: CFA', shortLabel: 'CFA' },
];

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  
  materials,
  guide,
  guideLoading,
  guideError,
  onSaveMaterials,
  onResetMaterials,
  onSaveGuide,
  onResetGuide,
  navigate,
  user,
  initialTab = 'beranda',
}) => {
  const [activeTab, setActiveTab] = useState<AdminEditorTab>(initialTab);
  const [activeQualityKey, setActiveQualityKey] = useState<'cek-validitas' | 'cek-reliabilitas'>(
    'cek-validitas'
  );
  const [draft, setDraft] = useState<AdminDashboardDraft | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [openStepIndex, setOpenStepIndex] = useState<number | null>(0);
  const [openCfaStepIndex, setOpenCfaStepIndex] = useState<number | null>(0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!guide || guideLoading) return;

    const panduanData = guideToLegacyData(
      guide,
      initialGuideData
    );

    setDraft({
      ...cloneData(materials),
      panduan: cloneData(panduanData),
    });
  }, [materials, guide, guideLoading]);

  // Strict Role Guard: only authenticated users with role === 'admin' can access the editor
  if (!user?.isLoggedIn || user.role !== 'admin') {
    return (
      <div className="w-full bg-[#F4F6F8] text-[#12202B] min-h-[calc(100vh-145px)]">
        <main className="w-full pt-[72px] pb-16 px-4 md:px-8 flex items-center justify-center min-h-[calc(100vh-145px)]">
          <div className="w-full max-w-[520px] bg-white border border-[#DDE3E8] rounded-2xl p-7 sm:p-8 shadow-sm space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FCEBE3] text-[#8A3B12] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold text-[#12202B]">
                Akses Khusus Admin
              </h1>
              <p className="text-sm text-[#5B6B78] leading-relaxed">
                Halaman <strong>Panel Admin Materi</strong> hanya dapat diakses oleh pengguna dengan peran{' '}
                <span className="font-semibold text-[#12202B]">Admin</span>.{' '}
                {user?.isLoggedIn
                  ? `Saat ini kamu masuk sebagai Peneliti/Mahasiswa (${user.email}).`
                  : 'Silakan masuk menggunakan akun dengan peran Admin.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('beranda', 'push_back')}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#F4F6F8] text-sm font-bold text-[#12202B] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('login', 'push')}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-sm font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Masuk sebagai Admin</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (guideError) {
    return (
      <div className="w-full min-h-[calc(100vh-145px)] flex items-center justify-center bg-[#F4F6F8]">
        <div className="max-w-md p-6 bg-white rounded-2xl border border-[#DDE3E8] text-center space-y-3">
          <AlertTriangle className="w-8 h-8 mx-auto text-[#8A3B12]" />

          <h2 className="font-bold text-[#12202B]">
            Gagal memuat Panduan Kuesioner
          </h2>

          <p className="text-sm text-[#5B6B78]">
            {guideError}
          </p>
        </div>
      </div>
    );
  }

  if (guideLoading || !draft) {
    return (
      <div className="w-full min-h-[calc(100vh-145px)] flex items-center justify-center bg-[#F4F6F8]">
        <p className="text-sm font-medium text-[#5B6B78]">
          Memuat materi Dashboard...
        </p>
      </div>
    );
  }

  const updateDraft = (
    updater: (prev: AdminDashboardDraft) => AdminDashboardDraft
  ) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });

    setIsDirty(true);
    setSaveMessage(null);
    setValidationError(null);
  };

  const handleSave = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();

    if (!draft) return;

    setValidationError(null);
    setSaveMessage(null);

    if (!draft.beranda.introTitle.trim()) {
      setValidationError('Judul utama Beranda tidak boleh kosong.');
      return;
    }

    if (!draft.panduan.pageTitle.trim()) {
      setValidationError('Judul Panduan Kuesioner tidak boleh kosong.');
      return;
    }

    let currentStage = "Menyimpan Beranda dan Instrumen";

    try {
      setIsSaving(true);

      const researchPayload: ResearchMaterialsData = {
        beranda: cloneData(draft.beranda),
        instrumentQuality: cloneData(draft.instrumentQuality),
        updatedAt: draft.updatedAt,
      };

      const guidePayload: PanduanPageData = cloneData(draft.panduan);
      
      currentStage = "Menyimpan Beranda dan Instrumen";
      await onSaveMaterials(researchPayload);

      currentStage = "Menyimpan Panduan Kuesioner";
      await onSaveGuide(guidePayload);

      setIsDirty(false);
      setConfirmReset(false);

      setSaveMessage(
        'Perubahan Beranda, Instrumen, dan Panduan berhasil disimpan ke database.'
      );
    } catch (error) {
      console.error('Gagal menyimpan materi:', error);

      setValidationError(
        'Gagal menyimpan materi. Periksa koneksi API dan coba kembali.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!guide) return;

    const panduanData = guideToLegacyData(
      guide,
      initialGuideData
    );

    setDraft({
      ...cloneData(materials),
      panduan: cloneData(panduanData),
    });

    setIsDirty(false);
    setValidationError(null);
    setSaveMessage('Perubahan yang belum disimpan dibatalkan.');
  };

  const handleResetToDefault = async () => {
    try {
      setIsSaving(true);
      setValidationError(null);

      const [researchDefaults, guideDefaults] = await Promise.all([
        onResetMaterials(),
        onResetGuide(),
      ]);

      setDraft({
        ...cloneData(researchDefaults),
        panduan: cloneData(guideDefaults),
      });

      setIsDirty(false);
      setConfirmReset(false);

      setSaveMessage(
        'Beranda, Instrumen, dan Panduan berhasil dikembalikan ke materi bawaan.'
      );
    } catch (error) {
      console.error('Gagal mereset materi:', error);

      setValidationError(
        'Gagal mengembalikan materi bawaan. Periksa koneksi API dan coba kembali.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreviewTarget = () => {
    if (activeTab === 'beranda') {
      navigate('beranda', 'push_back');
    } else if (activeTab === 'instrumen') {
      window.location.hash = `#/${activeQualityKey}`;
      navigate('kalkulator-diketahui', 'push');
    } else if (activeTab === 'panduan-proses') {
      window.location.hash = '#/panduan-kuesioner/proses';
      navigate('panduan-kuesioner', 'push');
    } else if (activeTab === 'panduan-aturan') {
      window.location.hash = '#/panduan-kuesioner/aturan';
      navigate('panduan-kuesioner', 'push');
    } else if (activeTab === 'panduan-cfa') {
      window.location.hash = '#/panduan-kuesioner/cfa';
      navigate('panduan-kuesioner', 'push');
    }
  };

  const formattedUpdatedAt = materials.updatedAt
    ? new Date(materials.updatedAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Bawaan sistem';

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#DDE3E8] bg-white text-[#12202B] text-sm placeholder:text-[#5B6B78]/60 focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:border-[#0B6E69] transition-all';
  const textareaClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-[#DDE3E8] bg-white text-[#12202B] text-sm leading-relaxed placeholder:text-[#5B6B78]/60 focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:border-[#0B6E69] transition-all resize-y';
  const labelClass = 'block text-xs font-bold text-[#12202B] mb-1.5';

  const qualityItem = draft.instrumentQuality[activeQualityKey];

  return (
    <div className="w-full bg-[#F4F6F8] text-[#12202B] min-h-[calc(100vh-145px)]">
      <main className="w-full pt-[72px] pb-16">
        <form
          onSubmit={handleSave}
          className="w-full max-w-[1160px] mx-auto px-4 md:px-8 py-8 space-y-6"
        >
          {/* Breadcrumb & Header */}
          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs sm:text-sm text-[#5B6B78]"
              >
                <button
                  type="button"
                  onClick={() => navigate('beranda', 'push_back')}
                  className="hover:text-[#0B6E69] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] rounded px-1 -ml-1"
                >
                  Beranda
                </button>
                <ChevronRight className="w-4 h-4 text-[#5B6B78]" aria-hidden="true" />
                <span className="font-bold text-[#12202B]">Panel Admin Materi</span>
              </nav>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3F2F1] text-[#0B6E69] text-xs font-bold border border-[#0B6E69]/20">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin: {user.name}</span>
              </span>
            </div>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#12202B] tracking-tight">
                  Kelola Materi Riset SurveiKit
                </h1>
                <p className="text-sm text-[#5B6B78] max-w-2xl leading-relaxed">
                  Edit konten teks materi pada halaman Beranda, Kualitas Instrumen (Validitas &amp; Reliabilitas), dan Panduan Kuesioner. Perubahan tersimpan dan langsung tampil bagi seluruh pengguna.
                </p>
                <p className="text-xs text-[#5B6B78]">
                  Terakhir diperbarui: <span className="font-semibold text-[#12202B]">{formattedUpdatedAt}</span>
                  {isDirty && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFF4E5] text-[#8A3B12] font-semibold">
                      Belum disimpan
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePreviewTarget}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#F4F6F8] text-xs sm:text-sm font-bold text-[#12202B] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#0B6E69]" aria-hidden="true" />
                  <span>Lihat halaman</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#FCEBE3]/60 hover:border-[#8A3B12]/30 text-xs sm:text-sm font-semibold text-[#5B6B78] hover:text-[#8A3B12] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Reset default</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 bg-[#FCEBE3] border border-[#8A3B12]/30 rounded-xl px-3 py-1.5">
                    <span className="text-xs font-semibold text-[#8A3B12]">Reset semua materi?</span>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleResetToDefault}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#8A3B12] text-white text-xs font-bold cursor-pointer"
                    >
                      Ya, reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[32px] px-2 py-1 rounded-lg bg-white text-[#12202B] text-xs font-semibold border border-[#DDE3E8] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}

                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscard}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#F4F6F8] text-xs sm:text-sm font-semibold text-[#5B6B78] cursor-pointer transition-colors"
                  >
                    Batalkan
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B6E69] hover:bg-[#005450] disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] focus-visible:ring-offset-2"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{isSaving ? "Menyimpan..." : "Simpan perubahan"}</span>
                </button>
              </div>
            </div>

            {/* Feedback Messages */}
            {validationError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#FCEBE3] border border-[#8A3B12]/25 text-xs sm:text-sm text-[#8A3B12] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            {saveMessage && (
              <div
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-xl bg-[#E3F2F1] border border-[#0B6E69]/25 text-xs sm:text-sm text-[#005450] font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-[#0B6E69] shrink-0" aria-hidden="true" />
                <span>{saveMessage}</span>
              </div>
            )}
          </div>

          {/* Section Selector Tabs */}
          <nav
            aria-label="Kategori Materi Riset"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {TAB_OPTIONS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E69] ${
                    isActive
                      ? 'bg-[#0B6E69] text-white border-[#0B6E69] shadow-xs'
                      : 'bg-white text-[#5B6B78] border-[#DDE3E8] hover:text-[#12202B] hover:border-[#0B6E69]/40'
                  }`}
                >
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>
          {/* TAB 1: BERANDA & METODE SURVEI */}
          {activeTab === 'beranda' && (
            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Bagian Pengenalan Survei (Beranda)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="beranda-intro-badge" className={labelClass}>
                      Label lencana bagian
                    </label>
                    <input
                      id="beranda-intro-badge"
                      type="text"
                      value={draft.beranda.introBadge}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          beranda: { ...p.beranda, introBadge: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="beranda-intro-title" className={labelClass}>
                      Judul utama (Apa itu survey?)
                    </label>
                    <input
                      id="beranda-intro-title"
                      type="text"
                      value={draft.beranda.introTitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          beranda: { ...p.beranda, introTitle: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="beranda-intro-desc" className={labelClass}>
                    Paragraf pengantar survei
                  </label>
                  <textarea
                    id="beranda-intro-desc"
                    rows={3}
                    value={draft.beranda.introDescription}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        beranda: { ...p.beranda, introDescription: e.target.value },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#DDE3E8]/60">
                  <div>
                    <label htmlFor="beranda-pop-title" className={labelClass}>
                      Judul kartu Populasi &amp; Sampel
                    </label>
                    <input
                      id="beranda-pop-title"
                      type="text"
                      value={draft.beranda.populationTitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          beranda: { ...p.beranda, populationTitle: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="beranda-methods-title" className={labelClass}>
                      Judul bagian Metode Pengumpulan Data
                    </label>
                    <input
                      id="beranda-methods-title"
                      type="text"
                      value={draft.beranda.methodsTitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          beranda: { ...p.beranda, methodsTitle: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="beranda-pop-desc" className={labelClass}>
                    Penjelasan Populasi dan Sampel
                  </label>
                  <textarea
                    id="beranda-pop-desc"
                    rows={2}
                    value={draft.beranda.populationDescription}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        beranda: { ...p.beranda, populationDescription: e.target.value },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
                <div>
                  <label htmlFor="beranda-methods-sub" className={labelClass}>
                    Subjudul Metode Pengumpulan Data
                  </label>
                  <textarea
                    id="beranda-methods-sub"
                    rows={2}
                    value={draft.beranda.methodsSubtitle}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        beranda: { ...p.beranda, methodsSubtitle: e.target.value },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
              </section>

              {/* 4 Collection Methods */}
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#12202B]">
                  Detail 4 Metode Pengumpulan Data
                </h2>
                {draft.beranda.collectionMethods.map((method, mIdx) => (
                  <section
                    key={method.id}
                    className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2 border-b border-[#DDE3E8] pb-3">
                      <span className="w-7 h-7 rounded-lg bg-[#E3F2F1] text-[#0B6E69] text-xs font-bold flex items-center justify-center">
                        {mIdx + 1}
                      </span>
                      <h3 className="text-base font-bold text-[#12202B]">{method.title}</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor={`method-title-${method.id}`} className={labelClass}>
                          Nama metode
                        </label>
                        <input
                          id={`method-title-${method.id}`}
                          type="text"
                          value={method.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.beranda.collectionMethods[mIdx].title = e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`method-summary-${method.id}`} className={labelClass}>
                          Ringkasan singkat
                        </label>
                        <input
                          id={`method-summary-${method.id}`}
                          type="text"
                          value={method.summary}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.beranda.collectionMethods[mIdx].summary = e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
                      {/* Keunggulan list */}
                      <div className="space-y-2.5 bg-[#F4F6F8] p-4 rounded-xl border border-[#DDE3E8]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#1B5E34]">
                            Keunggulan ({method.keunggulan.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                next.beranda.collectionMethods[mIdx].keunggulan.push('');
                                return next;
                              })
                            }
                            className="text-xs font-bold text-[#0B6E69] hover:text-[#005450] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tambah</span>
                          </button>
                        </div>
                        {method.keunggulan.map((item, kIdx) => (
                          <div key={kIdx} className="flex items-start gap-2">
                            <textarea
                              rows={2}
                              aria-label={`Keunggulan ${kIdx + 1} ${method.title}`}
                              value={item}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const next = cloneData(p);
                                  next.beranda.collectionMethods[mIdx].keunggulan[kIdx] =
                                    e.target.value;
                                  return next;
                                })
                              }
                              className={textareaClass}
                            />
                            {method.keunggulan.length > 1 && (
                              <button
                                type="button"
                                aria-label="Hapus keunggulan"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const next = cloneData(p);
                                    next.beranda.collectionMethods[mIdx].keunggulan.splice(kIdx, 1);
                                    return next;
                                  })
                                }
                                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DDE3E8] bg-white text-[#5B6B78] hover:text-[#ba1a1a] flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Kelemahan list */}
                      <div className="space-y-2.5 bg-[#F4F6F8] p-4 rounded-xl border border-[#DDE3E8]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#8A3B12]">
                            Kelemahan ({method.kelemahan.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                next.beranda.collectionMethods[mIdx].kelemahan.push('');
                                return next;
                              })
                            }
                            className="text-xs font-bold text-[#0B6E69] hover:text-[#005450] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tambah</span>
                          </button>
                        </div>
                        {method.kelemahan.map((item, wIdx) => (
                          <div key={wIdx} className="flex items-start gap-2">
                            <textarea
                              rows={2}
                              aria-label={`Kelemahan ${wIdx + 1} ${method.title}`}
                              value={item}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const next = cloneData(p);
                                  next.beranda.collectionMethods[mIdx].kelemahan[wIdx] =
                                    e.target.value;
                                  return next;
                                })
                              }
                              className={textareaClass}
                            />
                            {method.kelemahan.length > 1 && (
                              <button
                                type="button"
                                aria-label="Hapus kelemahan"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const next = cloneData(p);
                                    next.beranda.collectionMethods[mIdx].kelemahan.splice(wIdx, 1);
                                    return next;
                                  })
                                }
                                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DDE3E8] bg-white text-[#5B6B78] hover:text-[#ba1a1a] flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: KUALITAS INSTRUMEN (CEK VALIDITAS & RELIABILITAS) */}
          {activeTab === 'instrumen' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#DDE3E8] p-4 flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                  Pilih Modul Instrumen:
                </span>
                {(['cek-validitas', 'cek-reliabilitas'] as const).map((key) => {
                  const active = activeQualityKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveQualityKey(key)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#E3F2F1] border-[#0B6E69] text-[#0B6E69]'
                          : 'bg-[#F4F6F8] border-[#DDE3E8] text-[#5B6B78] hover:text-[#12202B]'
                      }`}
                    >
                      {key === 'cek-validitas' ? 'Cek validitas' : 'Cek reliabilitas'}
                    </button>
                  );
                })}
              </div>

              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <div>
                  <label htmlFor={`iq-title-${activeQualityKey}`} className={labelClass}>
                    Judul halaman
                  </label>
                  <input
                    id={`iq-title-${activeQualityKey}`}
                    type="text"
                    value={qualityItem.title}
                    onChange={(e) =>
                      updateDraft((p) => {
                        const next = cloneData(p);
                        next.instrumentQuality[activeQualityKey].title = e.target.value;
                        return next;
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </section>

              {qualityItem.sections.map((section, sIdx) => (
                <section
                  key={section.id}
                  className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <label htmlFor={`iq-sec-label-${section.id}`} className={labelClass}>
                      Judul bagian
                    </label>
                    <input
                      id={`iq-sec-label-${section.id}`}
                      type="text"
                      value={section.letterLabel}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.instrumentQuality[activeQualityKey].sections[sIdx].letterLabel =
                            e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#12202B]">
                        Paragraf penjelasan ({section.paragraphs.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => {
                            const next = cloneData(p);
                            next.instrumentQuality[activeQualityKey].sections[sIdx].paragraphs.push(
                              ''
                            );
                            return next;
                          })
                        }
                        className="text-xs font-bold text-[#0B6E69] hover:text-[#005450] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tambah paragraf</span>
                      </button>
                    </div>
                    {section.paragraphs.map((para, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-2">
                        <textarea
                          rows={3}
                          aria-label={`Paragraf ${pIdx + 1} ${section.letterLabel}`}
                          value={para}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.instrumentQuality[activeQualityKey].sections[sIdx].paragraphs[
                                pIdx
                              ] = e.target.value;
                              return next;
                            })
                          }
                          className={textareaClass}
                        />
                        {section.paragraphs.length > 1 && (
                          <button
                            type="button"
                            aria-label="Hapus paragraf"
                            onClick={() =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                next.instrumentQuality[activeQualityKey].sections[
                                  sIdx
                                ].paragraphs.splice(pIdx, 1);
                                return next;
                              })
                            }
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DDE3E8] bg-white text-[#5B6B78] hover:text-[#ba1a1a] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {section.benefitsList && (
                    <div className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-xl p-4 space-y-3">
                      <div>
                        <label
                          htmlFor={`iq-benefit-title-${section.id}`}
                          className={labelClass}
                        >
                          Judul daftar manfaat
                        </label>
                        <input
                          id={`iq-benefit-title-${section.id}`}
                          type="text"
                          value={section.benefitsList.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              const target =
                                next.instrumentQuality[activeQualityKey].sections[sIdx]
                                  .benefitsList;
                              if (target) target.title = e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#12202B]">
                          Poin manfaat ({section.benefitsList.items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.instrumentQuality[activeQualityKey].sections[
                                sIdx
                              ].benefitsList?.items.push('');
                              return next;
                            })
                          }
                          className="text-xs font-bold text-[#0B6E69] hover:text-[#005450] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah poin</span>
                        </button>
                      </div>

                      {section.benefitsList.items.map((item, bIdx) => (
                        <div key={bIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Poin manfaat ${bIdx + 1}`}
                            value={item}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                const target =
                                  next.instrumentQuality[activeQualityKey].sections[sIdx]
                                    .benefitsList;
                                if (target) target.items[bIdx] = e.target.value;
                                return next;
                              })
                            }
                            className={inputClass}
                          />
                          {section.benefitsList!.items.length > 1 && (
                            <button
                              type="button"
                              aria-label="Hapus poin manfaat"
                              onClick={() =>
                                updateDraft((p) => {
                                  const next = cloneData(p);
                                  next.instrumentQuality[activeQualityKey].sections[
                                    sIdx
                                  ].benefitsList?.items.splice(bIdx, 1);
                                  return next;
                                })
                              }
                              className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DDE3E8] bg-white text-[#5B6B78] hover:text-[#ba1a1a] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* TAB 3: PANDUAN KUESIONER - TOPIK 1 (PROSES DESAIN) */}
          {activeTab === 'panduan-proses' && (
            <div className="space-y-6">
              {/* Header Panduan Global */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Informasi Halaman Panduan Kuesioner
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="panduan-page-title" className={labelClass}>
                      Judul halaman Panduan Kuesioner
                    </label>
                    <input
                      id="panduan-page-title"
                      type="text"
                      value={draft.panduan.pageTitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          panduan: { ...p.panduan, pageTitle: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="panduan-t1-sidebar" className={labelClass}>
                      Label menu Topik 1
                    </label>
                    <input
                      id="panduan-t1-sidebar"
                      type="text"
                      value={draft.panduan.topics[0]?.title ?? ''}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          if (next.panduan.topics[0]) next.panduan.topics[0].title = e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      Label breadcrumb Beranda
                    </label>
                    <input
                      type="text"
                      value={draft.panduan.breadcrumbHome}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          panduan: {
                            ...p.panduan,
                            breadcrumbHome: e.target.value,
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      Label breadcrumb halaman
                    </label>
                    <input
                      type="text"
                      value={draft.panduan.breadcrumbCurrent}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          panduan: {
                            ...p.panduan,
                            breadcrumbCurrent: e.target.value,
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      Judul sidebar
                    </label>
                    <input
                      type="text"
                      value={draft.panduan.sidebarHeading}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          panduan: {
                            ...p.panduan,
                            sidebarHeading: e.target.value,
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      Catatan footer
                    </label>
                    <textarea
                      rows={3}
                      value={draft.panduan.footerNote}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          panduan: {
                            ...p.panduan,
                            footerNote: e.target.value,
                          },
                        }))
                      }
                      className={textareaClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="panduan-page-sub" className={labelClass}>
                    Subjudul halaman Panduan Kuesioner
                  </label>
                  <textarea
                    id="panduan-page-sub"
                    rows={2}
                    value={draft.panduan.pageSubtitle}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: { ...p.panduan, pageSubtitle: e.target.value },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
              </section>

              {/* Topic 1 Intro & Purposes */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Topik 1: Pengantar &amp; Tiga Tujuan Kuesioner
                </h2>
                <div>
                  <label htmlFor="t1-title" className={labelClass}>
                    Judul Topik 1
                  </label>
                  <input
                    id="t1-title"
                    type="text"
                    value={draft.panduan.topic1.title}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic1: { ...p.panduan.topic1, title: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="t1-intro" className={labelClass}>
                    Paragraf pengantar
                  </label>
                  <textarea
                    id="t1-intro"
                    rows={3}
                    value={draft.panduan.topic1.intro}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic1: { ...p.panduan.topic1, intro: e.target.value },
                        },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
                <div className="space-y-3 pt-2">
                  <label htmlFor="t1-purposes-title" className={labelClass}>
                    Judul sub-bagian tujuan kuesioner
                  </label>
                  <input
                    id="t1-purposes-title"
                    type="text"
                    value={draft.panduan.topic1.purposesTitle}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic1: { ...p.panduan.topic1, purposesTitle: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    {draft.panduan.topic1.purposes.map((purpose, pIdx) => (
                      <div
                        key={pIdx}
                        className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-xl p-4 space-y-3"
                      >
                        <div>
                          <label htmlFor={`t1-purpose-title-${pIdx}`} className={labelClass}>
                            Tujuan {pIdx + 1}
                          </label>
                          <input
                            id={`t1-purpose-title-${pIdx}`}
                            type="text"
                            value={purpose.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                next.panduan.topic1.purposes[pIdx].title = e.target.value;
                                return next;
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label htmlFor={`t1-purpose-desc-${pIdx}`} className={labelClass}>
                            Deskripsi
                          </label>
                          <textarea
                            id={`t1-purpose-desc-${pIdx}`}
                            rows={3}
                            value={purpose.description}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = cloneData(p);
                                next.panduan.topic1.purposes[pIdx].description = e.target.value;
                                return next;
                              })
                            }
                            className={textareaClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Topic 1: 10 Steps */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDE3E8] pb-3">
                  <h2 className="text-lg font-bold text-[#12202B]">
                    Daftar Langkah Desain Kuesioner ({draft.panduan.topic1.steps.length})
                  </h2>
                </div>
                <div>
                  <label htmlFor="t1-steps-title" className={labelClass}>
                    Judul bagian langkah-langkah
                  </label>
                  <input
                    id="t1-steps-title"
                    type="text"
                    value={draft.panduan.topic1.stepsTitle}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic1: { ...p.panduan.topic1, stepsTitle: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="space-y-3">
                  {draft.panduan.topic1.steps.map((step, sIdx) => {
                    const isOpen = openStepIndex === sIdx;
                    return (
                      <div
                        key={step.stepNumber}
                        className="rounded-xl border border-[#DDE3E8] bg-[#F4F6F8] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenStepIndex(isOpen ? null : sIdx)}
                          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left bg-white hover:bg-[#F4F6F8]/70 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-[#0B6E69] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {step.stepNumber}
                            </span>
                            <span className="text-sm font-bold text-[#12202B] truncate">
                              {step.title}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#5B6B78] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {isOpen && (
                          <div className="p-4 space-y-3 border-t border-[#DDE3E8]">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label htmlFor={`t1-step-title-${sIdx}`} className={labelClass}>
                                  Judul langkah {step.stepNumber}
                                </label>
                                <input
                                  id={`t1-step-title-${sIdx}`}
                                  type="text"
                                  value={step.title}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const next = cloneData(p);
                                      next.panduan.topic1.steps[sIdx].title = e.target.value;
                                      return next;
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor={`t1-step-sum-${sIdx}`} className={labelClass}>
                                  Ringkasan
                                </label>
                                <input
                                  id={`t1-step-sum-${sIdx}`}
                                  type="text"
                                  value={step.summary}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const next = cloneData(p);
                                      next.panduan.topic1.steps[sIdx].summary = e.target.value;
                                      return next;
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            {Array.isArray(step.bullets) && (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-[#5B6B78]">
                                    Poin materi ({step.bullets.length})
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDraft((p) => {
                                        const next = cloneData(p);
                                        next.panduan.topic1.steps[sIdx].bullets?.push({ text: '' });
                                        return next;
                                      })
                                    }
                                    className="text-xs font-bold text-[#0B6E69] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Tambah poin</span>
                                  </button>
                                </div>
                                {step.bullets.map((b, bIdx) => (
                                  <div key={bIdx} className="flex items-start gap-2">
                                    <textarea
                                      rows={2}
                                      aria-label={`Poin ${bIdx + 1} langkah ${step.stepNumber}`}
                                      value={b.text}
                                      onChange={(e) =>
                                        updateDraft((p) => {
                                          const next = cloneData(p);
                                          const target =
                                            next.panduan.topic1.steps[sIdx].bullets?.[bIdx];
                                          if (target) target.text = e.target.value;
                                          return next;
                                        })
                                      }
                                      className={textareaClass}
                                    />
                                    {step.bullets!.length > 1 && (
                                      <button
                                        type="button"
                                        aria-label="Hapus poin"
                                        onClick={() =>
                                          updateDraft((p) => {
                                            const next = cloneData(p);
                                            next.panduan.topic1.steps[sIdx].bullets?.splice(
                                              bIdx,
                                              1
                                            );
                                            return next;
                                          })
                                        }
                                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DDE3E8] bg-white text-[#5B6B78] hover:text-[#ba1a1a] flex items-center justify-center shrink-0 cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <label htmlFor="t1-source" className={labelClass}>
                    Sumber pustaka Topik 1
                  </label>
                  <input
                    id="t1-source"
                    type="text"
                    value={draft.panduan.topic1.source}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic1: { ...p.panduan.topic1, source: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: PANDUAN KUESIONER - TOPIK 2 (ATURAN MENULIS PERTANYAAN) */}
          {activeTab === 'panduan-aturan' && (
            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Topik 2: Aturan Menulis Pertanyaan
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="t2-title" className={labelClass}>
                      Judul Topik 2
                    </label>
                    <input
                      id="t2-title"
                      type="text"
                      value={draft.panduan.topic2.title}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic2.title = e.target.value;
                          if (next.panduan.topics[1]) next.panduan.topics[1].title = e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-length-tip" className={labelClass}>
                      Tips panjang pertanyaan
                    </label>
                    <input
                      id="t2-length-tip"
                      type="text"
                      value={draft.panduan.topic2.sectionA.a3LengthTip}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic2.sectionA.a3LengthTip = e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="t2-intro" className={labelClass}>
                    Paragraf pengantar
                  </label>
                  <textarea
                    id="t2-intro"
                    rows={2}
                    value={draft.panduan.topic2.intro}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        panduan: {
                          ...p.panduan,
                          topic2: { ...p.panduan.topic2, intro: e.target.value },
                        },
                      }))
                    }
                    className={textareaClass}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="t2-a2-text" className={labelClass}>
                      Kalimat dan bahasa
                    </label>
                    <textarea
                      id="t2-a2-text"
                      rows={3}
                      value={draft.panduan.topic2.sectionA.a2Text}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic2.sectionA.a2Text = e.target.value;
                          return next;
                        })
                      }
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-a4-text" className={labelClass}>
                      Urutan pertanyaan
                    </label>
                    <textarea
                      id="t2-a4-text"
                      rows={3}
                      value={draft.panduan.topic2.sectionA.a4Text}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic2.sectionA.a4Text = e.target.value;
                          return next;
                        })
                      }
                      className={textareaClass}
                    />
                  </div>
                </div>
              </section>

              {/* Avoid Cards */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  {draft.panduan.topic2.sectionA.a3AvoidTitle}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {draft.panduan.topic2.sectionA.a3AvoidCards.map((card, cIdx) => (
                    <div
                      key={cIdx}
                      className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-xl p-4 space-y-2.5"
                    >
                      <div>
                        <label htmlFor={`t2-avoid-title-${cIdx}`} className={labelClass}>
                          Jenis {cIdx + 1}
                        </label>
                        <input
                          id={`t2-avoid-title-${cIdx}`}
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionA.a3AvoidCards[cIdx].title =
                                e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`t2-avoid-def-${cIdx}`} className={labelClass}>
                          Definisi
                        </label>
                        <input
                          id={`t2-avoid-def-${cIdx}`}
                          type="text"
                          value={card.definition}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionA.a3AvoidCards[cIdx].definition =
                                e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`t2-avoid-ex-${cIdx}`} className={labelClass}>
                          Contoh kalimat
                        </label>
                        <input
                          id={`t2-avoid-ex-${cIdx}`}
                          type="text"
                          value={card.example}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionA.a3AvoidCards[cIdx].example =
                                e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`t2-avoid-why-${cIdx}`} className={labelClass}>
                          Alasan bermasalah
                        </label>
                        <input
                          id={`t2-avoid-why-${cIdx}`}
                          type="text"
                          value={card.whyProblematic}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionA.a3AvoidCards[cIdx].whyProblematic =
                                e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Section B: Principles of Measurement */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Prinsip Pengukuran (1–7)
                </h2>
                <div className="space-y-3">
                  {draft.panduan.topic2.sectionB.principles.map((pr, pIdx) => (
                    <div
                      key={pr.number}
                      className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                    >
                      <div>
                        <label htmlFor={`t2-pr-title-${pIdx}`} className={labelClass}>
                          Prinsip {pr.number} — Judul
                        </label>
                        <input
                          id={`t2-pr-title-${pIdx}`}
                          type="text"
                          value={pr.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionB.principles[pIdx].title = e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label htmlFor={`t2-pr-text-${pIdx}`} className={labelClass}>
                          Penjelasan
                        </label>
                        <textarea
                          id={`t2-pr-text-${pIdx}`}
                          rows={2}
                          value={pr.text}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic2.sectionB.principles[pIdx].text = e.target.value;
                              return next;
                            })
                          }
                          className={textareaClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <label htmlFor="t2-source" className={labelClass}>
                    Sumber pustaka Topik 2
                  </label>
                  <input
                    id="t2-source"
                    type="text"
                    value={draft.panduan.topic2.source}
                    onChange={(e) =>
                      updateDraft((p) => {
                        const next = cloneData(p);
                        next.panduan.topic2.source = e.target.value;
                        return next;
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: PANDUAN KUESIONER - TOPIK 3 (CFA) */}
          {activeTab === 'panduan-cfa' && (
            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  Topik 3: Confirmatory Factor Analysis (CFA)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="t3-title" className={labelClass}>
                      Judul Topik 3
                    </label>
                    <input
                      id="t3-title"
                      type="text"
                      value={draft.panduan.topic3.title}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic3.title = e.target.value;
                          if (next.panduan.topics[2]) next.panduan.topics[2].title = e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="t3-subtitle" className={labelClass}>
                      Subjudul Topik 3
                    </label>
                    <input
                      id="t3-subtitle"
                      type="text"
                      value={draft.panduan.topic3.subtitle}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = cloneData(p);
                          next.panduan.topic3.subtitle = e.target.value;
                          return next;
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="t3-intro" className={labelClass}>
                    Kotak ringkasan pengantar
                  </label>
                  <textarea
                    id="t3-intro"
                    rows={3}
                    value={draft.panduan.topic3.intro}
                    onChange={(e) =>
                      updateDraft((p) => {
                        const next = cloneData(p);
                        next.panduan.topic3.intro = e.target.value;
                        return next;
                      })
                    }
                    className={textareaClass}
                  />
                </div>
                <div>
                  <label htmlFor="t3-para" className={labelClass}>
                    Penjelasan model pengukuran reflektif
                  </label>
                  <textarea
                    id="t3-para"
                    rows={3}
                    value={draft.panduan.topic3.paragraph}
                    onChange={(e) =>
                      updateDraft((p) => {
                        const next = cloneData(p);
                        next.panduan.topic3.paragraph = e.target.value;
                        return next;
                      })
                    }
                    className={textareaClass}
                  />
                </div>
              </section>

              {/* Istilah Penting */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  {draft.panduan.topic3.termsTitle}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {draft.panduan.topic3.terms.map((term, tIdx) => (
                    <div
                      key={tIdx}
                      className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-xl p-4 space-y-2.5"
                    >
                      <div>
                        <label htmlFor={`t3-term-title-${tIdx}`} className={labelClass}>
                          Istilah {tIdx + 1}
                        </label>
                        <input
                          id={`t3-term-title-${tIdx}`}
                          type="text"
                          value={term.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic3.terms[tIdx].title = e.target.value;
                              return next;
                            })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`t3-term-desc-${tIdx}`} className={labelClass}>
                          Penjelasan
                        </label>
                        <textarea
                          id={`t3-term-desc-${tIdx}`}
                          rows={3}
                          value={term.description}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = cloneData(p);
                              next.panduan.topic3.terms[tIdx].description = e.target.value;
                              return next;
                            })
                          }
                          className={textareaClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 7 Tahap Proses CFA */}
              <section className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#12202B] border-b border-[#DDE3E8] pb-3">
                  {draft.panduan.topic3.stepsTitle}
                </h2>
                <div className="space-y-3">
                  {draft.panduan.topic3.steps.map((step, sIdx) => {
                    const isOpen = openCfaStepIndex === sIdx;
                    return (
                      <div
                        key={step.stepNumber}
                        className="rounded-xl border border-[#DDE3E8] bg-[#F4F6F8] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenCfaStepIndex(isOpen ? null : sIdx)}
                          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left bg-white hover:bg-[#F4F6F8]/70 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-[#0B6E69] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {step.stepNumber}
                            </span>
                            <span className="text-sm font-bold text-[#12202B] truncate">
                              {step.title}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#5B6B78] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div className="p-4 space-y-3 border-t border-[#DDE3E8]">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label htmlFor={`t3-step-title-${sIdx}`} className={labelClass}>
                                  Judul tahap {step.stepNumber}
                                </label>
                                <input
                                  id={`t3-step-title-${sIdx}`}
                                  type="text"
                                  value={step.title}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const next = cloneData(p);
                                      next.panduan.topic3.steps[sIdx].title = e.target.value;
                                      return next;
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor={`t3-step-sum-${sIdx}`} className={labelClass}>
                                  Ringkasan
                                </label>
                                <input
                                  id={`t3-step-sum-${sIdx}`}
                                  type="text"
                                  value={step.summary}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const next = cloneData(p);
                                      next.panduan.topic3.steps[sIdx].summary = e.target.value;
                                      return next;
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>
                            {typeof step.paragraph === 'string' && (
                              <div>
                                <label htmlFor={`t3-step-para-${sIdx}`} className={labelClass}>
                                  Penjelasan tahap
                                </label>
                                <textarea
                                  id={`t3-step-para-${sIdx}`}
                                  rows={2}
                                  value={step.paragraph}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const next = cloneData(p);
                                      next.panduan.topic3.steps[sIdx].paragraph = e.target.value;
                                      return next;
                                    })
                                  }
                                  className={textareaClass}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </form>
      </main>
    </div>
  );
};
