import api from './api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  preferred_currency: string;
  is_admin: boolean;
  status: string;
  profile_photo_url: string | null;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  message: string;
  status: boolean;
}

export const apiRegister = async (data: {
  name: string;
  email: string;
  password: string;
  phone_number: string;
}): Promise<AuthResponse> => {
  const res = await api.post<AuthResponse>('/auth/register', data);
  return res.data;
};

export const apiLogin = async (data: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const res = await api.post<AuthResponse>('/auth/login', data);
  return res.data;
};

export const getStoredToken = () => localStorage.getItem('spliteasy_jwt');
export const setStoredToken = (token: string) => localStorage.setItem('spliteasy_jwt', token);
export const clearStoredToken = () => localStorage.removeItem('spliteasy_jwt');

export const apiLogout = async (): Promise<{ success: boolean; message: string }> => {
  const token = getStoredToken();
  if (!token) return { success: true, message: 'No active session' };
  try {
    const res = await api.post<{ message: string }>('/auth/logout');
    return { success: true, message: res.data.message || 'Logged out' };
  } catch {
    return { success: false, message: 'Network error during logout' };
  }
};
