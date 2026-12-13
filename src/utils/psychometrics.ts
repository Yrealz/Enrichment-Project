import * as XLSX from 'xlsx';

export type ScaleMode = 'likert' | 'dichotomous';
export type SignificanceAlpha = 0.01 | 0.05 | 0.1;
export type ValidityCriterion = 'r-table' | 'fixed-0.30';
export type LikertCorrelationType = 'pearson' | 'corrected-item-total';
export type DichotomousReliabilityMethod = 'kr20' | 'kr21';

export interface QuestionnaireDataset {
  itemLabels: string[];
  respondentLabels: string[];
  /** Raw string cell values so empty/missing/invalid cells remain inspectable before computation */
  matrix: string[][];
}

export interface ParsedCellWarning {
  rowIndex: number;
  colIndex: number;
  respondentLabel: string;
  itemLabel: string;
  reason: 'missing' | 'non-numeric' | 'non-dichotomous';
  rawValue: string;
}

export interface ItemValidityResult {
  colIndex: number;
  itemLabel: string;
  pearsonR: number | null;
  correctedItemTotalR: number | null;
  pointBiserialR: number | null;
  activeCorrelation: number | null;
  rTable: number | null;
  thresholdUsed: number | null;
  status: 'valid' | 'invalid' | 'error';
  issue?: string;
  pProp?: number;
  qProp?: number;
  mpMean?: number;
  itemVariance: number | null;
  itemMean: number | null;
  alphaIfDeleted: number | null;
}

export interface ReliabilitySummary {
  method: 'cronbach-alpha' | 'kr20' | 'kr21';
  methodLabel: string;
  score: number | null;
  kr20Score: number | null;
  kr21Score: number | null;
  sumItemVarianceOrPQ: number | null;
  totalVariance: number | null;
  totalMean: number | null;
  tierLabel: string;
  status: 'reliable' | 'borderline' | 'unreliable' | 'error';
  recommendation: string;
  errorReason?: string;
}

export interface AnalysisResult {
  canCompute: boolean;
  blockingError?: string;
  warnings: string[];
  totalRespondentsInput: number;
  validRespondentsUsed: number;
  excludedRowIndices: number[];
  cellWarnings: ParsedCellWarning[];
  itemCount: number;
  df: number | null;
  rTable: number | null;
  totalScores: number[];
  itemResults: ItemValidityResult[];
  validItemCount: number;
  invalidItemCount: number;
  errorItemCount: number;
  reliability: ReliabilitySummary;
}

/**
 * Exact log-gamma via Lanczos approximation for Student's t CDF
 */
function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const shifted = z - 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (shifted + i);
  }
  const t = shifted + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(x);
}

function betacf(a: number, b: number, x: number): number {
  const maxIter = 200;
  const eps = 3e-12;
  const fpmin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpmin) d = fpmin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }
  return h;
}

function regularizedIncompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/**
 * Two-tailed p-value from Student's t distribution for |t| and df
 */
function twoTailedStudentP(tAbs: number, df: number): number {
  if (df <= 0 || !Number.isFinite(tAbs)) return 1;
  const x = df / (df + tAbs * tAbs);
  return regularizedIncompleteBeta(df / 2, 0.5, x);
}

/**
 * Computes exact two-tailed critical Pearson r_table for df = N - 2 and alpha
 */
export function computeRTable(nRespondents: number, alpha: SignificanceAlpha): number | null {
  const df = nRespondents - 2;
  if (df < 1) return null;

  let low = 0;
  let high = 200;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    const p = twoTailedStudentP(mid, df);
    if (p > alpha) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const tCrit = (low + high) / 2;
  const rCrit = tCrit / Math.sqrt(df + tCrit * tCrit);
  return Math.min(0.9999, Math.max(0, rCrit));
}

/**
 * Parses a raw cell string according to scale mode.
 * Supports numeric values, comma decimals, and common Indonesian/English survey labels.
 */
