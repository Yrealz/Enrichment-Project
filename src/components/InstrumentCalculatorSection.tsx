import React, { useMemo, useRef, useState } from 'react';
import {
  analyzeQuestionnaire,
  AnalysisResult,
  createSampleDichotomousDataset,
  createSampleLikertDataset,
  DichotomousReliabilityMethod,
  generateSampleCsv,
  LikertCorrelationType,
  parseSpreadsheetBuffer,
  parseTabularText,
  QuestionnaireDataset,
  ScaleMode,
  SignificanceAlpha,
  ValidityCriterion,
} from '../utils/psychometrics';
import type { ToolkitTabId } from './InstrumentQualityPage';

export interface QuestionnaireAnalysisState {
  dataset: QuestionnaireDataset;
  scaleMode: ScaleMode;
  alpha: SignificanceAlpha;
  validityCriterion: ValidityCriterion;
  likertCorrelationType: LikertCorrelationType;
  dichotomousReliabilityMethod: DichotomousReliabilityMethod;
  likertReliabilityCutoff: 0.6 | 0.7;
  sourceNote?: string;
}

export function createInitialAnalysisState(): QuestionnaireAnalysisState {
  return {
    dataset: createSampleLikertDataset(),
    scaleMode: 'likert',
    alpha: 0.05,
    validityCriterion: 'r-table',
    likertCorrelationType: 'pearson',
    dichotomousReliabilityMethod: 'kr20',
    likertReliabilityCutoff: 0.7,
    sourceNote: 'Contoh Data Uji Likert (15 responden × 5 butir)',
  };
}

interface InstrumentCalculatorSectionProps {
  pageMode: 'cek-validitas' | 'cek-reliabilitas';
  state: QuestionnaireAnalysisState;
  onChangeState: (
    updater:
      | QuestionnaireAnalysisState
      | ((prev: QuestionnaireAnalysisState) => QuestionnaireAnalysisState)
  ) => void;
  onNavigateTab: (tab: ToolkitTabId) => void;
  activeProjectTitle?: string | null;
  onRecordToProject?: (
    mode: 'cek-validitas' | 'cek-reliabilitas',
    summaryText: string,
    metadata?: Record<string, string | number>
  ) => void;
}

type InputTabMode = 'grid' | 'paste' | 'upload';

function formatDecimal(val: number | null, digits = 3): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return val.toFixed(digits).replace('.', ',');
}

