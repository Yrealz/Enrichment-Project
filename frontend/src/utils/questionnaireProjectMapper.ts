import type { GoalItem, Variable, DimensionDraft } from '../types/index';

import type {
  QuestionnaireProjectInput,
  ObjectiveInput,
  VariableInput,
  QuestionInput,
  ResponseOptionInput,
  ResponseScaleInput,
  DimensionInput,
  IndicatorInput,
} from '../types/questionnaireProject';

const cleanQuestions = (
  questions: string[]
): QuestionInput[] => {
  return questions
    .map((question, index) => ({
      question_text: question.trim(),
      is_required: true,
      display_order: index + 1,
    }))
    .filter((question) => question.question_text.length > 0);
};

function mapDimensions(
  variable: Variable
): DimensionInput[] {
  return (variable.dimensions ?? [])
    .filter((dimension) => dimension.name.trim())
    .map((dimension, index) => ({
      dimension_name: dimension.name.trim(),
      display_order: index + 1,
    }));
}

function mapIndicators(
  variable: Variable
): IndicatorInput[] {
  return (variable.indicators ?? []).map(
    (indicator, index) => {
      const dimensions = Array.isArray(variable.dimensions)
        ? variable.dimensions
        : [];

      const dimensionIndex = indicator.dimensionId
        ? dimensions.findIndex(
            (dimension) =>
              dimension.id === indicator.dimensionId
          )
        : -1;

      return {
        indicator_name: indicator.name.trim(),
        display_order: index + 1,
        dimension_order:
          dimensionIndex >= 0
            ? dimensionIndex + 1
            : null,
        questions: cleanQuestions(indicator.questions ?? []),
      };
    }
  );
}

function mapResponseScale(
  variable: Variable
): ResponseScaleInput {
  if (!variable.answerType) {
    throw new Error(
      `Tentukan jenis skala jawaban untuk variabel ${variable.name}.`
    );
  }

  let options: ResponseOptionInput[] = [];

  if (variable.answerType === 'binary') {
    options = [
      {
        option_label: variable.binaryOptions[0].trim(),
        option_value: '1',
        score: 1,
        display_order: 1,
      },
      {
        option_label: variable.binaryOptions[1].trim(),
        option_value: '0',
        score: 0,
        display_order: 2,
      },
    ];
  }

  if (variable.answerType === 'likert') {
    options = [
      {
        option_label: variable.likertEndLabels[0].trim(),
        option_value: '1',
        score: 1,
        display_order: 1,
      },
      {
        option_label: 'Tidak setuju',
        option_value: '2',
        score: 2,
        display_order: 2,
      },
      {
        option_label: 'Netral',
        option_value: '3',
        score: 3,
        display_order: 3,
      },
      {
        option_label: 'Setuju',
        option_value: '4',
        score: 4,
        display_order: 4,
      },
      {
        option_label: variable.likertEndLabels[1].trim(),
        option_value: '5',
        score: 5,
        display_order: 5,
      },
    ];
  }

  if (options.some((option) => !option.option_label)) {
    throw new Error(
      `Label opsi jawaban variabel ${variable.name} tidak boleh kosong.`
    );
  }

  return {
    scale_name:
      variable.answerType === 'binary'
        ? 'Skala Biner'
        : 'Skala Likert 5 Poin',

    scale_type: variable.answerType,
    display_order: 1,
    options,
  };
}

function mapVariable(
  variable: Variable,
  variableIndex: number
): VariableInput {
  if (!variable.name.trim()) {
    throw new Error('Nama variabel wajib diisi.');
  }

  if (variable.isDirect === null) {
    throw new Error(
      `Tentukan jenis pengukuran variabel ${variable.name}.`
    );
  }

  if (!variable.definition.trim()) {
    throw new Error(
      `Definisi variabel ${variable.name} wajib diisi.`
    );
  }

  const measurementType =
    variable.isDirect ? 'direct' : 'indirect';

  const questions =
    measurementType === 'direct'
      ? cleanQuestions(
          Array.isArray(variable.directQuestions)
            ? variable.directQuestions
            : []
        )
      : [];

  const dimensions = mapDimensions(variable);
  const indicators = mapIndicators(variable);

  const indicatorQuestionCount = indicators.reduce(
    (indicatorTotal, indicator) => {
      return (
        indicatorTotal +
        (indicator.questions?.length ?? 0)
      );
    },
    0
  );

  const totalQuestionCount =
    questions.length + indicatorQuestionCount;

  if (totalQuestionCount < 3) {
    throw new Error(
      `Variabel ${variable.name} harus memiliki minimal 3 pertanyaan.`
    );
  }

  if (measurementType === 'indirect') {
    if (indicators.length === 0) {
      throw new Error(
        `Variabel "${variable.name}" wajib memiliki minimal satu indikator.`
      );
    }

    for (const indicator of indicators) {
      if (!indicator.indicator_name) {
        throw new Error(
          `Nama indikator pada variabel "${variable.name}" wajib diisi.`
        );
      }

      if (indicator.questions.length === 0) {
        throw new Error(
          `Indikator "${indicator.indicator_name}" wajib memiliki minimal satu pertanyaan.`
        );
      }

      if (
        indicator.dimension_order !== null &&
        !dimensions.some(
          (dimension) =>
            dimension.display_order === indicator.dimension_order
        )
      ) {
        throw new Error(
          `Dimensi untuk indikator "${indicator.indicator_name}" tidak valid.`
        );
      }
    }
  }

  const responseScale = mapResponseScale(variable);

  return {
    variable_code: `V${variableIndex + 1}`,
    variable_name: variable.name.trim(),
    variable_definition: variable.definition.trim(),
    measurement_type: measurementType,
    display_order: variableIndex + 1,
    dimensions,
    indicators,
    response_scale: mapResponseScale(variable),
    questions,
  };
}

export function mapGoalsToQuestionnaireProject(
  topic: string,
  description: string,
  goals: GoalItem[]
): QuestionnaireProjectInput {
  if (!topic.trim()) {
    throw new Error('Judul proyek wajib diisi.');
  }

  if (goals.length === 0) {
    throw new Error('Minimal harus memiliki satu tujuan proyek.');
  }

  const objectives: ObjectiveInput[] = goals.map(
    (goal, objectiveIndex) => {
      if (!goal.text.trim()) {
        throw new Error(
          `Tujuan proyek nomor ${objectiveIndex + 1} wajib diisi.`
        );
      }

      if (goal.variables.length === 0) {
        throw new Error(
          `Tujuan proyek nomor ${objectiveIndex + 1} belum memiliki variabel.`
        );
      }

      return {
        objective_number: objectiveIndex + 1,
        objective_description: goal.text.trim(),
        sort_order: objectiveIndex + 1,

        variables: goal.variables.map(
          (variable, variableIndex) =>
            mapVariable(variable, variableIndex)
        ),
      };
    }
  );

  return {
    project_title: topic.trim(),
    project_description: description.trim(),
    objectives,
  };
}