export function parseResponseCell(
  raw: string,
  scaleMode: ScaleMode
): { value: number | null; error?: 'missing' | 'non-numeric' | 'non-dichotomous' } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { value: null, error: 'missing' };
  }

  const lower = trimmed.toLowerCase();

  if (scaleMode === 'dichotomous') {
    if (lower === '1' || lower === 'ya' || lower === 'benar' || lower === 'yes' || lower === 'true' || lower === 'y' || lower === 'b') {
      return { value: 1 };
    }
    if (lower === '0' || lower === 'tidak' || lower === 'salah' || lower === 'no' || lower === 'false' || lower === 't' || lower === 's') {
      return { value: 0 };
    }
    const normalizedNum = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(normalizedNum)) {
      return { value: null, error: 'non-numeric' };
    }
    if (normalizedNum === 0 || normalizedNum === 1) {
      return { value: normalizedNum };
    }
    return { value: null, error: 'non-dichotomous' };
  }

  // Likert / Continuous mode
  const likertMap: Record<string, number> = {
    sts: 1,
    ts: 2,
    n: 3,
    s: 4,
    st: 5,
    ss: 5,
  };
  if (lower in likertMap) {
    return { value: likertMap[lower] };
  }

  const normalized = trimmed.replace(',', '.');
  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    return { value: null, error: 'non-numeric' };
  }
  return { value: num };
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function sampleVariance(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const ss = values.reduce((acc, v) => acc + (v - m) * (v - m), 0);
  return ss / (values.length - 1);
}

function populationVariance(values: number[]): number {
  if (values.length === 0) return 0;
  const m = mean(values);
  const ss = values.reduce((acc, v) => acc + (v - m) * (v - m), 0);
  return ss / values.length;
}

function pearsonCorrelation(x: number[], y: number[]): number | null {
  const n = x.length;
  if (n < 3 || y.length !== n) return null;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
    sumXY += x[i] * y[i];
    sumX2 += x[i] * x[i];
    sumY2 += y[i] * y[i];
  }
  const num = n * sumXY - sumX * sumY;
  const denX = n * sumX2 - sumX * sumX;
  const denY = n * sumY2 - sumY * sumY;
  if (denX <= 1e-12 || denY <= 1e-12) return null;
  const r = num / Math.sqrt(denX * denY);
  if (!Number.isFinite(r)) return null;
  return Math.max(-1, Math.min(1, r));
}

function computeCronbachAlphaFromMatrix(columns: number[][]): {
  alpha: number | null;
  sumItemVar: number;
  totalVar: number;
  error?: string;
} {
  const k = columns.length;
  const n = k > 0 ? columns[0].length : 0;
  if (k < 2) {
    return { alpha: null, sumItemVar: 0, totalVar: 0, error: 'Minimal 2 butir item diperlukan.' };
  }
  if (n < 2) {
    return { alpha: null, sumItemVar: 0, totalVar: 0, error: 'Minimal 2 responden lengkap diperlukan.' };
  }
  const totals = Array.from({ length: n }, (_, r) =>
    columns.reduce((acc, col) => acc + col[r], 0)
  );
  const totalVar = sampleVariance(totals);
  const sumItemVar = columns.reduce((acc, col) => acc + sampleVariance(col), 0);
  if (totalVar <= 1e-12) {
    return {
      alpha: null,
      sumItemVar,
      totalVar: 0,
      error: 'Varians skor total bernilai nol (seluruh responden memiliki skor total identik).',
    };
  }
  const alpha = (k / (k - 1)) * (1 - sumItemVar / totalVar);
  return {
    alpha: Number.isFinite(alpha) ? alpha : null,
    sumItemVar,
    totalVar,
  };
}

function computeKRFromMatrix(columns: number[][]): {
  kr20: number | null;
  kr21: number | null;
  sumPQ: number;
  totalVarPop: number;
  totalMean: number;
  error?: string;
} {
  const k = columns.length;
  const n = k > 0 ? columns[0].length : 0;
  if (k < 2) {
    return {
      kr20: null,
      kr21: null,
      sumPQ: 0,
      totalVarPop: 0,
      totalMean: 0,
      error: 'Minimal 2 butir item diperlukan.',
    };
  }
  if (n < 2) {
    return {
      kr20: null,
      kr21: null,
      sumPQ: 0,
      totalVarPop: 0,
      totalMean: 0,
      error: 'Minimal 2 responden lengkap diperlukan.',
    };
  }
  const totals = Array.from({ length: n }, (_, r) =>
    columns.reduce((acc, col) => acc + col[r], 0)
  );
  const totalMean = mean(totals);
  const totalVarPop = populationVariance(totals);
  const sumPQ = columns.reduce((acc, col) => {
    const p = mean(col);
    return acc + p * (1 - p);
  }, 0);

  if (totalVarPop <= 1e-12) {
    return {
      kr20: null,
      kr21: null,
      sumPQ,
      totalVarPop: 0,
      totalMean,
      error: 'Varians skor total bernilai nol (seluruh responden memperoleh skor total yang sama).',
    };
  }

  const kr20 = (k / (k - 1)) * (1 - sumPQ / totalVarPop);
  const kr21 = (k / (k - 1)) * (1 - (totalMean * (k - totalMean)) / (k * totalVarPop));
  return {
    kr20: Number.isFinite(kr20) ? kr20 : null,
    kr21: Number.isFinite(kr21) ? kr21 : null,
    sumPQ,
    totalVarPop,
    totalMean,
  };
}