export const InstrumentCalculatorSection: React.FC<InstrumentCalculatorSectionProps> = ({
  pageMode,
  state,
  onChangeState,
  onNavigateTab,
  activeProjectTitle,
  onRecordToProject,
}) => {
  const [inputTab, setInputTab] = useState<InputTabMode>('grid');
  const [pasteBuffer, setPasteBuffer] = useState('');
  const [recordedToast, setRecordedToast] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const analysis: AnalysisResult = useMemo(
    () =>
      analyzeQuestionnaire(state.dataset, {
        scaleMode: state.scaleMode,
        alpha: state.alpha,
        validityCriterion: state.validityCriterion,
        likertCorrelationType: state.likertCorrelationType,
        dichotomousReliabilityMethod: state.dichotomousReliabilityMethod,
        likertReliabilityCutoff: state.likertReliabilityCutoff,
      }),
    [state]
  );

  // Lookup map for highlighting invalid/missing cells directly in the grid
  const cellWarningMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of analysis.cellWarnings) {
      const label =
        w.reason === 'missing'
          ? 'Sel kosong'
          : w.reason === 'non-dichotomous'
          ? 'Hanya boleh 0/1 atau Ya/Tidak'
          : 'Harus berupa angka';
      map.set(`${w.rowIndex}:${w.colIndex}`, label);
    }
    return map;
  }, [analysis.cellWarnings]);

  const handleLoadLikertSample = () => {
    setImportFeedback(null);
    onChangeState((prev) => ({
      ...prev,
      dataset: createSampleLikertDataset(),
      scaleMode: 'likert',
      sourceNote: 'Contoh Data Uji Likert (15 responden × 5 butir)',
    }));
  };

  const handleLoadDichotomousSample = () => {
    setImportFeedback(null);
    onChangeState((prev) => ({
      ...prev,
      dataset: createSampleDichotomousDataset(),
      scaleMode: 'dichotomous',
      sourceNote: 'Contoh Data Uji Dikotomi 1/0 (15 responden × 6 butir)',
    }));
  };

  const handleResetEmpty = () => {
    setImportFeedback(null);
    const defaultCols = 4;
    const defaultRows = 5;
    onChangeState((prev) => ({
      ...prev,
      dataset: {
        itemLabels: Array.from({ length: defaultCols }, (_, i) => `P${i + 1}`),
        respondentLabels: Array.from({ length: defaultRows }, (_, i) => `R${i + 1}`),
        matrix: Array.from({ length: defaultRows }, () =>
          Array.from({ length: defaultCols }, () => '')
        ),
      },
      sourceNote: 'Tabel kosong siap diisi',
    }));
    setInputTab('grid');
  };

  const handleDownloadTemplate = () => {
    const csv = generateSampleCsv(state.scaleMode);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      state.scaleMode === 'dichotomous'
        ? 'template-uji-dikotomi-surveikit.csv'
        : 'template-uji-likert-surveikit.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUpdateCell = (rowIndex: number, colIndex: number, value: string) => {
    onChangeState((prev) => {
      const nextMatrix = prev.dataset.matrix.map((row, r) =>
        r === rowIndex ? row.map((cell, c) => (c === colIndex ? value : cell)) : row
      );
      return {
        ...prev,
        dataset: {
          ...prev.dataset,
          matrix: nextMatrix,
        },
        sourceNote: 'Input manual tabel browser',
      };
    });
  };

  const handleToggleDichotomousCell = (rowIndex: number, colIndex: number) => {
    const current = (state.dataset.matrix[rowIndex]?.[colIndex] ?? '').trim();
    const nextVal = current === '1' ? '0' : '1';
    handleUpdateCell(rowIndex, colIndex, nextVal);
  };

  const handleUpdateItemLabel = (colIndex: number, value: string) => {
    onChangeState((prev) => ({
      ...prev,
      dataset: {
        ...prev.dataset,
        itemLabels: prev.dataset.itemLabels.map((lbl, idx) =>
          idx === colIndex ? value : lbl
        ),
      },
    }));
  };

  const handleAddRespondent = () => {
    onChangeState((prev) => {
      const nextIndex = prev.dataset.respondentLabels.length + 1;
      const colCount = prev.dataset.itemLabels.length;
      return {
        ...prev,
        dataset: {
          ...prev.dataset,
          respondentLabels: [...prev.dataset.respondentLabels, `R${nextIndex}`],
          matrix: [...prev.dataset.matrix, Array.from({ length: colCount }, () => '')],
        },
      };
    });
  };

  const handleRemoveRespondent = (rowIndex: number) => {
    if (state.dataset.matrix.length <= 1) return;
    onChangeState((prev) => ({
      ...prev,
      dataset: {
        ...prev.dataset,
        respondentLabels: prev.dataset.respondentLabels.filter((_, idx) => idx !== rowIndex),
        matrix: prev.dataset.matrix.filter((_, idx) => idx !== rowIndex),
      },
    }));
  };

  const handleAddItem = () => {
    onChangeState((prev) => {
      const nextIndex = prev.dataset.itemLabels.length + 1;
      return {
        ...prev,
        dataset: {
          ...prev.dataset,
          itemLabels: [...prev.dataset.itemLabels, `P${nextIndex}`],
          matrix: prev.dataset.matrix.map((row) => [...row, '']),
        },
      };
    });
  };

  const handleRemoveItem = (colIndex: number) => {
    if (state.dataset.itemLabels.length <= 2) return;
    onChangeState((prev) => ({
      ...prev,
      dataset: {
        ...prev.dataset,
        itemLabels: prev.dataset.itemLabels.filter((_, idx) => idx !== colIndex),
        matrix: prev.dataset.matrix.map((row) => row.filter((_, idx) => idx !== colIndex)),
      },
    }));
  };

  const handleApplyPaste = () => {
    const trimmed = pasteBuffer.trim();
    if (!trimmed) {
      setImportFeedback({
        type: 'error',
        message: 'Tempel terlebih dahulu data baris dari Excel atau Google Sheets sebelum menerapkan.',
      });
      return;
    }
    const parsed = parseTabularText(trimmed);
    if (parsed.matrix.length === 0 || parsed.itemLabels.length < 2) {
      setImportFeedback({
        type: 'error',
        message: 'Format data belum terbaca minimal 2 kolom item. Pastikan tiap kolom dipisah Tab, titik koma (;), atau koma (,).',
      });
      return;
    }
    onChangeState((prev) => ({
      ...prev,
      dataset: parsed,
      sourceNote: `Data tempel (${parsed.respondentLabels.length} responden × ${parsed.itemLabels.length} butir)`,
    }));
    setImportFeedback({
      type: 'success',
      message: `Berhasil memuat ${parsed.respondentLabels.length} responden dan ${parsed.itemLabels.length} butir item dari teks tempel.`,
    });
    setInputTab('grid');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);

    try {
      const lowerName = file.name.toLowerCase();
      let parsed: QuestionnaireDataset;
      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        parsed = parseSpreadsheetBuffer(buffer);
      } else {
        const text = await file.text();
        parsed = parseTabularText(text);
      }

      if (parsed.matrix.length === 0 || parsed.itemLabels.length < 2) {
        setImportFeedback({
          type: 'error',
          message: `File "${file.name}" tidak memiliki minimal 2 kolom item atau datanya masih kosong.`,
        });
        return;
      }

      onChangeState((prev) => ({
        ...prev,
        dataset: parsed,
        sourceNote: `File: ${file.name} (${parsed.respondentLabels.length} × ${parsed.itemLabels.length})`,
      }));
      setImportFeedback({
        type: 'success',
        message: `File "${file.name}" berhasil dimuat (${parsed.respondentLabels.length} responden × ${parsed.itemLabels.length} butir).`,
      });
      setInputTab('grid');
    } catch {
      setImportFeedback({
        type: 'error',
        message: `Gagal membaca file "${file.name}". Pastikan file berformat .csv, .tsv, .xlsx, atau .xls yang valid.`,
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDropInvalidItems = () => {
    if (!analysis.canCompute) return;
    const validCols = analysis.itemResults
      .filter((item) => item.status === 'valid')
      .map((item) => item.colIndex);

    if (validCols.length < 2) return;

    onChangeState((prev) => ({
      ...prev,
      dataset: {
        itemLabels: validCols.map((idx) => prev.dataset.itemLabels[idx]),
        respondentLabels: prev.dataset.respondentLabels,
        matrix: prev.dataset.matrix.map((row) => validCols.map((idx) => row[idx] ?? '')),
      },
      sourceNote: `Data tersaring (${validCols.length} butir valid dipertahankan)`,
    }));
  };

  const removableBadItemsCount = analysis.invalidItemCount + analysis.errorItemCount;
  const canDropInvalidItems =
    analysis.canCompute && removableBadItemsCount > 0 && analysis.validItemCount >= 2;

  const isValidityView = pageMode === 'cek-validitas';

  const reliabilityBadgeClasses =
    analysis.reliability.status === 'reliable'
      ? 'bg-[#E6F4EA] text-[#1B5E34] border-[#1B5E34]/25'
      : analysis.reliability.status === 'borderline'
      ? 'bg-amber-50 text-amber-800 border-amber-300'
      : 'bg-[#FCEBE3] text-[#8A3B12] border-[#8A3B12]/25';

  return (
    <section
      id="kalkulator-instrumen-anchor"
      aria-labelledby="heading-kalkulator-instrumen"
      className="mt-14 pt-10 border-t border-[#DDE3E8] space-y-7"
    >
      {/* Top Section Header + Sync Status & Sample Loaders */}
      <div className="bg-white border border-[#DDE3E8] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="space-y-4">
          <div className="space-y-2.5 min-w-0">
            <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 max-w-full text-xs font-bold text-[#0B6E69] bg-[#E3F2F1] px-3 py-1.5 rounded-lg border border-[#0B6E69]/15">
              <span className="material-symbols-outlined text-[16px] shrink-0">sync</span>
              <span className="min-w-0">
                Data tersinkronisasi antara Cek validitas &amp; Cek reliabilitas ·{' '}
                <strong className="tabular-nums whitespace-nowrap">
                  {state.dataset.respondentLabels.length} responden ×{' '}
                  {state.dataset.itemLabels.length} butir
                </strong>
              </span>
            </div>
            <h2
              id="heading-kalkulator-instrumen"
              className="text-[22px] md:text-[26px] font-bold text-[#12202B] tracking-tight"
            >
              {isValidityView
                ? 'Coba Hitung Data Kuesioner (Uji Validitas)'
                : 'Coba Hitung Data Kuesioner (Uji Reliabilitas)'}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#5B6B78] leading-relaxed max-w-[72ch]">
              {isValidityView
                ? 'Masukkan skor jawaban responden untuk menghitung korelasi tiap butir (Pearson Product Moment / Corrected Item-Total atau Point Biserial) dan membandingkannya dengan r tabel.'
                : 'Gunakan data kuesioner yang sama untuk menghitung konsistensi internal instrumen menggunakan Cronbach’s Alpha (Likert) atau KR-20 / KR-21 (Dikotomi).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadLikertSample}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E3F2F1] hover:bg-[#d2eae8] text-[#0B6E69] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#0B6E69]/20"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">dataset</span>
              <span>Contoh Likert (15×5)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadDichotomousSample}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#e8edf2] text-[#12202B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#DDE3E8]"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">toggle_on</span>
              <span>Contoh Dikotomi 1/0 (15×6)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4F6F8] text-[#12202B] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#DDE3E8]"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">download</span>
              <span>Template CSV</span>
            </button>
            <button
              type="button"
              onClick={handleResetEmpty}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#FCEBE3]/50 text-[#5B6B78] hover:text-[#8A3B12] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#DDE3E8]"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">delete_sweep</span>
              <span>Kosongkan</span>
            </button>
            {onRecordToProject && analysis.canCompute && (
              <button
                type="button"
                onClick={() => {
                  const summary = isValidityView
                    ? `Uji validitas (${state.scaleMode === 'dichotomous' ? 'Point Biserial' : 'Pearson'}): ${analysis.validItemCount}/${analysis.itemCount} butir valid pada α = ${state.alpha} (N = ${analysis.validRespondentsUsed}).`
                    : `Uji reliabilitas (${analysis.reliability.methodLabel}): skor = ${formatDecimal(analysis.reliability.score, 3)} (${analysis.reliability.tierLabel}) pada N = ${analysis.validRespondentsUsed}.`;
                  onRecordToProject(pageMode, summary, {
                    responden: analysis.validRespondentsUsed,
                    butir: analysis.itemCount,
                    valid: analysis.validItemCount,
                  });
                  setRecordedToast(true);
                  setTimeout(() => setRecordedToast(false), 2500);
                }}
                title={
                  activeProjectTitle
                    ? `Catat hasil uji ini ke log aktivitas proyek "${activeProjectTitle}"`
                    : 'Catat hasil uji ke riwayat proyek'
                }
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">
                  {recordedToast ? 'check_circle' : 'bookmark_add'}
                </span>
                <span>{recordedToast ? 'Tercatat di Riwayat!' : 'Catat ke Riwayat Proyek'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Configuration Bar */}
        <div className="pt-4 border-t border-[#DDE3E8] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Scale Mode */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
              1. Tipe Skala Data
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-[#F4F6F8] p-1 rounded-xl border border-[#DDE3E8]">
              <button
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({ ...prev, scaleMode: 'likert' }))
                }
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  state.scaleMode === 'likert'
                    ? 'bg-white text-[#0B6E69] shadow-xs border border-[#0B6E69]/20'
                    : 'text-[#5B6B78] hover:text-[#12202B]'
                }`}
              >
                Likert / Interval
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({ ...prev, scaleMode: 'dichotomous' }))
                }
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  state.scaleMode === 'dichotomous'
                    ? 'bg-white text-[#0B6E69] shadow-xs border border-[#0B6E69]/20'
                    : 'text-[#5B6B78] hover:text-[#12202B]'
                }`}
              >
                Dikotomi (1 / 0)
              </button>
            </div>
          </div>

          {/* Alpha Significance */}
          <div className="space-y-1.5">
            <label
              htmlFor="select-alpha-sig"
              className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]"
            >
              2. Taraf Signifikansi (α)
            </label>
            <select
              id="select-alpha-sig"
              value={state.alpha}
              onChange={(e) =>
                onChangeState((prev) => ({
                  ...prev,
                  alpha: Number(e.target.value) as SignificanceAlpha,
                }))
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#DDE3E8] text-sm font-semibold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
            >
              <option value={0.05}>α = 0,05 (5% · Standar Sosial)</option>
              <option value={0.01}>α = 0,01 (1% · Ketat)</option>
              <option value={0.1}>α = 0,10 (10% · Eksploratif)</option>
            </select>
          </div>

          {/* Validity Criterion */}
          <div className="space-y-1.5">
            <label
              htmlFor="select-validity-rule"
              className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]"
            >
              3. Kriteria Validitas Butir
            </label>
            <select
              id="select-validity-rule"
              value={state.validityCriterion}
              onChange={(e) =>
                onChangeState((prev) => ({
                  ...prev,
                  validityCriterion: e.target.value as ValidityCriterion,
                }))
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#DDE3E8] text-sm font-semibold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
            >
              <option value="r-table">r hitung &gt; r tabel (df = N - 2)</option>
              <option value="fixed-0.30">Batas praktis r &gt; 0,30</option>
            </select>
          </div>

          {/* Contextual 4th Setting */}
          <div className="space-y-1.5">
            {state.scaleMode === 'likert' ? (
              isValidityView ? (
                <>
                  <label
                    htmlFor="select-likert-corr"
                    className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]"
                  >
                    4. Metode Korelasi Likert
                  </label>
                  <select
                    id="select-likert-corr"
                    value={state.likertCorrelationType}
                    onChange={(e) =>
                      onChangeState((prev) => ({
                        ...prev,
                        likertCorrelationType: e.target.value as LikertCorrelationType,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#DDE3E8] text-sm font-semibold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                  >
                    <option value="pearson">Pearson Product Moment (r_xy)</option>
                    <option value="corrected-item-total">
                      Corrected Item-Total (r_i(T-i))
                    </option>
                  </select>
                </>
              ) : (
                <>
                  <label
                    htmlFor="select-alpha-cutoff"
                    className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]"
                  >
                    4. Batas Reliabel Alpha
                  </label>
                  <select
                    id="select-alpha-cutoff"
                    value={state.likertReliabilityCutoff}
                    onChange={(e) =>
                      onChangeState((prev) => ({
                        ...prev,
                        likertReliabilityCutoff: Number(e.target.value) as 0.6 | 0.7,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#DDE3E8] text-sm font-semibold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                  >
                    <option value={0.7}>α &gt; 0,70 (Cukup / Standar)</option>
                    <option value={0.6}>α &gt; 0,60 (Batas Riset Sosial)</option>
                  </select>
                </>
              )
            ) : (
              <>
                <label
                  htmlFor="select-kr-method"
                  className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]"
                >
                  4. Rumus Kuder-Richardson
                </label>
                <select
                  id="select-kr-method"
                  value={state.dichotomousReliabilityMethod}
                  onChange={(e) =>
                    onChangeState((prev) => ({
                      ...prev,
                      dichotomousReliabilityMethod: e.target
                        .value as DichotomousReliabilityMethod,
                    }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#DDE3E8] text-sm font-semibold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                >
                  <option value="kr20">KR-20 (Tingkat kesulitan beragam)</option>
                  <option value="kr21">KR-21 (Asumsi kesulitan sama)</option>
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Data Input Panel (3 Input Modes) */}
      <div className="bg-white border border-[#DDE3E8] rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#F4F6F8]/70 border-b border-[#DDE3E8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Metode input data responden">
            <button
              type="button"
              role="tab"
              aria-selected={inputTab === 'grid'}
              onClick={() => setInputTab('grid')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                inputTab === 'grid'
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'bg-white text-[#5B6B78] hover:text-[#12202B] border border-[#DDE3E8]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">table_chart</span>
              <span>Tabel Grid Langsung</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputTab === 'paste'}
              onClick={() => setInputTab('paste')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                inputTab === 'paste'
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'bg-white text-[#5B6B78] hover:text-[#12202B] border border-[#DDE3E8]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">content_paste</span>
              <span>Tempel Excel / Sheets</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputTab === 'upload'}
              onClick={() => setInputTab('upload')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                inputTab === 'upload'
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'bg-white text-[#5B6B78] hover:text-[#12202B] border border-[#DDE3E8]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              <span>Upload CSV / Excel</span>
            </button>
          </div>

          {state.sourceNote && (
            <span className="text-xs font-medium text-[#5B6B78]">
              Sumber: <strong className="text-[#12202B]">{state.sourceNote}</strong>
            </span>
          )}
        </div>

        {importFeedback && (
          <div
            role="status"
            className={`mx-5 mt-4 p-3.5 rounded-xl border text-sm font-medium flex items-start gap-2.5 ${
              importFeedback.type === 'success'
                ? 'bg-[#E6F4EA] border-[#1B5E34]/20 text-[#1B5E34]'
                : 'bg-[#FCEBE3] border-[#8A3B12]/20 text-[#8A3B12]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
              {importFeedback.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{importFeedback.message}</span>
          </div>
        )}

        {/* TAB 1: Direct Editable Grid */}
        {inputTab === 'grid' && (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6B78]">
              <span>
                {state.scaleMode === 'likert'
                  ? 'Isi skor numerik per butir (misal 1–5 atau kode STS/TS/N/S/ST). Baris = responden, kolom = butir.'
                  : 'Isi 1 (Ya/Benar) atau 0 (Tidak/Salah). Klik tombol 0/1 pada sel atau ketik langsung.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#E3F2F1] hover:bg-[#d3eae8] text-[#0B6E69] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>Tambah Butir</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddRespondent}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#F4F6F8] hover:bg-[#e8edf2] text-[#12202B] text-xs font-bold inline-flex items-center gap-1 border border-[#DDE3E8] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">person_add</span>
                  <span>Tambah Responden</span>
                </button>
              </div>
            </div>

            <div className="border border-[#DDE3E8] rounded-xl overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-[#F4F6F8] border-b border-[#DDE3E8]">
                  <tr>
                    <th className="px-3 py-2.5 text-left text-xs font-bold text-[#5B6B78] uppercase tracking-wider w-[76px] sticky left-0 bg-[#F4F6F8] z-20 border-r border-[#DDE3E8]">
                      Resp.
                    </th>
                    {state.dataset.itemLabels.map((label, colIdx) => (
                      <th
                        key={colIdx}
                        className="px-2 py-2 text-left min-w-[104px] border-r border-[#DDE3E8]/70"
                      >
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            aria-label={`Nama butir ${colIdx + 1}`}
                            value={label}
                            onChange={(e) => handleUpdateItemLabel(colIdx, e.target.value)}
                            className="w-full px-2 py-1 rounded-md bg-white border border-[#DDE3E8] text-xs font-bold text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
                          />
                          {state.dataset.itemLabels.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(colIdx)}
                              title={`Hapus kolom ${label}`}
                              aria-label={`Hapus kolom ${label}`}
                              className="w-6 h-6 rounded-md text-[#5B6B78] hover:text-[#8A3B12] hover:bg-[#FCEBE3] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">close</span>
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="px-3 py-2.5 text-right text-xs font-bold text-[#0B6E69] uppercase tracking-wider min-w-[82px] bg-[#E3F2F1]/50 border-r border-[#DDE3E8]/70">
                      Total (Y)
                    </th>
                    <th className="px-2 py-2.5 text-center text-xs font-bold text-[#5B6B78] w-[44px]">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE3E8]">
                  {state.dataset.matrix.map((row, rowIdx) => {
                    const isExcluded = analysis.excludedRowIndices.includes(rowIdx);
                    const rowNums = row.map((v) => {
                      const trimmed = (v ?? '').trim().toLowerCase();
                      if (!trimmed) return NaN;
                      if (state.scaleMode === 'dichotomous') {
                        if (['1', 'ya', 'benar', 'yes', 'true'].includes(trimmed)) return 1;
                        if (['0', 'tidak', 'salah', 'no', 'false'].includes(trimmed)) return 0;
                        return NaN;
                      }
                      const mapLikert: Record<string, number> = {
                        sts: 1,
                        ts: 2,
                        n: 3,
                        s: 4,
                        st: 5,
                        ss: 5,
                      };
                      if (trimmed in mapLikert) return mapLikert[trimmed];
                      return Number(trimmed.replace(',', '.'));
                    });
                    const rowComplete = rowNums.every((n) => Number.isFinite(n));
                    const rowSum = rowComplete
                      ? rowNums.reduce((acc, val) => acc + val, 0)
                      : null;

                    return (
                      <tr
                        key={rowIdx}
                        className={isExcluded ? 'bg-[#FCEBE3]/25' : 'hover:bg-[#F4F6F8]/50'}
                      >
                        <td className="px-3 py-1.5 font-mono text-xs font-bold text-[#5B6B78] sticky left-0 bg-white border-r border-[#DDE3E8]">
                          {state.dataset.respondentLabels[rowIdx] || `R${rowIdx + 1}`}
                        </td>
                        {state.dataset.itemLabels.map((_, colIdx) => {
                          const cellVal = row[colIdx] ?? '';
                          const warnReason = cellWarningMap.get(`${rowIdx}:${colIdx}`);
                          return (
                            <td
                              key={colIdx}
                              className="px-2 py-1.5 border-r border-[#DDE3E8]/60"
                            >
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Skor ${
                                    state.dataset.respondentLabels[rowIdx] || `R${rowIdx + 1}`
                                  } ${state.dataset.itemLabels[colIdx] || `P${colIdx + 1}`}`}
                                  title={warnReason || undefined}
                                  value={cellVal}
                                  onChange={(e) =>
                                    handleUpdateCell(rowIdx, colIdx, e.target.value)
                                  }
                                  placeholder={state.scaleMode === 'dichotomous' ? '0/1' : '1–5'}
                                  className={`w-full min-h-[34px] px-2 py-1 rounded-lg text-center font-mono text-sm tabular-nums focus:outline-none focus:ring-2 ${
                                    warnReason
                                      ? 'bg-[#FCEBE3]/60 border border-[#8A3B12]/50 text-[#8A3B12] focus:ring-[#8A3B12]'
                                      : 'bg-white border border-[#DDE3E8] text-[#12202B] focus:ring-[#0B6E69]'
                                  }`}
                                />
                                {state.scaleMode === 'dichotomous' && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleDichotomousCell(rowIdx, colIdx)}
                                    title="Klik untuk ubah cepat 0 ↔ 1"
                                    className={`w-7 h-[34px] rounded-lg text-xs font-mono font-bold shrink-0 border transition-colors cursor-pointer ${
                                      cellVal.trim() === '1'
                                        ? 'bg-[#E3F2F1] text-[#0B6E69] border-[#0B6E69]/30'
                                        : 'bg-[#F4F6F8] text-[#5B6B78] border-[#DDE3E8]'
                                    }`}
                                  >
                                    {cellVal.trim() === '1' ? '1' : '0'}
                                  </button>
                                )}
                              </div>
                            </td>
                          );
                        })}
                        <td className="px-3 py-1.5 text-right font-mono text-sm font-bold tabular-nums text-[#0B6E69] bg-[#E3F2F1]/25 border-r border-[#DDE3E8]/60">
                          {rowSum !== null ? rowSum : '—'}
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <button
                            type="button"
                            disabled={state.dataset.matrix.length <= 1}
                            onClick={() => handleRemoveRespondent(rowIdx)}
                            title="Hapus baris responden"
                            aria-label={`Hapus ${
                              state.dataset.respondentLabels[rowIdx] || `R${rowIdx + 1}`
                            }`}
                            className="w-8 h-8 rounded-lg text-[#5B6B78] hover:text-[#8A3B12] hover:bg-[#FCEBE3] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span className="material-symbols-outlined text-[17px]">delete</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Paste from Excel / Google Sheets */}
        {inputTab === 'paste' && (
          <div className="p-5 space-y-4">
            <div className="bg-[#E3F2F1]/60 border border-[#0B6E69]/15 rounded-xl p-3.5 text-xs sm:text-sm text-[#12202B] leading-relaxed">
              Blok sel angka responden di <strong>Excel, Google Sheets, atau SPSS</strong>, tekan{' '}
              <kbd className="px-1.5 py-0.5 bg-white border border-[#DDE3E8] rounded font-mono text-xs">
                Ctrl+C
              </kbd>{' '}
              lalu tempel di kotak di bawah. Pemisah Tab, koma (<code>,</code>), atau titik koma (
              <code>;</code>) terdeteksi otomatis.
            </div>
            <textarea
              rows={8}
              value={pasteBuffer}
              onChange={(e) => setPasteBuffer(e.target.value)}
              placeholder={
                'Responden\tP1\tP2\tP3\tP4\nR1\t5\t4\t5\t4\nR2\t4\t4\t3\t4\nR3\t3\t2\t3\t3'
              }
              className="w-full p-3.5 rounded-xl border border-[#DDE3E8] bg-[#F4F6F8]/40 font-mono text-xs sm:text-sm text-[#12202B] focus:outline-none focus:ring-2 focus:ring-[#0B6E69]"
            />
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPasteBuffer('')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE3E8] text-sm font-semibold text-[#5B6B78] hover:text-[#12202B] cursor-pointer"
              >
                Bersihkan Teks
              </button>
              <button
                type="button"
                onClick={handleApplyPaste}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B6E69] hover:bg-[#095955] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Terapkan Data Tempel</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: Upload CSV / Excel */}
        {inputTab === 'upload' && (
          <div className="p-5 space-y-4">
            <div className="border-2 border-dashed border-[#0B6E69]/35 bg-[#E3F2F1]/30 rounded-2xl p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[26px]">upload_file</span>
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-[#12202B]">
                  Pilih file CSV atau Excel (.xlsx / .xls)
                </p>
                <p className="text-xs sm:text-sm text-[#5B6B78]">
                  Baris pertama dapat berisi header nama item (misal P1, P2, ...). Kolom ID responden di paling kiri akan otomatis dikenali.
                </p>
              </div>
              <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                <label className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B6E69] hover:bg-[#095955] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors">
                  <span className="material-symbols-outlined text-[18px]">folder_open</span>
                  <span>Pilih File dari Perangkat</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls,.tsv,.txt"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#DDE3E8] hover:bg-[#F4F6F8] text-sm font-semibold text-[#12202B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  <span>Unduh Template CSV</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Diagnostic Warnings / Blocking Errors */}
      {analysis.blockingError && (
        <div
          role="alert"
          className="bg-[#FCEBE3] border border-[#8A3B12]/30 rounded-2xl p-5 flex items-start gap-3.5 text-[#8A3B12]"
        >
          <span className="material-symbols-outlined text-[24px] shrink-0 mt-0.5">warning</span>
          <div className="space-y-1">
            <h3 className="text-base font-bold">Data belum dapat dihitung</h3>
            <p className="text-sm leading-relaxed">{analysis.blockingError}</p>
          </div>
        </div>
      )}

      {analysis.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-2 text-amber-950">
          <div className="flex items-center gap-2 font-bold text-sm">
            <span className="material-symbols-outlined text-[20px] text-amber-700">info</span>
            <span>Catatan Kualitas Data Responden</span>
          </div>
          <ul className="space-y-1 text-xs sm:text-sm list-disc pl-5">
            {analysis.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
          {analysis.cellWarnings.length > 0 && (
            <p className="text-xs text-amber-900 pt-1">
              Sel bermasalah pertama:{' '}
              {analysis.cellWarnings
                .slice(0, 6)
                .map((cw) => `${cw.respondentLabel} · ${cw.itemLabel}`)
                .join(', ')}
              {analysis.cellWarnings.length > 6
                ? ` (+${analysis.cellWarnings.length - 6} sel lainnya)`
                : ''}
            </p>
          )}
        </div>
      )}

      {/* RESULTS AREA */}
      {analysis.canCompute && (
        <div className="space-y-7">
          {isValidityView ? (
            <>
              {/* VALIDITY KPI STRIP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
                <div className="bg-white border border-[#DDE3E8] rounded-xl p-4 shadow-xs h-full flex flex-col justify-between">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                    Responden Valid (N)
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#12202B] font-mono tabular-nums">
                      {analysis.validRespondentsUsed}
                    </span>
                    <span className="text-xs text-[#5B6B78] font-mono">
                      df = {analysis.df}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#DDE3E8] rounded-xl p-4 shadow-xs h-full flex flex-col justify-between">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                    {state.validityCriterion === 'r-table'
                      ? `r tabel (α = ${String(state.alpha).replace('.', ',')})`
                      : 'Batas Praktis (r min)'}
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#0B6E69] font-mono tabular-nums">
                      {state.validityCriterion === 'r-table'
                        ? formatDecimal(analysis.rTable, 3)
                        : '0,300'}
                    </span>
                    <span className="text-xs text-[#5B6B78]">2 sisi</span>
                  </div>
                </div>

                <div className="bg-white border border-[#DDE3E8] rounded-xl p-4 shadow-xs h-full flex flex-col justify-between">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                    Ringkasan Butir
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#1B5E34] font-mono tabular-nums">
                      {analysis.validItemCount}/{analysis.itemCount}
                    </span>
                    <span className="text-xs font-semibold text-[#5B6B78]">butir valid</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab('cek-reliabilitas')}
                  className="bg-[#E3F2F1]/70 hover:bg-[#E3F2F1] border border-[#0B6E69]/25 rounded-xl p-4 text-left transition-colors cursor-pointer group h-full flex flex-col justify-between"
                >
                  <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[#0B6E69] w-full">
                    <span className="truncate">{analysis.reliability.methodLabel}</span>
                    <span className="material-symbols-outlined text-[16px] shrink-0 group-hover:translate-x-0.5 transition-transform">
                      arrow_forward
                    </span>
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#12202B] font-mono tabular-nums">
                      {formatDecimal(analysis.reliability.score, 3)}
                    </span>
                    <span className="text-xs font-bold text-[#0B6E69]">
                      {analysis.reliability.tierLabel}
                    </span>
                  </div>
                </button>
              </div>

              {/* VALIDITY TABLE */}
              <div className="bg-white border border-[#DDE3E8] rounded-2xl overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#DDE3E8] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#12202B]">
                      Hasil Uji Validitas per Butir Item
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5B6B78]">
                      {state.scaleMode === 'dichotomous'
                        ? 'Menggunakan Korelasi Point Biserial (r_pbi) dibandingkan dengan nilai batas.'
                        : state.likertCorrelationType === 'corrected-item-total'
                        ? 'Menggunakan Corrected Item-Total Correlation (r_i(T-i)) untuk menghindari bias skor item terhadap total.'
                        : 'Menggunakan Korelasi Pearson Product Moment (r_xy) antara skor item dan skor total.'}
                    </p>
                  </div>
                  {canDropInvalidItems && (
                    <button
                      type="button"
                      onClick={handleDropInvalidItems}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FCEBE3] hover:bg-[#f9dcd0] text-[#8A3B12] text-xs font-bold inline-flex items-center gap-1.5 border border-[#8A3B12]/25 cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">filter_alt</span>
                      <span>
                        Keluarkan {removableBadItemsCount} Butir Tidak Valid &amp; Hitung Ulang
                      </span>
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead className="bg-[#F4F6F8] border-b border-[#DDE3E8]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Butir Item
                        </th>
                        {state.scaleMode === 'dichotomous' ? (
                          <>
                            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              Proporsi (p / q)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              M_p (Grup 1)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              r_pbi (Hitung)
                            </th>
                          </>
                        ) : (
                          <>
                            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              Pearson (r_xy)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                              Corrected (r_i(T-i))
                            </th>
                          </>
                        )}
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Batas Uji
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Tindak Lanjut
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDE3E8]">
                      {analysis.itemResults.map((item) => {
                        const statusChip =
                          item.status === 'valid'
                            ? {
                                label: 'Valid',
                                cls: 'bg-[#E6F4EA] text-[#1B5E34] border-[#1B5E34]/25',
                                advice: 'Pertahankan butir pertanyaan ini.',
                              }
                            : item.status === 'error'
                            ? {
                                label: 'Bermasalah',
                                cls: 'bg-amber-50 text-amber-800 border-amber-300',
                                advice: item.issue || 'Varians nol; ganti kalimat agar lebih diskriminatif.',
                              }
                            : {
                                label: 'Tidak Valid',
                                cls: 'bg-[#FCEBE3] text-[#8A3B12] border-[#8A3B12]/25',
                                advice:
                                  (item.activeCorrelation ?? 0) < 0
                                    ? 'Korelasi negatif: periksa apakah item berbalik arah atau revisi/gugurkan.'
                                    : 'Korelasi di bawah batas: perjelas redaksi atau keluarkan butir.',
                              };

                        return (
                          <tr key={item.colIndex} className="hover:bg-[#F4F6F8]/50">
                            <td className="px-4 py-3 font-bold text-[#12202B] whitespace-nowrap">
                              {item.itemLabel}
                            </td>
                            {state.scaleMode === 'dichotomous' ? (
                              <>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B78]">
                                  {item.pProp !== undefined && item.qProp !== undefined
                                    ? `${formatDecimal(item.pProp, 2)} / ${formatDecimal(
                                        item.qProp,
                                        2
                                      )}`
                                    : '—'}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B78]">
                                  {formatDecimal(item.mpMean ?? null, 2)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#12202B]">
                                  {formatDecimal(item.pointBiserialR, 3)}
                                </td>
                              </>
                            ) : (
                              <>
                                <td
                                  className={`px-4 py-3 text-right font-mono tabular-nums ${
                                    state.likertCorrelationType === 'pearson'
                                      ? 'font-bold text-[#12202B]'
                                      : 'text-[#5B6B78]'
                                  }`}
                                >
                                  {formatDecimal(item.pearsonR, 3)}
                                </td>
                                <td
                                  className={`px-4 py-3 text-right font-mono tabular-nums ${
                                    state.likertCorrelationType === 'corrected-item-total'
                                      ? 'font-bold text-[#12202B]'
                                      : 'text-[#5B6B78]'
                                  }`}
                                >
                                  {formatDecimal(item.correctedItemTotalR, 3)}
                                </td>
                              </>
                            )}
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B78]">
                              {formatDecimal(item.thresholdUsed, 3)}
                            </td>
                            <td className="px-4 py-3 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${statusChip.cls}`}
                              >
                                {statusChip.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs sm:text-sm text-[#5B6B78] min-w-[210px]">
                              {statusChip.advice}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer Cross-Tab Action */}
                <div className="px-5 py-4 bg-[#F4F6F8]/70 border-t border-[#DDE3E8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#5B6B78]">
                    {analysis.invalidItemCount + analysis.errorItemCount === 0
                      ? 'Seluruh butir dinyatakan valid. Lanjutkan ke uji reliabilitas untuk memastikan konsistensi keseluruhan kuesioner.'
                      : `Terdapat ${
                          analysis.invalidItemCount + analysis.errorItemCount
                        } butir yang tidak valid/bermasalah. Anda dapat mengeluarkannya lalu melihat dampaknya pada reliabilitas.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('cek-reliabilitas')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B6E69] hover:bg-[#095955] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>Lanjut ke Cek reliabilitas</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* RELIABILITY HERO RESULT CARD */}
              <div className="bg-white border border-[#DDE3E8] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E69]">
                      Hasil Pengujian Konsistensi Internal
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#12202B]">
                      {analysis.reliability.methodLabel}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-bold border ${reliabilityBadgeClasses}`}
                      >
                        {analysis.reliability.status === 'reliable'
                          ? 'Reliabel'
                          : analysis.reliability.status === 'borderline'
                          ? 'Agak Rendah'
                          : 'Perlu Revisi'}
                      </span>
                      <span className="text-sm font-semibold text-[#5B6B78]">
                        Tingkat: <strong className="text-[#12202B]">{analysis.reliability.tierLabel}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#F4F6F8] border border-[#DDE3E8] rounded-2xl px-6 py-4 text-center md:text-right shrink-0">
                    <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                      Koefisien Reliabilitas
                    </span>
                    <span className="block text-3xl sm:text-4xl font-extrabold font-mono tabular-nums text-[#0B6E69] mt-0.5">
                      {formatDecimal(analysis.reliability.score, 3)}
                    </span>
                  </div>
                </div>

                {/* Formula Components Breakdown */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 items-stretch">
                  <div className="bg-[#F4F6F8]/80 border border-[#DDE3E8] rounded-xl p-3.5 h-full flex flex-col justify-between">
                    <span className="block text-xs font-bold text-[#5B6B78]">Jumlah Butir (k)</span>
                    <span className="block text-lg font-extrabold font-mono tabular-nums text-[#12202B] mt-1">
                      {analysis.itemCount}
                    </span>
                  </div>
                  <div className="bg-[#F4F6F8]/80 border border-[#DDE3E8] rounded-xl p-3.5 h-full flex flex-col justify-between">
                    <span className="block text-xs font-bold text-[#5B6B78]">
                      Responden Valid (N)
                    </span>
                    <span className="block text-lg font-extrabold font-mono tabular-nums text-[#12202B] mt-1">
                      {analysis.validRespondentsUsed}
                    </span>
                  </div>
                  <div className="bg-[#F4F6F8]/80 border border-[#DDE3E8] rounded-xl p-3.5 h-full flex flex-col justify-between">
                    <span className="block text-xs font-bold text-[#5B6B78]">
                      {state.scaleMode === 'likert' ? '∑ Varians Item (∑σᵢ²)' : '∑ (p · q)'}
                    </span>
                    <span className="block text-lg font-extrabold font-mono tabular-nums text-[#12202B] mt-1">
                      {formatDecimal(analysis.reliability.sumItemVarianceOrPQ, 3)}
                    </span>
                  </div>
                  <div className="bg-[#F4F6F8]/80 border border-[#DDE3E8] rounded-xl p-3.5 h-full flex flex-col justify-between">
                    <span className="block text-xs font-bold text-[#5B6B78]">
                      Varians Total (σₜ²)
                    </span>
                    <span className="block text-lg font-extrabold font-mono tabular-nums text-[#12202B] mt-1">
                      {formatDecimal(analysis.reliability.totalVariance, 3)}
                    </span>
                  </div>
                </div>

                {/* Dichotomous KR-20 vs KR-21 comparison */}
                {state.scaleMode === 'dichotomous' && (
                  <div className="bg-[#E3F2F1]/50 border border-[#0B6E69]/15 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="font-semibold text-[#12202B]">
                      Perbandingan Dikotomi (Rata-rata skor total X̄ ={' '}
                      <strong className="font-mono">
                        {formatDecimal(analysis.reliability.totalMean, 2)}
                      </strong>
                      ):
                    </span>
                    <div className="flex flex-wrap items-center gap-4 font-mono">
                      <span className="text-[#12202B]">
                        KR-20 ={' '}
                        <strong className="text-[#0B6E69]">
                          {formatDecimal(analysis.reliability.kr20Score, 3)}
                        </strong>
                      </span>
                      <span className="text-[#12202B]">
                        KR-21 ={' '}
                        <strong className="text-[#0B6E69]">
                          {formatDecimal(analysis.reliability.kr21Score, 3)}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Actionable Recommendation Box */}
                <div className="bg-[#E3F2F1] border border-[#0B6E69]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-sm text-[#12202B]">
                    <span className="material-symbols-outlined text-[20px] text-[#0B6E69] shrink-0 mt-0.5">
                      lightbulb
                    </span>
                    <div>
                      <strong className="block text-xs uppercase tracking-wider text-[#0B6E69] mb-0.5">
                        Saran Tindak Lanjut
                      </strong>
                      <p className="leading-relaxed">{analysis.reliability.recommendation}</p>
                    </div>
                  </div>
                  {canDropInvalidItems && (
                    <button
                      type="button"
                      onClick={handleDropInvalidItems}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#FCEBE3] text-[#8A3B12] border border-[#8A3B12]/25 text-xs font-bold shrink-0 cursor-pointer transition-colors"
                    >
                      Keluarkan {removableBadItemsCount} Butir Tidak Valid
                    </button>
                  )}
                </div>
              </div>

              {/* ITEM-LEVEL RELIABILITY DIAGNOSTICS TABLE */}
              <div className="bg-white border border-[#DDE3E8] rounded-2xl overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#DDE3E8] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#12202B]">
                      Pengaruh Tiap Butir terhadap Reliabilitas
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5B6B78]">
                      Lihat kolom “Jika Butir Dihapus” untuk mengetahui apakah menghapus item tertentu akan menaikkan reliabilitas instrumen.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('cek-validitas')}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F6F8] hover:bg-[#E3F2F1] text-[#0B6E69] border border-[#DDE3E8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                    <span>Lihat Detail Uji Validitas</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead className="bg-[#F4F6F8] border-b border-[#DDE3E8]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Butir Item
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          {state.scaleMode === 'dichotomous' ? 'Proporsi (p)' : 'Rata-rata'}
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          {state.scaleMode === 'dichotomous' ? 'p · q' : 'Varians (σᵢ²)'}
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Korelasi Validitas
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          {state.scaleMode === 'likert'
                            ? 'Alpha Jika Dihapus'
                            : `${state.dichotomousReliabilityMethod.toUpperCase()} Jika Dihapus`}
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                          Status Validitas
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDE3E8]">
                      {analysis.itemResults.map((item) => {
                        const baseScore = analysis.reliability.score;
                        const improvesReliability =
                          baseScore !== null &&
                          item.alphaIfDeleted !== null &&
                          item.alphaIfDeleted > baseScore + 0.01;

                        const pqValue =
                          item.pProp !== undefined && item.qProp !== undefined
                            ? item.pProp * item.qProp
                            : null;

                        return (
                          <tr key={item.colIndex} className="hover:bg-[#F4F6F8]/50">
                            <td className="px-4 py-3 font-bold text-[#12202B] whitespace-nowrap">
                              {item.itemLabel}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B78]">
                              {state.scaleMode === 'dichotomous'
                                ? formatDecimal(item.pProp ?? null, 3)
                                : formatDecimal(item.itemMean, 2)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B78]">
                              {state.scaleMode === 'dichotomous'
                                ? formatDecimal(pqValue, 3)
                                : formatDecimal(item.itemVariance, 3)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#12202B]">
                              {formatDecimal(item.activeCorrelation, 3)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {analysis.itemCount <= 2 ? (
                                <span className="text-xs text-[#5B6B78]">Min. 3 item</span>
                              ) : (
                                <span
                                  className={`font-bold ${
                                    improvesReliability ? 'text-[#0B6E69]' : 'text-[#12202B]'
                                  }`}
                                >
                                  {formatDecimal(item.alphaIfDeleted, 3)}
                                  {improvesReliability ? ' (↑ naik)' : ''}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                                  item.status === 'valid'
                                    ? 'bg-[#E6F4EA] text-[#1B5E34] border-[#1B5E34]/25'
                                    : item.status === 'error'
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-[#FCEBE3] text-[#8A3B12] border-[#8A3B12]/25'
                                }`}
                              >
                                {item.status === 'valid'
                                  ? 'Valid'
                                  : item.status === 'error'
                                  ? 'Varians Nol'
                                  : 'Tidak Valid'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
