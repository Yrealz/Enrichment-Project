import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FolderOpen,
} from 'lucide-react';

import {
  GoalItem,
  ScreenType,
  TransitionType,
} from '../types/index';

interface LangkahBerikutnyaScreenProps {
  navigate: (
    to: ScreenType,
    transition?: TransitionType
  ) => void;
  topic: string;
  projectDescription: string;
  goals: GoalItem[];
}

export const LangkahBerikutnyaScreen: React.FC<
  LangkahBerikutnyaScreenProps
> = ({
  navigate,
  topic,
  projectDescription,
  goals,
}) => {
  const safeGoals = Array.isArray(goals) ? goals : [];

  return (
    <div className="w-full bg-[#F4F6F8] text-[#12202B] min-h-[calc(100vh-145px)]">
      <main className="w-full pt-[72px] pb-16">
        <div className="w-full max-w-[1040px] mx-auto px-4 md:px-8 py-8 space-y-6">

          {/* Header */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                navigate('hasil-survei', 'push_back')
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B6B78] hover:text-[#0B6E69] transition-colors cursor-pointer rounded-lg px-1 -ml-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>

            <h1 className="font-headline-xl text-3xl md:text-4xl text-[#12202B] font-extrabold tracking-tight">
              Langkah berikutnya
            </h1>

            <p className="text-sm sm:text-base text-[#5B6B78]">
              Ringkasan tujuan penelitian, variabel, dimensi,
              indikator, dan pertanyaan yang telah kamu susun.
            </p>
          </div>

          {/* Topik penelitian */}
          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
              Topik penelitian
            </span>

            <p className="text-base sm:text-lg font-bold text-[#12202B]">
              {topic?.trim() ||
                'Belum ada topik penelitian.'}
            </p>
          </div>

          {/* Deskripsi proyek */}
          <div className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
              Deskripsi proyek
            </span>

            <p className="text-sm sm:text-base text-[#12202B] leading-relaxed whitespace-pre-wrap">
              {projectDescription?.trim() ||
                'Belum ada deskripsi proyek.'}
            </p>
          </div>

          {/* Tujuan dan variabel */}
          <div className="space-y-5">

            {safeGoals.map((goal, goalIdx) => {
              const variables = Array.isArray(goal.variables)
                ? goal.variables
                : [];

              return (
                <section
                  key={goal.id}
                  aria-label={`Tujuan ${goalIdx + 1}`}
                  className="bg-white rounded-2xl border border-[#DDE3E8] p-5 sm:p-6 space-y-5"
                >

                  {/* Tujuan penelitian */}
                  <div className="flex items-start gap-3 pb-3 border-b border-[#DDE3E8]">
                    <span className="w-7 h-7 rounded-full bg-[#0B6E69] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {goalIdx + 1}
                    </span>

                    <div className="space-y-1">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                        Tujuan {goalIdx + 1}
                      </span>

                      <p className="text-base sm:text-lg font-bold text-[#12202B]">
                        {goal.text?.trim() ||
                          '(Belum diisi)'}
                      </p>
                    </div>
                  </div>

                  {/* Daftar variabel */}
                  <div className="space-y-4">

                    {variables.map((variable, variableIdx) => {

                      const dimensions = Array.isArray(
                        variable.dimensions
                      )
                        ? variable.dimensions
                        : [];

                      const indicators = Array.isArray(
                        variable.indicators
                      )
                        ? variable.indicators
                        : [];

                      const directQuestions = Array.isArray(
                        variable.directQuestions
                      )
                        ? variable.directQuestions
                        : [];

                      const indirectQuestions = Array.isArray(
                        variable.indirectQuestions
                      )
                        ? variable.indirectQuestions
                        : [];

                      // Mengambil indikator berdasarkan dimensi.
                      const getIndicatorsByDimension = (
                        dimensionId: string
                      ) => {
                        return indicators.filter(
                          (indicator) =>
                            indicator.dimensionId === dimensionId
                        );
                      };

                      // Indikator yang tidak memiliki dimensi.
                      const unassignedIndicators = indicators.filter(
                        (indicator) =>
                          !indicator.dimensionId ||
                          !dimensions.some(
                            (dimension) =>
                              dimension.id === indicator.dimensionId
                          )
                      );

                      return (
                        <div
                          key={variable.id}
                          className="rounded-2xl bg-[#F4F6F8] border border-[#DDE3E8] p-4 sm:p-5 space-y-4"
                        >

                          {/* Identitas variabel */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-[#0B6E69] shrink-0" />

                              <h2 className="text-sm sm:text-base font-bold text-[#12202B]">
                                Variabel {variableIdx + 1}:{' '}
                                {variable.name?.trim() ||
                                  '(Belum diisi)'}
                              </h2>
                            </div>

                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#E3F2F1] text-[#0B6E69]">
                            {variable.isDirect === true
                              ? 'Dapat diukur langsung'
                              : variable.isDirect === false
                              ? 'Tidak dapat diukur langsung'
                              : 'Belum ditentukan'}
                            </span>
                          </div>

                          {/* ================================= */}
                          {/* VARIABEL LANGSUNG */}
                          {/* ================================= */}

                          {variable.isDirect === true && (
                            <div className="space-y-3 border-t border-[#DDE3E8] pt-4">

                              <h3 className="text-sm font-bold text-[#12202B]">
                                Pertanyaan pengukuran langsung
                              </h3>

                              {directQuestions.length > 0 ? (
                                <ol className="list-decimal pl-5 space-y-2 text-sm text-[#12202B]">
                                  {directQuestions.map(
                                    (question, questionIdx) => (
                                      <li key={questionIdx}>
                                        {question?.trim() ||
                                          '(Belum diisi)'}
                                      </li>
                                    )
                                  )}
                                </ol>
                              ) : (
                                <p className="text-sm italic text-[#5B6B78]">
                                  Belum ada pertanyaan.
                                </p>
                              )}
                            </div>
                          )}

                          {/* ================================= */}
                          {/* VARIABEL TIDAK LANGSUNG */}
                          {/* ================================= */}

                          {variable.isDirect === false && (
                            <div className="space-y-5 border-t border-[#DDE3E8] pt-4">

                              {/* Definisi konseptual */}
                              <div className="space-y-1.5">
                                <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                                  Definisi konseptual variabel
                                </span>

                                <p className="text-sm text-[#12202B] leading-relaxed whitespace-pre-wrap">
                                  {variable.definition?.trim() ||
                                    '(Belum diisi)'}
                                </p>
                              </div>

                              {/* Jenis jawaban */}
                              <div className="space-y-1.5">
                                <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                                  Jenis opsi jawaban
                                </span>

                                <p className="text-sm font-semibold text-[#0B6E69]">
                                  {variable.answerType === 'binary'
                                    ? `Pilihan biner (${
                                        variable.binaryOptions?.[0] || 'Ya'
                                      } / ${
                                        variable.binaryOptions?.[1] || 'Tidak'
                                      })`
                                    : variable.answerType === 'likert'
                                    ? `Skala Likert (1: ${
                                        variable.likertEndLabels?.[0] ||
                                        'Sangat tidak setuju'
                                      } – 5: ${
                                        variable.likertEndLabels?.[1] ||
                                        'Sangat setuju'
                                      })`
                                    : '(Belum dipilih)'}
                                </p>
                              </div>

                              {/* Kerangka dimensi dan indikator */}
                              <div className="space-y-4">

                                <div>
                                  <h3 className="text-sm font-bold text-[#12202B]">
                                    Kerangka dimensi dan indikator
                                  </h3>

                                  <p className="text-xs text-[#5B6B78] mt-1">
                                    Rincian dimensi, indikator, dan
                                    pertanyaan untuk mengukur variabel.
                                  </p>
                                </div>

                                {/* Daftar dimensi */}
                                {dimensions.length > 0 ? (
                                  dimensions.map(
                                    (dimension, dimensionIdx) => {

                                      const dimensionIndicators =
                                        getIndicatorsByDimension(
                                          dimension.id
                                        );

                                      return (
                                        <div
                                          key={dimension.id}
                                          className="rounded-xl border border-[#DDE3E8] bg-white p-4 space-y-3"
                                        >

                                          <div>
                                            <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E69]">
                                              Dimensi {dimensionIdx + 1}
                                            </span>

                                            <p className="font-semibold text-sm text-[#12202B] mt-1">
                                              {dimension.name?.trim() ||
                                                '(Belum diisi)'}
                                            </p>
                                          </div>

                                          {/* Indikator dalam dimensi */}
                                          {dimensionIndicators.length > 0 ? (
                                            <div className="space-y-3">
                                              {dimensionIndicators.map(
                                                (indicator, indicatorIdx) => {

                                                  const questions =
                                                    Array.isArray(
                                                      indicator.questions
                                                    )
                                                      ? indicator.questions
                                                      : [];

                                                  return (
                                                    <div
                                                      key={indicator.id}
                                                      className="ml-2 sm:ml-3 pl-3 sm:pl-4 border-l-2 border-[#0B6E69]/30 space-y-2"
                                                    >
                                                      <div>
                                                        <span className="text-xs font-bold text-[#5B6B78]">
                                                          Indikator{' '}
                                                          {dimensionIdx + 1}.
                                                          {indicatorIdx + 1}
                                                        </span>

                                                        <p className="text-sm font-semibold text-[#12202B] mt-1">
                                                          {indicator.name?.trim() ||
                                                            '(Belum diisi)'}
                                                        </p>
                                                      </div>

                                                      <div>
                                                        <span className="text-xs font-semibold text-[#5B6B78]">
                                                          Pertanyaan indikator
                                                        </span>

                                                        {questions.length > 0 ? (
                                                          <ol className="list-decimal pl-5 mt-1 space-y-1 text-sm text-[#12202B]">
                                                            {questions.map(
                                                              (question, questionIdx) => (
                                                                <li key={questionIdx}>
                                                                  {question?.trim() ||
                                                                    '(Belum diisi)'}
                                                                </li>
                                                              )
                                                            )}
                                                          </ol>
                                                        ) : (
                                                          <p className="text-xs italic text-[#5B6B78] mt-1">
                                                            Belum ada pertanyaan.
                                                          </p>
                                                        )}
                                                      </div>
                                                    </div>
                                                  );
                                                }
                                              )}
                                            </div>
                                          ) : (
                                            <p className="text-xs italic text-[#5B6B78]">
                                              Belum ada indikator pada dimensi ini.
                                            </p>
                                          )}
                                        </div>
                                      );
                                    }
                                  )
                                ) : (
                                  <p className="text-sm italic text-[#5B6B78]">
                                    Belum ada dimensi yang ditambahkan.
                                  </p>
                                )}

                                {/* Indikator tanpa dimensi */}
                                {unassignedIndicators.length > 0 && (
                                  <div className="rounded-xl border border-[#DDE3E8] bg-white p-4 space-y-3">
                                    <div>
                                      <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E69]">
                                        Indikator tanpa dimensi
                                      </span>

                                      <p className="text-xs text-[#5B6B78] mt-1">
                                        Indikator berikut tidak terhubung
                                        dengan dimensi tertentu.
                                      </p>
                                    </div>

                                    {unassignedIndicators.map(
                                      (indicator, indicatorIdx) => {

                                        const questions =
                                          Array.isArray(
                                            indicator.questions
                                          )
                                            ? indicator.questions
                                            : [];

                                        return (
                                          <div
                                            key={indicator.id}
                                            className="pl-4 border-l-2 border-[#0B6E69]/30 space-y-2"
                                          >
                                            <p className="text-sm font-semibold text-[#12202B]">
                                              Indikator {indicatorIdx + 1}:{' '}
                                              {indicator.name?.trim() ||
                                                '(Belum diisi)'}
                                            </p>

                                            <div>
                                              <span className="text-xs font-semibold text-[#5B6B78]">
                                                Pertanyaan indikator
                                              </span>

                                              {questions.length > 0 ? (
                                                <ol className="list-decimal pl-5 mt-1 space-y-1 text-sm text-[#12202B]">
                                                  {questions.map(
                                                    (question, questionIdx) => (
                                                      <li key={questionIdx}>
                                                        {question?.trim() ||
                                                          '(Belum diisi)'}
                                                      </li>
                                                    )
                                                  )}
                                                </ol>
                                              ) : (
                                                <p className="text-xs italic text-[#5B6B78] mt-1">
                                                  Belum ada pertanyaan.
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Pertanyaan tambahan variabel tidak langsung */}
                              <div className="space-y-2">
                                <span className="block text-xs font-bold uppercase tracking-wider text-[#5B6B78]">
                                  Pertanyaan berdasarkan variabel ini
                                </span>

                                {indirectQuestions.length > 0 ? (
                                  <ol className="list-decimal pl-5 space-y-1 text-sm text-[#12202B]">
                                    {indirectQuestions.map(
                                      (question, questionIdx) => (
                                        <li key={questionIdx}>
                                          {question?.trim() ||
                                            '(Belum diisi)'}
                                        </li>
                                      )
                                    )}
                                  </ol>
                                ) : (
                                  <p className="text-sm italic text-[#5B6B78]">
                                    Belum ada pertanyaan.
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Tombol navigasi */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3 pt-2">

            <button
              type="button"
              onClick={() =>
                navigate('hasil-survei', 'push_back')
              }
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#E3F2F1]/50 text-[#12202B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke hasil survei</span>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate('daftar-proyek', 'push')
              }
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#0B6E69] hover:bg-[#005450] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FolderOpen className="w-4 h-4" />
              Lihat proyek tersimpan
            </button>
          </div>

        </div>
      </main>
    </div>
  );
};