export interface AnalyzeOptions {
  scaleMode: ScaleMode;
  alpha: SignificanceAlpha;
  validityCriterion: ValidityCriterion;
  likertCorrelationType: LikertCorrelationType;
  dichotomousReliabilityMethod: DichotomousReliabilityMethod;
  likertReliabilityCutoff: 0.6 | 0.7;
}

export function analyzeQuestionnaire(
  dataset: QuestionnaireDataset,
  options: AnalyzeOptions
): AnalysisResult {
  const itemCount = dataset.itemLabels.length;
  const totalRespondentsInput = dataset.matrix.length;
  const warnings: string[] = [];
  const cellWarnings: ParsedCellWarning[] = [];
  const excludedRowIndices: number[] = [];
  const validRows: number[][] = [];

  for (let r = 0; r < totalRespondentsInput; r++) {
    const row = dataset.matrix[r] ?? [];
    const parsedRow: number[] = [];
    let rowHasError = false;

    for (let c = 0; c < itemCount; c++) {
      const rawCell = row[c] ?? '';
      const parsed = parseResponseCell(rawCell, options.scaleMode);
      if (parsed.value === null) {
        rowHasError = true;
        cellWarnings.push({
          rowIndex: r,
          colIndex: c,
          respondentLabel: dataset.respondentLabels[r] || `R${r + 1}`,
          itemLabel: dataset.itemLabels[c] || `P${c + 1}`,
          reason: parsed.error ?? 'missing',
          rawValue: rawCell,
        });
      } else {
        parsedRow.push(parsed.value);
      }
    }

    if (rowHasError) {
      excludedRowIndices.push(r);
    } else {
      validRows.push(parsedRow);
    }
  }

  const validRespondentsUsed = validRows.length;

  if (excludedRowIndices.length > 0) {
    const hasNonDichotomous = cellWarnings.some((w) => w.reason === 'non-dichotomous');
    const hasMissing = cellWarnings.some((w) => w.reason === 'missing');
    const hasNonNumeric = cellWarnings.some((w) => w.reason === 'non-numeric');
    const details: string[] = [];
    if (hasMissing) details.push('sel kosong (missing value)');
    if (hasNonNumeric) details.push('teks non-angka');
    if (hasNonDichotomous) details.push('nilai selain 0 atau 1 pada mode Dikotomi');
    warnings.push(
      `${excludedRowIndices.length} dari ${totalRespondentsInput} baris responden dikecualikan otomatis karena mengandung ${details.join(', ')}. Perhitungan memakai ${validRespondentsUsed} responden lengkap.`
    );
  }

  if (itemCount < 2) {
    return {
      canCompute: false,
      blockingError: 'Minimal diperlukan 2 butir pertanyaan (kolom) untuk menguji validitas dan reliabilitas.',
      warnings,
      totalRespondentsInput,
      validRespondentsUsed,
      excludedRowIndices,
      cellWarnings,
      itemCount,
      df: null,
      rTable: null,
      totalScores: [],
      itemResults: [],
      validItemCount: 0,
      invalidItemCount: 0,
      errorItemCount: 0,
      reliability: {
        method:
          options.scaleMode === 'likert'
            ? 'cronbach-alpha'
            : options.dichotomousReliabilityMethod,
        methodLabel:
          options.scaleMode === 'likert'
            ? "Cronbach's Alpha"
            : options.dichotomousReliabilityMethod === 'kr20'
            ? 'Kuder-Richardson 20 (KR-20)'
            : 'Kuder-Richardson 21 (KR-21)',
        score: null,
        kr20Score: null,
        kr21Score: null,
        sumItemVarianceOrPQ: null,
        totalVariance: null,
        totalMean: null,
        tierLabel: 'Belum cukup data',
        status: 'error',
        recommendation: 'Tambahkan minimal 2 butir item pertanyaan untuk menghitung reliabilitas.',
        errorReason: 'Jumlah item kurang dari 2.',
      },
    };
  }

  if (validRespondentsUsed < 3) {
    return {
      canCompute: false,
      blockingError: `Responden lengkap saat ini berjumlah ${validRespondentsUsed}. Minimal diperlukan 3 responden lengkap (karena df = N - 2) untuk menghitung korelasi validitas dan r tabel.`,
      warnings,
      totalRespondentsInput,
      validRespondentsUsed,
      excludedRowIndices,
      cellWarnings,
      itemCount,
      df: null,
      rTable: null,
      totalScores: [],
      itemResults: [],
      validItemCount: 0,
      invalidItemCount: 0,
      errorItemCount: 0,
      reliability: {
        method:
          options.scaleMode === 'likert'
            ? 'cronbach-alpha'
            : options.dichotomousReliabilityMethod,
        methodLabel:
          options.scaleMode === 'likert'
            ? "Cronbach's Alpha"
            : options.dichotomousReliabilityMethod === 'kr20'
            ? 'Kuder-Richardson 20 (KR-20)'
            : 'Kuder-Richardson 21 (KR-21)',
        score: null,
        kr20Score: null,
        kr21Score: null,
        sumItemVarianceOrPQ: null,
        totalVariance: null,
        totalMean: null,
        tierLabel: 'Responden terlalu sedikit',
        status: 'error',
        recommendation: 'Lengkapi atau tambahkan data hingga minimal 3 responden (disarankan ≥ 15–30 untuk uji coba stabil).',
        errorReason: 'Jumlah responden lengkap kurang dari 3.',
      },
    };
  }

  if (validRespondentsUsed < 15) {
    warnings.push(
      `Jumlah responden valid baru ${validRespondentsUsed} orang (df = ${validRespondentsUsed - 2}). Nilai r tabel menjadi tinggi sehingga item yang sebenarnya baik bisa terlihat belum signifikan. Untuk uji coba instrumen dianjurkan minimal 15–30 responden.`
    );
  }

  const df = validRespondentsUsed - 2;
  const rTable = computeRTable(validRespondentsUsed, options.alpha);
  const threshold = options.validityCriterion === 'r-table' ? rTable : 0.3;

  // Build column-major arrays
  const columns: number[][] = Array.from({ length: itemCount }, (_, c) =>
    validRows.map((row) => row[c])
  );
  const totalScores: number[] = validRows.map((row) =>
    row.reduce((acc, v) => acc + v, 0)
  );
  const totalMean = mean(totalScores);
  const totalPopSd = Math.sqrt(populationVariance(totalScores));

  const itemResults: ItemValidityResult[] = [];

  for (let c = 0; c < itemCount; c++) {
    const col = columns[c];
    const itemLabel = dataset.itemLabels[c] || `P${c + 1}`;
    const itemMeanVal = mean(col);
    const itemVarVal = sampleVariance(col);

    // Alpha / KR-20 if this item is deleted (only meaningful if remaining items >= 2)
    let alphaIfDeleted: number | null = null;
    if (itemCount > 2) {
      const remainingCols = columns.filter((_, idx) => idx !== c);
      if (options.scaleMode === 'likert') {
        alphaIfDeleted = computeCronbachAlphaFromMatrix(remainingCols).alpha;
      } else {
        const krRemaining = computeKRFromMatrix(remainingCols);
        alphaIfDeleted =
          options.dichotomousReliabilityMethod === 'kr21' ? krRemaining.kr21 : krRemaining.kr20;
      }
    }

    if (itemVarVal <= 1e-12 || totalPopSd <= 1e-12) {
      const zeroReason =
        totalPopSd <= 1e-12
          ? 'Varians skor total bernilai nol (skor total semua responden identik).'
          : 'Varians item bernilai nol (semua responden memberi jawaban yang sama).';
      itemResults.push({
        colIndex: c,
        itemLabel,
        pearsonR: null,
        correctedItemTotalR: null,
        pointBiserialR: null,
        activeCorrelation: null,
        rTable,
        thresholdUsed: threshold,
        status: 'error',
        issue: zeroReason,
        pProp: options.scaleMode === 'dichotomous' ? itemMeanVal : undefined,
        qProp: options.scaleMode === 'dichotomous' ? 1 - itemMeanVal : undefined,
        itemVariance: itemVarVal,
        itemMean: itemMeanVal,
        alphaIfDeleted,
      });
      continue;
    }

    if (options.scaleMode === 'dichotomous') {
      const onesTotals: number[] = [];
      for (let r = 0; r < validRespondentsUsed; r++) {
        if (col[r] === 1) onesTotals.push(totalScores[r]);
      }
      const pProp = onesTotals.length / validRespondentsUsed;
      const qProp = 1 - pProp;

      if (pProp <= 0 || qProp <= 0) {
        itemResults.push({
          colIndex: c,
          itemLabel,
          pearsonR: null,
          correctedItemTotalR: null,
          pointBiserialR: null,
          activeCorrelation: null,
          rTable,
          thresholdUsed: threshold,
          status: 'error',
          issue:
            pProp <= 0
              ? 'Semua responden menjawab 0 (Tidak/Salah), sehingga varians nol.'
              : 'Semua responden menjawab 1 (Ya/Benar), sehingga varians nol.',
          pProp,
          qProp,
          itemVariance: 0,
          itemMean: itemMeanVal,
          alphaIfDeleted,
        });
        continue;
      }

      const mpMean = mean(onesTotals);
      const rPbi = ((mpMean - totalMean) / totalPopSd) * Math.sqrt(pProp / qProp);
      const clampedRPbi = Math.max(-1, Math.min(1, rPbi));
      const isValid = threshold !== null ? clampedRPbi > threshold : false;

      itemResults.push({
        colIndex: c,
        itemLabel,
        pearsonR: clampedRPbi,
        correctedItemTotalR: null,
        pointBiserialR: clampedRPbi,
        activeCorrelation: clampedRPbi,
        rTable,
        thresholdUsed: threshold,
        status: isValid ? 'valid' : 'invalid',
        pProp,
        qProp,
        mpMean,
        itemVariance: itemVarVal,
        itemMean: itemMeanVal,
        alphaIfDeleted,
      });
    } else {
      const rXY = pearsonCorrelation(col, totalScores);
      const totalMinusItem = totalScores.map((tot, r) => tot - col[r]);
      const rCorrected = pearsonCorrelation(col, totalMinusItem);
      const activeR =
        options.likertCorrelationType === 'corrected-item-total' ? rCorrected : rXY;

      if (activeR === null) {
        itemResults.push({
          colIndex: c,
          itemLabel,
          pearsonR: rXY,
          correctedItemTotalR: rCorrected,
          pointBiserialR: null,
          activeCorrelation: null,
          rTable,
          thresholdUsed: threshold,
          status: 'error',
          issue: 'Korelasi tidak dapat dihitung karena varians sisa skor bernilai nol.',
          itemVariance: itemVarVal,
          itemMean: itemMeanVal,
          alphaIfDeleted,
        });
        continue;
      }

      const isValid = threshold !== null ? activeR > threshold : false;
      itemResults.push({
        colIndex: c,
        itemLabel,
        pearsonR: rXY,
        correctedItemTotalR: rCorrected,
        pointBiserialR: null,
        activeCorrelation: activeR,
        rTable,
        thresholdUsed: threshold,
        status: isValid ? 'valid' : 'invalid',
        itemVariance: itemVarVal,
        itemMean: itemMeanVal,
        alphaIfDeleted,
      });
    }
  }

  const validItemCount = itemResults.filter((i) => i.status === 'valid').length;
  const invalidItemCount = itemResults.filter((i) => i.status === 'invalid').length;
  const errorItemCount = itemResults.filter((i) => i.status === 'error').length;

  // Reliability summary
  let reliability: ReliabilitySummary;

  if (options.scaleMode === 'likert') {
    const ca = computeCronbachAlphaFromMatrix(columns);
    if (ca.alpha === null) {
      reliability = {
        method: 'cronbach-alpha',
        methodLabel: "Cronbach's Alpha",
        score: null,
        kr20Score: null,
        kr21Score: null,
        sumItemVarianceOrPQ: ca.sumItemVar,
        totalVariance: ca.totalVar,
        totalMean,
        tierLabel: 'Tidak dapat dihitung',
        status: 'error',
        recommendation: ca.error || 'Periksa kembali variasi skor responden.',
        errorReason: ca.error,
      };
    } else {
      const a = ca.alpha;
      let tierLabel = 'Rendah / Tidak Reliabel';
      let status: ReliabilitySummary['status'] = 'unreliable';

      if (a > 0.9) {
        tierLabel = 'Sangat Tinggi';
        status = 'reliable';
      } else if (a >= 0.8) {
        tierLabel = 'Tinggi';
        status = 'reliable';
      } else if (a >= 0.7) {
        tierLabel = 'Cukup / Dapat Diterima';
        status = 'reliable';
      } else if (a >= 0.6) {
        tierLabel = 'Agak Rendah';
        status = options.likertReliabilityCutoff === 0.6 ? 'reliable' : 'borderline';
      }

      const lowestAlphaDriver = itemResults
        .filter((i) => i.alphaIfDeleted !== null && i.alphaIfDeleted > a + 0.01)
        .sort((x, y) => (y.alphaIfDeleted ?? 0) - (x.alphaIfDeleted ?? 0))[0];

      let recommendation = '';
      if (a >= 0.7) {
        recommendation =
          invalidItemCount > 0
            ? `Instrumen sudah reliabel (α = ${a.toFixed(3)}), namun ada ${invalidItemCount} butir yang belum valid. Pertimbangkan merevisi atau mengeluarkan butir tersebut agar kualitas kuesioner makin kuat.`
            : `Instrumen konsisten dan siap digunakan untuk pengumpulan data lapangan (α = ${a.toFixed(3)}).`;
      } else if (a >= 0.6 && options.likertReliabilityCutoff === 0.6) {
        recommendation = lowestAlphaDriver
          ? `Memenuhi batas minimum riset sosial (> 0,60). Mengeluarkan atau memperbaiki ${lowestAlphaDriver.itemLabel} dapat menaikkan Alpha menjadi ${lowestAlphaDriver.alphaIfDeleted?.toFixed(3)}.`
          : 'Memenuhi batas minimum riset sosial (> 0,60), namun disarankan meninjau redaksi butir agar mendekati ≥ 0,70.';
      } else if (a < 0) {
        recommendation =
          'Nilai Cronbach’s Alpha negatif menandakan ada item bernilai terbalik (reverse-scored) yang belum dibalik skornya, atau arah korelasi antar-item saling bertolak belakang.';
      } else {
        recommendation = lowestAlphaDriver
          ? `Perlu revisi karena di bawah batas penerimaan. Coba perbaiki atau keluarkan ${lowestAlphaDriver.itemLabel} (Alpha berpotensi naik dari ${a.toFixed(3)} ke ${lowestAlphaDriver.alphaIfDeleted?.toFixed(3)}).`
          : 'Perlu revisi: periksa kesamaan makna antar pertanyaan, perjelas kalimat item yang ambigu, atau tambah jumlah responden uji coba.';
      }

      reliability = {
        method: 'cronbach-alpha',
        methodLabel: "Cronbach's Alpha",
        score: a,
        kr20Score: null,
        kr21Score: null,
        sumItemVarianceOrPQ: ca.sumItemVar,
        totalVariance: ca.totalVar,
        totalMean,
        tierLabel,
        status,
        recommendation,
      };
    }
  } else {
    const kr = computeKRFromMatrix(columns);
    const activeScore =
      options.dichotomousReliabilityMethod === 'kr21' ? kr.kr21 : kr.kr20;
    const methodLabel =
      options.dichotomousReliabilityMethod === 'kr21'
        ? 'Kuder-Richardson 21 (KR-21)'
        : 'Kuder-Richardson 20 (KR-20)';

    if (activeScore === null) {
      reliability = {
        method: options.dichotomousReliabilityMethod,
        methodLabel,
        score: null,
        kr20Score: kr.kr20,
        kr21Score: kr.kr21,
        sumItemVarianceOrPQ: kr.sumPQ,
        totalVariance: kr.totalVarPop,
        totalMean: kr.totalMean,
        tierLabel: 'Tidak dapat dihitung',
        status: 'error',
        recommendation: kr.error || 'Periksa kembali variasi skor responden.',
        errorReason: kr.error,
      };
    } else {
      const isReliable = activeScore > 0.7;
      const lowestDriver = itemResults
        .filter((i) => i.alphaIfDeleted !== null && i.alphaIfDeleted > activeScore + 0.01)
        .sort((x, y) => (y.alphaIfDeleted ?? 0) - (x.alphaIfDeleted ?? 0))[0];

      let recommendation = '';
      if (isReliable) {
        recommendation =
          invalidItemCount > 0
            ? `Reliabilitas dikotomi sudah baik (${activeScore.toFixed(3)} > 0,70). Tinjau ${invalidItemCount} butir yang korelasi Point Biserial-nya rendah.`
            : `Instrumen dikotomi reliabel (${activeScore.toFixed(3)} > 0,70) dan siap dipakai untuk pengumpulan data.`;
      } else if (activeScore < 0) {
        recommendation =
          'Koefisien bernilai negatif: periksa apakah ada butir yang kunci skor 1/0-nya terbalik atau tidak sejalan dengan butir lainnya.';
      } else {
        recommendation = lowestDriver
          ? `Kurang konsisten (< 0,70). Memperbaiki atau menghapus ${lowestDriver.itemLabel} berpotensi meningkatkan koefisien hingga ${lowestDriver.alphaIfDeleted?.toFixed(3)}.`
          : 'Kurang konsisten (< 0,70). Periksa kembali butir dengan proporsi jawaban ekstrem (p mendekati 0 atau 1) dan perjelas pertanyaan Ya/Tidak.';
      }

      reliability = {
        method: options.dichotomousReliabilityMethod,
        methodLabel,
        score: activeScore,
        kr20Score: kr.kr20,
        kr21Score: kr.kr21,
        sumItemVarianceOrPQ: kr.sumPQ,
        totalVariance: kr.totalVarPop,
        totalMean: kr.totalMean,
        tierLabel: isReliable ? 'Reliabel (> 0,70)' : 'Kurang Konsisten (< 0,70)',
        status: isReliable ? 'reliable' : 'unreliable',
        recommendation,
      };
    }
  }

  return {
    canCompute: true,
    warnings,
    totalRespondentsInput,
    validRespondentsUsed,
    excludedRowIndices,
    cellWarnings,
    itemCount,
    df,
    rTable,
    totalScores,
    itemResults,
    validItemCount,
    invalidItemCount,
    errorItemCount,
    reliability,
  };
}

