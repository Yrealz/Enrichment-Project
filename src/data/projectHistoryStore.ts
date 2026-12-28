import type { GoalItem, Variable } from '../types';
import type { QuestionnaireAnalysisState } from '../components/InstrumentCalculatorSection';
import type {
  ActivityCategory,
  ProjectActivityLogEntry,
  ProjectProgressSummary,
  ProjectStatus,
  SampleCalculatorConfig,
  SurveyProject,
} from '../types/project';
import {
  analyzeQuestionnaire,
  createSampleDichotomousDataset,
  createSampleLikertDataset,
} from '../utils/psychometrics';

export const PROJECT_SCHEMA_VERSION = '1.0.0';
const STORAGE_PREFIX = 'surveikit_projects_v1::';
const ACTIVE_ID_PREFIX = 'surveikit_active_project_v1::';

const Z_MAP: Record<'90' | '95' | '99', number> = {
  '90': 1.645,
  '95': 1.96,
  '99': 2.576,
};

export function calculateCochranSample(config: {
  populationKnown: boolean;
  populasiN: number;
  confidence: '90' | '95' | '99';
  moe: number;
  proporsi: number;
  nonrespons: number;
}): SampleCalculatorConfig {
  const Z = Z_MAP[config.confidence] ?? 1.96;
  const e = Math.max(0.001, config.moe / 100);
  const p = Math.max(0.001, Math.min(0.999, config.proporsi / 100));
  const r = Math.max(0, Math.min(0.9, config.nonrespons / 100));

  const n0 = (Math.pow(Z, 2) * p * (1 - p)) / Math.pow(e, 2);
  const recommendedSampleN =
    config.populationKnown && config.populasiN > 0
      ? Math.ceil(n0 / (1 + (n0 - 1) / config.populasiN))
      : Math.ceil(n0);

  const bufferedSampleN =
    r < 1 && r >= 0 ? Math.ceil(recommendedSampleN / (1 - r)) : recommendedSampleN;

  return {
    ...config,
    recommendedSampleN,
    bufferedSampleN,
  };
}

export function createEmptyMatrixAnalysisState(
  scaleMode: 'likert' | 'dichotomous' = 'likert'
): QuestionnaireAnalysisState {
  return {
    dataset: {
      itemLabels: ['P1', 'P2', 'P3', 'P4'],
      respondentLabels: ['R1', 'R2', 'R3', 'R4', 'R5'],
      matrix: Array.from({ length: 5 }, () => Array.from({ length: 4 }, () => '')),
    },
    scaleMode,
    alpha: 0.05,
    validityCriterion: 'r-table',
    likertCorrelationType: 'pearson',
    dichotomousReliabilityMethod: 'kr20',
    likertReliabilityCutoff: 0.7,
    sourceNote: 'Belum ada data uji coba instrumen',
  };
}

export function computeProjectSummary(
  goals: GoalItem[],
  sampleConfig: SampleCalculatorConfig,
  analysisState: QuestionnaireAnalysisState
): ProjectProgressSummary {
  let variableCount = 0;
  let questionCount = 0;

  for (const g of goals) {
    variableCount += g.variables.length;
    for (const v of g.variables) {
      if (v.isDirect === true) {
        questionCount += v.directQuestions.filter((q) => q.trim().length > 0).length || v.directQuestions.length;
      } else if (v.isDirect === false) {
        questionCount += v.indirectQuestions.filter((q) => q.trim().length > 0).length || v.indirectQuestions.length;
      }
    }
  }

  const hasAnyCellData = analysisState.dataset.matrix.some((row) =>
    row.some((cell) => cell.trim() !== '')
  );

  let validityTested = false;
  let validItemCount = 0;
  let totalItemCount = analysisState.dataset.itemLabels.length;
  let reliabilityTested = false;
  let reliabilityValue: number | null = null;
  let reliabilityMethodLabel =
    analysisState.scaleMode === 'dichotomous'
      ? analysisState.dichotomousReliabilityMethod === 'kr21'
        ? 'KR-21'
        : 'KR-20'
      : "Cronbach's Alpha";
  let reliabilityStatusLabel = 'Belum diuji';

  if (hasAnyCellData) {
    const analysis = analyzeQuestionnaire(analysisState.dataset, {
      scaleMode: analysisState.scaleMode,
      alpha: analysisState.alpha,
      validityCriterion: analysisState.validityCriterion,
      likertCorrelationType: analysisState.likertCorrelationType,
      dichotomousReliabilityMethod: analysisState.dichotomousReliabilityMethod,
      likertReliabilityCutoff: analysisState.likertReliabilityCutoff,
    });

    if (analysis.canCompute) {
      validityTested = true;
      validItemCount = analysis.validItemCount;
      totalItemCount = analysis.itemCount;

      if (analysis.reliability.score !== null) {
        reliabilityTested = true;
        reliabilityValue = analysis.reliability.score;
        reliabilityMethodLabel = analysis.reliability.methodLabel;
        reliabilityStatusLabel =
          analysis.reliability.status === 'reliable'
            ? `Reliabel (${analysis.reliability.tierLabel})`
            : analysis.reliability.status === 'borderline'
            ? 'Cukup / Perlu Tinjauan'
            : 'Perlu Revisi';
      }
    }
  }

  return {
    goalCount: goals.length,
    variableCount,
    questionCount,
    sampleSizeN: sampleConfig.recommendedSampleN,
    sampleWithBufferN: sampleConfig.bufferedSampleN,
    validityTested,
    validItemCount,
    totalItemCount,
    reliabilityTested,
    reliabilityValue,
    reliabilityMethodLabel,
    reliabilityStatusLabel,
  };
}

