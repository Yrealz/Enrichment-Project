import React, { useEffect, useState } from 'react';
import { ScreenType, TransitionType } from '../types';
import { ToolkitLayout } from './ToolkitLayout';

import type { ResearchMaterialsData } from '../data/researchMaterials';
import type { QuestionnaireAnalysisState, SampleCalculatorConfig } from '../types/project';

interface KalkulatorTidakDiketahuiScreenProps {
  navigate: (to: ScreenType, transition?: TransitionType) => void;
  topic: string;
  instrumentQuality: ResearchMaterialsData['instrumentQuality'];

  analysisState?: QuestionnaireAnalysisState;

  onChangeAnalysisState?: React.Dispatch<
    React.SetStateAction<QuestionnaireAnalysisState>
  >;

  sampleConfig?: SampleCalculatorConfig;

  onChangeSampleConfig?: (
    config: SampleCalculatorConfig
  ) => void;
}

export const KalkulatorTidakDiketahuiScreen: React.FC<KalkulatorTidakDiketahuiScreenProps> = ({
  navigate,
  topic,
  instrumentQuality,
  analysisState,
  onChangeAnalysisState,
  sampleConfig,
  onChangeSampleConfig,
}) => {
  const currentTopic = topic || 'Pengaruh penggunaan media sosial terhadap prestasi belajar mahasiswa di Jakarta';

  const [confidence, setConfidence] =
    useState<'90' | '95' | '99'>(
      sampleConfig?.confidence ?? '95'
    );

  const [moe, setMoe] = useState<number>(
    sampleConfig?.moe ?? 5
  );

  const [proporsi, setProporsi] = useState<number>(
    sampleConfig?.proporsi ?? 50
  );

  const [nonrespons, setNonrespons] = useState<number>(
    sampleConfig?.nonrespons ?? 10
  );

  const zMap: Record<string, number> = {
    '90': 1.645,
    '95': 1.96,
    '99': 2.576,
  };

  const Z = zMap[confidence];
  const e = Math.max(0.001, moe / 100);
  const p = Math.max(0.001, Math.min(0.999, proporsi / 100));
  const r = Math.max(0, Math.min(0.9, nonrespons / 100));

  const rawN = (Math.pow(Z, 2) * p * (1 - p)) / Math.pow(e, 2);
  const finalN = Math.ceil(rawN);

  const withBuffer = r < 1 && r >= 0 ? Math.ceil(finalN / (1 - r)) : finalN;

  useEffect(() => {
    if (!onChangeSampleConfig) return;

    onChangeSampleConfig({
      populationKnown: false,
      populasiN: 0,
      confidence,
      moe,
      proporsi,
      nonrespons,
      recommendedSampleN: finalN,
      bufferedSampleN: withBuffer,
    });
  }, [
    confidence,
    moe,
    proporsi,
    nonrespons,
    finalN,
    withBuffer,
    onChangeSampleConfig,
  ]);

  // Sensitivity at 3% and 10%
  const nAt3 = Math.ceil((Math.pow(Z, 2) * p * (1 - p)) / Math.pow(0.03, 2));
  const nAt10 = Math.ceil((Math.pow(Z, 2) * p * (1 - p)) / Math.pow(0.1, 2));

  const handleReset = () => {
    setConfidence('95');
    setMoe(5);
    setProporsi(50);
    setNonrespons(10);
  };

  return (
    <ToolkitLayout 
      initialTab="kalkulator-sampel"
      instrumentQuality={instrumentQuality}
      analysisState={analysisState}
      onChangeAnalysisState={onChangeAnalysisState}>
      {(onSelectTab) => (
        <div className="flex flex-col w-full max-w-[1200px] mx-auto pb-12">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 mb-3 text-xs md:text-sm text-[#5B6B78] font-medium">
            <span className="text-[#536161]">Toolkit</span>
            <span className="material-symbols-outlined text-[16px] text-[#5B6B78]/70">chevron_right</span>
            <span className="text-[#0B6E69] font-bold">Kalkulator Sampel</span>
          </nav>

          {/* Page Title & Guidance */}
          <div className="mb-6">
            <h1 className="font-headline-xl text-3xl md:text-4xl text-[#0f1d28] tracking-tight mb-2 font-extrabold">
              Kalkulator Sampel
            </h1>
            <p className="font-body-lg text-sm md:text-base text-[#536161] max-w-3xl leading-relaxed">
              Hitung jumlah responden minimum agar hasil surveimu cukup mewakili populasi. Pilih tipe sesuai pengetahuanmu tentang jumlah populasi target penelitian.
            </p>
          </div>
          {/* Active Project Strip */}
          <div className="bg-white rounded-xl p-4 shadow-xs border border-[#DDE3E8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#f6f9ff] flex items-center justify-center shrink-0 text-[#005450]">
                <span className="material-symbols-outlined text-[20px]">folder_open</span>
              </div>
              <div className="min-w-0">
                <span className="font-label-sm text-xs text-[#536161] uppercase tracking-wider block font-bold">
                  Proyek Aktif
                </span>
                <p className="font-label-md text-sm text-[#0f1d28] font-bold truncate">
                  {currentTopic}
                </p>
              </div>
            </div>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('beranda', 'push_back');
              }}
              className="font-label-md text-sm text-[#005450] hover:text-[#0b6e69] font-bold flex items-center gap-1 self-start sm:self-center shrink-0 transition-colors cursor-pointer"
            >
              <span>Ganti topik</span>
              <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            </a>
          </div>

          {/* Segmented Control for Population Type */}
          <div className="inline-flex p-1.5 rounded-xl bg-[#f6f9ff] w-fit mb-2 border border-[#DDE3E8]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected="false"
              onClick={() => navigate('kalkulator-diketahui', 'none')}
              className="px-5 py-2.5 rounded-lg font-label-md text-xs sm:text-sm font-medium text-[#536161] hover:text-[#0f1d28] transition-all flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">domain_verification</span>
              <span>Populasi diketahui</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="true"
              aria-current="true"
              className="px-5 py-2.5 rounded-lg font-label-md text-xs sm:text-sm font-bold bg-white text-[#005450] shadow-xs flex items-center gap-2 transition-all cursor-default"
            >
              <span className="material-symbols-outlined text-[18px]">help_outline</span>
              <span>Populasi tidak diketahui</span>
            </button>
          </div>
          <p className="font-body-md text-xs sm:text-sm text-[#536161] mb-8">
            Pakai tipe ini bila jumlah anggota populasi tidak diketahui atau sangat besar, misalnya pengguna media sosial. Rumus Cochran tanpa koreksi populasi.
          </p>

          {/* Main Calculator Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-10">
            {/* Left Column: Input Form (No N population field) */}
            <div className="lg:col-span-6 bg-white shadow-xs border border-[#DDE3E8] rounded-xl p-6 md:p-7 flex flex-col gap-6">
              {/* Confidence Level Selector */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="block font-label-md text-sm text-[#0f1d28] mb-2 font-bold">
                    Tingkat Kepercayaan (<code className="font-code-sm text-xs text-[#005450] font-bold">Z</code>)
                  </label>
                  <span className="font-label-sm text-xs text-[#536161]">Umum: 95%</span>
                </div>
                <div className="grid grid-cols-3 gap-3" role="radiogroup">
                  {(['90', '95', '99'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setConfidence(lvl)}
                      className={`h-11 rounded-lg font-label-md text-sm font-semibold transition-all border flex items-center justify-center ${
                        confidence === lvl
                          ? 'bg-[#d4e3e2] text-[#005450] border-[#005450] ring-2 ring-[#005450] shadow-xs font-bold'
                          : 'bg-[#f6f9ff] text-[#0f1d28] hover:bg-[#f6f9ff] border-[#DDE3E8]'
                      }`}
                    >
                      {lvl}%
                    </button>
                  ))}
                </div>
                <p className="font-body-sm text-xs text-[#536161]">
                  Standar baku penelitian sosial strata 1 (S1) mayoritas menggunakan 95% (Z = 1,96).
                </p>
              </div>

              {/* MoE & Expected Proportion */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-md text-sm text-[#0f1d28] mb-1.5 font-bold" htmlFor="input-moe">
                    Margin Of Error (<code className="font-code-sm text-xs text-[#005450] font-bold">e</code>)
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="input-moe"
                      type="number"
                      min={1}
                      max={25}
                      step={0.5}
                      value={moe}
                      onChange={(e) => {
                        const value = Number(e.target.value);

                        setMoe(
                          Number.isFinite(value)
                            ? Math.min(25, Math.max(1, value))
                            : 5
                        );
                      }}
                      className="w-full h-11 bg-[#f6f9ff] text-[#0f1d28] font-headline-sm text-lg rounded-lg pl-4 pr-10 focus:outline-none focus:ring-2 focus:ring-[#005450] border border-[#DDE3E8] shadow-xs"
                    />
                    <span className="absolute right-3 font-label-md text-sm text-[#536161] select-none font-bold">%</span>
                  </div>
                </div>

                <div>
                  <label className="block font-label-md text-sm text-[#0f1d28] mb-1.5 font-bold" htmlFor="input-proportion">
                    Proporsi Perkiraan (<code className="font-code-sm text-xs text-[#005450] font-bold">p</code>)
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="input-proportion"
                      type="number"
                      min={1}
                      max={99}
                      step={1}
                      value={proporsi}
                      onChange={(e) => {
                        const value = Number(e.target.value);

                        setProporsi(
                          Number.isFinite(value)
                            ? Math.min(99, Math.max(1, value))
                            : 50
                        );
                      }}
                      className="w-full h-11 bg-[#f6f9ff] text-[#0f1d28] font-headline-sm text-lg rounded-lg pl-4 pr-10 focus:outline-none focus:ring-2 focus:ring-[#005450] border border-[#DDE3E8] shadow-xs"
                    />
                    <span className="absolute right-3 font-label-md text-sm text-[#536161] select-none font-bold">%</span>
                  </div>
                </div>
                <p className="sm:col-span-2 font-body-sm text-xs text-[#536161]">
                  Gunakan <strong className="text-[#0f1d28] font-semibold">p = 50%</strong> jika belum ada data prakiraan untuk survei. Nilai ini memberikan varians maksimal untuk sampel yang paling aman.
                </p>
              </div>

              {/* Non-response Buffer */}
              <div className="flex flex-col gap-1.5 pt-1">
                <label
                  className="font-label-md text-sm text-[#0f1d28] font-semibold flex items-center justify-between"
                  htmlFor="input-nonrespons"
                >
                  <span>
                    Cadangan Non-Respons (<code className="font-code-sm text-xs text-[#005450] font-bold">r</code>)
                  </span>
                  <span className="font-label-sm text-xs text-[#536161] font-medium">Opsional</span>
                </label>
                <div className="relative">
                  <input
                    id="input-nonrespons"
                    type="number"
                    min={0}
                    max={90}
                    value={nonrespons}
                    onChange={(e) => {
                      const value = Number(e.target.value);

                      setNonrespons(
                        Number.isFinite(value)
                          ? Math.min(90, Math.max(0, value))
                          : 0
                      );
                    }}
                    className="w-full h-11 px-4 bg-[#f6f9ff] text-[#0f1d28] font-headline-sm text-lg rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005450] border border-[#DDE3E8]"
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-[#536161]">
                    <span className="font-code-md text-sm font-bold">%</span>
                  </div>
                </div>
                <p className="font-body-sm text-xs text-[#536161]">
                  Tambahan untuk mengantisipasi responden yang tidak mengisi atau jawabannya tidak lengkap.
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-11 px-4 bg-[#f6f9ff] hover:bg-[#e1f0ff] text-[#536161] hover:text-[#0f1d28] font-label-md text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors border border-[#DDE3E8] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                  <span>Setel ulang</span>
                </button>
              </div>
            </div>

            {/* Right Column: Results & Formula Output */}
            <div className="lg:col-span-6 bg-white shadow-xs border border-[#DDE3E8] rounded-xl p-6 md:p-7 flex flex-col">
              <span className="font-label-sm text-xs uppercase tracking-wider text-[#536161] font-bold mb-1">
                HASIL ESTIMASI KEBUTUHAN SAMPEL
              </span>

              {/* Primary KPI Display */}
              <div className="flex items-baseline gap-2 mb-1">
                <div className="font-headline-xl text-5xl sm:text-6xl md:text-[76px] leading-none font-extrabold text-[#005450] tracking-tight">
                  {finalN.toLocaleString('id-ID')}
                </div>
              <span className="font-headline-sm text-lg text-[#0f1d28] font-bold">Responden</span>
              </div>

              <p className="font-label-md text-sm font-semibold text-[#0f1d28] mb-6">
                Responden minimum (rumus Cochran untuk populasi tidak diketahui)
              </p>

              {/* Comparative Sensitivity Matrix */}
              <div className='flex flex-col gap-2'>
                <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#f6f9ff] border border-[#DDE3E8]/50">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#005450] text-[18px]">group_add</span>
                    <span className="font-body-md text-xs sm:text-sm text-[#0f1d28]">
                      Dengan cadangan {nonrespons}% non-respons
                    </span>
                  </div>
                  <span className="font-headline-sm text-sm sm:text-base text-[#0f1d28] font-extrabold">
                    {withBuffer.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#f6f9ff] border border-[#DDE3E8]/50">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#536161] text-[18px]">calculate</span>
                    <span className="font-body-md text-xs sm:text-sm text-[#536161]">Bila margin of error 3%</span>
                  </div>
                  <span className="font-code-md text-xs sm:text-sm text-[#536161] font-bold">
                    {nAt3.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#f6f9ff] border border-[#DDE3E8]/50">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#536161] text-[18px]">calculate</span>
                    <span className="font-body-md text-xs sm:text-sm text-[#536161]">Bila margin of error 10%</span>
                  </div>
                  <span className="font-code-md text-xs sm:text-sm text-[#536161] font-bold">
                    {nAt10.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Formula Showcase Box */}
              <div className="bg-[#f6f9ff] rounded-xl p-4 mt-6 border border-dashed border-[#DDE3E8]">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-label-sm text-xs uppercase tracking-wider text-[#536161] font-bold">
                    RUMUS & NOTASI STATISTIK
                  </span>
                  <span className="font-code-sm text-xs text-[#536161]">Cochran (1977)</span>
                </div>

                <div className="flex flex-col gap-1.5 font-code-md text-xs sm:text-sm text-[#0f1d28]">
                  <div className="bg-white p-2 rounded-lg border border-[#DDE3E8]/50">n = Z² · p · (1 − p) / e²</div>
                  <div className="bg-white p-2 rounded-lg border border-[#DDE3E8]/50">
                    n = ({Z.toString().replace('.', ',')}² × {p.toString().replace('.', ',')} × {(1 - p).toFixed(2).replace('.', ',')}) / {e.toString().replace('.', ',')}² = {rawN.toFixed(1).replace('.', ',')} → {finalN}
                  </div>
                </div>

                <p className="font-body-sm text-xs text-[#536161] italic mt-2">
                  Z = {Z.toString().replace('.', ',')} untuk tingkat kepercayaan {confidence}%; p = {proporsi}%; margin of error (e) = {moe}%.
                </p>
              </div>
            </div>
          </div>

          {/* Next Steps Section */}
          <section className="mt-8 mb-6">
            <div className="mb-5">
              <h2 className="font-headline-md text-xl md:text-2xl text-[#0f1d28] font-bold tracking-tight mb-1">
                Langkah berikutnya
              </h2>
              <p className="font-body-md text-xs sm:text-sm text-[#536161]">
                Setelah target sampel ditentukan, pastikan kuesionermu siap digunakan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Card 1: Cek Validitas */}
              <button
                type="button"
                onClick={() => onSelectTab('cek-validitas')}
                className="group w-full min-w-0 min-h-[190px] text-left bg-white border border-[#DDE3E8] rounded-xl p-5 md:p-6 shadow-xs hover:shadow-md hover:border-[#0B6E69] hover:bg-[#F8FBFC] transition-all duration-200 flex flex-col justify-between cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#E1F0FF] flex items-center justify-center text-[#005450] group-hover:bg-[#005450] group-hover:text-white transition-colors">
                      <span className="material-symbols-outlined text-[23px]">
                        check_circle
                      </span>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-[#E1F0FF] text-[#005450] text-xs font-bold">
                      Langkah 2
                    </span>
                  </div>

                  <h3 className="font-headline-sm text-base md:text-lg font-bold text-[#0f1d28] group-hover:text-[#005450] transition-colors mb-2">
                    Cek Validitas
                  </h3>

                  <p className="font-body-md text-xs sm:text-sm text-[#536161] leading-relaxed">
                    Uji apakah setiap butir pertanyaan benar-benar mengukur variabel
                    atau konstruk yang hendak diteliti menggunakan Product Moment Pearson.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-[#DDE3E8]">
                  <span className="font-label-md text-xs sm:text-sm text-[#005450] font-bold">
                    Buka panduan &amp; alat uji
                  </span>

                  <span className="material-symbols-outlined text-[19px] text-[#005450] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>

              {/* Card 2: Cek Reliabilitas */}
              <button
                type="button"
                onClick={() => onSelectTab('cek-reliabilitas')}
                className="group w-full min-w-0 min-h-[190px] text-left bg-white border border-[#DDE3E8] rounded-xl p-5 md:p-6 shadow-xs hover:shadow-md hover:border-[#0B6E69] hover:bg-[#F8FBFC] transition-all duration-200 flex flex-col justify-between cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#E1F0FF] flex items-center justify-center text-[#005450] group-hover:bg-[#005450] group-hover:text-white transition-colors">
                      <span className="material-symbols-outlined text-[23px]">
                        sync
                      </span>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-[#E1F0FF] text-[#005450] text-xs font-bold">
                      Langkah 3
                    </span>
                  </div>

                  <h3 className="font-headline-sm text-base md:text-lg font-bold text-[#0f1d28] group-hover:text-[#005450] transition-colors mb-2">
                    Cek Reliabilitas
                  </h3>

                  <p className="font-body-md text-xs sm:text-sm text-[#536161] leading-relaxed">
                    Hitung koefisien Cronbach's Alpha untuk memverifikasi konsistensi
                    internal jawaban responden pada instrumen penelitian.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-[#DDE3E8]">
                  <span className="font-label-md text-xs sm:text-sm text-[#005450] font-bold">
                    Buka panduan &amp; alat uji
                  </span>

                  <span className="material-symbols-outlined text-[19px] text-[#005450] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>

            </div>
          </section>

          {/* Bottom Navigation Cards */}
          <div className="mt-14 pt-8 border-t border-[#DDE3E8]">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onSelectTab('cek-validitas')}
                className="group p-5 rounded-xl bg-white border border-[#DDE3E8] hover:border-[#0B6E69] hover:bg-[#E3F2F1]/30 transition-all text-right flex items-center justify-end gap-4 shadow-xs hover:shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B6E69] focus:ring-offset-2 w-full sm:w-auto min-w-[280px]"
              >
                <div className="min-w-0">
                  <span className="block text-xs uppercase tracking-wider text-[#5B6B78] font-bold mb-0.5">
                    Berikutnya
                  </span>
                  <span className="block text-base font-bold text-[#12202B] group-hover:text-[#0B6E69] transition-colors truncate">
                    Cek validitas
                  </span>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#F4F6F8] group-hover:bg-[#E3F2F1] text-[#0B6E69] flex items-center justify-center shrink-0 transition-colors">
                  <span className="material-symbols-outlined text-[22px] group-hover:translate-x-0.5 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </ToolkitLayout>
  );
};
