import api from '../api/axios';

import type {
  QuestionnaireProjectInput,
  QuestionnaireProjectResponse,
} from '../types/questionnaireProject';

const BASE_PATH = 'questionnaire-projects/';

export async function createQuestionnaireProject(
  payload: QuestionnaireProjectInput
): Promise<QuestionnaireProjectResponse> {
  const response = await api.post<QuestionnaireProjectResponse>(
    BASE_PATH,
    payload
  );

  return response.data;
}

export async function getQuestionnaireProjects():
  Promise<QuestionnaireProjectResponse[]> {
  const response = await api.get<QuestionnaireProjectResponse[]>(
    BASE_PATH
  );

  return response.data;
}

export async function getQuestionnaireProject(
  projectId: number
): Promise<QuestionnaireProjectResponse> {
  const response = await api.get<QuestionnaireProjectResponse>(
    `${BASE_PATH}${projectId}/`
  );

  return response.data;
}

export async function deleteQuestionnaireProject(
  projectId: number
): Promise<void> {
  await api.delete(`${BASE_PATH}${projectId}/`);
}
