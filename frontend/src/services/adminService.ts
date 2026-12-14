import api from "../api/axios";

export interface AdminDashboardData {
  total_users: number;
  total_admins: number;
  total_topics: number;
  total_blocks: number;
}

export const getAdminDashboard = async (): Promise<AdminDashboardData> => {
  const response = await api.get<AdminDashboardData>(
    "accounts/dashboard/"
  );

  return response.data;
};