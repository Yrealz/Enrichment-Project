import React, { useEffect, useState } from 'react';
import { ArrowLeft, FolderOpen, RefreshCw } from 'lucide-react';

import type {
  ScreenType,
  TransitionType,
} from '../types/index';

import type {
  QuestionnaireProjectResponse,
} from '../types/questionnaireProject';

import {
  getQuestionnaireProjects,
} from '../services/questionnaireProjectService';

interface ProjectListScreenProps {
  navigate: (
    to: ScreenType,
    transition?: TransitionType
  ) => void;
}

export const ProjectListScreen: React.FC<
  ProjectListScreenProps
> = ({ navigate }) => {
  const [projects, setProjects] = useState<
    QuestionnaireProjectResponse[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getQuestionnaireProjects();

      setProjects(data);
    } catch (err) {
      console.error('Gagal mengambil daftar proyek:', err);

      const apiError = err as {
        response?: {
          data?: {
            detail?: string;
          };
        };
      };

      setError(
        apiError.response?.data?.detail ||
        'Daftar proyek gagal dimuat. Silakan coba kembali.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
  }, []);

  return (
    <div className="w-full min-h-[calc(100vh-145px)] bg-[#F4F6F8] text-[#12202B]">
      <main className="w-full pt-[72px] pb-16">
        <div className="max-w-[1040px] mx-auto px-4 md:px-8 py-8 space-y-7">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => navigate('beranda', 'push_back')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6B78] hover:text-[#0B6E69]"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali
              </button>

              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                  Proyek penelitian saya
                </h1>

                <p className="text-sm sm:text-base text-[#5B6B78] mt-2">
                  Daftar proyek kuesioner yang telah tersimpan
                  di akun Anda.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadProjects()}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE3E8] bg-white hover:bg-[#E3F2F1] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
              Muat ulang
            </button>
          </div>

          {loading && (
            <div className="bg-white border border-[#DDE3E8] rounded-2xl p-10 text-center">
              <div className="w-9 h-9 border-4 border-[#DDE3E8] border-t-[#0B6E69] rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#5B6B78] mt-4">
                Memuat proyek penelitian...
              </p>
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="bg-white border border-red-200 rounded-2xl p-6 space-y-4"
            >
              <p className="text-sm text-red-700">{error}</p>

              <button
                type="button"
                onClick={() => void loadProjects()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B6E69] text-white text-sm font-bold"
              >
                Coba lagi
              </button>
            </div>
          )}

          {!loading && !error && projects.length === 0 && (
            <div className="bg-white border border-[#DDE3E8] rounded-2xl p-10 text-center space-y-4">
              <FolderOpen className="w-12 h-12 text-[#0B6E69] mx-auto" />

              <h2 className="text-lg font-bold">
                Belum ada proyek tersimpan
              </h2>

              <p className="text-sm text-[#5B6B78] max-w-md mx-auto">
                Proyek kuesioner yang sudah Anda simpan akan
                muncul di halaman ini.
              </p>

              <button
                type="button"
                onClick={() => navigate('beranda', 'push')}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B6E69] text-white text-sm font-bold"
              >
                Buat proyek baru
              </button>
            </div>
          )}

          {!loading && !error && projects.length > 0 && (
            <div className="space-y-5">
              <div className="text-sm text-[#5B6B78]">
                Menampilkan {projects.length} proyek.
              </div>

              {projects.map((project) => (
                <article
                  key={project.project_id}
                  className="bg-white border border-[#DDE3E8] rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E69]">
                        Proyek #{project.project_id}
                      </span>

                      <h2 className="text-lg sm:text-xl font-bold">
                        {project.project_title}
                      </h2>

                      <p className="text-sm text-[#5B6B78] whitespace-pre-wrap">
                        {project.project_description ||
                          'Tidak ada deskripsi proyek.'}
                      </p>
                    </div>

                    <span className="shrink-0 px-3 py-1 rounded-full bg-[#E3F2F1] text-[#0B6E69] text-xs font-bold">
                      {project.status === 'draft'
                        ? 'Draft'
                        : project.status === 'completed'
                        ? 'Selesai'
                        : 'Diarsipkan'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5B6B78]">
                    <p>
                      Dibuat:{' '}
                      {new Date(project.created_at).toLocaleString('id-ID')}
                    </p>

                    <p>
                      Terakhir diperbarui:{' '}
                      {new Date(project.updated_at).toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="border-t border-[#DDE3E8] pt-4 space-y-4">
                    <h3 className="text-sm font-bold">
                      Tujuan dan variabel penelitian
                    </h3>

                    {project.objectives.map((objective) => (
                      <section
                        key={objective.objective_id ?? objective.objective_number}
                        className="rounded-xl bg-[#F4F6F8] p-4 space-y-3"
                      >
                        <div>
                          <span className="text-xs font-bold text-[#0B6E69]">
                            Tujuan {objective.objective_number}
                          </span>

                          <p className="text-sm font-semibold mt-1">
                            {objective.objective_description}
                          </p>
                        </div>

                        {objective.variables.map((variable) => (
                          <div
                            key={variable.variable_id ?? variable.variable_code}
                            className="bg-white border border-[#DDE3E8] rounded-xl p-4 space-y-3"
                          >
                            <div>
                              <h4 className="text-sm font-bold">
                                {variable.variable_code} — {variable.variable_name}
                              </h4>

                              <span className="text-xs text-[#0B6E69]">
                                {variable.measurement_type === 'direct'
                                  ? 'Pengukuran langsung'
                                  : 'Pengukuran tidak langsung'}
                              </span>
                            </div>

                            <div>
                              <p className="text-xs font-bold text-[#5B6B78]">
                                {variable.measurement_type === 'direct'
                                  ? 'Definisi operasional'
                                  : 'Definisi konseptual'}
                              </p>

                              <p className="text-sm whitespace-pre-wrap mt-1">
                                {variable.variable_definition ||
                                  'Belum ada definisi.'}
                              </p>
                            </div>

                            {variable.dimensions.map((dimension) => (
                              <div
                                key={dimension.dimension_id}
                                className="border-l-2 border-[#0B6E69]/30 pl-3 space-y-2"
                              >
                                <p className="text-sm font-semibold">
                                  Dimensi: {dimension.dimension_name}
                                </p>

                                {dimension.indicators.map((indicator) => (
                                  <div
                                    key={indicator.indicator_id}
                                    className="pl-3 space-y-1"
                                  >
                                    <p className="text-sm">
                                      Indikator: {indicator.indicator_name}
                                    </p>

                                    <ul className="list-disc pl-5 text-xs text-[#5B6B78] space-y-1">
                                      {indicator.questions.map((question) => (
                                        <li key={question.question_id}>
                                          {question.question_text}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            ))}

                            {variable.questions.filter(
                              (question) => question.indicator_id == null
                            ).length > 0 && (
                              <div>
                                <p className="text-xs font-bold text-[#5B6B78] mb-1">
                                  Pertanyaan variabel
                                </p>

                                <ol className="list-decimal pl-5 text-sm space-y-1">
                                  {variable.questions
                                    .filter((question) => question.indicator_id == null)
                                    .map((question) => (
                                      <li key={question.question_id}>
                                        {question.question_text}
                                      </li>
                                    ))}
                                </ol>
                              </div>
                            )}

                            {variable.response_scale && (
                              <div>
                                <p className="text-xs font-bold text-[#5B6B78]">
                                  {variable.response_scale.scale_name}
                                </p>

                                <div className="flex flex-wrap gap-2 mt-2">
                                  {variable.response_scale.options.map((option) => (
                                    <span
                                      key={option.option_id}
                                      className="px-3 py-1 rounded-lg bg-[#E3F2F1] text-[#0B6E69] text-xs"
                                    >
                                      {option.option_value}. {option.option_label}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </section>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
