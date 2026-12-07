import api from "../api/axios";

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  user_id: number;
  full_name: string;
  email: string;
}


export const registerUser = async (
  data: RegisterPayload
): Promise<RegisterResponse> => {
  const response = await api.post<RegisterResponse>(
    "register/",
    data
  );

  return response.data;
};

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

export const loginUser = async (
  data: LoginPayload
): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>(
    "login/",
    data
  );

  localStorage.setItem(
    "access_token",
    response.data.access
  );

  localStorage.setItem(
    "refresh_token",
    response.data.refresh
  );

  return response.data;
};

export interface UserProfile {
  user_id: number;
  full_name: string;
  email: string;
  role: "user" | "admin";
  is_active: boolean;
}

export const getUserProfile = async (): Promise<UserProfile> => {
  const response = await api.get<UserProfile>(
    "profile/"
  );

  return response.data;
};

export interface CreateAdminPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface CreateAdminResponse {
  user_id: number;
  full_name: string;
  email: string;
  message: string;
}

export const createAdmin = async (
  data: CreateAdminPayload
): Promise<CreateAdminResponse> => {

  const response = await api.post<CreateAdminResponse>(
    "create-admin/",
    data
  );

  return response.data;
};

export const logoutUser = (): void => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};