function looksLikeHeaderRow(cells: string[]): boolean {
  if (cells.length === 0) return false;
  let textCount = 0;
  for (const c of cells) {
    const trimmed = c.trim();
    if (!trimmed) continue;
    const asNum = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(asNum)) {
      textCount++;
    }
  }
  return textCount >= Math.max(1, Math.ceil(cells.length / 2));
}

function looksLikeRespondentIdColumn(rows: string[][]): boolean {
  if (rows.length < 2) return false;
  const firstColValues = rows.map((r) => (r[0] ?? '').trim());
  const nonNumericCount = firstColValues.filter((v) => v && !Number.isFinite(Number(v.replace(',', '.')))).length;
  if (nonNumericCount > 0) return true;

  // Also check sequential 1..N respondent numbers when remaining columns are Likert/dichotomous
  const nums = firstColValues.map((v) => Number(v));
  const isSequential = nums.every((n, i) => n === i + 1);
  if (isSequential && rows[0].length >= 3) {
    const otherVals = rows.flatMap((r) => r.slice(1).map((v) => Number(v.replace(',', '.'))));
    const maxOther = Math.max(...otherVals.filter((n) => Number.isFinite(n)));
    if (nums.length > maxOther + 1) return true;
  }
  return false;
}

export function buildDatasetFromRows(rawRows: string[][]): QuestionnaireDataset {
  const nonEmptyRows = rawRows
    .map((r) => r.map((c) => (c ?? '').trim()))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) {
    return {
      itemLabels: ['P1', 'P2', 'P3'],
      respondentLabels: ['R1', 'R2', 'R3'],
      matrix: [
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ],
    };
  }

  let startRow = 0;
  let headerRow: string[] | null = null;
  if (nonEmptyRows.length >= 2 && looksLikeHeaderRow(nonEmptyRows[0])) {
    headerRow = nonEmptyRows[0];
    startRow = 1;
  }

  const dataRows = nonEmptyRows.slice(startRow);
  const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
  const paddedData = dataRows.map((r) =>
    Array.from({ length: maxCols }, (_, i) => r[i] ?? '')
  );

  const firstHeaderLower = (headerRow?.[0] ?? '').toLowerCase();
  const headerIndicatesId =
    firstHeaderLower === 'no' ||
    firstHeaderLower.includes('responden') ||
    firstHeaderLower === 'id' ||
    firstHeaderLower.includes('nama') ||
    firstHeaderLower === 'subjek';

  const hasIdCol =
    maxCols >= 3 && (headerIndicatesId || looksLikeRespondentIdColumn(paddedData));

  const itemStartCol = hasIdCol ? 1 : 0;
  const numItems = Math.max(1, maxCols - itemStartCol);

  const itemLabels = Array.from({ length: numItems }, (_, idx) => {
    const rawHeader = headerRow?.[itemStartCol + idx]?.trim();
    return rawHeader || `P${idx + 1}`;
  });

  const respondentLabels = paddedData.map((row, idx) =>
    hasIdCol && row[0] ? row[0] : `R${idx + 1}`
  );

  const matrix = paddedData.map((row) =>
    Array.from({ length: numItems }, (_, idx) => row[itemStartCol + idx] ?? '')
  );

  return { itemLabels, respondentLabels, matrix };
}

