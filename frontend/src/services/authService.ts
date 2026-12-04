import api from "../api/axios";

interface RegisterData {
  full_name: string;
  email: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}

export const registerUser = async (data: RegisterData) => {
  const response = await api.post(
    "/accounts/register/",
    data
  );

  return response.data;
};

export const loginUser = async (data: LoginData) => {
  const response = await api.post(
    "/accounts/login/",
    data
  );

  localStorage.setItem("access_token", response.data.access);
  localStorage.setItem("refresh_token", response.data.refresh);

  return response.data;
};

export const getUserProfile = async () => {
  const token = localStorage.getItem("access_token");

  const response = await api.get("/accounts/profile/", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};
