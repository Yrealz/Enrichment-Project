
export type MeasurementType = 'direct' | 'indirect';

export type ScaleType = 'binary' | 'likert' | 'custom';

// ==========================================
// TIPE INPUT: data yang dikirim ke backend
// ==========================================

export interface ResponseOptionInput {
  option_label: string;
  option_value: string;
  score: number | null;
  display_order: number;
}

export interface ResponseScaleInput {
  scale_name: string;
  scale_type: ScaleType;
  display_order: number;
  options: ResponseOptionInput[];
}

export interface QuestionInput {
  question_text: string;
  is_required: boolean;
  display_order: number;
}

export interface IndicatorInput {
  indicator_name: string;
  display_order: number;
  questions: QuestionInput[];
}

export interface DimensionInput {
  dimension_name: string;
  display_order: number;
  indicators: IndicatorInput[];
}

export interface VariableInput {
  variable_code: string;
  variable_name: string;
  variable_definition: string;
  measurement_type: MeasurementType;
  display_order: number;
  dimensions: DimensionInput[];
  response_scale: ResponseScaleInput;
  questions: QuestionInput[];
}

export interface ObjectiveInput {
  objective_number: number;
  objective_description: string;
  sort_order: number;
  variables: VariableInput[];
}

export interface QuestionnaireProjectInput {
  project_title: string;
  project_description: string;
  objectives: ObjectiveInput[];
}

// ==========================================
// TIPE RESPONSE: data yang diterima dari backend
// ==========================================

export interface QuestionnaireQuestionResponse
  extends QuestionInput {
  question_id: number;
  indicator_id: number | null;
}

export interface ResponseOptionResponse
  extends ResponseOptionInput {
  option_id: number;
}

export interface ResponseScaleResponse {
  scale_id: number;
  scale_name: string;
  scale_type: ScaleType;
  display_order: number;
  options: ResponseOptionResponse[];
}

export interface IndicatorResponse {
  indicator_id: number;
  indicator_name: string;
  display_order: number;
  questions: QuestionnaireQuestionResponse[];
}

export interface DimensionResponse {
  dimension_id: number;
  dimension_name: string;
  display_order: number;
  indicators: IndicatorResponse[];
}

export interface VariableResponse
  extends Omit<
    VariableInput,
    'dimensions' | 'questions' | 'response_scale'
  > {
  variable_id: number;
  dimensions: DimensionResponse[];
  questions: QuestionnaireQuestionResponse[];
  response_scale: ResponseScaleResponse;
}

export interface ObjectiveResponse
  extends Omit<ObjectiveInput, 'variables'> {
  objective_id: number;
  variables: VariableResponse[];
}

export interface QuestionnaireProjectResponse
  extends Omit<QuestionnaireProjectInput, 'objectives'> {
  project_id: number;
  status: 'draft' | 'completed' | 'archived';
  created_at: string;
  updated_at: string;
  objectives: ObjectiveResponse[];
}