export function parseTabularText(text: string): QuestionnaireDataset {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return buildDatasetFromRows([]);
  }

  // Detect delimiter: tab > semicolon > comma
  const sample = lines.slice(0, 5).join('\n');
  let delimiter = '\t';
  if (!sample.includes('\t')) {
    delimiter = sample.includes(';') ? ';' : ',';
  }

  const rows = lines.map((line) => line.split(delimiter).map((cell) => cell.trim()));
  return buildDatasetFromRows(rows);
}

export function parseSpreadsheetBuffer(buffer: ArrayBuffer): QuestionnaireDataset {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return buildDatasetFromRows([]);
  }
  const sheet = workbook.Sheets[firstSheetName];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });
  const stringRows = aoa.map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
  );
  return buildDatasetFromRows(stringRows);
}

export function generateSampleCsv(scaleMode: ScaleMode): string {
  const ds =
    scaleMode === 'dichotomous'
      ? createSampleDichotomousDataset()
      : createSampleLikertDataset();
  const header = ['Responden', ...ds.itemLabels].join(',');
  const rows = ds.matrix.map((row, idx) =>
    [ds.respondentLabels[idx], ...row].join(',')
  );
  return [header, ...rows].join('\n');
}

/**
 * Sample Likert 1-5 dataset (15 respondents x 5 items)
 * P1-P4 reflect cohesive visual comfort items (valid); P5 is intentionally weak/inconsistent
 * so students immediately see Valid vs Tidak Valid + Alpha-if-deleted behavior.
 */