function makeVar(partial: Partial<Variable> & { id: string; name: string }): Variable {
  return {
    isDirect: null,
    directQuestions: [''],
    definition: '',
    answerType: null,
    binaryOptions: ['Ya', 'Tidak'],
    likertEndLabels: ['Sangat tidak setuju', 'Sangat setuju'],
    indirectQuestions: ['', '', ''],
    ...partial,
  };
}

function isoHoursAgo(hoursAgo: number): string {
  const date = new Date(Date.now() - hoursAgo * 3600 * 1000);
  return date.toISOString();
}

function isoDaysAgo(daysAgo: number, extraHours = 0): string {
  return isoHoursAgo(daysAgo * 24 + extraHours);
}

function createActivity(
  idSuffix: string,
  timestamp: string,
  category: ActivityCategory,
  title: string,
  description: string,
  actor: string,
  metadata?: Record<string, string | number>
): ProjectActivityLogEntry {
  return {
    id: `act-${Date.now()}-${idSuffix}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    category,
    title,
    description,
    actor,
    metadata,
  };
}

function createHighReliabilityCafeDataset() {
  return {
    itemLabels: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
    respondentLabels: Array.from({ length: 16 }, (_, i) => `R${i + 1}`),
    matrix: [
      ['5', '5', '5', '4', '5', '5'],
      ['4', '4', '5', '4', '4', '5'],
      ['3', '3', '4', '3', '4', '3'],
      ['5', '4', '5', '5', '5', '4'],
      ['2', '3', '2', '2', '3', '2'],
      ['4', '5', '4', '4', '4', '5'],
      ['3', '4', '3', '3', '3', '4'],
      ['5', '5', '4', '5', '5', '5'],
      ['4', '4', '4', '4', '3', '4'],
      ['2', '2', '3', '2', '2', '3'],
      ['4', '5', '5', '4', '5', '4'],
      ['3', '3', '3', '4', '3', '3'],
      ['5', '4', '4', '5', '4', '5'],
      ['1', '2', '2', '2', '1', '2'],
      ['4', '4', '4', '4', '5', '4'],
      ['3', '4', '3', '3', '4', '3'],
    ],
  };
}

export function createDummyProjects(ownerEmail: string, actorName = 'Budi Santoso'): SurveyProject[] {
  const email = ownerEmail.trim().toLowerCase() || 'budi.santoso@ui.ac.id';

  // 1. Skripsi Bab 3: Media Sosial & Prestasi Belajar (Uji Instrumen)
  const p1Goals: GoalItem[] = [
    {
      id: 'goal-p1-0',
      text: 'Mengetahui hubungan intensitas penggunaan media sosial dengan capaian indeks prestasi mahasiswa',
      variables: [
        makeVar({
          id: 'var-p1-1',
          name: 'Durasi Penggunaan Media Sosial Harian',
          isDirect: true,
          directQuestions: [
            'Berapa rata-rata jam Anda menggunakan media sosial setiap hari pada hari kuliah?',
            'Platform media sosial apa yang paling sering Anda akses untuk aktivitas non-akademik?',
          ],
        }),
        makeVar({
          id: 'var-p1-2',
          name: 'Ketergantungan & Distraksi Belajar',
          isDirect: false,
          definition:
            'Kecenderungan mahasiswa memeriksa notifikasi media sosial di tengah waktu belajar mandiri hingga mengganggu konsentrasi.',
          answerType: 'likert',
          likertEndLabels: ['Sangat tidak setuju', 'Sangat setuju'],
          indirectQuestions: [
            'Saya sering menunda menyelesaikan tugas kuliah karena membuka media sosial.',
            'Notifikasi media sosial membuat fokus belajar saya mudah terpecah.',
            'Saya merasa gelisah jika tidak memeriksa lini masa media sosial selama lebih dari 2 jam.',
          ],
        }),
      ],
    },
    {
      id: 'goal-p1-1',
      text: 'Mengukur pemanfaatan media sosial sebagai sumber diskusi akademik mahasiswa',
      variables: [
        makeVar({
          id: 'var-p1-3',
          name: 'Pemanfaatan Kolaborasi Akademik',
          isDirect: false,
          definition:
            'Sejauh mana fitur grup belajar, forum, atau konten edukasi di media sosial mendukung pemahaman materi kuliah.',
          answerType: 'likert',
          likertEndLabels: ['Sangat tidak setuju', 'Sangat setuju'],
          indirectQuestions: [
            'Saya menggunakan grup media sosial untuk berdiskusi mengenai materi perkuliahan.',
            'Konten edukatif di media sosial membantu saya memahami topik yang sulit di kelas.',
            'Saya berbagi referensi tugas kuliah dengan rekan sekelas melalui media sosial.',
          ],
        }),
      ],
    },
  ];
  const p1Sample = calculateCochranSample({
    populationKnown: true,
    populasiN: 12000,
    confidence: '95',
    moe: 5,
    proporsi: 50,
    nonrespons: 10,
  });
  const p1Analysis: QuestionnaireAnalysisState = {
    dataset: createSampleLikertDataset(),
    scaleMode: 'likert',
    alpha: 0.05,
    validityCriterion: 'r-table',
    likertCorrelationType: 'pearson',
    dichotomousReliabilityMethod: 'kr20',
    likertReliabilityCutoff: 0.7,
    sourceNote: 'Data uji coba 15 mahasiswa responden awal (Skala Likert 1–5)',
  };
  const p1Summary = computeProjectSummary(p1Goals, p1Sample, p1Analysis);

  // 2. Survei Kepuasan Layanan Digital Ordering Kafe Kampus (Selesai)
  const p2Goals: GoalItem[] = [
    {
      id: 'goal-p2-0',
      text: 'Mengukur tingkat kepuasan mahasiswa terhadap kecepatan dan kemudahan sistem digital ordering',
      variables: [
        makeVar({
          id: 'var-p2-1',
          name: 'Kemudahan Antarmuka Pemesanan',
          isDirect: false,
          definition:
            'Tingkat kejelasan menu, navigasi pemesanan, dan kemudahan pembayaran QRIS pada aplikasi kafe.',
          answerType: 'likert',
          indirectQuestions: [
            'Menu minuman dan makanan mudah ditemukan pada halaman pemesanan digital.',
            'Alur konfirmasi pembayaran QRIS terasa cepat dan tidak membingungkan.',
            'Informasi estimasi waktu tunggu pesanan sesuai dengan kondisi di konter.',
          ],
        }),
        makeVar({
          id: 'var-p2-2',
          name: 'Frekuensi Kunjungan Mingguan',
          isDirect: true,
          directQuestions: [
            'Berapa kali dalam seminggu Anda memesan menu melalui sistem digital kafe kampus?',
          ],
        }),
      ],
    },
    {
      id: 'goal-p2-1',
      text: 'Mengevaluasi niat rekomendasi pengguna kepada rekan kampus',
      variables: [
        makeVar({
          id: 'var-p2-3',
          name: 'Loyalitas & Rekomendasi Pengguna',
          isDirect: false,
          definition: 'Kesediaan pelanggan menggunakan kembali layanan dan merekomendasikannya ke mahasiswa lain.',
          answerType: 'likert',
          indirectQuestions: [
            'Saya memilih memesan lewat aplikasi digital dibandingkan antre manual di kasir.',
            'Saya bersedia merekomendasikan layanan pesan digital kafe kampus ini kepada teman.',
            'Secara keseluruhan saya puas dengan keandalan sistem pemesanan selama jam sibuk.',
          ],
        }),
      ],
    },
  ];
  const p2Sample = calculateCochranSample({
    populationKnown: true,
    populasiN: 1500,
    confidence: '95',
    moe: 5,
    proporsi: 50,
    nonrespons: 10,
  });
  const p2Analysis: QuestionnaireAnalysisState = {
    dataset: createHighReliabilityCafeDataset(),
    scaleMode: 'likert',
    alpha: 0.05,
    validityCriterion: 'r-table',
    likertCorrelationType: 'pearson',
    dichotomousReliabilityMethod: 'kr20',
    likertReliabilityCutoff: 0.7,
    sourceNote: 'Data uji coba 16 responden pelanggan kafe kampus',
  };
  const p2Summary = computeProjectSummary(p2Goals, p2Sample, p2Analysis);

  // 3. Evaluasi Kesiapan Kuis Statistika Dasar (Uji Instrumen - Dikotomi KR-20)
  const p3Goals: GoalItem[] = [
    {
      id: 'goal-p3-0',
      text: 'Mengukur pemahaman konseptual mahasiswa semester 4 tentang uji hipotesis dan korelasi',
      variables: [
        makeVar({
          id: 'var-p3-1',
          name: 'Ketepatan Konsep Uji Hipotesis (Skor 1/0)',
          isDirect: false,
          definition: 'Skor dikotomi Benar (1) / Salah (0) pada 6 butir soal evaluasi konsep statistika dasar.',
          answerType: 'binary',
          binaryOptions: ['Benar (1)', 'Salah (0)'],
          indirectQuestions: [
            'Soal 1: Perbedaan hipotesis nol (H0) dan hipotesis alternatif (H1).',
            'Soal 2: Penentuan derajat kebebasan (df = N − 2) pada korelasi Pearson.',
            'Soal 3: Interpretasi p-value < 0,05 pada uji dua arah.',
          ],
        }),
      ],
    },
  ];
  const p3Sample = calculateCochranSample({
    populationKnown: true,
    populasiN: 180,
    confidence: '95',
    moe: 5,
    proporsi: 50,
    nonrespons: 5,
  });
  const p3Analysis: QuestionnaireAnalysisState = {
    dataset: createSampleDichotomousDataset(),
    scaleMode: 'dichotomous',
    alpha: 0.05,
    validityCriterion: 'r-table',
    likertCorrelationType: 'pearson',
    dichotomousReliabilityMethod: 'kr20',
    likertReliabilityCutoff: 0.7,
    sourceNote: 'Data uji coba soal dikotomi 1/0 (15 mahasiswa × 6 butir)',
  };
  const p3Summary = computeProjectSummary(p3Goals, p3Sample, p3Analysis);

  // 4. Faktor Pembelian Impulsif Gen Z di Live Shopping (Draf)
  const p4Goals: GoalItem[] = [
    {
      id: 'goal-p4-0',
      text: 'Menganalisis faktor interaktivitas host dan promo kilat terhadap pembelian impulsif Gen Z',
      variables: [
        makeVar({
          id: 'var-p4-1',
          name: 'Daya Tarik Interaksi Host Live',
          isDirect: false,
          definition: 'Kecepatan dan kejelasan host dalam menjawab pertanyaan penonton selama sesi live streaming.',
          answerType: 'likert',
          indirectQuestions: [
            'Host live shopping merespons pertanyaan detail produk saya secara langsung.',
            'Penjelasan host membuat saya yakin terhadap kualitas produk tanpa melihat fisiknya.',
            'Suasana interaktif selama siaran langsung mendorong saya tetap menonton hingga selesai.',
          ],
        }),
        makeVar({
          id: 'var-p4-2',
          name: 'Frekuensi Pembelian via Live Streaming',
          isDirect: true,
          directQuestions: [
            'Berapa kali Anda melakukan transaksi melalui sesi live shopping dalam 30 hari terakhir?',
          ],
        }),
      ],
    },
  ];
  const p4Sample = calculateCochranSample({
    populationKnown: false,
    populasiN: 0,
    confidence: '95',
    moe: 5,
    proporsi: 50,
    nonrespons: 10,
  });
  const p4Analysis = createEmptyMatrixAnalysisState('likert');
  const p4Summary = computeProjectSummary(p4Goals, p4Sample, p4Analysis);

  return [
    {
      id: 'proj-skripsi-medsos',
      schemaVersion: PROJECT_SCHEMA_VERSION,
      ownerEmail: email,
      title: 'Skripsi Bab 3: Media Sosial & Prestasi Belajar',
      notes: 'Persiapan seminar proposal Bab 3. Fokus cek validitas 5 butir awal sebelum revisi kuesioner final ke 373 responden.',
      status: 'uji-instrumen',
      createdAt: isoDaysAgo(6, 3),
      updatedAt: isoHoursAgo(2),
      topic: 'Pengaruh penggunaan media sosial terhadap prestasi belajar mahasiswa di Jakarta',
      objectives: p1Goals.map((g) => g.text),
      goals: p1Goals,
      sampleConfig: p1Sample,
      analysisState: p1Analysis,
      summary: p1Summary,
      activities: [
        createActivity(
          'p1-6',
          isoHoursAgo(2),
          'reliability',
          'Menghitung reliabilitas Cronbach’s Alpha',
          `Uji reliabilitas 15 responden (5 butir) menghasilkan ${p1Summary.reliabilityMethodLabel} = ${p1Summary.reliabilityValue !== null ? p1Summary.reliabilityValue.toFixed(3).replace('.', ',') : '—'} (${p1Summary.reliabilityStatusLabel}).`,
          actorName,
          { metode: 'Cronbach Alpha', N: 15, butir: 5 }
        ),
        createActivity(
          'p1-5',
          isoHoursAgo(3),
          'validity',
          'Uji validitas Pearson Product Moment selesai',
          `Dari ${p1Summary.totalItemCount} butir uji coba (α = 0,05), sebanyak ${p1Summary.validItemCount} butir dinyatakan valid terhadap r tabel.`,
          actorName,
          { valid: p1Summary.validItemCount, total: p1Summary.totalItemCount }
        ),
        createActivity(
          'p1-4',
          isoDaysAgo(1, 4),
          'status',
          'Status proyek diubah ke Uji Instrumen',
          'Berpindah dari tahap penyusunan draf ke pengujian validitas & reliabilitas pilot study.',
          actorName
        ),
        createActivity(
          'p1-3',
          isoDaysAgo(2, 5),
          'sample',
          'Ukuran sampel Cochran (N = 12.000) dihitung',
          `Target sampel minimum ditetapkan ${p1Sample.recommendedSampleN} responden (${p1Sample.bufferedSampleN} dengan cadangan non-respons 10%).`,
          actorName,
          { n: p1Sample.recommendedSampleN, bufferN: p1Sample.bufferedSampleN }
        ),
        createActivity(
          'p1-2',
          isoDaysAgo(4, 2),
          'questionnaire',
          'Menyusun 3 variabel & 8 draf pertanyaan kuesioner',
          'Menambahkan variabel Durasi Harian, Ketergantungan Belajar (Likert), dan Kolaborasi Akademik.',
          actorName
        ),
        createActivity(
          'p1-1',
          isoDaysAgo(6, 3),
          'created',
          'Proyek penelitian dibuat',
          'Inisialisasi topik dan 2 tujuan penelitian survei mahasiswa Jakarta.',
          actorName
        ),
      ],
    },
    {
      id: 'proj-kafe-kampus',
      schemaVersion: PROJECT_SCHEMA_VERSION,
      ownerEmail: email,
      title: 'Survei Kepuasan Layanan Digital Ordering Kafe Kampus',
      notes: 'Instrumen sudah final dan lolos uji validitas/reliabilitas. Siap disebar lewat QR code di meja kafe.',
      status: 'selesai',
      createdAt: isoDaysAgo(14, 5),
      updatedAt: isoDaysAgo(1, 1),
      topic: 'Kepuasan pelanggan kafe kampus terhadap layanan digital ordering',
      objectives: p2Goals.map((g) => g.text),
      goals: p2Goals,
      sampleConfig: p2Sample,
      analysisState: p2Analysis,
      summary: p2Summary,
      activities: [
        createActivity(
          'p2-6',
          isoDaysAgo(1, 1),
          'status',
          'Proyek ditandai Selesai',
          'Seluruh butir valid dan reliabilitas tinggi tercapai. Kuesioner siap disebarkan ke responden lapangan.',
          actorName
        ),
        createActivity(
          'p2-5',
          isoDaysAgo(2, 2),
          'reliability',
          'Verifikasi konsistensi internal (Cronbach’s Alpha)',
          `Nilai Alpha mencapai ${p2Summary.reliabilityValue !== null ? p2Summary.reliabilityValue.toFixed(3).replace('.', ',') : '—'} pada uji coba 16 pelanggan.`,
          actorName
        ),
        createActivity(
          'p2-4',
          isoDaysAgo(2, 3),
          'validity',
          'Uji validitas 6 butir kuesioner kafe kampus',
          `Hasil korelasi Pearson: ${p2Summary.validItemCount}/${p2Summary.totalItemCount} butir valid (α = 0,05).`,
          actorName
        ),
        createActivity(
          'p2-3',
          isoDaysAgo(7, 6),
          'sample',
          'Target sampel Cochran dihitung (N = 1.500)',
          `Kebutuhan minimum ${p2Sample.recommendedSampleN} responden (${p2Sample.bufferedSampleN} dengan cadangan 10%).`,
          actorName
        ),
        createActivity(
          'p2-2',
          isoDaysAgo(10, 4),
          'questionnaire',
          'Melengkapi skala Likert 5 poin & 7 pertanyaan',
          'Menetapkan indikator Kemudahan Antarmuka, Frekuensi Kunjungan, dan Loyalitas Pengguna.',
          actorName
        ),
        createActivity(
          'p2-1',
          isoDaysAgo(14, 5),
          'created',
          'Proyek survei kafe kampus dibuat',
          'Menetapkan topik dan 2 tujuan riset kepuasan pelanggan.',
          actorName
        ),
      ],
    },
    {
      id: 'proj-kuis-statistika',
      schemaVersion: PROJECT_SCHEMA_VERSION,
      ownerEmail: email,
      title: 'Evaluasi Kuis Pemahaman Statistika Dasar (Dikotomi)',
      notes: 'Butir P3 & P6 perlu ditinjau redaksinya karena korelasi Point Biserial rendah saat uji coba kelas A.',
      status: 'uji-instrumen',
      createdAt: isoDaysAgo(9, 2),
      updatedAt: isoDaysAgo(3, 4),
      topic: 'Evaluasi pemahaman konseptual mahasiswa pada materi uji hipotesis dan korelasi',
      objectives: p3Goals.map((g) => g.text),
      goals: p3Goals,
      sampleConfig: p3Sample,
      analysisState: p3Analysis,
      summary: p3Summary,
      activities: [
        createActivity(
          'p3-4',
          isoDaysAgo(3, 4),
          'reliability',
          'Evaluasi KR-20 untuk soal dikotomi 1/0',
          `Nilai KR-20 tercatat ${p3Summary.reliabilityValue !== null ? p3Summary.reliabilityValue.toFixed(3).replace('.', ',') : '—'} (${p3Summary.reliabilityStatusLabel}).`,
          actorName
        ),
        createActivity(
          'p3-3',
          isoDaysAgo(3, 5),
          'validity',
          'Uji validitas Point Biserial (6 butir soal)',
          `Sebanyak ${p3Summary.validItemCount} dari ${p3Summary.totalItemCount} soal berkorelasi signifikan dengan skor total.`,
          actorName
        ),
        createActivity(
          'p3-2',
          isoDaysAgo(5, 1),
          'sample',
          'Hitung ukuran sampel mahasiswa peserta mata kuliah (N = 180)',
          `Target sampel ${p3Sample.recommendedSampleN} mahasiswa dengan cadangan 5% menjadi ${p3Sample.bufferedSampleN} mahasiswa.`,
          actorName
        ),
        createActivity(
          'p3-1',
          isoDaysAgo(9, 2),
          'created',
          'Proyek evaluasi instrumen dikotomi dibuat',
          'Menyiapkan instrumen tes Benar/Salah untuk 180 mahasiswa populasi kelas statistika.',
          actorName
        ),
      ],
    },
    {
      id: 'proj-live-shopping',
      schemaVersion: PROJECT_SCHEMA_VERSION,
      ownerEmail: email,
      title: 'Faktor Pembelian Impulsif Gen Z di Live Shopping',
      notes: 'Masih menyusun variabel kedua (urgensi promo flash sale) sebelum uji coba ke 30 responden awal.',
      status: 'draf',
      createdAt: isoDaysAgo(2, 8),
      updatedAt: isoHoursAgo(18),
      topic: 'Minat belanja online Gen Z pada platform live shopping di Indonesia',
      objectives: p4Goals.map((g) => g.text),
      goals: p4Goals,
      sampleConfig: p4Sample,
      analysisState: p4Analysis,
      summary: p4Summary,
      activities: [
        createActivity(
          'p4-3',
          isoHoursAgo(18),
          'sample',
          'Estimasi awal sampel populasi tidak diketahui',
          `Menggunakan rumus Cochran tanpa N menghasilkan target ${p4Sample.recommendedSampleN} responden (${p4Sample.bufferedSampleN} dengan cadangan 10%).`,
          actorName
        ),
        createActivity(
          'p4-2',
          isoDaysAgo(1, 6),
          'questionnaire',
          'Menyusun 2 variabel awal kuesioner Gen Z',
          'Menambahkan variabel Daya Tarik Interaksi Host Live dan Frekuensi Pembelian.',
          actorName
        ),
        createActivity(
          'p4-1',
          isoDaysAgo(2, 8),
          'created',
          'Draf proyek live shopping dibuat',
          'Memulai rancangan topik riset perilaku belanja Gen Z.',
          actorName
        ),
      ],
    },
  ];
}

function normalizeEmailKey(email?: string | null): string {
  const cleaned = (email || '').trim().toLowerCase();
  return cleaned || 'guest';
}

export function loadUserProjects(email?: string | null, actorName = 'Peneliti'): SurveyProject[] {
  const key = `${STORAGE_PREFIX}${normalizeEmailKey(email)}`;
  if (typeof window === 'undefined') {
    return createDummyProjects(normalizeEmailKey(email), actorName);
  }
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as SurveyProject[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seeded dummy projects
  }

  const seeded = createDummyProjects(normalizeEmailKey(email), actorName);
  saveUserProjects(email, seeded);
  return seeded;
}

export function saveUserProjects(email: string | null | undefined, projects: SurveyProject[]): void {
  if (typeof window === 'undefined') return;
  const key = `${STORAGE_PREFIX}${normalizeEmailKey(email)}`;
  try {
    localStorage.setItem(key, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveProjectId(email?: string | null): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${ACTIVE_ID_PREFIX}${normalizeEmailKey(email)}`);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(email: string | null | undefined, projectId: string | null): void {
  if (typeof window === 'undefined') return;
  const key = `${ACTIVE_ID_PREFIX}${normalizeEmailKey(email)}`;
  try {
    if (projectId) {
      localStorage.setItem(key, projectId);
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function createNewProjectRecord(params: {
  ownerEmail: string;
  actorName: string;
  title: string;
  topic: string;
  objectives: string[];
  goals: GoalItem[];
  sampleConfig?: SampleCalculatorConfig;
  analysisState?: QuestionnaireAnalysisState;
  status?: ProjectStatus;
  notes?: string;
}): SurveyProject {
  const now = new Date().toISOString();
  const sampleConfig =
    params.sampleConfig ??
    calculateCochranSample({
      populationKnown: true,
      populasiN: 1000,
      confidence: '95',
      moe: 5,
      proporsi: 50,
      nonrespons: 10,
    });
  const analysisState = params.analysisState ?? createEmptyMatrixAnalysisState('likert');
  const summary = computeProjectSummary(params.goals, sampleConfig, analysisState);

  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    ownerEmail: normalizeEmailKey(params.ownerEmail),
    title: params.title.trim() || 'Proyek Survei Baru',
    notes: (params.notes ?? '').trim(),
    status: params.status ?? 'draf',
    createdAt: now,
    updatedAt: now,
    topic: params.topic.trim() || 'Topik penelitian survei baru',
    objectives: params.objectives,
    goals: params.goals,
    sampleConfig,
    analysisState,
    summary,
    activities: [
      createActivity(
        'init',
        now,
        'created',
        'Proyek baru dibuat',
        `Proyek "${params.title.trim() || 'Proyek Survei Baru'}" diinisialisasi dengan ${summary.goalCount} tujuan dan ${summary.variableCount} variabel.`,
        params.actorName
      ),
    ],
  };
}

export function duplicateProjectRecord(
  source: SurveyProject,
  actorName: string
): SurveyProject {
  const now = new Date().toISOString();
  const clonedGoals: GoalItem[] = JSON.parse(JSON.stringify(source.goals));
  const clonedSample: SampleCalculatorConfig = JSON.parse(JSON.stringify(source.sampleConfig));
  const clonedAnalysis: QuestionnaireAnalysisState = JSON.parse(
    JSON.stringify(source.analysisState)
  );
  const copyTitle = `${source.title} (Salinan)`;

  return {
    ...source,
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: copyTitle,
    status: source.status === 'selesai' ? 'uji-instrumen' : source.status,
    createdAt: now,
    updatedAt: now,
    goals: clonedGoals,
    sampleConfig: clonedSample,
    analysisState: clonedAnalysis,
    summary: computeProjectSummary(clonedGoals, clonedSample, clonedAnalysis),
    activities: [
      createActivity(
        'dup',
        now,
        'duplicated',
        'Proyek diduplikasi',
        `Disalin dari proyek "${source.title}" beserta seluruh variabel, pengaturan sampel, dan data uji instrumen.`,
        actorName
      ),
      ...source.activities.slice(0, 15),
    ],
  };
}

export function buildActivityEntry(
  category: ActivityCategory,
  title: string,
  description: string,
  actor: string,
  metadata?: Record<string, string | number>
): ProjectActivityLogEntry {
  return createActivity(
    'evt',
    new Date().toISOString(),
    category,
    title,
    description,
    actor,
    metadata
  );
}

export const PROJECT_JSON_SCHEMA_SPEC = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'SurveiKitSurveyProject',
  version: PROJECT_SCHEMA_VERSION,
  description:
    'Skema JSON standar untuk menyimpan proyek riset survei mahasiswa, variabel kuesioner, estimasi sampel, hasil uji instrumen, dan log aktivitas.',
  required: [
    'id',
    'schemaVersion',
    'ownerEmail',
    'title',
    'status',
    'createdAt',
    'updatedAt',
    'topic',
    'goals',
    'sampleConfig',
    'analysisState',
    'summary',
    'activities',
  ],
  properties: {
    id: { type: 'string', example: 'proj-skripsi-medsos' },
    status: { type: 'string', enum: ['draf', 'uji-instrumen', 'selesai'] },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    topic: { type: 'string' },
    notes: { type: 'string' },
    goals: {
      type: 'array',
      items: {
        id: 'string',
        text: 'string',
        variables: 'Variable[] (langsung/tidak langsung, skala biner/Likert, butir pertanyaan)',
      },
    },
    sampleConfig: {
      type: 'object',
      properties: [
        'populationKnown',
        'populasiN',
        'confidence',
        'moe',
        'proporsi',
        'nonrespons',
        'recommendedSampleN',
        'bufferedSampleN',
      ],
    },
    analysisState: {
      type: 'object',
      properties: ['dataset (matrix responden × butir)', 'scaleMode', 'alpha', 'validityCriterion'],
    },
    summary: {
      type: 'object',
      properties: [
        'goalCount',
        'variableCount',
        'questionCount',
        'sampleSizeN',
        'validItemCount',
        'totalItemCount',
        'reliabilityValue',
        'reliabilityStatusLabel',
      ],
    },
    activities: {
      type: 'array',
      items: {
        id: 'string',
        timestamp: 'ISO-8601 date-time',
        category: 'created | edited | questionnaire | sample | validity | reliability | status | duplicated',
        title: 'string',
        description: 'string',
        actor: 'string',
        metadata: 'Record<string, string | number>',
      },
    },
  },
};