export function createSampleLikertDataset(): QuestionnaireDataset {
  return {
    itemLabels: ['P1 (Warna)', 'P2 (Tipografi)', 'P3 (Layout)', 'P4 (Ikon)', 'P5 (Acak)'],
    respondentLabels: Array.from({ length: 15 }, (_, i) => `R${i + 1}`),
    matrix: [
      ['5', '5', '4', '5', '2'],
      ['4', '4', '4', '4', '5'],
      ['3', '3', '3', '4', '1'],
      ['5', '4', '5', '5', '3'],
      ['2', '3', '2', '2', '5'],
      ['4', '4', '4', '5', '2'],
      ['3', '2', '3', '3', '4'],
      ['5', '5', '5', '4', '1'],
      ['4', '5', '4', '4', '3'],
      ['2', '2', '3', '2', '4'],
      ['4', '4', '3', '4', '2'],
      ['5', '4', '5', '5', '4'],
      ['3', '3', '2', '3', '5'],
      ['4', '5', '4', '4', '2'],
      ['2', '2', '2', '3', '4'],
    ],
  };
}

/**
 * Sample Dichotomous 1/0 dataset (15 respondents x 6 items)
 * P1-P5 discriminate well (valid Point Biserial); P6 has low/negative discrimination.
 */
export function createSampleDichotomousDataset(): QuestionnaireDataset {
  return {
    itemLabels: ['Soal 1', 'Soal 2', 'Soal 3', 'Soal 4', 'Soal 5', 'Soal 6'],
    respondentLabels: Array.from({ length: 15 }, (_, i) => `R${i + 1}`),
    matrix: [
      ['1', '1', '1', '1', '1', '0'],
      ['1', '1', '1', '1', '0', '1'],
      ['1', '1', '1', '0', '1', '0'],
      ['1', '1', '1', '1', '1', '0'],
      ['1', '0', '1', '1', '1', '1'],
      ['1', '1', '0', '1', '1', '0'],
      ['0', '1', '1', '0', '0', '1'],
      ['0', '0', '0', '0', '1', '1'],
      ['0', '0', '1', '0', '0', '1'],
      ['1', '1', '1', '1', '1', '1'],
      ['0', '0', '0', '1', '0', '1'],
      ['1', '1', '1', '1', '1', '0'],
      ['0', '1', '0', '0', '0', '1'],
      ['1', '0', '1', '1', '1', '0'],
      ['0', '0', '0', '0', '0', '1'],
    ],
  };
}
